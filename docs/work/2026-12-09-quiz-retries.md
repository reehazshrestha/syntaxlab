# Quiz retries

Owner: Codex (sole agent).

Plan: shuffle question order on retry, preserve canonical grading indexes, suppress failed-attempt answer details in UI/API/RPC, verify rendering/types/build and SQL behavior.

Progress: traced QuizGate, quiz-pass route and submit_quiz. Existing RPC discloses answers on failures; new migration required for direct RPC protection.

Implemented: retry shuffles the five existing questions with guaranteed changed order and resets selections/navigation. Canonical indexes preserve correct grading. Failed UI and API responses withhold all per-question feedback; migration 0020 also protects direct submit_quiz calls. Passing attempts retain explanations. No new question bank is introduced.

Verification: TypeScript and actual React rendering pass. PGlite executes 0020 and verifies 0/5, 3/5, 4/5, 5/5 and a failure after an earlier pass; no failed-attempt details escape. Production build compiled successfully; final build completion recorded below.

Delivery: source and app deployed to GitHub/Vercel. Migration 0020 still needs to be run in the Supabase SQL Editor for direct RPC protection; the API/UI already withhold failed-attempt details.

Final verification: npm run build passed, including all static pages and route compilation.
