# Guest-only authentication pages

Owner: Codex; no delegation.

Plan: verify sign-in server-side before rendering login/register, redirect authenticated visitors to the dashboard while carrying refreshed session cookies, retain guest forms/protected-route behavior, test the actual middleware and deploy the targeted change to the connected GitHub/Vercel project.

Implemented exact /login and /register middleware checks after Supabase getUser validation, redirecting signed-in visitors to same-origin /. Refreshed session cookies are copied onto the redirect. Guest and expired-session forms, protected-route redirects and outage recovery are unchanged. `node scripts/test-auth-routes.mjs`, `npx tsc --noEmit` and `npm run build` pass. Added the actual-middleware regression suite to GitHub CI. Publication/deployment in progress; signed-in browser UI is not available for manual verification.

Completed publication: commit e4f07659f319b4f5563cea98a3e13a6df43a6673 is on GitHub main, GitHub CI passed, and Vercel deployment dpl_9iTNxGZVYjr1fE1MKqwBShTb6h36 is READY on syntaxlab-code.vercel.app. Anonymous live /login and /register return 200; signed-in redirects are covered by actual-middleware mocked-auth regressions, with no production test accounts created. No database migration needed.
