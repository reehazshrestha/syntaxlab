# Public surfaces pass — landing, dashboard, profile

Date: 2026-12-07 · Agent: Buffy · Task: `2026-12-07-public-surfaces`

## Request

Build (1) the logged-out landing page and the logged-in student dashboard at `/`,
and (2) the public profile at `/u/[username]`, per the pasted prompt. Keep any
parts of the prompt that are genuinely an improvement.

## What already existed

The three surfaces were already built during the initial and liquid-glass
passes: hero, 3-step loop, track cards, roster/BYOK cards, CTAs; dashboard with
XP, streak, completion bar, sequential lessons and a Top 15 leaderboard; profile
with name, username, XP, streak and completed lessons. So this pass closed the
deltas rather than rebuilding.

## Changes

- **`get_public_catalog()`** (new `0006_public_catalog.sql`): a `security definer`
  RPC returning tracks plus per-track published `lesson_count`, granted to
  `anon` and `authenticated`. The landing page previously hardcoded Python and
  JavaScript; it now renders whatever the `tracks` table says, with Python
  `active` shown as **Live** and JavaScript `coming_soon` shown as **Coming
  soon — planned once Python adoption is validated**. Falls back to the same two
  cards when the RPC is missing or Supabase is unconfigured.
- **`get_public_profile()`** redefined in the same migration to include a
  `badges` array from the `badges` table. The profile page now shows real earned
  badges when any exist and keeps the derived milestone panel until the first
  row is awarded.
- **Loop labels** changed to the requested Learn → Verify → Code, and the Code
  step plus hero copy now mention comparing with classmates' solutions.
- **New "Gate 03 / peers" card** on the landing page explaining that solutions
  unlock only after your own tests pass.
- **Dashboard** track chips became a labelled selector with `aria-current` on
  the live track and `title` explaining why JavaScript is closed; lesson state
  labels now read `quiz →` / `challenge →` / `✓ solved`.
- README migration list updated.

## Verification

- `npx tsc --noEmit` — passed.
- `npm run build` — passed; 10 routes, `/` at 106 kB first load.
- Production server (`next start`) on port 3100: `/` returns 200 and contains
  `Learn`, `Verify`, `Code`, `Coming soon`, `Start with Python`, `Gate 03 /
  peers`; `/login` returns 200. Catalog fallback used because 0006 is not
  applied to the live project.
- Not verified: signed-in dashboard and a real `/u/[username]` render (no live
  session), and the SQL itself (no DB access; requires running 0005 then 0006 in
  the Supabase SQL Editor).
