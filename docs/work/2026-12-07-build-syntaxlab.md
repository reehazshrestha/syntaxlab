# Task: Build SyntaxLab

- **ID:** 2026-12-07-build-syntaxlab
- **Status:** in_progress
- **Owner:** opencode → Buffy (takeover 2026-12-07 after opencode hit its rate limit)
- **Started:** 2026-12-07

## Objective

Build the SyntaxLab $0-stack coding platform described in the project spec: roster-gated Supabase auth, Python track with three seeded lessons, docs/video/quiz/Pyodide loop, BYOK tutor, public profiles, and an admin console.

## Acceptance criteria

- [x] Landing page markets the loop, roster gate and BYOK tutor; Python active, JavaScript coming soon.
- [x] Email/password auth; registration requires an open roster row (exact normalized match, optional Gemini fuzzy fallback) and claims it atomically.
- [x] Dashboard: sequential roadmap, completion bar, XP/streak, top-15 leaderboard.
- [x] Lesson workspace: docs/video toggle, 5-question gate at >= 4/5, in-browser Pyodide runner with 5 s guard, BYOK Gemini tutor, classmates' solutions after solving.
- [x] Public profile `/u/[username]` with XP, streak, badges, completed lessons.
- [x] Admin `/admin`: add/bulk-import/reset/delete roster rows, student list, code inspector.
- [x] Schema with RLS: quiz answers not readable, XP awarded once via RPC, solutions gated behind solving.
- [x] `/api/ping` + Vercel cron every 3 days.
- [ ] Verified end-to-end against a live Supabase project (blocked: no project yet).
- [x] Production build passes.

## Implementation notes

- App Router under `src/app`, shared UI in `src/components`, Supabase clients in `src/lib/supabase`.
- Quiz answers live in `lesson_quizzes` with no student policy; `get_lesson_quiz` returns sanitized questions.
- `submit_quiz` grades server-side and records activity/streak; `submit_solution` awards XP once and requires a passed quiz.
- `get_classmate_solutions` refuses callers who have not solved the lesson.
- Pyodide worker at `public/pyodide-worker.js`; a timeout terminates the worker instead of interrupting Python.
- Video timestamps are placeholders and documented as such.
- Known limit: client-side tests mean a student can call `submit_solution` without honestly passing. Accepted for a learning lab; documented in README.

## Verification

| Check | Result |
| --- | --- |
| `npm install` | passed |
| `npx tsc --noEmit` | passed |
| `npm run build` | passed (Next 15.5.29, 10 routes) |
| Landing + `/register` + `/learn` render | passed, no console errors |
| Pyodide worker (init, stdout, test pass/fail) | passed in-browser against jsDelivr CDN |
| Full SQL migrations in embedded Postgres (PGlite) | passed: seed, trigger, quiz grading, XP once, streak, solutions gating, sanitized quiz, public profile, RLS denial, direct-write denial (27 checks) |
| Route smoke (unconfigured): `/`, `/login`, `/register`, `/learn/*` = 200; `/admin` = 307; `/u/*` graceful; `/api/ping` = 200; unknown = 404 | passed |
| Signed-out redirect to `/login?next=…` for `/learn`, `/admin` | code in place, not exercised live |
| Live Supabase registration / quiz / XP / solutions / admin | not run; no project configured |
| Visual screenshot review | blocked; desktop browser window not visible |

## Bugs found and fixed in the audit

1. `is_admin()` was created before `profiles`, so the whole migration aborted.
2. `submit_quiz` parameter names collided with column names (`lesson_id`, `questions`) → ambiguous reference errors.
3. Table-level INSERT privilege on `lesson_progress` let a student write `solved = true` directly. Direct writes are now revoked; only the SECURITY DEFINER RPCs can change progress/XP.
4. `/login?next=` accepted absolute URLs (open redirect). Now only same-site paths.
5. Pyodide worker was never recreated after the 5 s timeout. Next run boots a fresh worker.
6. `/learn/[slug]` returned 404 instead of a setup notice when Supabase was unconfigured.

## Follow-up (Buffy)

The interface was replaced with the dark liquid-glass theme in
`docs/work/2026-12-07-liquid-glass-redesign.md`. Schema, RPCs, routes and dependencies are
unchanged; the remaining unchecked acceptance item (live Supabase verification) still blocks
completion of this task.
