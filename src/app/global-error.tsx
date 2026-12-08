"use client";

import { useEffect } from "react";

// Standalone fallback: a failed root layout may not have loaded the app CSS.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    try {
      const saved = localStorage.getItem("syntaxlab.theme");
      document.documentElement.dataset.theme = saved === "light" || saved === "dark" ? saved : matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    } catch { /* CSS follows system preference if storage is unavailable */ }
  }, []);
  return <html lang="en"><head><style>{`
    :root { --recovery-bg:#0b1018; --recovery-ink:#f0f3ed; --recovery-accent:#c8ff3e; --recovery-border:#ffffff30; }
    @media(prefers-color-scheme:light) { :root:not([data-theme="dark"]) { --recovery-bg:#f3f5ed; --recovery-ink:#20271c; --recovery-accent:#4d6818; --recovery-border:#20271c30; } }
    :root[data-theme="light"] { --recovery-bg:#f3f5ed; --recovery-ink:#20271c; --recovery-accent:#4d6818; --recovery-border:#20271c30; }
  `}</style></head><body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "var(--recovery-bg)", color: "var(--recovery-ink)", fontFamily: "system-ui, sans-serif" }}>
    <main role="alert" style={{ margin: 24, padding: 32, maxWidth: 480, borderRadius: 24, border: "1px solid var(--recovery-border)", background: "linear-gradient(135deg,#ffffff16,#ffffff06)", boxShadow: "inset 0 1px #ffffff30,0 24px 80px #0008" }}>
      <p style={{ color: "var(--recovery-accent)" }}>SyntaxLab · temporarily unavailable</p>
      <h1>We couldn’t open SyntaxLab.</h1>
      <p style={{ lineHeight: 1.6 }}>The server may be busy or your connection may have dropped. Wait a moment, then try again.</p>
      <button onClick={reset} style={{ padding: "12px 20px", borderRadius: 999, border: 0, background: "#c8ff3e", color: "#10160a", cursor: "pointer" }}>Try again</button>
      <a href="/" style={{ marginLeft: 20, color: "var(--recovery-ink)" }}>Dashboard</a>
    </main>
  </body></html>;
}
