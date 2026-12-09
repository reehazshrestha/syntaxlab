# Quiz retries

Owner: Codex (sole agent).

Plan: shuffle question order on retry, preserve canonical grading indexes, suppress failed-attempt answer details in UI/API/RPC, verify rendering/types/build and SQL behavior.

Progress: traced QuizGate, quiz-pass route and submit_quiz. Existing RPC discloses answers on failures; new migration required for direct RPC protection.

Implemented: retry shuffles the five existing questions with guaranteed changed order and resets selections/navigation. Canonical indexes preserve correct grading. Failed UI and API responses withhold all per-question feedback; migration 0020 also protects direct submit_quiz calls. Passing attempts retain explanations. No new question bank is introduced.

Verification: TypeScript and actual React rendering pass. PGlite executes 0020 and verifies 0/5, 3/5, 4/5, 5/5 and a failure after an earlier pass; no failed-attempt details escape. Production build compiled successfully; final build completion recorded below.

Delivery: source and app deployed to GitHub/Vercel. Migration 0020 still needs to be run in the Supabase SQL Editor for direct RPC protection; the API/UI already withhold failed-attempt details.

Final verification: npm run build passed, including all static pages and route compilation. Published commit a7044092e062f0b456bcfda0326dd01257fccbd4; GitHub Actions run 48257224287 passed; Vercel production deployment dpl_BDv2F1CU6WFQNFqsNnDU6UfrKTdC is READY on syntaxlab-code.vercel.app, which returned HTTP 200. Migration 0020 remains pending in Supabase.


Follow-up: The later user requested red highlighting for incorrect selected options on failed attempts. Migration `0021_quiz_wrong_selection_feedback.sql` and the quiz API now reveal only the selected index and a correctness boolean on failure; they still withhold correct answer indexes and explanations until passing. Apply 0020 followed by 0021. The UI/API and 0021 were published to GitHub/Vercel; CI passed. Apply migrations 0020 then 0021 to enable it in the live app. See `docs/work/2026-12-09-quiz-wrong-option.md`.
