# Badge awarding — closing the empty-table gap

Date: 2026-12-07 · Agent: Buffy · Task: `2026-12-07-badges-award`

## Report

"Ran 0005 and 0006, but the badge section is empty, even though my account has
badges."

## Root cause

`badges` is real and readable, but nothing ever wrote to it. The chips shown in
the dashboard (and the profile fallback) were computed in React from
`lesson_progress.solved`, `xp` and `streak`. So the UI claimed badges the
database had never recorded, and `get_public_profile().badges` was always `[]`.

Live check before the fix: `badges` count `0`; `get_public_profile('reehaz')`
returned `"badges": []` with two solved lessons.

## Fix

`supabase/migrations/0007_badges_award.sql`:

- `award_badges(p_user uuid)` — inserts, idempotently:
  - `first-proof` / "First proof" when at least one lesson is solved;
  - `three-down` / "Three down" at three solved;
  - `track-clear` / "Track clear" when every published lesson in a track is
    solved;
  - `streak-3` / "Streak 3" at a three-day streak.
- `submit_solution` redefined to call it after XP and `record_activity`, so a
  new badge appears the moment the solve lands.
- `award_badges` is `security definer` with execute revoked from `public`,
  `anon` and `authenticated`; clients can never award badges, matching the
  "service role only" rule in SPEC.md.
- A `do` block backfills every existing profile, so already-earned progress
  shows up immediately.

UI: `/` now selects the student's own `badges` rows (RLS allows own reads) and
passes them to the dashboard; both the dashboard and `/u/[username]` show the
awarded rows and only fall back to milestones when there are none.

## Verification

- `npx tsc --noEmit` — passed.
- `npm run build` — passed.
- Live DB before the migration: `badges` empty, RPC `badges` `[]`, two solved
  lessons for `reehaz`.
- Not verified: the SQL itself and post-migration badge counts. There is no DB
  connection from this environment, so 0007 has to be run in the Supabase SQL
  Editor; after that `reehaz` should show one awarded row ("First proof").
