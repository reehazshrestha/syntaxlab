import { getViewer } from "@/lib/supabase/server";
import { Dashboard } from "@/components/dashboard";
import { Landing, type CatalogTrack } from "@/components/landing";

export default async function HomePage() {
  const { supabase, profile } = await getViewer();

  if (supabase && profile) {
    const [tracks, lessons, progress, leaderboard, badges] = await Promise.all([
      supabase.from("tracks").select("*").order("sort"),
      supabase.from("lessons").select("id, track_id, slug, title, summary, xp_reward, sort").eq("published", true).order("sort"),
      supabase.from("lesson_progress").select("*").eq("user_id", profile.id),
      supabase.from("profiles").select("username, full_name, xp, streak").order("xp", { ascending: false }).limit(15),
      supabase.from("badges").select("badge_slug, badge_name").eq("user_id", profile.id).order("earned_at"),
    ]);

    if ([tracks, lessons, progress, leaderboard].some(result => result.error)) throw new Error("Dashboard is temporarily unavailable");

    return (
      <Dashboard
        profile={profile}
        tracks={tracks.data ?? []}
        lessons={lessons.data ?? []}
        progress={progress.data ?? []}
        leaderboard={leaderboard.data ?? []}
        earnedBadges={badges.data ?? []}
      />
    );
  }

  let tracks: CatalogTrack[] = [];
  if (supabase) {
    const { data } = await supabase.rpc("get_public_catalog");
    tracks = ((data as { tracks?: CatalogTrack[] } | null)?.tracks ?? []).sort(
      (a, b) => a.sort - b.sort,
    );
  }

  return <Landing configured={Boolean(supabase)} tracks={tracks} />;
}

export const dynamic = "force-dynamic";
