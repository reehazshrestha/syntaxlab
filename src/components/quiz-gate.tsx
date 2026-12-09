"use client";

import { useState } from "react";
import type { QuizQuestion } from "@/lib/types";
import { PythonCode } from "@/components/python-code";
import { useFeedback } from "@/lib/feedback";

type GradedQuestion = {
  selected: number | null;
  answer?: number;
  correct: boolean;
  explanation?: string;
};

type Result = {
  score: number;
  total: number;
  passed: boolean;
  results: GradedQuestion[];
};

export function QuizGate({
  lessonId,
  questions,
  bestScore,
  onPassed,
}: {
  lessonId: string;
  questions: QuizQuestion[];
  bestScore: number;
  onPassed: () => void;
}) {
  const feedback = useFeedback();
  const [order, setOrder] = useState(() => questions.map((_, i) => i));
  const [active, setActive] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(questions.map(() => null));
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const answered = answers.filter((a) => a !== null).length;
  const complete = answers.every((a) => a !== null);
  const passMark = Math.max(1, Math.ceil(questions.length * 0.8));
  const locked = Boolean(result);

  async function submit() {
    if (pending || locked) return;
    setPending(true);
    setError(null);
    try {
      const res = await fetch(`/api/lessons/${lessonId}/quiz-pass`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const payload = (await res.json().catch(() => null)) as
        | (Partial<Result> & { error?: string })
        | null;

      if (!res.ok || !payload || typeof payload.score !== "number") {
        const message = payload?.error ?? "Could not grade the quiz. Try again.";
        setError(message);
        feedback.error("Quiz could not be graded", message);
        return;
      }

      const graded: Result = {
        score: payload.score,
        total: payload.total ?? questions.length,
        passed: Boolean(payload.passed),
        results: payload.results ?? [],
      };
      setResult(graded);

      if (graded.passed) {
        feedback.success("Quiz passed", "Read the explanations, then continue to the lab.");
        // Keep explanations visible until the learner chooses to open the lab.
      } else {
        feedback.warning(
          "Not a pass yet",
          `${graded.score}/${graded.total} correct — you need ${passMark} to open the lab.`,
        );
      }
    } catch {
      setError("Could not submit the quiz. Check your connection and try again.");
      feedback.error("Quiz could not be submitted", "Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  function retry() {
    setOrder((previous) => {
      const shuffled = [...previous];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      // Every retry changes the order, even if the shuffle drew the same one.
      if (shuffled.length > 1 && shuffled.every((value, i) => value === previous[i])) {
        shuffled.push(shuffled.shift()!);
      }
      return shuffled;
    });
    setResult(null);
    setActive(0);
    setAnswers(questions.map(() => null));
    setError(null);
  }

  return (
    <div data-spotlight className="panel raised overflow-hidden">
      <div className="relative overflow-hidden bg-acid px-5 py-5 text-void sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-10 size-36 rounded-full bg-white/30 blur-2xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-void/60">
              Step 2 · knowledge check
            </p>
            <h2 className="mt-1 font-mono text-sm uppercase tracking-[0.12em] text-void">
              Pass {passMark} of {questions.length} to unlock the lab
            </h2>
          </div>
          <span className="rounded-full border border-void/25 bg-void/10 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-void/75">
            best {bestScore}/{questions.length}
          </span>
        </div>
      </div>

      <div className="space-y-3 bg-ink/[0.015] p-3 sm:p-4">
        {order.map((qi, position) => {
          const question = questions[qi];
          const chosen = answers[qi];
          const graded = result?.results[qi];
          const settle = graded ? (graded.correct ? "correct" : "incorrect") : null;

          return (
            <fieldset
              key={qi}
              hidden={!result && active !== position}
              className={`panel rounded-2xl px-4 py-5 transition-colors sm:px-5 ${
                settle === "correct"
                  ? "border-lime/40"
                  : settle === "incorrect"
                    ? "border-rust/40"
                    : ""
              }`}
            >
              <legend className="sr-only">
                Question {position + 1} of {questions.length}
              </legend>
              <div className="mb-1 flex items-center justify-between gap-2">
                <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">
                  Question {position + 1} of {questions.length}
                </p>
                {settle && (
                  <span
                    className={`font-mono text-[9px] uppercase tracking-[0.14em] ${
                      settle === "correct" ? "text-lime" : "text-rust"
                    }`}
                  >
                    {settle === "correct" ? "✓ correct" : "✕ incorrect"}
                  </span>
                )}
              </div>
              <div className="mb-4 space-y-3 text-[0.95rem] font-medium leading-relaxed text-ink">
                <p className="whitespace-pre-wrap">{question.question.split(/\n\n/)[0]}</p>
                {question.question.includes("\n\n") && <PythonCode code={question.question.split(/\n\n/).slice(1).join("\n\n").replace(/^```python\n|\n```$/g, "")} />}
              </div>
              <div className="grid gap-2">
                {question.options.map((option, oi) => {
                  const selected = chosen === oi;
                  const isAnswer = graded?.answer === oi;
                  const chosenCorrect = selected && graded?.correct === true;
                  const chosenIncorrect = selected && graded?.correct === false;
                  return (
                    <label
                      key={oi}
                      className={`group flex min-h-11 items-center gap-3 rounded-xl border px-3.5 py-2.5 text-[12px] transition-all duration-200 ${
                        graded
                          ? isAnswer
                            ? "border-lime/60 bg-lime/[0.1] text-ink"
                            : chosenIncorrect
                              ? "border-rust/70 bg-rust/[0.24] text-ink"
                              : chosenCorrect
                                ? "border-lime/60 bg-lime/[0.1] text-ink"
                                : "border-line bg-ink/[0.02] text-muted"
                          : selected
                            ? "cursor-pointer border-lime/60 bg-lime/[0.1] text-ink shadow-[inset_0_1px_0_rgba(255,255,255,.12),0_0_30px_-18px_rgba(200,255,62,.9)]"
                            : "cursor-pointer border-line bg-ink/[0.03] text-ink/75 hover:border-ink/30 hover:bg-ink/[0.06]"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${qi}`}
                        className="size-4 shrink-0 accent-lime"
                        style={chosenIncorrect ? { accentColor: "var(--color-rust)" } : undefined}
                        checked={selected}
                        aria-invalid={chosenIncorrect || undefined}
                        disabled={locked || pending}
                        onChange={() =>
                          setAnswers((current) => current.map((v, i) => (i === qi ? oi : v)))
                        }
                      />
                      <span
                        className={`grid size-6 shrink-0 place-items-center rounded-md border font-mono text-[10px] transition-colors ${
                          isAnswer || chosenCorrect
                            ? "border-lime/60 bg-acid text-void"
                            : chosenIncorrect
                              ? "border-rust/70 bg-rust/[0.24] text-rust"
                              : selected
                              ? "border-lime/60 text-lime"
                              : "border-line text-muted group-hover:border-ink/30"
                        }`}
                      >
                        {String.fromCharCode(65 + oi)}
                      </span>
                      <span className="whitespace-pre-wrap font-mono leading-relaxed">{option}</span>
                    </label>
                  );
                })}
              </div>

              {graded && graded.explanation && (
                <div
                  className={`rise mt-3 rounded-xl border-l-2 bg-ink/[0.03] px-3 py-2 text-[12px] leading-relaxed ${
                    graded.correct ? "border-lime text-ink/70" : "border-rust text-ink/70"
                  }`}
                >
                  {!graded.correct && graded.answer !== undefined && (
                    <p className="mb-1 font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                      Answer: {String.fromCharCode(65 + graded.answer)}
                    </p>
                  )}
                  {graded.explanation}
                </div>
              )}
            </fieldset>
          );
        })}
      </div>

      {!result && <nav aria-label="Quiz questions" className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-4">
        <button type="button" className="btn btn-ghost" disabled={active === 0 || pending} onClick={() => setActive(n => n - 1)}>← Previous question</button>
        <span className="text-xs text-muted">Question {active + 1} of {questions.length}</span>
        <button type="button" className="btn btn-ghost" disabled={active >= questions.length - 1 || answers[order[active]] === null || pending} onClick={() => setActive(n => n + 1)}>Next question →</button>
      </nav>}
      <div className="border-t border-line px-4 py-4 sm:px-5" aria-live="polite">
        {result ? (
          <div
            data-result={result.passed ? "passed" : "failed"}
            className={`quiz-result flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-3 ${
              result.passed ? "border-lime/45 bg-lime/[0.07]" : "border-rust/60"
            }`}
          >
            <div>
              <p
                className={`quiz-result-title font-mono text-[11px] uppercase tracking-[0.12em] ${
                  result.passed ? "text-lime" : "text-rust"
                }`}
              >
                {result.passed ? "Quiz complete" : "Keep practicing"}
              </p>
              <p className="mt-1 text-sm text-ink/75">
                {result.passed
                  ? `${result.score}/${result.total} correct — review the explanations, then continue to the lab.`
                  : `${result.score}/${result.total} correct. Review the lesson, then retry with shuffled questions. Answers are shown after you pass.`}
              </p>
            </div>
            {result.passed && <button type="button" className="btn btn-lime" onClick={onPassed}>Continue to Lab →</button>}
            {!result.passed && (
              <button type="button" className="btn btn-danger" onClick={retry}>
                Try again
              </button>
            )}
          </div>
        ) : (
          <>
            {error && (
              <p
                role="alert"
                className="mb-3 rounded-xl border border-rust/40 bg-rust/[0.08] px-3 py-2 font-mono text-[11px] text-rust"
              >
                {error}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-3">
                  <span className="ledger whitespace-nowrap text-muted">
                    {answered}/{questions.length} answered
                  </span>
                  <div className="h-1 w-full max-w-36 overflow-hidden rounded-full bg-ink/10">
                    <div
                      className="h-full rounded-full bg-lime transition-[width] duration-300"
                      style={{ width: `${(answered / Math.max(questions.length, 1)) * 100}%` }}
                    />
                  </div>
                </div>
                <p className="mt-1.5 text-[11px] text-muted">
                  {complete ? "Ready to check your answers." : `Answer all ${questions.length} questions to submit.`}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ink"
                disabled={!complete || pending}
                onClick={() => void submit()}
              >
                {pending ? "Grading…" : "Submit answers"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
