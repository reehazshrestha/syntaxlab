# 2026-12-07 · Complete the spec'd schema and registration contract

Owner: Buffy · Status: code done, migration pending in the live project

## Why

The build prompt's data contract listed `badges`, `allowed_students.roll_number`,
`profiles.email`, `tracks.runtime` and `/api/auth/register`, plus a
roll-number/409 ambiguity step and a confidence-gated verifier. The app shipped
equivalent-but-different equivalents for most of it and was missing four pieces
outright. This change closes those gaps without disturbing the existing quiz /
XP design.

## Changes

### Schema (`0005_schema_completion.sql`)

- `profiles.email text not null default ''`, backfilled from `auth.users`, indexed
  on `lower(email)`; the `handle_new_user` trigger now inserts it.
- `allowed_students.roll_number text null` + lowercase index.
- `tracks.runtime text not null default 'pyodide'`; existing `javascript` track set
  to `js_sandbox`.
- `badges` (`id serial`, `user_id → profiles`, `badge_slug`, `badge_name`,
  `earned_at`, unique `(user_id, badge_slug)`) with RLS: own rows readable,
  admins read all, writes only through `service_role`; sequence grant included.

`is_claimed` was intentionally not added: `claimed_by is null` already expresses
it and cannot drift. Lesson quiz answers stay in `lesson_quizzes`, per AGENTS.md.

### Roster matcher (`src/lib/roster.ts`)

`findRosterMatch` now returns a discriminated result — `matched`, `ambiguous`
(with candidates) or `none`:

1. normalized exact match on `norm_name` **or** canonical `full_name`;
2. on duplicate names, compare normalized roll numbers (`CS-21/042` == `cs21042`);
3. otherwise call the verifier with the entered name, roll number and roster
   `[{id, full_name, roll_number}]`, requiring strict JSON
   `{ matched_id, confidence }`, `confidence >= 0.90`, and an id present in the
   open roster;
4. unresolved duplicates come back as `ambiguous` so the route can ask for a roll
   number.

`select("*")` keeps the roster working before 0005 is applied, and the verifier
URL now defaults to the documented endpoint.

### Registration (`/api/auth/register`)

Route moved from `/api/register` to the spec'd path (old path removed). Accepts
`rollNumber` (or `roll_number`), returns `409` with
`code: "roll_number_required"` for ambiguous names, `403` for no match, and
stores `email` on the profile. If the profile upsert fails because the new
columns are absent, it rolls back the auth user and names the missing migration.

### UI

- `/register`: optional roll-number field with a hint; a `roll_number_required`
  response marks the field required, rings it, and explains why.
- `/admin`: add-student form takes an optional roll number; bulk import accepts
  `name, roll` CSV (and skips a header row); duplicate names with different roll
  numbers are now allowed; roster table shows the roll number.

### Documentation

- New `SPEC.md` (the prompt's referenced file did not exist): data model,
  registration contract, routes and invariants.
- README: new API path, roll number in the roster bootstrap, 0005 troubleshooting.

## Verification

- `npx tsc --noEmit` — pass.
- `npm run build` — pass; `/api/auth/register`, `/api/ping`, `/register`,
  `/admin` all compile. `/learn/[slug]` 60.1 kB / 236 kB first load.
- Not run: migration against the live Supabase project (needs the SQL Editor or
  `supabase db push`), and a live registration attempt (requires the migration).

## Next

1. Run `0005_schema_completion.sql` in the Supabase SQL Editor (after 0004).
2. Add roll numbers to any duplicate roster names, then retry registration.
3. Confirm `/api/auth/register` returns 409 with `roll_number_required` for a
   seeded duplicate pair before relying on it.
