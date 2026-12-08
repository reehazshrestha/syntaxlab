# Complete beginner curriculum, video and Prompt 5

Owner: Codex (primary agent; no delegated agents)
Status: code complete; database migration and signed-in verification pending

Plan: replace the three placeholder slices with six complete beginner lessons, preserve existing lesson IDs/progress with upserts, use verified chapter boundaries from the specified video, add an offline Gemini CLI with strict validation and SQL generation, and close admin roster/progress gaps. Keep quiz answers in lesson_quizzes and XP in submit_solution.

Verification planned: TypeScript/build, curriculum Python reference solutions and asserts, SQL generation repeatability, admin authorization audit. Live database migration requires an available connection; report actual execution separately.

## Delivered (Codex)

- `scripts/curriculum.json`: six original, complete beginner lessons; reviewed function reference solutions passed all asserts. Compiled every runnable Python snippet.
- `scripts/seed-lessons.ts`: standalone offline/Gemini CLI, strict topic/clip/quiz/challenge validation; Python AST checks in `validate-python.py` never execute generated code. Default Gemini endpoint matches the prompt. Output is transaction-wrapped SQL with ID-preserving upserts.
- `supabase/seed.sql` and migration `0009_complete_curriculum.sql`: identical reviewed SQL, six published lessons with five private quizzes each. Existing slugs greet/conditionals/loops retain IDs and progress.
- Video metadata checked against https://github.com/stealer14/bro_code_2024 (chapter index for ix9cRaBkVe0): intro 0–349, variables 349–965, casting 965–1275, arithmetic 2275–3106, functions 13932–14570, conditionals 3106–3606 plus logic 4438–4888, while 6715–7133, for 7588–7893, collections 8583–9488. Multiple selectable clips avoid spanning hours of unrelated material. Video playback itself not manually inspected.
- Admin roster/progress tabs include unclaimed seats, email/username search, all requested totals, and native dialog with every published lesson and latest persisted code. Server actions, server pages, middleware and API route enforce role checks. Admin API non-admin responses are 403.
- Reset removes linked account/progress and reopens the seat; delete also removes the roster entry. Auth deletion cascades through profiles/progress and sets claimed_by null. UI explains destructive effects and confirms; admin accounts cannot be removed here.
- README and SPEC describe setup, CLI, six-topic scope and operational behavior.

## Verification

- `npm run build`: passed (production compile, types, route generation).
- `npx tsc --noEmit`: passed.
- `npm run seed:lessons -- --offline`: passed, deterministic SQL output.
- Python reference solutions/asserts for all six challenges: passed during authoring.
- Python AST/syntax validation for all starter code, assert contracts, examples, and doc snippets: passed.
- `python3 scripts/test-seeder.py`: deterministic SQL with six lesson upserts and six private quizzes, no deletes; rejects wrong video boundary, missing lesson, invalid quiz answer, interactive input and inconsistent asserts without overwriting the output.
- Live Gemini generation not called; the reviewed offline curriculum is shipped and the configured request path is implemented.
- `npm run start -- --port 3105` failed with `listen EPERM`, so no local browser or HTTP authorization smoke test was possible. Authorization checked in source; signed-in destructive actions not exercised on real student accounts.
- No database SQL connection/management tool is available. Apply 0009 after existing 0001–0008; do not rerun destructive baseline 0002 for an existing class. Live content remains unchanged until migration is applied.

No subagents were used. Actual attribution: Codex, primary agent.
