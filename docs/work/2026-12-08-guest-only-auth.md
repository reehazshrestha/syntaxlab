# Guest-only authentication pages

Owner: Codex; no delegation.

Plan: verify sign-in server-side before rendering login/register, redirect authenticated visitors to the dashboard while carrying refreshed session cookies, retain guest forms/protected-route behavior, test the actual middleware and deploy the targeted change to the connected GitHub/Vercel project.

Implemented exact /login and /register middleware checks after Supabase getUser validation, redirecting signed-in visitors to same-origin /. Refreshed session cookies are copied onto the redirect. Guest and expired-session forms, protected-route redirects and outage recovery are unchanged. `node scripts/test-auth-routes.mjs`, `npx tsc --noEmit` and `npm run build` pass. Added the actual-middleware regression suite to GitHub CI. Publication/deployment in progress; signed-in browser UI is not available for manual verification.
