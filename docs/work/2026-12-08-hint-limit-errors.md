# Hint limits and recovery UI

Owner: Codex (primary agent; no delegation)
Status: code and checks complete; migration 0013 and signed-in visual checks pending

Plan: persistent atomic five-request hint allowance per student per lesson shared by hints/error explanations; reviews and connection tests excluded. Show remaining allowance, enforce on server, add themed glass loading/pressed feedback and recoverable error/offline screens. Verify SQL concurrency/permissions, TypeScript, Gemini tests and build.

Milestones (Codex):
- Added 0013: RLS-protected per-student/per-lesson request records, atomic reservations with advisory locks, cap of five, server-only completion/refund RPCs, five-minute crash expiry, and hint attribution on completion. Browser roles cannot reserve, refund, insert or delete usage. Historical hints have no count to backfill; the allowance starts at migration application.
- API reserves before generating, returns 429 at the limit, completes successful hints and releases failed ones. Auth/transport failures return safe JSON. GET returns only the signed-in student's allowance; UI shows remaining count, handles unavailable usage, and disables exhausted hint/error actions. Reviews and connect tests are excluded.
- Added token-based liquid-glass route/loading/recovery surfaces, themed pressed/focus/busy states and low-end/reduced-motion fallbacks. Added page/global error boundaries, themed 404 and offline notice. Root fallback is self-styled and restores saved light/dark preference.
- Middleware detects backend auth/profile failures and rewrites page requests to a 503 recovery screen (API requests receive 503 JSON). Lesson/dashboard reads now throw on required data errors instead of showing missing/empty data. Recovery retry refreshes server data.
- Documented migration, quota semantics, configuration and hosting outage boundary in README. An app cannot serve a custom screen during a total hosting outage before its frontend loads; that requires host configuration.

Verification: PGlite executes the actual migration twice; concurrent reservation cap, failed-request refund, completed usage permanence, per-lesson separation, stale cleanup, solved-task eligibility, client RPC/write denial, and cross-student RLS pass. Gemini transport regressions pass. TypeScript passes. Production build passed, including static page generation and middleware compilation. Live Supabase migration and signed-in/browser visual checks remain pending; no remote database credentials were used or changes applied.
