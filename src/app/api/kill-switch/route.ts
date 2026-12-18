import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/core/supabase-server";

export async function GET() {
  const fromEnv = (process.env.DISABLED_CONTENT_SLUGS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const disabled = new Set<string>(fromEnv);

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase.from("disabled_modules").select("slug");
    if (Array.isArray(data)) {
      for (const row of data) {
        if (typeof row.slug === "string") disabled.add(row.slug);
      }
    }
  }

  return NextResponse.json({ disabled: Array.from(disabled) });
}
