import { NextResponse } from "next/server";
import {
  getMemoryState,
  getSupabaseAdmin,
  setMemoryState,
} from "@/core/supabase-server";

const NAMESPACE_RE = /^[a-z0-9-]{2,48}$/;
const KEY_RE = /^[a-zA-Z0-9._-]{1,64}$/;
const MAX_PAYLOAD_BYTES = 16 * 1024;

// Simple in-process write rate limit per namespace (prevents accidental loops).
const writeCounts = new Map<string, { count: number; resetAt: number }>();

function allowWrite(namespace: string): boolean {
  const now = Date.now();
  const entry = writeCounts.get(namespace);
  if (!entry || now > entry.resetAt) {
    writeCounts.set(namespace, { count: 1, resetAt: now + 10_000 });
    return true;
  }
  if (entry.count >= 60) return false;
  entry.count += 1;
  return true;
}

function validateParams(namespace: string, key: string) {
  return NAMESPACE_RE.test(namespace) && KEY_RE.test(key);
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ namespace: string; key: string }> },
) {
  const { namespace, key } = await context.params;
  if (!validateParams(namespace, key)) {
    return NextResponse.json(
      { error: "Invalid namespace or key" },
      { status: 400 },
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    const entry = getMemoryState(namespace, key);
    return NextResponse.json({
      value: entry?.value ?? null,
      updatedAt: entry?.updatedAt ?? null,
      storage: "memory",
    });
  }

  const { data, error } = await supabase
    .from("world_state")
    .select("value, updated_at")
    .eq("namespace", namespace)
    .eq("key", key)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "Failed to read world state" },
      { status: 500 },
    );
  }

  return NextResponse.json({
    value: data?.value ?? null,
    updatedAt: data?.updated_at ?? null,
    storage: "supabase",
  });
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ namespace: string; key: string }> },
) {
  const { namespace, key } = await context.params;
  if (!validateParams(namespace, key)) {
    return NextResponse.json(
      { error: "Invalid namespace or key" },
      { status: 400 },
    );
  }

  if (!allowWrite(namespace)) {
    return NextResponse.json({ error: "Rate limited" }, { status: 429 });
  }

  const raw = await req.text();
  if (new TextEncoder().encode(raw).length > MAX_PAYLOAD_BYTES) {
    return NextResponse.json(
      { error: "Payload exceeds 16KB limit" },
      { status: 413 },
    );
  }

  let body: { value?: unknown };
  try {
    body = JSON.parse(raw) as { value?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!("value" in body)) {
    return NextResponse.json(
      { error: "Body must contain a `value` field" },
      { status: 400 },
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    const entry = setMemoryState(namespace, key, body.value);
    return NextResponse.json({
      value: entry.value,
      updatedAt: entry.updatedAt,
      storage: "memory",
    });
  }

  const now = new Date().toISOString();
  const { error } = await supabase.from("world_state").upsert(
    {
      namespace,
      key,
      value: body.value,
      updated_at: now,
    },
    { onConflict: "namespace,key" },
  );

  if (error) {
    return NextResponse.json(
      { error: "Failed to persist world state" },
      { status: 500 },
    );
  }

  return NextResponse.json({
    value: body.value,
    updatedAt: now,
    storage: "supabase",
  });
}
