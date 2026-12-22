/**
 * Browser-side Supabase client.
 * Safe to import in any "use client" component.
 */
import { createBrowserClient } from "@supabase/ssr";

export function hasSupabaseConfig(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""
  );
}

/** Singleton for use inside client components (returns null when env is missing). */
let _client: ReturnType<typeof createClient> | null = null;

export function getOptionalSupabaseClient() {
  if (!hasSupabaseConfig()) return null;
  if (!_client) _client = createClient();
  return _client;
}

/** Throws only when actually called without configuration; prefer getOptionalSupabaseClient(). */
export function getSupabaseClient() {
  const client = getOptionalSupabaseClient();
  if (!client) throw new Error("Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  return client;
}
