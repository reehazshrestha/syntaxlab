# Task: Guided UX, feedback alerts, editor tooling, sequential gating

- **ID:** 2026-12-07-ux-gating-feedback
- **Status:** code done · visual pass pending
- **Owner:** Buffy
- **Started:** 2026-12-07
- **Finished:** 2026-12-07

## Objective

Make the lesson loop readable for a first-time learner and impossible to skip:

1. Calmer spacing and clearer hierarchy on the quiz, dashboard and lesson workspace.
2. A real coding editor: line numbers, Python syntax highlighting, auto-closing brackets,
   auto-indent and a run shortcut.
3. Success / warning / failure alerts that fade away, plus quiet UI sounds.
4. Sequential unlocking: a lesson only opens after the previous lesson is solved, and the next
   lesson link stays locked until the current task passes.

## Course gating rules

- Lesson N is open only when every published lesson before it in the same track is `solved`.
- `/learn/[slug]` checks this on the server. A locked lesson renders a lock screen with the exact
  blocking lesson and a link straight to it (no 404, no hidden content, no bypass by URL).
- The dashboard renders locked lessons as non-clickable rows and marks the blocking lesson as `next`.
- Inside a lesson: notes/video are always readable, the coding task requires a quiz pass (enforced
  by `submit_quiz` + `submit_solution` in SQL as before), classmates' code requires `solved`, and
  the "next lesson" button stays disabled until this lesson is solved.
- No schema change: gating is derived from `lesson_progress.solved`.

## What changed

### Feedback layer

- `src/lib/sound.ts` — tiny Web Audio chimes (`success`, `error`, `warning`, `info`), no assets or
  dependencies. Preference stored at `syntaxlab.sound`, default on, mute toggle in the nav.
- `src/lib/feedback.tsx` — `FeedbackProvider` + `useFeedback()` toast API. Toasts stack bottom-right,
  tone-coloured (lime / rust / amber / iris), auto-dismiss after 4–6.5s with a progress bar and a
  240ms fade-out, dismissible, `aria-live="polite"`.
- `src/app/layout.tsx` wraps the app in the provider. `src/components/sound-toggle.tsx` is rendered
  in the nav (hidden below `sm` to keep the mobile bar intact).
- `src/components/quiz-gate.tsx` reports pass (`success`) and fail (`warning`) through both toasts
  and a persistent inline result banner with `aria-live`.
- `src/components/code-lab.tsx` reports Python errors, partial test runs, full passes and save
  failures separately; the inline test panel carries the same status card, and a persistent XP
  banner appears on solve.

### Code editor

- `src/components/code-editor.tsx` renders a transparent `<textarea>` over a highlighted `<pre>`,
  with a scroll-synced line-number gutter. No highlighter dependency.
- Python tokenizer colours comments, strings (including `f`/`r` prefixes), keywords, builtins,
  numbers and call names.
- Editing: auto-close `() [] {} '' ""`, wrap a selection, skip over an existing closer, delete a
  matched pair with one backspace, smart Enter (extra indent after `:` and inside empty brackets),
  Tab / Shift+Tab block indent, and `⌘/Ctrl + Enter` to run tests.
- `src/hooks/use-python-runner.ts` now recycles the worker after a load error or crash, so the next
  run boots a clean runtime instead of queueing work to a dead one.

### Layout and hierarchy

- Quiz: header states the pass mark and step; each question is its own paced card with generous
  padding and a 44px minimum option height; footer explains why submit is disabled.
- Lesson workspace: numbered step tabs (`Read · Watch · Lab · Compare`) stay on one scrollable row;
  each section has a "Step n" label; the sidebar is one "Your path" checklist plus reward/quiz-best
  (the tutor card appears only with the lab); next-lesson control reflects the lock.
- Dashboard: "How it works" replaces the loud lime loop card; locked rows are inert; badges moved to
  the sidebar; the roadmap states the unlocking rule and has a single primary CTA.

## Follow-up pass — quiz lock, lab spacing, runtime recovery

### Quiz becomes read-once

- Once a quiz is passed, `LessonWorkspace` no longer renders `QuizGate` at all: no question list, no
  answer controls, no "re-open quiz" disclosure in the lab. The quiz data is only mounted while the
  gate is still closed. On reload the DB flag (`lesson_progress.quiz_passed`) keeps it hidden.
- A failed attempt is still retryable — that is required to reach the 4/5 pass mark — but a passing
  submission is final in the UI. No schema change.

### Lab spacing

- Challenge header, prompt, editor chrome, output header/body and run footer moved to consistent
  16–24px padding (`px-5 py-5`, output `px-4 py-4`), with the output label now reading
  `run failed` instead of the misleading `0/0 passed` when execution threw.

### Runtime failure fix

- `public/pyodide-worker.js` now tries three hosts in order — jsDelivr (versioned path), unpkg,
  jsDelivr npm — and reports the accumulated failure only after all three fail. This targets the
  "Python runtime failed to load" report, which is a blocked/blocked-ish CDN rather than a code bug.
- `use-python-runner.ts` exposes `retry()` and `runtimeError`, retires the worker on load-error and
  crash, and uses a 45s boot guard for the first run instead of the 5s execution guard. The lab shows
  an explicit "Runtime offline" card with a **Retry runtime** button instead of a dead panel.

### Follow-up verification

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | passed |
| `npm run build` | passed |
| Headless Chrome (production server) worker boot | `READY` |
| Headless Chrome run of `def add(a, b)` against `[{args:[2,3], expected:5}]` | passed, `ok: true`, case 1 passed, `DONE` |
| Quiz lock / lab padding | not visually inspected in a browser session |

## Verification

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | passed |
| `npm run build` | passed (Next 15.5.29, 10 routes; `/learn/[slug]` 235 kB first load) |
| Highlighter regex on sample Python | tokenised `def`, `greet`, comment, `if`, string, `return`, `print`, `len`, `42` correctly |
| Browser visual pass (dashboard/lesson/quiz, both themes, 390px) | **not run** — requires a signed-in live session |
| Editor interactions / toast timing / sounds | implemented; not exercised in a browser this pass |

## Limits and follow-ups

- Locking is UI + server-render level. The `lessons` RLS policy still lets any signed-in student read
  lesson rows directly through the API; enforcing per-row progression in SQL would break the
  dashboard's roster of future lessons and is not worth the policy complexity for this cohort.
- Sounds default to on but only start after a user gesture (browser autoplay rules), which matches
  the alerts' trigger points. The mute choice persists per browser.
- `.code-highlight` scroll sync assumes the textarea and pre share identical font metrics; if the
  mono webfont is swapped, check alignment at 13px/24px again.
- Run a signed-in pass at 1440px and 390px in both themes after the first account exists.

## Files

- New: `src/lib/feedback.tsx`, `src/lib/sound.ts`, `src/components/code-editor.tsx`,
  `src/components/sound-toggle.tsx`.
- Changed: `src/components/quiz-gate.tsx`, `src/components/code-lab.tsx`,
  `src/components/lesson-workspace.tsx`, `src/components/dashboard.tsx`,
  `src/app/learn/[slug]/page.tsx`, `src/app/layout.tsx`, `src/components/site-nav.tsx`,
  `src/app/globals.css`, `src/hooks/use-python-runner.ts`.
