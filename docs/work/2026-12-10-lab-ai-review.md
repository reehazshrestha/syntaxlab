# Lab instruction review
Owner: Codex (sole agent). Status: implemented locally; migration/deployment pending.
Plan: review submitted code against authoritative lesson requirements using server-side GeminiWeb2API; reject hardcoded output shortcuts; show plain English feedback; gate the XP RPC with code-specific server approvals.
Milestone: inspected output-only client tests and existing Web2API project transport. No implementation agents delegated.
Verification: pending.

Implementation: authenticated submit route loads published lesson requirements and checks the quiz gate, requests a bounded Web2API inspection, returns plain English rejection feedback, and saves only approved code. Uses existing GEMINI_WEB2API_URL/KEY/MODEL server configuration. The lab retains runtime tests before the review. AI failure/malformed responses fail closed with retry feedback; automatic review is not execution and can still make assessment errors.

Migration 0022 creates an RLS-protected approval table, wraps submit_solution with a short-lived exact-source single-use approval check, and prevents authenticated callers from using the internal award implementation directly. The original award routine remains responsible for XP. Renamed PL/pgSQL parameter references are updated. Apply migration before deploying this code; no migration or deployment performed in this workspace.

Verification: TypeScript passed; npm run test:lab-review passed (strict parser, plain feedback, Web2API transport/error mocks, executable PGlite migration, direct RPC bypass denial, mismatched source denial, one-use approval and XP gate, renamed parameter reference). Live provider and signed-in UI checks not run. Production build passed.

## Publication attempt
User authorized GitHub/Vercel publication. Added npm run test:lab-review to GitHub Actions. Workspace `.git` contains no repository metadata. Authenticated GitHub API requests fail DNS resolution; direct-IP access is blocked (`Operation not permitted`), and no GitHub browser connector is available. No GitHub write or Vercel deployment was performed. Run migration 0022 in Supabase SQL Editor before deploying the updated submit route. Bibek's progress/XP remains unchanged.
