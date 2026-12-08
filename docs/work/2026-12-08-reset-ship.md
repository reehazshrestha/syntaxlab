# Reset user progress and ship

Owner: Codex, sole agent. User authorized reset of all user progression and publication to GitHub/Vercel. Scope: retain sign-in accounts, profiles/roles and claimed roster/roll numbers; clear learning/project/hint/badge/tour activity and reset XP/streaks.

Plan: inspect live repository and hosting; prepare/test transactional progress reset with current curriculum; check available database-management access; test/scan source; publish via GitHub Git Data API (local .git metadata absent), preserving concurrent remote changes; monitor CI/Vercel and verify production. No further publication approval needed under user instruction.

Initial: GitHub and Vercel credentials validated without exposing tokens. Target repository reehazshrestha/syntaxlab main; Vercel project syntaxlab and syntaxlab-code.vercel.app. No Supabase management token or database URL found in project environment or standard Supabase config. Investigating supported reset path; no live data changed yet.

Prepared and tested supabase/admin/reset-progress.sql: preserves accounts/sessions/identity, profile roles, roster claims/rolls and lesson IDs; clears all learning/project/guide/hint activity and resets XP/streak; installs the current 0019 curriculum atomically. Actual PostgreSQL fixture checks pass, including rollback, repeat execution, RLS/Vault/cron retention and rejection of late project-worker results. Requested owner execution via SQL Editor because the configured Data API credential has no SQL-management endpoint. Live read baseline: two profiles, both with progress-derived XP/streak.

Publication: remote main inspected at e4f07659f319b4f5563cea98a3e13a6df43a6673 (guest auth fix), recursive tree verified not truncated. Source changes compared by Git blob hashes; remote-only files will be preserved. Added learning/Gemini/content/SQL/reset/hint checks to CI.
