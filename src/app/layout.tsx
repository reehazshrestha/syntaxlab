import { RouteScrollReset } from "@/components/route-scroll-reset";
import type { Metadata } from "next";
import { Instrument_Sans, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import "@/lib/vendor/blobatar/motion.css";
import { NetworkStatus } from "@/components/network-status";
import { SiteNav } from "@/components/site-nav";
import { AmbientGlass } from "@/components/ambient-glass";
import { FeedbackProvider } from "@/lib/feedback";
import { supabaseConfigured } from "@/lib/supabase/server";

const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-instrument-sans" });
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
});
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono" });

export const metadata: Metadata = {
  title: "SyntaxLab — learn to code, one proof at a time",
  description:
    "A roster-gated coding lab for college students. Read, pass the quiz, solve it in the browser.",
};

const themeScript = `(function(){try{var s=localStorage.getItem("syntaxlab.theme");var p=window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";var t=(s==="light"||s==="dark")?s:p;document.documentElement.dataset.theme=t;var slow=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4||window.matchMedia("(update: slow)").matches;if(slow){document.documentElement.dataset.lite="true";}}catch(e){document.documentElement.dataset.theme="dark";}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${sans.variable} ${serif.variable} ${mono.variable}`}
    >
      <body className="flex min-h-screen flex-col antialiased">
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <FeedbackProvider>
        <RouteScrollReset />
        <AmbientGlass />
        <NetworkStatus />
        <div className="scroll-progress" aria-hidden="true" />
        {!supabaseConfigured() && (
          <div className="relative z-20 border-b border-rust/40 bg-rust/10 px-4 py-2 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-rust backdrop-blur-xl">
            Supabase env vars missing — see README setup. UI renders, data does not load.
          </div>
        )}
        <SiteNav />
        <main className="relative z-10 flex-1">{children}</main>
        <footer className="shell relative z-10 mt-20 pb-6 sm:mt-24">
          <div
            data-spotlight
            className="glass flex flex-col gap-3 px-5 py-5 font-mono text-[11px] uppercase tracking-[0.12em] text-muted sm:flex-row sm:items-center sm:justify-between"
          >
            <span className="flex items-center gap-2">
              <span className="pulse-dot" aria-hidden="true" />
              SyntaxLab — student roster access · $0 stack
            </span>
            <span>Pyodide runs in your browser. Nothing leaves it.</span>
          </div>
        </footer>
        </FeedbackProvider>
      </body>
    </html>
  );
}
