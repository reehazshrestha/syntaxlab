import { RouteWarmup } from "@/components/route-warmup";
import Link from "@/components/navigation-link";
import { UserAvatar } from "@/components/user-avatar";
import type { Profile, Track, LessonProgress } from "@/lib/types";

type LessonRow = Pick<
  import("@/lib/types").Lesson,
  "id" | "track_id" | "slug" | "title" | "summary" | "xp_reward" | "sort"
>;

type LeaderRow = Pick<Profile, "username" | "full_name" | "xp" | "streak">;

type EarnedBadge = { badge_slug: string; badge_name: string };

function LockMark({ size = 11 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M7 10V7a5 5 0 0 1 10 0v3M6 10h12v10H6z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

export function Dashboard({
  profile,
  tracks,
  lessons,
  progress,
  leaderboard,
  earnedBadges = [],
}: {
  profile: Profile;
  tracks: Track[];
  lessons: LessonRow[];
  progress: LessonProgress[];
  leaderboard: LeaderRow[];
  earnedBadges?: EarnedBadge[];
}) {
  const activeTrack = tracks.find((t) => t.status === "active") ?? tracks[0];
  const trackIcon = activeTrack?.name?.toLowerCase().includes("python")
    ? "/icons/python.svg"
    : activeTrack?.name?.toLowerCase().includes("javascript")
      ? "/icons/javascript.svg"
      : null;
  const trackLessons = lessons
    .filter((l) => l.track_id === activeTrack?.id)
    .sort((a, b) => a.sort - b.sort);
  const progressByLesson = new Map(progress.map((p) => [p.lesson_id, p]));
  const solved = trackLessons.filter((l) => progressByLesson.get(l.id)?.solved).length;
  const pct = trackLessons.length ? Math.round((solved / trackLessons.length) * 100) : 0;

  // A lesson is open only when every lesson before it has been solved.
  const unlockedIds = new Set<string>();
  let priorSolved = true;
  for (const lesson of trackLessons) {
    if (priorSolved) unlockedIds.add(lesson.id);
    if (!progressByLesson.get(lesson.id)?.solved) priorSolved = false;
  }
  const nextLesson = trackLessons.find((l) => unlockedIds.has(l.id) && !progressByLesson.get(l.id)?.solved) ?? null;

  const milestones = [
    { label: "First proof", earned: solved >= 1 },
    { label: "Three down", earned: solved >= 3 },
    { label: "Track clear", earned: trackLessons.length > 0 && solved === trackLessons.length },
    { label: "Streak 3", earned: profile.streak >= 3 },
  ];
  // Awarded rows win; until 0007 has run, fall back to the derived milestones.
  const badges = earnedBadges.length
    ? earnedBadges.map((badge) => ({ label: badge.badge_name, earned: true }))
    : milestones;
  const pythonLessons = lessons.filter(l => l.track_id === "python");
  const readyForProject = pythonLessons.length >= 18 && pythonLessons.every(l => progressByLesson.get(l.id)?.solved && progressByLesson.get(l.id)?.quiz_passed);
  const rank = leaderboard.findIndex((row) => row.username === profile.username);

  return (
    <div className="shell rise py-8 sm:py-10">
      <RouteWarmup hrefs={[nextLesson ? `/learn/${nextLesson.slug}` : readyForProject ? "/project" : null]} />
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line pb-7">
        <div className="flex items-center gap-4">
          <UserAvatar username={profile.username} size={64} className="border-lime/30 bg-lime/[0.06]" />
          <div>
            <p className="eyebrow flex items-center gap-2">
              <span className="pulse-dot" aria-hidden="true" />
              Student workspace
            </p>
            <h1 className="display mt-3 text-[clamp(2.5rem,5.4vw,4.4rem)]">
              {profile.full_name.split(" ")[0]}, <em>back at it.</em>
            </h1>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              @{profile.username} · {profile.role} · {activeTrack?.language ?? "python"}
            </p>
          </div>
        </div>

        <div data-spotlight className="panel grid grid-cols-2 sm:grid-cols-4">
          {[
            [profile.xp, "xp"],
            [profile.streak, "day streak"],
            [`${pct}%`, "track"],
            [badges.filter((b) => b.earned).length, "badges"],
          ].map(([big, label], i) => (
            <div
              key={String(label)}
              className={`px-5 py-4 ${
                i % 2 === 0 ? "border-r border-line" : ""
              } ${i < 2 ? "border-b border-line sm:border-b-0" : ""} ${
                i === 1 ? "sm:border-r sm:border-line" : ""
              }`}
            >
              <div className="stat-num">{big}</div>
              <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.16em] text-muted">
                {label}
              </div>
            </div>
          ))}
        </div>
      </div>

      <section data-tour="project-card" className="panel mt-6 flex flex-wrap items-center justify-between gap-4 p-5" aria-label="Final Python project">
        <div><p className="eyebrow">After the course · final project</p><h2 className="mt-2 text-xl">Put your Python and OOP skills to work</h2><p className="mt-2 max-w-2xl text-sm text-muted">Finish all Python lessons and quizzes to receive one randomly assigned project: a Campus Library Manager or a Student Expense Tracker. Your assignment is saved to your account.</p></div>
        {readyForProject ? <Link href="/project" className="btn btn-lime">Open my assigned project →</Link> : <span className="chip chip-quiet">Locked · complete all lessons and quizzes</span>}
      </section>
      <div data-tour="roadmap" className="mt-7 grid gap-5 lg:grid-cols-12 lg:gap-6">
        <div className="min-w-0 lg:col-span-8">
          <div data-spotlight className="panel p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Roadmap</p>
                <div className="mt-1 flex items-center gap-2.5">
                  {trackIcon && (
                    <span className="grid size-8 place-items-center rounded-lg border border-white/15 bg-[#0b0f16]">
                      <img src={trackIcon} alt="" width={18} height={18} className="size-[18px]" />
                    </span>
                  )}
                  <h2 className="display text-3xl">{activeTrack?.name ?? "Track"}</h2>
                </div>
              </div>
              <div role="group" aria-label="Track selector" className="flex flex-wrap gap-2">
                {tracks.map((track) => {
                  const live = track.status === "active";
                  return (
                    <span
                      key={track.id}
                      aria-current={live ? "true" : undefined}
                      title={
                        live ? "Active track" : "Planned once Python adoption is validated"
                      }
                      className={`chip ${live ? "chip-lime" : "chip-quiet opacity-70"}`}
                    >
                      {track.name} · {live ? "live" : "coming soon"}
                    </span>
                  );
                })}
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-muted">
              Lessons open in order. Pass the quiz, solve the task, then the next one unlocks.
            </p>

            <div className="mt-4 flex items-center gap-4">
              <div className="relative h-2.5 w-full overflow-hidden rounded-full border border-line bg-ink/5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-lime via-cyan to-iris shadow-[0_0_18px_rgba(200,255,62,.55)] transition-[width] duration-700"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="ledger shrink-0 text-muted">
                {solved}/{trackLessons.length} done
              </span>
            </div>

            <ol className="mt-6 space-y-2">
              {trackLessons.map((lesson, index) => {
                const p = progressByLesson.get(lesson.id);
                const unlocked = unlockedIds.has(lesson.id);
                const isNext = lesson.id === nextLesson?.id;
                const state = p?.solved ? "solved" : !unlocked ? "locked" : p?.quiz_passed ? "in-lab" : "open";

                const body = (
                  <>
                    <span
                      className={`display grid size-11 shrink-0 place-items-center rounded-xl border text-xl transition-colors ${
                        p?.solved
                          ? "border-lime/60 bg-acid text-void"
                          : unlocked
                            ? "border-line bg-ink/[0.04] text-ink"
                            : "border-line bg-ink/[0.02] text-muted"
                      }`}
                    >
                      {p?.solved ? (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="m5 13 4 4L19 7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : unlocked ? (
                        String(index + 1).padStart(2, "0")
                      ) : (
                        <LockMark size={14} />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className={`font-medium tracking-tight ${unlocked ? "" : "text-muted"}`}>
                          {lesson.title}
                        </span>
                        {isNext && <span className="chip chip-lime">next</span>}
                        {p?.used_ai_hint && <span className="chip chip-quiet">Used Gemini for hints</span>}
                        {unlocked && <span className="chip chip-quiet">{p?.solved
                          ? `${p.xp_awarded ?? lesson.xp_reward + (p.used_ai_hint ? 0 : 50)} XP earned`
                          : p?.used_ai_hint
                            ? `${lesson.xp_reward} XP · Gemini used`
                            : `Up to ${lesson.xp_reward + 50} XP`}</span>}
                        {!unlocked && <span className="chip chip-quiet">locked</span>}
                      </span>
                      <span className="mt-1 block truncate text-sm text-muted">
                        {unlocked
                          ? lesson.summary
                          : `Finish lesson ${String(index).padStart(2, "0")} to unlock this one.`}
                      </span>
                    </span>
                    <span className="hidden shrink-0 font-mono text-[9px] uppercase tracking-[0.12em] sm:block">
                      {state === "solved" ? (
                        <span className="text-lime">✓ solved</span>
                      ) : state === "locked" ? (
                        <span className="text-muted">locked</span>
                      ) : state === "in-lab" ? (
                        <span className="text-rust">challenge →</span>
                      ) : (
                        <span className="text-ink/70">quiz →</span>
                      )}
                    </span>
                  </>
                );

                return (
                  <li key={lesson.id}>
                    {unlocked ? (
                      <Link
                        href={`/learn/${lesson.slug}`}
                        className={`group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:gap-4 rounded-2xl border px-3 py-3.5 transition-all duration-300 sm:px-4 ${
                          isNext
                            ? "border-lime/35 bg-lime/[0.07] shadow-[0_0_40px_-24px_rgba(200,255,62,.8)] hover:border-lime/60"
                            : "border-line bg-ink/[0.03] hover:border-ink/30 hover:bg-ink/[0.06]"
                        }`}
                      >
                        {body}
                      </Link>
                    ) : (
                      <div
                        aria-disabled="true"
                        className="grid cursor-not-allowed grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 sm:gap-4 rounded-2xl border border-line/60 bg-ink/[0.015] px-3 py-3.5 opacity-75 sm:px-4"
                      >
                        {body}
                      </div>
                    )}
                  </li>
                );
              })}
              {trackLessons.length === 0 && (
                <li className="rounded-2xl border border-dashed border-line px-5 py-10 text-center text-sm text-muted">
                  No lessons published yet. Run the seed migration.
                </li>
              )}
            </ol>

            {nextLesson && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                <p className="text-sm text-muted">
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-lime">Next up ·</span>{" "}
                  {nextLesson.title}
                </p>
                <Link href={`/learn/${nextLesson.slug}`} className="btn btn-lime">
                  {solved === 0 ? "Start lesson 01" : "Continue"} →
                </Link>
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-5 lg:col-span-4">
          <div data-spotlight className="panel p-5">
            <p className="eyebrow">How it works</p>
            <ol className="mt-4 space-y-3">
              {[
                ["Read", "The notes explain one idea in plain language."],
                ["Pass the gate", "Four of five right unlocks the coding task."],
                ["Solve it", "Run the tests. XP lands once, then the next lesson opens."],
              ].map(([title, text], i) => (
                <li key={title} className="flex gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full border border-lime/40 font-mono text-[10px] text-lime">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-sm font-medium">{title}</span>
                    <span className="mt-0.5 block text-[12px] leading-relaxed text-muted">{text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div data-spotlight className="panel raised">
            <div className="flex items-baseline justify-between border-b border-line px-5 py-3.5">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.18em]">Top 15</h2>
              {rank >= 0 && <span className="ledger text-lime">you #{rank + 1}</span>}
            </div>
            <ol>
              {leaderboard.map((row, i) => (
                <li
                  key={row.username}
                  className={`grid grid-cols-[2rem_1fr_auto] items-center gap-2 border-b border-line px-5 py-2.5 text-sm last:border-0 ${
                    row.username === profile.username ? "bg-lime/[0.08]" : ""
                  }`}
                >
                  <span className={`ledger ${i < 3 ? "text-lime" : "text-muted"}`}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <Link href={`/u/${row.username}`} className="flex min-w-0 items-center gap-2 truncate hover:text-lime">
                    <UserAvatar username={row.username} size={28} />
                    <span className="truncate">{row.full_name}
                      <span className="ml-2 font-mono text-[10px] text-muted">@{row.username}</span>
                    </span>
                  </Link>
                  <span className="ledger text-muted">{row.xp} xp</span>
                </li>
              ))}
              {leaderboard.length === 0 && (
                <li className="px-5 py-6 text-sm text-muted">No ranked students yet.</li>
              )}
            </ol>
          </div>

          <div data-spotlight className="panel p-5">
            <p className="eyebrow">Badges</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {badges.map((badge) => (
                <span
                  key={badge.label}
                  className={`chip ${badge.earned ? "chip-lime" : "chip-quiet opacity-55"}`}
                >
                  {badge.earned ? "★" : "☆"} {badge.label}
                </span>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
