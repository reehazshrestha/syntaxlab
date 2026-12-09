"use client";

import { useEffect, useRef } from "react";
import Link from "@/components/navigation-link";
import { ThemeToggle } from "@/components/theme-toggle";
import { SoundToggle } from "@/components/sound-toggle";
import { SignOutButton } from "@/components/sign-out-button";
import { UserAvatar } from "@/components/user-avatar";

export function MobileNav({ username, admin = false }: { username?: string; admin?: boolean }) {
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function closeOutside(event: PointerEvent) { if (!menu.current?.contains(event.target as Node)) menu.current?.removeAttribute("open"); }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && menu.current?.open) {
        menu.current.open = false;
        menu.current.querySelector("summary")?.focus();
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", closeOutside); document.removeEventListener("keydown", escape); };
  }, []);
  return <details className="mobile-menu lg:hidden" ref={menu}>
    <summary data-tour="mobile-menu" className="btn btn-ghost" aria-label="Navigation menu">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" /></svg>Menu
    </summary>
    <nav aria-label="Mobile navigation" className="mobile-menu-panel feedback-glass" onClick={event => { if ((event.target as Element).closest("a") && menu.current) menu.current.open = false; }}>
      {username ? <><Link href="/">Dashboard</Link><Link href="/leaderboard">Leaderboard</Link><Link href="/project">My project</Link><Link data-tour="profile-link" href={`/u/${username}`} className="flex items-center gap-2"><UserAvatar username={username} size={28}/>My profile <span className="text-muted">@{username}</span></Link>{admin && <Link href="/admin">Admin</Link>}</> : <><Link href="/login">Log in</Link><Link href="/register">Claim a seat</Link></>}
      <div data-tour="settings" className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3"><span className="text-xs text-muted">Theme & sound</span><div className="flex gap-2"><ThemeToggle /><SoundToggle /></div></div>
      {username && <SignOutButton />}
    </nav>
  </details>;
}
