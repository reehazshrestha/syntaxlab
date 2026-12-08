# Pyodide execution engine + runner UI

Date: 2026-12-07 · Agent: Buffy · Task: `2026-12-07-pyodide-engine`

## Request

Per the prompt: a dedicated Web Worker running Pyodide with a 5 s timeout that
kills and restarts the worker, a client wrapper exposing `runPython(code)` and
`gradePython(code, testCode)`, and an editor with Run Code / Submit Solution and
a formatted terminal panel.

## What already existed

`public/pyodide-worker.js` (multi-CDN boot, 45 s boot guard, retry) and
`src/hooks/use-python-runner.ts` (5 s terminate-on-timeout, structured
args/expected tests) were built in an earlier pass, plus a dependency-free
Python editor with line numbers, highlighting and auto-pairs, and a lab panel
that ran tests and saved on success.

## Changes

- **`src/lib/pyodide.ts`** — `PythonClient`, the single owner of the worker:
  - `runPython(code) -> { stdout, stderr }`
  - `gradePython(code, testCode) -> { passed, stdout, error }`
  - `runTests(code, tests, functionName)` for the lesson's structured checks
  - `boot()`, `retry()`, `dispose()`, status callback
  - 5 s guard once Pyodide is ready, 45 s during the initial download; on
    timeout it terminates the worker, rejects pending calls and leaves the next
    call to create a fresh worker.
  - `src/hooks/use-python-runner.ts` is now a thin React binding over it and
    exposes `runPython` and `gradePython` alongside `run`.
- **Worker** (`public/pyodide-worker.js`) — new `grade` message. It executes the
  student's code and the assert tests in one shared namespace under a single
  `redirect_stdout`, so `assert` failures surface as a traceback and
  `passed: false`. Also fixes the `run` handler's destructuring to include
  `testCode`.
- **Lab UI** (`src/components/code-lab.tsx`) — split the single action into
  **Run code** (stdout/stderr only, no save) and **Submit solution** (runs the
  lesson tests, saves via `submit_solution` on success). `⌘/Ctrl+Enter` runs,
  `⌘/Ctrl+Shift+Enter` submits. The terminal panel labels `stdout` / `stderr`,
  prints output verbatim, and keeps the per-case pass/fail list for submissions.

## Editor decision

The prompt names CodeMirror or Monaco. The project already ships a
dependency-free Python editor (`src/components/code-editor.tsx`) with line
numbers, syntax highlighting, auto-closing brackets and smart indent, styled to
the glass theme. Swapping in Monaco would add a multi-megabyte dependency and a
theme mismatch for no functional gain, so the existing editor is kept and used
by both buttons.

## Verification

- `npx tsc --noEmit` — passed.
- `npm run build` — passed.
- Headless Chrome (CDP) against `next start` with the real worker and Pyodide
  0.26.4 from the CDN:
  - `gradePython` pass case → `{"passed":true,"stdout":"hi\n","error":null}`
  - `gradePython` failing assert → `{"passed":false,...}` last line
    `AssertionError`
  - `runPython` with prints → stdout `hello\n42\n`
  - `runPython` with `1 / 0` → `stderr` ends `ZeroDivisionError: division by zero`
- Not verified: the 5 s infinite-loop kill and the Run/Submit buttons through
  the signed-in lesson UI (no session); the guard lives in the same
  `PythonClient` exercised above but was not triggered by a looping program.
