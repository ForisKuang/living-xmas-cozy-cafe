import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cachedClient: SupabaseClient | null | undefined;

export function getSupabaseAdmin(): SupabaseClient | null {
  if (cachedClient !== undefined) return cachedClient;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    cachedClient = null;
    return null;
  }

  cachedClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cachedClient;
}

// Local development / CI fallback when Supabase env vars are not configured.
const memoryStore = new Map<string, { value: unknown; updatedAt: string }>();

export function getMemoryState(namespace: string, key: string) {
  return memoryStore.get(`${namespace}:${key}`) ?? null;
}

export function setMemoryState(namespace: string, key: string, value: unknown) {
  const entry = { value, updatedAt: new Date().toISOString() };
  memoryStore.set(`${namespace}:${key}`, entry);
  return entry;
}
