# Deploy SyntaxLab

1. Apply all numbered Supabase migrations, including 0017. Never publish service-role credentials or real scheduler secrets to GitHub.
2. Import `reehazshrestha/syntaxlab` into Vercel. Use the Next.js preset and Node.js 22. Enable Fluid compute and keep at least 120 seconds of function duration available for the background review worker.
3. Add the environment variables listed in `.env.example` to the Vercel project. Public Supabase URL/anon key are needed at build time. Service-role, provider and scheduler credentials stay server-only. Use a cryptographically random `PROJECT_REVIEW_CRON_SECRET` of at least 32 characters.
4. Deploy, then verify which `.vercel.app` alias belongs to this project. The verified address is `https://syntaxlab-lemon.vercel.app`; both `syntaxlab.vercel.app` and `syntax-lab.vercel.app` were unavailable because other projects own them.
5. In Supabase SQL Editor, run `supabase/admin/schedule-project-reviews.sql` with the verified URL and the same worker secret. This installs a minute-based pg_cron/pg_net job and keeps the secret in Vault. The template intentionally refuses to run with the placeholder secret.
6. Check `cron.job` and `cron.job_run_details` for `syntaxlab-project-review-tick`. Calls to `/api/internal/project-reviews` without the secret must return 401; authorized calls return 202 and start bounded workers after the response.
7. Set Supabase Auth Site URL to the verified production origin and add the required redirect URLs. Current password sign-in works without OAuth callbacks; configure explicit callbacks before enabling OAuth.
8. Smoke-test signed-in registration, lessons, the pointing tour, final-project submission, Pending lock/countdown, review feedback, admin decisions and the leaderboard.

## Review lifecycle

Submission writes a Pending snapshot and a deadline ten minutes ahead. Both draft saving and another submission are rejected by the database while that review is Pending. A short background worker attempts Gemini Web2API immediately. The database scheduler retries due work if a request fails or a worker crashes, independently of the browser. Leases prevent duplicate workers from deciding the same review. Successful reviews finish early; the ten-minute window is a maximum, not an artificial delay.

At the deadline, an unresolved review is rejected with a **Review timed out** message, explicitly stating that the provider timeout is not a judgement of the code. Editing and resubmission then unlock. An active project page also checks expiration while fetching feedback. Late AI results cannot override expired reviews, a newer entry or an instructor decision. Review processing awards no XP.

No ten-minute HTTP request, paid Vercel cron schedule or extra job service is required. The minute scheduler can take up to its next tick to finalize an expired job when no student is online. A page with Pending work polls the saved state.
