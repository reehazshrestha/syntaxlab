# Publish wrong quiz selection feedback

Owner: Codex (sole agent).

Plan: Publish the quiz UI/API feedback and migration 0021, preserve answer privacy, wait for GitHub CI and Vercel production, and record actual release receipts.

Progress: Pushed the quiz changes; initial CI caught an unsafe access to the optional correct-answer index when rendering an explanation. Added a guard so that answer indexes are required only where explanations can be shown. Supabase migrations 0020 and 0021 remain to be run in order by the project owner.

Verification: pending.

Delivery: pending.
