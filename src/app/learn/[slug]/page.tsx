import Link from "@/components/navigation-link";
import { notFound, redirect } from "next/navigation";
import { getViewer } from "@/lib/supabase/server";
import { LessonWorkspace } from "@/components/lesson-workspace";
import type { ClassmateSolution, Lesson, LessonProgress, QuizQuestion } from "@/lib/types";

export const dynamic = "force-dynamic";

function LockMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M7 10V7a5 5 0 0 1 10 0v3M6 10h12v10H6z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { supabase, profile } = await getViewer();
  if (!supabase) {
    return (
      <div className="shell rise py-20">
        <p className="eyebrow">Setup required</p>
        <h1 className="display mt-3 text-4xl">Lessons need Supabase.</h1>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">
          Run both SQL migrations, fill <code className="font-mono text-[12px]">.env.local</code>, and
          reload. Steps are in README.md.
        </p>
      </div>
    );
  }
  if (!profile) redirect(`/login?next=/learn/${slug}`);

  const { data: lessonData, error: lessonError } = await supabase
    .from("lessons")
    .select("*")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();

  if (lessonError) throw new Error("Lesson service is temporarily unavailable");
  if (!lessonData) notFound();
  const lesson = lessonData as Lesson;

  const [quizResult, siblingsResult, trackProgressResult, progressResult] = await Promise.all([
    supabase.rpc("get_lesson_quiz", { p_lesson_id: lesson.id }),
    supabase
      .from("lessons")
      .select("id, slug, sort, title")
      .eq("track_id", lesson.track_id)
      .eq("published", true)
      .order("sort"),
    supabase.from("lesson_progress").select("lesson_id, solved").eq("user_id", profile.id),
    supabase.from("lesson_progress").select("*").eq("user_id", profile.id).eq("lesson_id", lesson.id).maybeSingle(),
  ]);

  if ([quizResult, siblingsResult, trackProgressResult, progressResult].some(result => result.error)) throw new Error("Lesson progress is temporarily unavailable");

  const quiz = (quizResult.data ?? []) as QuizQuestion[];
  const siblings = (siblingsResult.data ?? []) as { id: string; slug: string; sort: number; title: string }[];
  const solvedIds = new Set(
    ((trackProgressResult.data ?? []) as { lesson_id: string; solved: boolean }[])
      .filter((row) => row.solved)
      .map((row) => row.lesson_id),
  );

  const index = siblings.findIndex((s) => s.slug === lesson.slug);
  const prior = index > 0 ? siblings.slice(0, index) : [];
  const blocker = prior.find((s) => !solvedIds.has(s.id)) ?? null;

  const progress = (progressResult.data as LessonProgress | null) ?? null;

  const prevSlug = index > 0 ? siblings[index - 1].slug : null;
  const nextLesson = index >= 0 && index < siblings.length - 1 ? siblings[index + 1] : null;
  const nextSlug = nextLesson?.slug ?? null;

  // Sequential course: a lesson only opens after every lesson before it is solved.
  if (blocker) {
    return (
      <div>
        <header className="relative border-b border-line">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(38rem_16rem_at_20%_0%,rgba(200,255,62,.08),transparent_70%)]"
          />
          <div className="shell relative py-8 sm:py-10">
            <p className="eyebrow">
              Python track · lesson {String(Math.max(index + 1, 1)).padStart(2, "0")} /{" "}
              {String(siblings.length).padStart(2, "0")}
            </p>
            <h1 className="display mt-2 text-[clamp(2.2rem,5vw,3.8rem)]">{lesson.title}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{lesson.summary}</p>
          </div>
        </header>

        <div className="shell rise py-10 sm:py-14">
          <div data-spotlight className="panel raised mx-auto max-w-xl p-6 sm:p-8">
            <span className="grid size-11 place-items-center rounded-xl border border-amber/40 bg-amber/10 text-amber">
              <LockMark />
            </span>
            <p className="eyebrow mt-5">Lesson locked</p>
            <h2 className="display mt-2 text-3xl sm:text-4xl">
              Finish <em>{blocker.title}</em> first
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink/70">
              Lessons unlock in order. Pass the quiz, solve the coding task, and this lesson opens
              automatically — no skipping ahead.
            </p>

            <ol className="mt-6 space-y-2">
              {siblings.map((item, i) => {
                const state = solvedIds.has(item.id) ? "solved" : item.id === blocker.id ? "current" : "locked";
                return (
                  <li
                    key={item.id}
                    className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm ${
                      state === "current"
                        ? "border-lime/40 bg-lime/[0.06]"
                        : "border-line bg-ink/[0.02]"
                    }`}
                  >
                    <span
                      className={`grid size-6 shrink-0 place-items-center rounded-full border font-mono text-[10px] ${
                        state === "solved"
                          ? "border-lime/60 bg-acid text-void"
                          : state === "current"
                            ? "border-lime/60 text-lime"
                            : "border-line text-muted"
                      }`}
                    >
                      {state === "solved" ? "✓" : String(i + 1).padStart(2, "0")}
                    </span>
                    <span className={state === "locked" ? "text-muted" : "text-ink"}>{item.title}</span>
                    <span className="ml-auto font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                      {state === "solved" ? "done" : state === "current" ? "next" : "locked"}
                    </span>
                  </li>
                );
              })}
            </ol>

            <div className="mt-7 flex flex-wrap gap-2">
              <Link href={`/learn/${blocker.slug}`} className="btn btn-lime">
                Go to {blocker.title} →
              </Link>
              <Link href="/" className="btn btn-ghost">
                Dashboard
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const solutions: ClassmateSolution[] = [];

  const completedCount = siblings.filter((s) => solvedIds.has(s.id)).length;

  return (
    <div>
      <header className="relative border-b border-line">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(38rem_16rem_at_20%_0%,rgba(200,255,62,.08),transparent_70%)]"
        />
        <div className="shell relative py-8 sm:py-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="eyebrow">
              Python track · lesson {String(Math.max(index + 1, 1)).padStart(2, "0")} /{" "}
              {String(siblings.length).padStart(2, "0")}
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
              {completedCount}/{siblings.length} lessons solved
            </p>
          </div>
          <h1 className="display mt-2 text-[clamp(2.2rem,5vw,3.8rem)]">{lesson.title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{lesson.summary}</p>
        </div>
      </header>

      <LessonWorkspace
        key={lesson.id}
        lesson={lesson}
        quiz={quiz}
        progress={progress}
        initialSolutions={solutions}
        prevSlug={prevSlug}
        nextSlug={nextSlug}
        nextTitle={nextLesson?.title ?? null}
        isLastLesson={!nextLesson}
      />
    </div>
  );
}
