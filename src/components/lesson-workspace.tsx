"use client";

import dynamic from "next/dynamic";
import { RouteWarmup } from "@/components/route-warmup";
import { scheduleBackgroundWork } from "@/lib/background-work";
import Link from "@/components/navigation-link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ClassmateSolution, Lesson, LessonProgress, QuizQuestion } from "@/lib/types";
import { createClient } from "@/lib/supabase/client";
import { usePythonRunner } from "@/hooks/use-python-runner";
import { MarkdownDoc } from "@/components/markdown-doc";
import { PythonCode } from "@/components/python-code";
import { UserAvatar } from "@/components/user-avatar";
const loadQuizGate = () => import("@/components/quiz-gate").then(module => module.QuizGate);
const QuizGate = dynamic(loadQuizGate, { loading: () => <SectionLoading /> });
const loadCodeLab = () => import("@/components/code-lab").then(module => module.CodeLab);
const CodeLab = dynamic(loadCodeLab, { loading: () => <SectionLoading /> });
const loadAiTutor = () => import("@/components/ai-tutor").then(module => module.AiTutor);
const AiTutor = dynamic(loadAiTutor, { loading: () => <SectionLoading /> });
const loadVideoFacade = () => import("@/components/video-facade").then(module => module.VideoFacade);
const VideoFacade = dynamic(loadVideoFacade, { loading: () => <SectionLoading /> });

function SectionLoading() {
  return <div role="status" className="feedback-glass flex items-center gap-2 p-5 text-sm"><span className="busy-spinner" aria-hidden="true" />Opening section…</div>;
}

type Tab = "notes" | "video" | "quiz" | "lab" | "solutions";

function youtubeId(url: string | null) {
  if (!url) return null;
  const match = url.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/);
  return match?.[1] ?? null;
}

function LockIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M7 10V7a5 5 0 0 1 10 0v3M6 10h12v10H6z" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m5 13 4 4L19 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LessonWorkspace({
  lesson,
  quiz,
  progress,
  initialSolutions,
  prevSlug,
  nextSlug,
  nextTitle,
  isLastLesson,
}: {
  lesson: Lesson;
  quiz: QuizQuestion[];
  progress: LessonProgress | null;
  initialSolutions: ClassmateSolution[];
  prevSlug: string | null;
  nextSlug: string | null;
  nextTitle: string | null;
  isLastLesson: boolean;
}) {
  const router = useRouter();
  const { run, runPython, status, retry } = usePythonRunner();
  const [quizPassed, setQuizPassed] = useState(Boolean(progress?.quiz_passed));
  const [solved, setSolved] = useState(Boolean(progress?.solved));
  const [tab, setTab] = useState<Tab>(progress?.quiz_passed ? "lab" : "notes");
  const [visited, setVisited] = useState<Set<Tab>>(() => new Set([progress?.quiz_passed ? "lab" : "notes"]));
  function openTab(target: Tab) {
    setVisited(current => current.has(target) ? current : new Set([...current, target]));
    setTab(target);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  useEffect(() => {
    function showSection(event: Event) {
      const target = (event as CustomEvent<{ tab: Tab }>).detail?.tab;
      if (target === "notes" || target === "video" || target === "quiz" || target === "lab") {
        setVisited(current => current.has(target) ? current : new Set([...current, target]));
        setTab(target);
      }
    }
    window.addEventListener("syntaxlab:tour-section", showSection);
    return () => window.removeEventListener("syntaxlab:tour-section", showSection);
  }, []);
  const [code, setCode] = useState(progress?.code || lesson.challenge.starter_code);
  const [solutions, setSolutions] = useState<ClassmateSolution[]>(initialSolutions);
  const [solutionsLoaded, setSolutionsLoaded] = useState(
    initialSolutions.length > 0,
  );
  const [solutionError, setSolutionError] = useState<string | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [usedAiHint, setUsedAiHint] = useState(Boolean(progress?.used_ai_hint));

  useEffect(() => {
    // Warm only the next relevant section; imports never mount UI or call APIs.
    return scheduleBackgroundWork(() => {
      void (quizPassed ? loadAiTutor() : loadQuizGate()).catch(() => {});
    }, 2500);
  }, [quizPassed]);

  const sectionWarmup = useRef<(() => void) | null>(null);
  function stopSectionWarmup() { sectionWarmup.current?.(); sectionWarmup.current = null; }
  useEffect(() => () => sectionWarmup.current?.(), []);
  function warmSection(target: Tab) {
    stopSectionWarmup();
    const load = target === "video" ? loadVideoFacade : target === "lab" ? quizPassed ? loadCodeLab : loadQuizGate : null;
    if (load) sectionWarmup.current = scheduleBackgroundWork(() => { void load().catch(() => {}); }, 150);
  }

  const videoId = youtubeId(lesson.video_url);
  const displayedXpReward = solved
    ? progress?.xp_awarded ?? lesson.xp_reward + (usedAiHint ? 0 : 50)
    : lesson.xp_reward + (usedAiHint ? 0 : 50);

  useEffect(() => {
    if (tab !== "solutions" || !solved || solutionsLoaded) return;
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await createClient().rpc("get_classmate_solutions", {
          p_lesson_id: lesson.id,
        });
        if (cancelled) return;
        if (error) {
          setSolutionError(error.message);
          return;
        }
        setSolutions((data ?? []) as ClassmateSolution[]);
        setSolutionsLoaded(true);
      } catch {
        if (!cancelled) setSolutionError("Could not load classmates' solutions.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tab, solved, solutionsLoaded, lesson.id]);

  const statusLabel = solved ? "solved" : quizPassed ? "in lab" : "reading";

  const tabs: { id: Tab; label: string; locked: boolean; hint: string }[] = [
    { id: "notes", label: "Learn", locked: false, hint: "lesson notes" },
    { id: "video", label: "Video", locked: false, hint: "short video" },
    { id: "quiz", label: "Quiz", locked: false, hint: "check your understanding" },
    { id: "lab", label: "Lab", locked: !quizPassed, hint: quizPassed ? "practice writing code" : "pass the quiz to unlock" },
    { id: "solutions", label: "Compare", locked: !solved, hint: "solve to unlock" },
  ];

  const activeIndex = tabs.findIndex((item) => item.id === tab);
  const nextTab = tabs.slice(activeIndex + 1).find((item) => !item.locked) ?? null;

  return (
    <div>
      <RouteWarmup hrefs={[solved && nextSlug ? `/learn/${nextSlug}` : null, "/"]} />
      <div className="lesson-section-bar sticky top-[5.5rem] z-30 py-2">
        <div className="shell">
          <div data-spotlight className="glass-nav flex items-center justify-between gap-2 px-2 py-2">
            <div className="lesson-tabs flex min-w-0 flex-1 gap-1 overflow-x-auto" role="tablist" aria-label="Lesson sections">
              {tabs.map((item, i) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-tour={`tab-${item.id}`}
                    role="tab"
                    aria-selected={active}
                    disabled={item.locked}
                    title={item.locked ? `Locked — ${item.hint}` : item.hint}
                    onMouseEnter={() => { if (!item.locked) warmSection(item.id); }}
                    onMouseLeave={stopSectionWarmup}
                    onFocus={() => { if (!item.locked) warmSection(item.id); }}
                    onBlur={stopSectionWarmup}
                    onClick={() => { stopSectionWarmup(); openTab(item.id); }}
                    className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors duration-100 ${
                      active
                        ? "border-lime/70 bg-acid text-void shadow-[0_8px_26px_-12px_rgba(200,255,62,.9)]"
                        : item.locked
                          ? "cursor-not-allowed border-transparent text-muted/50"
                          : "border-line text-ink/75 hover:border-ink/30 hover:bg-ink/[0.06] hover:text-ink"
                    }`}
                  >
                    {item.locked ? <LockIcon /> : <span className="opacity-55">{`0${i + 1}`}</span>}
                    {item.label}
                  </button>
                );
              })}
            </div>
            <div className="hidden items-center gap-2 pr-1 font-mono text-[9px] uppercase tracking-[0.12em] sm:flex">
              {quizPassed ? (
                <span className="flex items-center gap-1.5 text-lime">
                  <span className="pulse-dot" aria-hidden="true" />
                  quiz passed
                </span>
              ) : (
                <span className="text-muted">quiz not taken</span>
              )}
              {solved && <span className="chip chip-lime">solved</span>}
              {usedAiHint && <span className="chip chip-quiet">Used Gemini for hints</span>}
            </div>
          </div>
        </div>
      </div>

      <div className="shell grid gap-6 py-6 sm:py-8 xl:grid-cols-12 xl:gap-7">
        <div id="lesson-content" className="min-w-0 xl:col-span-8">
          {visited.has("notes") && (
            <div data-tour="lesson-notes" hidden={tab !== "notes"} className="space-y-5">
              <div data-spotlight className="panel p-5 sm:p-7">
                <p className="eyebrow mb-4">Step 1 · read</p>
                <MarkdownDoc markdown={lesson.doc_markdown} run={run} status={status} />
              </div>

              {!quizPassed ? (
                <div className="panel border-lime/30 bg-lime/[0.06] p-5 sm:p-6">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
                    Next · step 2, check your understanding
                  </p>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/70">
                    Answer {quiz.length} questions about this lesson. Get {Math.ceil(quiz.length * 0.8)} correct to unlock the lab. You can retry
                    as often as you need.
                  </p>
                  <button type="button" className="btn btn-lime mt-4" onClick={() => openTab("quiz")}>
                    Start the quiz →
                  </button>
                </div>
              ) : (
                <div className="panel border-lime/30 bg-lime/[0.06] p-5 sm:p-6">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
                    {solved ? "Lesson complete" : "Next · step 3, the coding task"}
                  </p>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/70">
                    {solved
                      ? "You solved this one. Compare approaches with classmates, or continue to the next lesson."
                      : "The lab is ready. Write your code, run it, and submit your answer to earn XP."}
                  </p>
                  <button
                    type="button"
                    className="btn btn-lime mt-4"
                    onClick={() => openTab(solved ? "solutions" : "lab")}
                  >
                    {solved ? "Compare solutions →" : "Open the coding task →"}
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === "video" && (
            <div data-tour="lesson-video" hidden={tab !== "video"} className="space-y-4">
              {videoId ? (
                <VideoFacade
                  key={lesson.id}
                  segments={lesson.video_segments}
                  videoId={videoId}
                  title={lesson.title}
                  startSec={lesson.video_start_sec}
                  endSec={lesson.video_end_sec}
                />
              ) : (
                <div className="panel p-6 text-sm text-muted">
                  No video for this lesson yet. The notes cover everything the lab needs.
                </div>
              )}
              <p className="ledger px-1 text-muted">Bro Code · Python Full Course · Watch the chapter clips, then practice with the notes and challenge.</p>
            </div>
          )}

          {visited.has("quiz") && (
            <div data-tour="lesson-quiz" hidden={tab !== "quiz"} className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                <p className="eyebrow">Step 2 · check your understanding</p>
                <p className="text-[11px] text-muted">The coding task opens after a pass.</p>
              </div>
              {quizPassed ? <div className="panel p-6"><p className="text-sm leading-6">You have passed this quiz. Try the lab to put these ideas into practice.</p><button type="button" className="btn btn-lime mt-4" onClick={() => openTab("lab")}>Open Lab →</button></div> : <QuizGate
                lessonId={lesson.id}
                questions={quiz}
                bestScore={progress?.quiz_score ?? 0}
                onPassed={() => {
                  setQuizPassed(true);
                  openTab("lab");
                  router.refresh();
                }}
              />}
            </div>
          )}

          {visited.has("lab") && quizPassed && (
            <div data-tour="lesson-code" hidden={tab !== "lab"} className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                <p className="eyebrow">Step 3 · coding task</p>
                <a href="#lesson-tutor" className="btn btn-ghost xl:hidden">Open Gemini helper ↓</a>
                <p className="hidden text-[11px] text-muted xl:block">All tests must pass to finish the lesson.</p>
              </div>
              <CodeLab
                lessonId={lesson.id}
                challenge={lesson.challenge}
                xpReward={lesson.xp_reward}
                xpBonus={50}
                usedAiHint={usedAiHint}
                code={code}
                setCode={setCode}
                initiallySolved={solved}
                run={run}
                runPython={runPython}
                status={status}
                retry={retry}
                onRunError={setRunError}
                onSolved={() => {
                  setSolved(true);
                  router.refresh();
                }}
              />
            </div>
          )}

          {visited.has("solutions") && (
            <div hidden={tab !== "solutions"} className="space-y-4">
              <p className="eyebrow px-1">Step 4 · compare</p>
              {!solved ? (
                <div className="panel p-6">
                  <p className="text-sm leading-relaxed text-muted">
                    Classmates&apos; solutions unlock after you solve this lesson yourself.
                  </p>
                </div>
              ) : solutionError ? (
                <p role="alert" className="rounded-xl border border-rust/40 bg-rust/[0.08] px-3 py-2 font-mono text-[11px] text-rust">
                  {solutionError}
                </p>
              ) : !solutionsLoaded ? (
                <p role="status" className="panel flex items-center gap-2 p-6 text-sm text-muted"><span className="busy-spinner" aria-hidden="true" />Loading classmates’ solutions…</p>
              ) : solutions.length === 0 ? (
                <div className="panel p-6 text-sm text-muted">
                  No one else has solved this one yet. You are first.
                </div>
              ) : (
                solutions.map((solution) => (
                  <article key={solution.username} data-spotlight className="panel">
                    <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                      <span className="flex min-w-0 items-center gap-2 text-sm">
                        <UserAvatar username={solution.username} size={30} />
                        <span className="min-w-0 truncate">{solution.full_name}{" "}
                          <span className="font-mono text-[10px] text-muted">@{solution.username}</span>
                        </span>
                        {solution.used_ai_hint && <span className="chip chip-quiet">Used Gemini for hints</span>}
                      </span>
                      <span className="ledger text-muted">
                        {new Date(solution.solved_at).toLocaleDateString()}
                      </span>
                    </div>
                    <PythonCode code={solution.code} />
                  </article>
                ))
              )}
            </div>
          )}

          <nav id="lesson-next" className="mt-10 border-t border-line pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {prevSlug ? (
                <Link href={`/learn/${prevSlug}`} className="btn btn-ghost text-[10px]">
                  ← Previous lesson
                </Link>
              ) : (
                <Link href="/" className="btn btn-ghost text-[10px]">
                  ← Dashboard
                </Link>
              )}

              {nextSlug ? (
                solved ? (
                  <Link href={`/learn/${nextSlug}`} className="btn btn-lime text-[10px]">
                    Next lesson{nextTitle ? `: ${nextTitle}` : ""} →
                  </Link>
                ) : (
                  <span
                    className="btn text-[10px] opacity-45"
                    aria-disabled="true"
                    title="Finish this lesson to unlock the next one"
                  >
                    <LockIcon /> Solve to unlock next
                  </span>
                )
              ) : (
                <Link href={isLastLesson && solved ? "/project" : "/"} className="btn text-[10px]">
                  {isLastLesson && solved ? "Open my final project →" : "Back to dashboard →"}
                </Link>
              )}
            </div>

            {nextTab && (
              <button
                type="button"
                onClick={() => openTab(nextTab.id)}
                className="mt-4 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted transition-colors hover:text-lime"
              >
                Continue to {nextTab.label.toLowerCase()} →
              </button>
            )}
          </nav>
        </div>

        <aside id="lesson-tutor" className="min-w-0 space-y-4 xl:col-span-4">
          <div data-spotlight className="panel hidden p-5 xl:block">
            <div className="flex items-center justify-between">
              <p className="eyebrow">Your path</p>
              <span className="ledger text-muted">{statusLabel}</span>
            </div>

            {usedAiHint && <p className="mt-3 text-sm text-amber">Used Gemini for hints</p>}
            <p className="mt-3 text-xs text-muted">Click a section to open it. You can return at any time.</p>
            <ol className="mt-4 space-y-1.5">
              {[
                { label: "Read the notes", done: tab !== "notes", current: tab === "notes", target: "notes" as Tab },
                { label: "Pass the quiz", done: quizPassed, current: tab === "quiz", target: "quiz" as Tab },
                { label: "Solve the coding task", done: solved, current: tab === "lab", target: "lab" as Tab, locked: !quizPassed },
                { label: "Compare solutions", done: false, current: tab === "solutions", target: "solutions" as Tab, locked: !solved },
              ].map((step, i) => (
                <li key={step.label}>
                  <button
                    type="button"
                    disabled={step.locked}
                    onClick={() => openTab(step.target)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left text-sm transition-colors ${
                      step.current
                        ? "border-lime/40 bg-lime/[0.06]"
                        : "border-transparent hover:border-line hover:bg-ink/[0.03]"
                    } ${step.locked ? "cursor-not-allowed opacity-45" : ""}`}
                  >
                    <span
                      className={`grid size-6 shrink-0 place-items-center rounded-full border font-mono text-[9px] ${
                        step.done
                          ? "border-lime/60 bg-acid text-void"
                          : step.current
                            ? "border-lime/50 text-lime"
                            : "border-line text-muted"
                      }`}
                    >
                      {step.done ? <CheckIcon /> : step.locked ? <LockIcon /> : `0${i + 1}`}
                    </span>
                    <span className={step.done ? "text-muted" : "text-ink"}>{step.label}</span>
                  </button>
                </li>
              ))}
            </ol>

            <dl className="mt-4 space-y-2 border-t border-line pt-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">{solved ? "Reward earned" : "Reward if submitted now"}</dt>
                <dd className="ledger text-lime">{displayedXpReward} xp</dd>
              </div>
              <p className="text-xs leading-relaxed text-muted">
                {solved
                  ? "This lesson's XP is already saved."
                  : usedAiHint
                    ? `Using a Gemini hint gives ${lesson.xp_reward} XP.`
                    : `${lesson.xp_reward} XP base + 50 XP for no Gemini hints.`}
              </p>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Quiz best</dt>
                <dd className="ledger">{progress?.quiz_score ?? 0}/{quiz.length}</dd>
              </div>
            </dl>
          </div>

          {tab === "lab" && quizPassed ? (
            <AiTutor
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              challengePrompt={lesson.challenge.prompt}
              code={code}
              error={runError}
              solved={solved}
              usedAiHint={usedAiHint}
              onHintUsed={() => setUsedAiHint(true)}
            />
          ) : (
            <div className="panel p-5">
              <p className="eyebrow flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-iris shadow-[0_0_10px_var(--color-iris)]" aria-hidden="true" />
                AI tutor
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink/65">
                Opens with the coding task, after the quiz. It uses your Gemini key through the app. The server does not save your key.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
