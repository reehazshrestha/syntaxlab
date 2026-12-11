import Link from "@/components/navigation-link";
import { notFound } from "next/navigation";
import { getViewer, supabaseConfigured } from "@/lib/supabase/server";
import { UserAvatar } from "@/components/user-avatar";
import { PythonCode } from "@/components/python-code";

export const dynamic = "force-dynamic";

type PublicProfile = {
  profile: {
    username: string;
    full_name: string;
    xp: number;
    streak: number;
    role: string;
    created_at: string;
  };
  badges?: { slug: string; name: string; earned_at: string }[];
  solved: {
    slug: string;
    title: string;
    track_id: string;
    xp_reward: number;
    used_ai_hint: boolean;
    code: string | null;
    completed_at: string;
  }[];
};

export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  if (!supabaseConfigured()) {
    return (
      <div className="shell rise py-20">
        <h1 className="display text-4xl">Profiles need Supabase.</h1>
        <p className="mt-3 text-sm text-muted">Configure the env vars, then reload.</p>
      </div>
    );
  }

  const { supabase: viewerClient, profile: viewer } = await getViewer();
  if (!viewerClient) notFound();

  const { data, error } = await viewerClient.rpc("get_public_profile", { p_username: username });
  if (error || !data) notFound();

  const { profile, solved, badges: earnedBadges = [] } = data as PublicProfile;
  const milestones = [
    { label: "First proof", earned: solved.length >= 1 },
    { label: "Three down", earned: solved.length >= 3 },
    { label: "Track clear", earned: solved.length >= 5 },
    { label: "Streak 3", earned: profile.streak >= 3 },
    { label: "100 xp", earned: profile.xp >= 100 },
  ];
  // Real rows from `badges` win; until any are awarded, show the milestone panel.
  const badges = earnedBadges.length
    ? earnedBadges.map((badge) => ({ label: badge.name, earned: true }))
    : milestones;

  return (
    <div className="shell rise relative py-12">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-4 select-none font-mono text-[10rem] font-extrabold leading-none text-ink/[0.04] sm:text-[15rem]"
      >
        @
      </span>

      <div className="relative grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <p className="eyebrow flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-iris shadow-[0_0_10px_var(--color-iris)]" aria-hidden="true" />
            Public student profile
          </p>
          <div className="mt-4 flex min-w-0 items-center gap-4">
            <UserAvatar username={profile.username} size={88} animate="always" className="border-iris/30 bg-iris/[0.06]" />
            <div className="min-w-0">
              <h1 className="display break-words text-[clamp(2.4rem,6vw,5.2rem)]">{profile.full_name}</h1>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
                @{profile.username} · joined {new Date(profile.created_at).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div data-spotlight className="panel mt-8 grid grid-cols-3">
            {[
              [profile.xp, "xp"],
              [profile.streak, "day streak"],
              [solved.length, "lessons solved"],
            ].map(([big, label], i) => (
              <div key={String(label)} className={`px-5 py-4 ${i < 2 ? "border-r border-line" : ""}`}>
                <div className="stat-num">{big}</div>
                <div className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-muted">{label}</div>
              </div>
            ))}
          </div>

          <h2 className="mt-10 font-mono text-[11px] uppercase tracking-[0.18em]">Completed lessons</h2>
          {solved.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-line px-4 py-6 text-sm text-muted">
              No solved lessons yet. The first proof is the hard one.
            </p>
          ) : (
            <ol data-spotlight className="panel mt-4 divide-y divide-line">
              {solved.map((lesson, i) => (
                  <li key={lesson.slug}>
                    <details className="group">
                      <summary className="grid cursor-pointer list-none grid-cols-[2rem_1fr_auto] items-center gap-3 px-4 py-3.5 transition-colors hover:bg-ink/[0.03] [&::-webkit-details-marker]:hidden">
                        <span className="ledger text-muted">{String(i + 1).padStart(2, "0")}</span>
                        <span>
                          <span className="block text-sm">{lesson.title}</span>
                          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
                            {lesson.track_id} · click to view lab code
                          </span>
                        </span>
                        <span className="ledger text-lime">+{lesson.xp_reward} xp</span>
                      </summary>
                      <div className="border-t border-line px-4 pb-4 pt-3">
                        <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                          Submitted lab code · {lesson.used_ai_hint ? "Gemini hint used" : "No Gemini hint used"}
                        </p>
                        {lesson.code ? (
                          <div className="overflow-hidden rounded-xl border border-line">
                            <PythonCode code={lesson.code} />
                          </div>
                        ) : (
                          <p className="text-sm text-muted">No saved code is available for this completed lesson.</p>
                        )}
                      </div>
                    </details>
                  </li>
              ))}
            </ol>
          )}
        </div>

        <aside className="lg:col-span-4">
          <div data-spotlight className="panel raised p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow">{earnedBadges.length ? "Earned badges" : "Milestones"}</p>
              <span className="ledger text-muted">
                {badges.filter((b) => b.earned).length}/{badges.length}
              </span>
            </div>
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

            <div className="mt-6 border-t border-line pt-4">
              <p className="eyebrow">Share</p>
              <p className="mt-2 break-all rounded-lg border border-line bg-ink/[0.04] px-3 py-2 font-mono text-[10px] text-muted">
                /u/{profile.username}
              </p>
            </div>

            <div className="mt-5 flex gap-2">
              <Link href={viewer ? "/" : "/login"} className="btn btn-ink w-full">
                {viewer ? "Dashboard" : "Enter the lab"}
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
