# Task: Fix registration 500 on live Supabase

- **ID:** 2026-12-07-supabase-setup-fix
- **Status:** code fix done; live retry pending
- **Owner:** Buffy
- **Started:** 2026-12-07

## Symptom

Registering with a name that is on the roster returned a 500 instead of creating the account.

## Diagnosis

Ran a read-only diagnostic against the configured project (no keys printed):

1. `NEXT_PUBLIC_SUPABASE_URL` was set to `https://<ref>.supabase.co/rest/v1/`. supabase-js appends
   `/rest/v1` and `/auth/v1` itself, so auth requests went to `/rest/v1/auth/v1/...` and failed with
   *"Invalid path specified in request URL"*.
2. With the URL normalized, `auth.admin.listUsers()` worked (service key is valid, users = 0), but
   every table read failed:
   `403 42501 permission denied for table allowed_students`, hint:
   `GRANT SELECT ON public.allowed_students TO service_role`.
3. Cause: tables created through the SQL editor did not inherit table privileges for the API roles.
   RLS was configured, but PostgREST needs table-level `GRANT`s before RLS is even consulted.

Registration therefore reached `findRosterMatch`, whose `allowed_students` query threw, and the route
correctly returned its 500 "Could not check the roster" branch.

After the grants landed, registration moved on to a 403. The live roster had one open, unclaimed row
for `Reehaz Shrestha`, but its `norm_name` was stored as the raw display name (`Reehaz Shrestha`)
instead of the canonical `reehaz shrestha` (hand-inserted via SQL). `findRosterMatch` compared only
`norm_name`, so exact matching failed; the AI fallback then normalized the model's answer and looked
it up against the same stale column, discarding a correct match. The 403 message was therefore
accurate-looking but wrong.

## Changes

- `src/lib/supabase/url.ts` — new `supabaseUrl()` normalizer: trims, strips trailing slashes and a
  pasted `/rest/v1` suffix. Used by the browser client, server client, admin client and middleware.
- `supabase/migrations/0003_grants.sql` — repair migration for existing projects: grants schema usage
  and the required table privileges to `anon`, `authenticated` and `service_role`; keeps direct
  progress writes revoked. `authenticated` admins still gated by the `is_admin()` RLS policy.
- `src/lib/roster.ts` — match on `norm_name` **or** the normalized `full_name`, for both the exact
  pass and the AI-verifier result. Tolerates hand-inserted rows with a stale `norm_name`; the
  successful registration still rewrites `norm_name` to the canonical form.
- Live data repair — rewrote the single stale row's `norm_name` from `Reehaz Shrestha` to
  `reehaz shrestha` through the service role (one row, `norm_name` only; display name untouched).
- `supabase/migrations/0004_roster_norm.sql` — backfills `lower(btrim(norm_name))` and adds a
  before insert/update trigger so hand-inserted roster rows are always stored lowercase. Full
  canonicalization stays in `normalizeName()`; the DB only guarantees the lowercase key.
- README — documents the new migration and the lowercase/canonical `norm_name` rule.
- `.env.example` / README — state that the value is the project URL, not the Data API URL, and
  document the expected `norm_name` form for manual roster inserts.
- `supabase/migrations/0001_init.sql` — same baseline grants appended for fresh installs.

## Verification

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | passed |
| `npm run build` | passed |
| Diagnostic with raw URL | auth admin: invalid path; confirmed root cause |
| Diagnostic with normalized URL | auth admin OK; tables 403 42501 (grants missing) |
| Grants migration applied to live project | done (user ran `0003_grants.sql`); roster read now 200 |
| Live roster inspection | 1 row, 1 open, 0 claimed, 1 stale `norm_name` |
| Live data repair | row updated to `reehaz shrestha`; 0 stale rows remain |
| Matcher re-check against live row | match found via normalized `full_name` |
| `npx tsc --noEmit` / `npm run build` after matcher fix | passed |
| `0004_roster_norm.sql` applied | **not yet** — optional DB backstop, run in SQL Editor |
| Registration retry | pending user retry (no required SQL step left) |

## Remaining user step

Restart is only needed if the URL env was changed; then retry registration. The grants were applied,
and the URL normalizer covers the pasted `/rest/v1` form at runtime.
