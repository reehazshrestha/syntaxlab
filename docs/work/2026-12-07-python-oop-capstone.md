# Beginner Python through OOP and an assigned capstone

Owner: Codex (primary agent; no subagents)
Status: code complete · migrations 0010–0012 and signed-in/live Gemini verification pending

User reports migration 0009 has been applied.

Plan: extend the reviewed curriculum progressively through strings, collections, functions, modules, errors, persistence and OOP; preserve all existing lesson IDs. Add two substantial capstone briefs, persist exactly one random assignment per learner, and unlock assignment/submission only after all Python lessons and quizzes. Add highlighted, numbered examples with copy/run actions. Enforce video clip playback bounds and show only relevant chapter controls. Keep quiz answers private and XP in submit_solution. Update seeder validation/tests, README/SPEC and status record.

Verification: reference solutions and runnable examples, deterministic SQL and malformed-input validation, TypeScript and production build; database and signed-in checks reported separately.


## Milestones and attribution · 2026-12-08

All implementation and verification below performed by Codex, primary agent. No subagents or external coding agents were used.

1. Replaced the 18-lesson draft with simple English throughout. Added learning goals, definitions of new terms, expected output for runnable examples, independent practice and plainly worded challenge prompts. Kept the original six lesson slugs and IDs via upsert. Source: scripts/curriculum.json; SQL: 0010_python_through_oop.sql and supabase/seed.sql (identical).
2. Added strings, collection copying/mutation, dictionaries, function arguments/scope, comprehensions, modules/tests, errors, files/JSON, classes/objects, inheritance/super, polymorphism/composition and properties/object design.
3. Added shared escaped Python highlighting, including OOP builtins, line-number gutter, Copy and Run actions. Excluded example pre elements from generic markdown pre styling to preserve gutter alignment. Peer/admin code uses the same viewer. Existing editor keeps auto-pairs and smart indentation.
4. Added YouTube IFrame API playback limited to selected start/end bounds, a clip-relative seek bar, pause/play/volume and retry states. Each load includes endSeconds; playback is monitored and the player is removed at the endpoint. Switching clips destroys the prior player. No full-video link is presented. This controls the YouTube stream; it does not create hosted/extracted video files. Chapter metadata: https://github.com/stealer14/bro_code_2024. Player API behavior checked against https://developers.google.com/youtube/iframe_api_reference.
5. Added Campus Library Manager and Student Expense Tracker projects with full briefs, milestones, OOP requirements, validation, reports/search, JSON round trips and acceptance suites. One random assignment is stored per user by claim_capstone, under a profile-row lock and primary-key conflict guard. Both claim and save require every published Python lesson quiz/challenge (minimum 18). Students cannot directly write assignments or select/reroll a slug. Drafts, downloads, browser checks, submission for instructor review, and admin code inspection are implemented. Capstones award no XP and browser checks are not represented as authoritative server grading.
6. User reported Gemini could not be accessed from the browser. Replaced direct browser-to-Google calls and the fixed model with authenticated /api/ai/gemini: transient BYOK server relay, model discovery and real Test & save. API keys use x-goog-api-key and are never persisted/logged on the server. Browser storage is still the durable key store. Added detailed permission/quota/model/network/timeout/empty/blocked-response handling; connection testing can move past a listed model returning 404. Live Google docs checked: https://aistudio.google.com/api-reference/models and https://aistudio.google.com/docs/troubleshooting.
7. Hint/error responses are shown only after mark_ai_hint succeeds. Recorded use appears as “Used Gemini for hints” in the lesson, dashboard, peer solution and admin views. Reviews after solving do not mark hint usage. This reports in-app Gemini use, not detection of external AI. Existing 100/125 XP logic remains exclusively in submit_solution. 0012 adds metadata to the solved-only peer RPC.
8. Fixed a discovered existing lab submission bug: submission compared a stale React passedCount rather than the fresh run result. It now checks fresh results and blocks repeat submissions/edits while saving.

## Verification

- npm run test:curriculum: all 18 reference solutions/assert suites and all reviewed runnable examples passed. Both project reference implementations pass the acceptance suites; unfinished templates are rejected.
- npm run test:seeder: deterministic generated SQL with 18 lesson upserts/private quizzes; wrong timestamps, missing lesson, bad quiz answer, interactive starter and inconsistent asserts rejected without overwriting output.
- npm run test:gemini: mocked provider tests passed for current text-model discovery/ranking, key header/no URL or error leakage, no-store, version-specific thinking settings, hidden-thought filtering, invalid/denied keys, model absence, quota, provider errors, network failure, empty replies and blocked content. No real student key or quota used.
- node --experimental-strip-types scripts/test-code-display.mjs: code and multiline line counts preserved; HTML escaped; OOP token highlighting passed.
- npx tsc --noEmit: passed.
- npm run build: passed, including /project, /api/project and /api/ai/gemini.
- cmp supabase/seed.sql supabase/migrations/0010_python_through_oop.sql: identical.

## Live verification and deployment limits

- User confirmed 0009 applied. 0010, 0011 and 0012 are prepared but not applied: no SQL database connection or management access is configured in this environment.
- Local browser/HTTP smoke testing was attempted with npm run dev -- --hostname 127.0.0.1 --port 3105; binding failed with listen EPERM. Signed-in project assignment, admin inspection, runtime video playback and API authorization remain unverified end-to-end.
- Gemini was tested with mocked Google responses. The browser-reported failure path was removed, but successful generation with the user's actual key/account still requires Test & save in the app. The exact original provider error was unavailable.
- SQL assignment constraints/RLS/RPCs were reviewed in source, not executed against PostgreSQL here.
- Apply 0010 → 0011 → 0012, restart/redeploy the app, then test Gemini settings with Test & save. Existing lesson IDs/progress are preserved; earlier six-lesson completers must finish the added lessons before a project unlocks.
