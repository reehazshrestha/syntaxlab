import { PlatformBuddy } from "@/components/platform-buddy";
import { MobileNav } from "@/components/mobile-nav";
import Link from "@/components/navigation-link";
import { getViewer } from "@/lib/supabase/server";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { SoundToggle } from "@/components/sound-toggle";
import { UserAvatar } from "@/components/user-avatar";

export async function SiteNav() {
  const { supabase, profile } = await getViewer();
  const firstLesson = profile && supabase ? await supabase.from("lessons").select("slug").eq("track_id","python").eq("published",true).order("sort").limit(1).maybeSingle() : null;

  return (
    <>
    {profile && <PlatformBuddy key={profile.id} userId={profile.id} username={profile.username} firstLessonSlug={firstLesson?.data?.slug ?? null} />}
    <header data-tour="navigation" className="site-header sticky top-0 z-40 py-2 sm:py-3">
      <div className="shell">
        <div data-spotlight className="glass-nav flex h-14 sm:h-16 items-center justify-between gap-2 px-3 sm:gap-4 sm:px-4">
          <Link href="/" className="group flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="relative grid size-9 shrink-0 place-items-center rounded-xl border border-lime/40 bg-lime/10 font-mono text-[11px] text-lime shadow-[inset_0_1px_0_rgba(255,255,255,.25),0_0_24px_-8px_rgba(200,255,62,.7)] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105"
            >
              {"{ }"}
            </span>
            <span className="flex min-w-0 flex-col leading-none">
              <span className="display truncate text-[1.35rem] tracking-tight text-ink sm:text-[1.4rem]">SyntaxLab</span>
              <span className="mt-1 hidden items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-muted sm:inline-flex">
                <img src="/icons/python.svg" alt="" width={10} height={10} className="size-2.5" />
                lab / python
              </span>
            </span>
          </Link>

          <MobileNav username={profile?.username} admin={profile?.role === "admin"} />
          <nav aria-label="Main navigation" className="hidden lg:flex shrink-0 items-center gap-1.5 sm:gap-2">
            {profile ? (
              <>
                <Link
                  href="/"
                  className="nav-link hidden px-3 py-2 font-mono text-[11px] uppercase tracking-[0.1em] sm:inline-flex"
                >
                  Dashboard
                </Link>
                <Link href="/leaderboard" className="nav-link px-2 py-2 font-mono text-[11px]">Leaderboard</Link>
                {profile.role === "admin" && (
                  <Link
                    href="/admin"
                    className="nav-link hidden px-3 py-2 font-mono text-[11px] uppercase tracking-[0.1em] sm:inline-flex"
                  >
                    Admin
                  </Link>
                )}
                <Link
                  href={`/u/${profile.username}`}
                  className="chip chip-quiet max-w-[6.5rem] normal-case tracking-normal hover:border-lime/40 hover:text-lime sm:max-w-[9rem]"
                  data-tour="profile-link"
                  title="Public profile"
                >
                  <UserAvatar username={profile.username} size={24} className="border-0" />
                  <span className="truncate">@{profile.username}</span>
                </Link>
                <span data-tour="settings" className="flex items-center gap-2">
                  <SoundToggle />
                  <ThemeToggle />
                </span>
                <SignOutButton />
              </>
            ) : (
              <>
                <Link href="/login" className="btn btn-ghost hidden whitespace-nowrap px-3 text-[11px] sm:inline-flex">
                  Log in
                </Link>
                <span className="hidden sm:inline-grid">
                  <SoundToggle />
                </span>
                <ThemeToggle />
                <Link href="/register" className="btn btn-lime whitespace-nowrap px-3.5 text-[11px]">
                  Claim<span className="hidden sm:inline"> seat</span>
                </Link>
              </>
            )}
          </nav>
        </div>
      </div>
    </header>
    </>
  );
}
