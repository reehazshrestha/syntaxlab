import { createServerClient } from "@supabase/ssr";
import { cache } from "react";
import { cookies } from "next/headers";
import type { Profile } from "@/lib/types";
import { supabaseUrl } from "@/lib/supabase/url";

export function supabaseConfigured() {
  return Boolean(supabaseUrl() && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export async function createServerSupabase() {
  if (!supabaseConfigured()) return null;
  const cookieStore = await cookies();

  return createServerClient(
    supabaseUrl()!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Called from a Server Component; middleware refreshes the session.
          }
        },
      },
    },
  );
}

export const getViewer = cache(async function getViewer() {
  const supabase = await createServerSupabase();
  if (!supabase) return { supabase: null, profile: null as Profile | null };

  const {
    data: { user }, error: authError,
  } = await supabase.auth.getUser();
  if (authError && (!authError.status || authError.status >= 500)) throw new Error("Sign-in service is temporarily unavailable");
  if (!user) return { supabase, profile: null };

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) throw new Error("Profile service is temporarily unavailable");
  return { supabase, profile: (profile as Profile | null) ?? null };
});
