# SyntaxLab agent notes

Before coding, read `docs/STATUS.md` and claim or create the relevant task. Record plans, milestone progress, verification, and actual agent attribution. Update the record before reporting completion.

- Stack: Next.js App Router + TypeScript + Tailwind v4; Supabase for auth/data; Pyodide in `public/pyodide-worker.js`.
- Lesson content is seeded from `supabase/migrations/0002_seed.sql`. Schema/RLS/RPCs live in `0001_init.sql`.
- Keep quiz answers out of client-readable tables. Grade through `submit_quiz`.
- Award XP only through `submit_solution`.
- Never expose `SUPABASE_SERVICE_ROLE_KEY` to the browser.
