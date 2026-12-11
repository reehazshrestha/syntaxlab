"use client";

import { useState } from "react";
import type { Challenge } from "@/lib/types";
import type { PythonRunResult, RunResult, RuntimeStatus } from "@/lib/pyodide";
import { CodeEditor } from "@/components/code-editor";
import { useFeedback } from "@/lib/feedback";

type Alert = { tone: "success" | "error" | "warning"; title: string; detail: string };

const ALERT_STYLES: Record<Alert["tone"], string> = {
  success: "border-lime/45 bg-lime/[0.09] text-lime",
  warning: "border-amber/45 bg-amber/[0.09] text-amber",
  error: "border-rust/45 bg-rust/[0.09] text-rust",
};

export function CodeLab({
  lessonId,
  challenge,
  xpReward,
  xpBonus,
  usedAiHint,
  code,
  setCode,
  initiallySolved,
  run,
  runPython,
  status,
  retry,
  onSolved,
  onRunError,
}: {
  lessonId: string;
  challenge: Challenge;
  xpReward: number;
  xpBonus: number;
  usedAiHint: boolean;
  code: string;
  setCode: (value: string) => void;
  initiallySolved: boolean;
  run: (code: string, tests: Challenge["tests"], fn: string) => Promise<RunResult>;
  runPython: (code: string) => Promise<PythonRunResult>;
  status: RuntimeStatus;
  retry: () => void;
  onSolved: (xp: number) => void;
  onRunError: (error: string | null) => void;
}) {
  const feedback = useFeedback();
  const [result, setResult] = useState<RunResult | null>(null);
  const [runOutput, setRunOutput] = useState<PythonRunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [solved, setSolved] = useState(initiallySolved);
  const [xp, setXp] = useState<number | null>(null);
  const [alert, setAlert] = useState<Alert | null>(null);

  const passedCount = result?.tests.filter((t) => t.passed).length ?? 0;
  const allPassed = Boolean(result && result.ok && result.tests.length > 0 && passedCount === result.tests.length);
  const outputLabel = runOutput
    ? runOutput.stderr
      ? "Python needs a change"
      : "Your output"
    : result
      ? result.error
        ? "run failed"
        : `${passedCount}/${result.tests.length} passed`
      : "test output";

  const busy = running || saving || status === "loading";
  const maxXp = xpReward + xpBonus;

  async function runCode() {
    if (running || saving) return;
    setRunning(true);
    setAlert(null);
    setResult(null);
    setRunOutput(null);

    try {
      const output = await runPython(code);
      setRunOutput(output);

      if (output.stderr) {
        const firstLine = output.stderr.trim().split("\n").slice(-1)[0];
        onRunError(output.stderr);
        setAlert({ tone: "error", title: "Python error", detail: firstLine });
        feedback.error("Python error", firstLine);
        return;
      }

      onRunError(null);
      if (!output.stdout.trim()) {
        feedback.info("No output", "Use print() to see a value.");
      }
    } catch {
      setAlert({
        tone: "error",
        title: "Runner unavailable",
        detail: "The Python runtime did not respond. Reload and try again.",
      });
      feedback.error("Runner unavailable", "Reload the page and run again.");
    } finally {
      setRunning(false);
    }
  }

  async function submitSolution() {
    if (running || saving) return;
    setRunning(true);
    setAlert(null);
    setResult(null);
    setRunOutput(null);

    let output: RunResult;
    try {
      output = await run(code, challenge.tests, challenge.function_name);
    } catch {
      setRunning(false);
      setAlert({ tone: "error", title: "Runner unavailable", detail: "The Python runtime did not respond. Reload and try again." });
      feedback.error("Runner unavailable", "Reload the page and run again.");
      return;
    }

    setResult(output);
    setRunning(false);

    if (output.error) {
      onRunError(output.error);
      setAlert({ tone: "error", title: "Python error", detail: output.error.split("\n")[0] });
      feedback.error("Python error", "Read the error in the test output, then try again.");
      return;
    }

    if (output.tests.length === 0) {
      setAlert({ tone: "warning", title: "No tests ran", detail: "This challenge has no test cases yet." });
      feedback.warning("No tests ran", "This challenge has no test cases yet.");
      return;
    }

    const freshPassedCount = output.tests.filter(test => test.passed).length;
    if (!output.ok || freshPassedCount < output.tests.length) {
      const failed = output.tests.length - freshPassedCount;
      const firstFailure = output.tests.find((test) => !test.passed);
      onRunError(
        firstFailure?.error ??
          (firstFailure
            ? `expected ${JSON.stringify(firstFailure.expected)} · got ${JSON.stringify(firstFailure.got)}`
            : null),
      );
      setAlert({
        tone: "warning",
        title: `${freshPassedCount} of ${output.tests.length} tests passed`,
        detail: `Fix the ${failed === 1 ? "failing case" : "failing cases"} below and run again.`,
      });
      feedback.warning("Not quite yet", `${failed} ${failed === 1 ? "test needs" : "tests need"} attention.`);
      return;
    }

    onRunError(null);
    setAlert({
      tone: "success",
      title: "All tests passed",
      detail: "Your code passed the local tests. Gemini is checking the exercise instructions now. This usually takes a few seconds.",
    });

    setSaving(true);
    try {
      const res = await fetch(`/api/lessons/${lessonId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const payload = (await res.json().catch(() => null)) as
        | { solved?: boolean; xp_awarded?: number; error?: string; reviewRejected?: boolean; feedback?: string }
        | null;

      if (!res.ok || !payload) {
        const detail = payload?.error ?? "The server could not save your solution.";
        setAlert({ tone: "error", title: payload?.reviewRejected ? "Check the exercise instructions" : "Could not complete review", detail });
        feedback.error(payload?.reviewRejected ? "Changes needed" : "Could not save your solution", detail);
        return;
      }

      setSolved(true);
      const awarded = payload.xp_awarded ?? 0;

      if (awarded > 0) {
        setXp(awarded);
        setAlert({
          tone: "success",
          title: "Lesson solved",
          detail: `${payload.feedback ?? "Your solution meets the exercise instructions."} +${awarded} XP saved. The next lesson is unlocked.`,
        });
        feedback.success("Lesson solved", `+${awarded} XP · next lesson unlocked`);
        onSolved(awarded);
      } else {
        setAlert({
          tone: "success",
          title: "Solution updated",
          detail: payload.feedback ?? "You already earned XP for this lesson. Your new code is saved.",
        });
        feedback.success("Solution updated", "Your saved code is now up to date.");
      }
    } catch {
      setAlert({
        tone: "error",
        title: "Tests passed, save failed",
        detail: "Your browser could not reach the server. Check your connection and run again.",
      });
      feedback.error("Could not save your solution", "Your browser could not reach the server.");
    } finally { setSaving(false); }
  }

  return (
    <div
      className="space-y-4"
      onKeyDown={(event) => {
        if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
          event.preventDefault();
          if (event.shiftKey) void submitSolution();
          else void runCode();
        }
      }}
    >
      <div data-spotlight className="panel raised">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-ink/[0.03] px-5 py-4">
          <span className="flex items-center gap-2.5">
            <img src="/icons/python.svg" alt="" width={16} height={16} className="size-4" />
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink">
              {challenge.function_name ? `${challenge.function_name}()` : "Your program"}
            </span>
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.12em] text-muted sm:inline">
              coding task
            </span>
          </span>
          <span className="flex items-center gap-2">
            <span className="chip chip-quiet">
              {usedAiHint ? `${xpReward} xp · Gemini used` : `${maxXp} xp · no Gemini hint`}
            </span>
            {solved && <span className="chip chip-lime">solved</span>}
          </span>
        </div>

        <div className="border-b border-line px-5 py-5 sm:px-6">
          <p className="text-[0.95rem] leading-relaxed text-ink/85">{challenge.prompt}</p>
          <p className="mt-3 text-sm leading-6 text-muted">1. Complete the starter code. 2. Run code and read the output. 3. Submit solution to check and save your answer.</p>
          <div className="mt-4 grid gap-3">
            {challenge.examples.map((example, i) => (
              <div key={i} className="min-w-0 rounded-xl border border-line bg-ink/[0.03] p-4">
                <p className="mb-2 text-xs text-muted">{challenge.function_name ? `${challenge.function_name}(${example.args.map(a => JSON.stringify(a)).join(", ")}) returns` : "Your output should look like this"}</p>
                <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-sm text-lime">{typeof example.expected === "string" ? example.expected : JSON.stringify(example.expected)}</pre>
              </div>
            ))}
          </div>
        </div>

        <div className="grid 2xl:grid-cols-[1.35fr_1fr]">
          <div className="min-w-0 border-b border-line 2xl:border-b-0 2xl:border-r">
            <div className="flex items-center justify-between border-b border-line bg-ink/[0.03] px-4 py-2.5">
              <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                <span className="size-1.5 rounded-full bg-lime/70" aria-hidden="true" />
                solution.py
              </span>
              <button
                type="button"
                className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted transition-colors hover:text-lime"
                onClick={() => {
                  if (!busy) setCode(challenge.starter_code);
                  feedback.info("Starter code restored", "Your previous edits were replaced.");
                }}
              >
                reset
              </button>
            </div>

            <CodeEditor value={code} onChange={value => { if (!busy) setCode(value); }} minHeightClass="min-h-[19rem]" />

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-4 py-2.5 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
              <span>tab indents</span>
              <span>brackets auto-close</span>
              <span>
                <kbd className="rounded border border-line px-1 py-0.5">⌘/Ctrl</kbd> +{" "}
                <kbd className="rounded border border-line px-1 py-0.5">↵</kbd> runs · add{" "}
                <kbd className="rounded border border-line px-1 py-0.5">⇧</kbd> submits
              </span>
            </div>
          </div>

          <div className="flex min-h-80 min-w-0 flex-col bg-ink/[0.02]">
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                {outputLabel}
              </span>
              <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                <span
                  className={`size-1.5 rounded-full ${
                    status === "ready"
                      ? "bg-lime shadow-[0_0_8px_var(--color-lime)]"
                      : status === "loading"
                        ? "bg-cyan shadow-[0_0_8px_var(--color-cyan)]"
                        : "bg-rust shadow-[0_0_8px_var(--color-rust)]"
                  }`}
                  aria-hidden="true"
                />
                {status === "loading" ? "Preparing Python" : status === "error" ? "Python unavailable" : "Python ready"}
              </span>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 font-mono text-[11px]" aria-live="polite">
              {alert && (
                <div className={`rise rounded-xl border px-3 py-2.5 ${ALERT_STYLES[alert.tone]}`} role="status">
                  <p className="text-[10px] uppercase tracking-[0.12em]">{alert.title}</p>
                  <p className="mt-1 leading-relaxed text-ink/70">{alert.detail}</p>
                </div>
              )}

              {status === "error" && !result && !alert && (
                <div className="rounded-xl border border-rust/40 bg-rust/[0.07] px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-[0.12em] text-rust">Runtime offline</p>
                  <p className="mt-1 leading-relaxed text-ink/70">
                    The Python download did not finish. Allow cdn.jsdelivr.net or unpkg.com, then press
                    retry.
                  </p>
                </div>
              )}

              {!result && !runOutput && !alert && status !== "error" && (
                <p className="leading-relaxed text-muted">
                  Click Run code to see what your program does. When you are ready, Submit solution checks your answer and saves your progress.
                </p>
              )}

              {runOutput &&
                (runOutput.stderr ? (
                  <pre className="whitespace-pre-wrap text-rust">{runOutput.stderr}</pre>
                ) : runOutput.stdout.trim() ? (
                  <pre className="whitespace-pre-wrap text-ink/75">{runOutput.stdout}</pre>
                ) : (
                  <p className="leading-relaxed text-muted">
                    Ran with no output. Use <span className="text-ink/80">print()</span> to see a
                    value.
                  </p>
                ))}

              {result?.error && <pre className="whitespace-pre-wrap text-rust">{result.error}</pre>}

              {result?.tests.map((test, i) => (
                <div
                  key={i}
                  className={`rise rounded-lg border-l-2 bg-ink/[0.03] py-2 pl-2.5 pr-2 ${test.passed ? "border-lime" : "border-rust"}`}
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <span className={test.passed ? "text-lime" : "text-rust"}>
                    {test.passed ? "✓ pass" : "✕ fail"} · case {i + 1}
                  </span>
                  {!test.passed && (
                    <div className="mt-2 space-y-2 leading-relaxed text-muted">
                      {test.error ? <p className="whitespace-pre-wrap">{test.error.trim().split("\n").slice(-1)[0]}</p> : <>
                        <p>Expected {challenge.function_name ? "value" : "output"}:</p>
                        <pre className="whitespace-pre-wrap text-ink">{typeof test.expected === "string" ? test.expected : JSON.stringify(test.expected)}</pre>
                        <p>Your {challenge.function_name ? "value" : "output"}:</p>
                        <pre className="whitespace-pre-wrap text-ink">{test.got === "" ? "(No output yet)" : typeof test.got === "string" ? test.got : JSON.stringify(test.got)}</pre>
                        {!challenge.function_name && <p>Check the spelling, capital letters, spaces and line breaks in your print instructions.</p>}
                      </>}
                    </div>
                  )}
                </div>
              ))}

              {result?.stdout?.trim() && (
                <pre className="mt-2 whitespace-pre-wrap text-muted">{result.stdout}</pre>
              )}
            </div>

            <div className="border-t border-line p-4">
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  className="btn flex-1"
                  onClick={() => void runCode()}
                  disabled={busy}
                >
                  {running ? "Running…" : status === "loading" ? "Preparing Python…" : "Run code"}
                </button>
                <button
                  type="button"
                  className="btn btn-lime flex-1"
                  onClick={() => void submitSolution()}
                  disabled={busy}
                >
                  {running ? "Running…" : saving ? "Gemini reviewing…" : allPassed ? "Submit again" : "Submit solution"}
                </button>
              </div>
              {status === "error" && (
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setAlert(null);
                    retry();
                    feedback.info("Restarting Python", "Downloading the runtime again.");
                  }}
                  className="mt-2 w-full font-mono text-[10px] uppercase tracking-[0.12em] text-rust transition-colors hover:text-ink"
                >
                  Reload Python
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {xp !== null && (
        <div className="rise flex flex-wrap items-center gap-3 rounded-2xl border border-lime/60 bg-acid px-4 py-3 font-mono text-[11px] uppercase tracking-[0.12em] text-void">
          <span className="text-base leading-none">★</span>
          <span className="min-w-0 flex-1">
            +{xp} xp saved. The next lesson is unlocked.
          </span>
          <a href="#lesson-next" className="rounded-full border border-void/25 px-3 py-1 normal-case tracking-normal">
            Continue →
          </a>
        </div>
      )}
    </div>
  );
}
