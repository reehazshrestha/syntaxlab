# Red wrong quiz selections

Owner: Codex (sole agent).

Plan: Return per-question correctness for a learner's selected option after grading, color incorrect selections red, keep correct answer indexes and explanations hidden until 80% pass, and update the Supabase RPC migration and existing regression expectation.

Progress: Failed RPC responses now contain only each submitted index and a correct/incorrect boolean. The API filters failed responses to that shape, and the quiz styles a wrong selection red and a correct selection green. The answer index and explanation remain available only after passing. Updated the existing PGlite migration regression to cover the new response contract.

Verification: Inspected SQL/API/UI mapping and confirmed the direct RPC and route omit answer indexes/explanations on failed attempts. Tests and build were not run.

Delivery: local code complete. Run `supabase/migrations/0020_quiz_retry_privacy.sql`, then `supabase/migrations/0021_quiz_wrong_selection_feedback.sql` in the Supabase SQL Editor; applying 0021 last enables per-selection feedback while retaining answer privacy.
