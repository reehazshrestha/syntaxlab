"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { BuddySpotlight } from "@/components/buddy-spotlight";
import { BUDDY_TOUR } from "@/lib/buddy-tour";

type Mood = "waving" | "happy" | "coding" | "reading" | "sleeping" | "confused" | "celebrating";
export function PlatformBuddy({ userId, firstLessonSlug }: { userId: string; username: string; firstLessonSlug: string | null }) {
 const pathname = usePathname();
 const [step, setStep] = useState<number | null>(null);
 const [replay, setReplay] = useState<number | null>(null);
 const [error, setError] = useState("");
 const [busy, setBusy] = useState(false);
 const [retry, setRetry] = useState(0);
 const [mood, setMood] = useState<Mood>("waving");
 const [message, setMessage] = useState("Tap me if you need a hand.");
 const [open, setOpen] = useState(false);
 const [rest, setRest] = useState(false);
 const [side, setSide] = useState(false);
 const activeStep = replay ?? step;
 const touring = replay !== null || step === null || step < BUDDY_TOUR.length;

 useEffect(() => {
  const controller = new AbortController();
  setError("");
  fetch("/api/buddy", { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]), cache: "no-store" }).then(async r => {
   const data = await r.json();
   if (!r.ok) throw new Error(data.error);
   setStep(data.step);
  }).catch(e => { if (!controller.signal.aborted) setError(e.message || "Could not load the guide."); });
  return () => controller.abort();
 }, [userId, retry]);
 useEffect(() => {
  if (touring || rest) return;
  let lastActivity = Date.now();
  let lastReaction = 0;
  let feedbackUntil = 0;
  const react = (kind: Mood, text: string) => { setMood(kind); setMessage(text); };
  const activity = (event: Event) => {
   lastActivity = Date.now();
   if (Date.now() < feedbackUntil || Date.now() - lastReaction < 5000) return;
   lastReaction = Date.now();
   if (event.type === "input") react("coding", "One small step at a time. You’ve got this.");
   else if (event.type === "scroll") react("reading", "Take your time with the examples.");
   else react("happy", "Welcome back! Ready for another small step?");
  };
  const feedback = (event: Event) => {
   const tone = (event as CustomEvent<{ tone: string }>).detail.tone;
   feedbackUntil = Date.now() + 10000;
   react(tone === "success" ? "celebrating" : tone === "error" ? "confused" : "reading", tone === "success" ? "Nice progress! Keep building on it." : tone === "error" ? "Mistakes help us learn. Read the feedback and try one small change." : "Check the feedback for your next step.");
  };
  react("waving", pathname.startsWith("/learn/") ? "Read, watch, then try the Lab. I’m here with you." : pathname.startsWith("/u/") ? "Your profile shows how far you’ve come." : pathname.startsWith("/admin") ? "Here you can manage students and inspect progress." : "Choose your next open lesson on the dashboard.");
  window.addEventListener("input", activity);
  window.addEventListener("scroll", activity, { passive: true });
  window.addEventListener("pointerdown", activity);
  window.addEventListener("syntaxlab:feedback", feedback);
  const timer = window.setInterval(() => {
   if (document.hidden) return;
   if (Date.now() - lastActivity > 60000) react("sleeping", "Take a breath. I’ll be here when you’re ready.");
   else if (document.activeElement?.tagName !== "TEXTAREA" && document.activeElement?.tagName !== "INPUT") setSide(s => !s);
  }, 20000);
  return () => {
   clearInterval(timer);
   window.removeEventListener("input", activity);
   window.removeEventListener("scroll", activity);
   window.removeEventListener("pointerdown", activity);
   window.removeEventListener("syntaxlab:feedback", feedback);
  };
 }, [pathname, touring, rest]);
 async function advance() {
  if (busy || step === null) return;
  if (replay !== null) { setReplay(replay === BUDDY_TOUR.length-1 ? null : replay + 1); return; }
  setBusy(true); setError("");
  // Show the next explanation immediately while its checkpoint saves.
  setStep(step + 1);
  try {
   const response = await fetch("/api/buddy", { method: "POST", signal: AbortSignal.timeout(15000), headers: { "Content-Type": "application/json" }, body: JSON.stringify({ step }) });
   const data = await response.json();
   if (!response.ok) throw new Error(data.error);
   setStep(data.step);
  } catch (e) { setStep(step); setError(e instanceof Error ? e.message : "Could not save. Please retry."); }
  finally { setBusy(false); }
 }
 return <>
  {touring && <BuddySpotlight index={activeStep ?? 0} firstLessonSlug={firstLessonSlug} busy={busy} loading={step===null} error={error} onNext={() => void advance()} onRetry={() => setRetry(r=>r+1)}/>}
  {!touring && <aside className={`platform-buddy ${side ? "buddy-left" : ""}`} aria-label="Byte learning buddy">
   {open && <div className="buddy-bubble mb-2 rounded-2xl border border-lime/30 p-4 shadow-xl">
    <p role="status" className="text-sm leading-6">{rest ? "I’m resting. Tap Wake Byte when you want company." : message}</p>
    <div className="mt-3 flex flex-wrap gap-2">
     <button className="btn btn-ghost text-xs" onClick={() => { setReplay(0); setOpen(false); }}>Replay guide</button>
     <button className="btn btn-ghost text-xs" onClick={() => setRest(r => !r)}>{rest ? "Wake Byte" : "Rest"}</button>
     <button className="btn btn-ghost text-xs" onClick={() => setOpen(false)}>Close</button>
    </div>
   </div>}
   <button className="buddy-pet" aria-expanded={open} aria-label="Talk to Byte, your learning buddy" onClick={() => { setOpen(o => !o); }}>
    <img src={`/buddy/${rest ? "sleeping" : mood}.svg`} width="82" height="82" alt="" />
    <span className="rounded-full bg-paper px-2 py-1 text-xs text-ink">Byte {rest ? "· zzz" : "· chat"}</span>
   </button>
  </aside>}
 </>;
}
