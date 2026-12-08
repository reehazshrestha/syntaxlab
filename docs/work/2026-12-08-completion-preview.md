# Completion preview and video NaN

Owner: Codex; no delegation.

User authorized marking Reehaz’s lessons complete to inspect the final project, plus reported NaN video range error. Plan: guard nonfinite provider time and seek values; test malformed provider inputs; identify exact account; preserve existing progress and award XP only via submit_solution; verify final project unlock.

Video fix complete: reject nonfinite YouTube current-time samples before state updates; finite/clamped slider value and maximum, safe seek positions and timestamp formatting (including short clips). `node scripts/test-video-time.mjs`, `npx tsc --noEmit`, and `npm run build` pass.

Live preview: identified unique @reehaz / Reehaz Shrestha account, 18 published Python lessons, 5 existing solved/quiz-passed progress rows, XP 450, no final-project assignment. Completion request for the remaining 13 lessons was rejected with PostgreSQL 42501: service_role has no INSERT/UPDATE privilege on lesson_progress. No live progress changed. No SQL management connector/DB credentials are available.

Prepared `supabase/admin/preview-reehaz-completion.sql` for owner execution in Supabase SQL Editor. It checks exact account identity and 18-lesson curriculum, marks only that account’s Python gates complete, preserves saved code/scores/hints/completion dates and XP, and does not assign/submit a project. `node scripts/test-preview-completion.mjs` passes actual PGlite execution including repeat execution, account isolation and identity guard. After running it, sign in as @reehaz and open /project for normal persistent random assignment. Live SQL execution and project UI verification remain pending. Temporary credential-bearing curl config files removed.
