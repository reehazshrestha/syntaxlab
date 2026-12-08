# Reset user progress and ship

Owner: Codex, sole agent. User authorized reset of all user progression and publication to GitHub/Vercel. Scope: retain sign-in accounts, profiles/roles and claimed roster/roll numbers; clear learning/project/hint/badge/tour activity and reset XP/streaks.

Plan: inspect live repository and hosting; prepare/test transactional progress reset with current curriculum; check available database-management access; test/scan source; publish via GitHub Git Data API (local .git metadata absent), preserving concurrent remote changes; monitor CI/Vercel and verify production. No further publication approval needed under user instruction.

Initial: GitHub and Vercel credentials validated without exposing tokens. Target repository reehazshrestha/syntaxlab main; Vercel project syntaxlab and syntaxlab-code.vercel.app. No Supabase management token or database URL found in project environment or standard Supabase config. Investigating supported reset path; no live data changed yet.

Prepared and tested supabase/admin/reset-progress.sql: preserves accounts/sessions/identity, profile roles, roster claims/rolls and lesson IDs; clears all learning/project/guide/hint activity and resets XP/streak; installs the current 0019 curriculum atomically. Actual PostgreSQL fixture checks pass, including rollback, repeat execution, RLS/Vault/cron retention and rejection of late project-worker results. Requested owner execution via SQL Editor because the configured Data API credential has no SQL-management endpoint. Live read baseline: two profiles, both with progress-derived XP/streak.

Publication: remote main inspected at e4f07659f319b4f5563cea98a3e13a6df43a6673 (guest auth fix), recursive tree verified not truncated. Source changes compared by Git blob hashes; remote-only files will be preserved. Added learning/Gemini/content/SQL/reset/hint checks to CI.

## Publication verified

Source commit be737de96128404d524d2fc29a43516183671d75 is on main. All 48 published changed-file blob hashes match the reviewed local files; source scanned against actual deployment/GitHub/server credentials. Environment/session/build files and generated video output excluded; remote files retained; branch update used force=false.

GitHub Actions run 48092438722 completed successfully, including newly added learning, Gemini transport/route, curriculum, seeder, SQL, reset and hint-limit tests plus existing auth/project/pending/tour/render checks and production build. Vercel deployment dpl_9WDYnN8QAaEZNf8muUaHAksx9Eps is READY for the exact source commit, target production, with syntaxlab-code.vercel.app assigned. Live home/login/Python worker return 200; worker contains the plain-program output grader; unauthenticated Gemini POST returns 401.

Live database read verification: 18 published Python lesson slugs/titles/order/challenge contracts match the shipped curriculum. Two profiles remain and both still have XP/streak progress; lesson progress exists. No reset has occurred. Owner must run the prepared transactional reset-progress.sql (opened in the task sidebar; async instruction sent). No database-management credentials or SQL execution endpoint are configured.

Local learning, Gemini and actual PostgreSQL reset suites passed again before publishing. No signed-in visual check or live Gemini-key timing claim is made. Publication complete; reset remains pending external SQL Editor execution. Actual attribution: Codex only.

## Reset completed

Owner replied “Done — SQL ran successfully.” Subsequent live Data API checks confirm both profiles remain, all XP/streak values are zero, lesson_progress/badges/gemini_hint_requests/capstone_assignments/project_submissions are empty, and all 18 curriculum lesson contracts match the release. The service-role Data API lacks SELECT on buddy_tours (42501), so that table's reset is supported by the owner-confirmed successful transaction and PostgreSQL regression rather than an independent live row read. No extra grants or account changes were introduced.

Release-record commit 400d4ea048da576bf08c806a5b221c35c80b89f3 also passed GitHub CI (run 48093036069), and Vercel production deployment dpl_Gy6s7GopAdaUGY5PCLNDedyvpoGn is READY for that commit. Publishing this final reset receipt changes documentation only. All requested work is complete, subject to the previously stated signed-in visual/live-key checks outside this release request.
