# Lesson workspace, video facade, quiz gate, BYOK AI & peer code

Date: 2026-12-07 · Owner: Buffy · Status: code done · 0008 pending in SQL Editor

## Scope

Build `/learn/[slug]` against the prompt's lesson-workspace contract:

1. Docs tab with a Run Snippet action on fenced `python` blocks.
2. Click-to-play YouTube facade on the Watch tab.
3. Five-question quiz gate with immediate per-question explanations.
4. `/api/lessons/[id]/quiz-pass` and `/api/lessons/[id]/submit`.
5. Coding arena: starter code, challenge prompt, `gradePython`/structured tests,
   `used_ai_hint` bonus, streak, badges.
6. BYOK Gemini helper drawer with a settings modal and three structured actions.
7. Classmates' solutions locked until the challenge passes.

The existing schema uses structured `challenge.tests` rather than a raw
`test_code` string. Grading therefore goes through the Pyodide harness
(`run`/`runTests`) which is the project's equivalent of
`gradePython(code, test_code)`; the worker already supports raw asserts for any
lesson that adds `test_code`.

## What changed

### Database — `supabase/migrations/0008_lesson_workspace.sql`

- `lesson_progress.used_ai_hint boolean not null default false`.
- `mark_ai_hint(uuid)`: authenticated RPC that flags the current student's
  attempt without touching quiz or solved state.
- Quiz explanations added to all 15 seeded questions. `get_lesson_quiz` still
  returns only question + options; `submit_quiz` now returns
  `results: [{ selected, answer, correct, explanation }]` after grading.
- Python lessons reward 100 XP. `submit_solution` adds 25 when
  `used_ai_hint` is false, for 125 XP total.
- `award_badges` now awards `first-solve`, `zero-hint-hero` (solved and no
  hint ever used) and `python-track-complete`, and backfills existing profiles.
- All XP/progress writes still happen only inside `submit_solution`.

### Server routes

- `POST /api/lessons/[id]/quiz-pass` validates the session and answers, then
  delegates to `submit_quiz`. The RPC remains the only writer of `quiz_passed`.
- `POST /api/lessons/[id]/submit` validates the session and code, then
  delegates to `submit_solution`. The RPC remains the only XP writer.

### UI

- `QuizGate` posts to the API route, locks the radio inputs after grading, and
  renders a correct/incorrect banner plus the explanation under every question.
  A failed attempt can be retried; a pass unlocks the lab.
- `MarkdownDoc` treats both `python` and `python-run` fences as runnable and
  labels the action **Run snippet**.
- `VideoFacade` shows `i.ytimg.com/vi/<id>/hqdefault.jpg` with a play overlay,
  then swaps to `youtube-nocookie.com/embed/<id>?start=…&end=…&rel=0&autoplay=1`
  (end omitted when unset).
- `AiTutor` is now a settings-modal + three-action drawer: Explain error,
  Socratic hint, Review passing code. Each sends the challenge prompt, current
  code and last captured error to Gemini in the browser, then calls
  `mark_ai_hint`.
- `CodeLab` submits through the API route, shows the 100–125 XP range until a
  hint is used, and forwards run/test errors to the AI helper.

## Verification

- `npx tsc --noEmit` — pass.
- `npm run build` — pass; `/api/lessons/[id]/quiz-pass` and `/submit` are in the
  route table.
- Production server smoke test: `/` and `/login` 200; `/learn/variables-and-print`
  redirects 307 to login without a session; both new API routes return 401
  unauthenticated and 400 for a non-UUID lesson id.

## Not verified

- `0008_lesson_workspace.sql` has not been run against the live project (no DB
  connection from this environment). Until it is applied, `used_ai_hint` and
  `mark_ai_hint` are missing and quiz responses have no explanations.
- No signed-in pass: Run snippet, video facade, quiz explanations, submit route,
  hint marking, XP bonus, badges and peer-code unlock were not clicked in a
  real browser session.
- Gemini calls were not exercised (no key in this environment).
