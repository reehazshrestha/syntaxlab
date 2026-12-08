import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "@/lib/supabase/url";

// Server-only. Never import this from a Client Component.
export function createAdminClient() {
  const url = supabaseUrl();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase admin env is not set");
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
