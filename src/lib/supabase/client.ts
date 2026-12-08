import { createBrowserClient } from "@supabase/ssr";
import { supabaseUrl } from "@/lib/supabase/url";

export function supabaseConfigured() {
  return Boolean(supabaseUrl() && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function createClient() {
  const url = supabaseUrl();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase env vars are not set");
  return createBrowserClient(url, key);
}
