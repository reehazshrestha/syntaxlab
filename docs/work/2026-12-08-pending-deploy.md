# Pending review and deployment

Owner: Codex; no delegation.

Plan: persist pending review and ten-minute deadline; lock drafts/resubmission in database and UI; use durable background execution suitable for Vercel rather than a ten-minute browser request; test expiration/races/admin actions. Inspect authorized GitHub/Vercel credentials and prepare/publish without committing secrets. Requested alias: syntaxlab.vercel.app, subject to availability.

Milestone: implemented migration 0017 with Pending state, exact ten-minute deadline, save/resubmit locks, exclusive queue leases, retries/crash recovery, expired-review rejection with clear non-grading timeout feedback, and late-result protection. Immediate processing uses Next after(); Supabase pg_cron/pg_net invokes a protected minute worker using a Vault-held secret, so recovery does not depend on an open browser. Each worker is bounded to 120 seconds, with provider attempts bounded to 45 seconds. Added scheduler setup template and deployment guide. No extra runtime dependency.

Verification: pending SQL lifecycle tests, existing project/tour suites, actual React rendering including disabled Pending fieldset, TypeScript and final production build pass. Countdown state isolated from the large code editor.

Publishing: user selected https://github.com/reehazshrestha/syntaxlab.git. Verified authenticated GitHub access and empty main branch; initialized README. Prepared branded mark/banner/favicon and CI checks. Source upload excludes all environment/auth/build files and the account-specific completion-preview SQL. Vercel OAuth refresh succeeded; created syntaxlab project, configured server environment securely and set Node 22. Requested syntaxlab.vercel.app was rejected as owned on another team/project; alternative domain awaits user choice. Database management access is unavailable; user has been asked to apply 0017 and a private prefilled scheduler SQL.
