/**
 * The Supabase client appends `/rest/v1` and `/auth/v1` itself. Accept the
 * project URL with or without a trailing slash or a pasted `/rest/v1` suffix so
 * a Data API URL copied from the dashboard cannot break every request.
 */
export function supabaseUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw) return null;

  return raw.replace(/\/+$/, "").replace(/\/rest\/v1$/, "").replace(/\/+$/, "");
}
