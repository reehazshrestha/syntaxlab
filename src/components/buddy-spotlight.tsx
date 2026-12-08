"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BUDDY_TOUR } from "@/lib/buddy-tour";
type Box = { left: number; top: number; width: number; height: number };
export function BuddySpotlight({ index, firstLessonSlug, busy, loading, error, onNext, onRetry }: {
 index: number; firstLessonSlug: string | null; busy: boolean; loading: boolean; error: string; onNext: () => void; onRetry: () => void;
}) {
 const router = useRouter(); const pathname = usePathname();
 const dialog = useRef<HTMLDialogElement>(null);
 const bubble = useRef<HTMLDivElement>(null);
 const next = useRef<HTMLButtonElement>(null);
 const [box,setBox] = useState<Box | null>(null);
 const [position,setPosition] = useState({ left: 12, top: 100 });
 const [missing,setMissing] = useState(false);
 const [reposition,setReposition] = useState(0);
 const step = BUDDY_TOUR[Math.min(index,BUDDY_TOUR.length-1)];
 const route = step.route === "lesson" && firstLessonSlug ? `/learn/${firstLessonSlug}` : step.route === "leaderboard" ? "/leaderboard" : "/";
 useEffect(() => {
  const previous = document.activeElement as HTMLElement | null;
  dialog.current?.showModal();
  const old = document.body.style.overflow; document.body.style.overflow="hidden";
  return () => { dialog.current?.close(); document.body.style.overflow=old; previous?.focus(); };
 }, []);
 useEffect(() => { if (!busy) next.current?.focus({ preventScroll: true }); }, [index,busy,loading,!!box]);
 useEffect(() => {
  if (loading) return;
  router.prefetch(route);
  setBox(null);setMissing(false);
  if (pathname !== route) { router.push(route,{scroll:false}); return; }
  let cancelled=false; let frame=0; let scrolledTarget: HTMLElement | undefined; let sectionSent=false;
  const find = (name: string) => [...document.querySelectorAll<HTMLElement>(`[data-tour="${name}"]`)].find(el => el.getBoundingClientRect().width>0 && el.getBoundingClientRect().height>0);
  const update = () => {
   frame=0;if(cancelled)return;
   if (step.tab && !sectionSent && find(`tab-${step.tab}`)) { sectionSent=true;window.dispatchEvent(new CustomEvent("syntaxlab:tour-section",{detail:{tab:step.tab}})); }
   if ((step.target==="profile-link" || step.target==="settings") && window.innerWidth<1024) {
    const menu=document.querySelector<HTMLDetailsElement>(".mobile-menu"); if(menu && !menu.open)menu.open=true;
   } else { const menu=document.querySelector<HTMLDetailsElement>(".mobile-menu");if(menu?.open)menu.open=false; }
   const target=find(step.target) ?? (step.fallback ? find(step.fallback) : undefined);
   if(!target)return;
   if(scrolledTarget!==target){scrolledTarget=target;target.scrollIntoView({block:target.getBoundingClientRect().height>180 ? "start" : "center",behavior:"instant"});}
   const rect=target.getBoundingClientRect();
   const left=Math.max(6,rect.left-5);const top=Math.max(6,rect.top-5);
   const width=Math.max(0,Math.min(window.innerWidth-left-6,rect.width+10));
   const height=Math.max(0,Math.min(180,window.innerHeight-top-6,rect.height+10));
   const nextBox={left,top,width,height};setBox(old=>old && Object.keys(nextBox).every(k=>old[k as keyof Box]===nextBox[k as keyof Box])?old:nextBox);
   const cardHeight=bubble.current?.offsetHeight ?? 280;const cardWidth=Math.min(370,window.innerWidth-24);
   let cardTop=top+height+20;
   if(cardTop+cardHeight>window.innerHeight-12)cardTop=top-cardHeight-20;
   if(cardTop<12)cardTop=Math.max(12,window.innerHeight-cardHeight-12);
   setPosition(old=>{const p={left:Math.max(12,Math.min(left,window.innerWidth-cardWidth-12)),top:cardTop};return old.left===p.left&&old.top===p.top?old:p;});
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};
  const observer=new MutationObserver(schedule);observer.observe(document.querySelector("main") ?? document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["hidden","open"]});
  const resize=new ResizeObserver(schedule);if(bubble.current)resize.observe(bubble.current);
  const timeout=window.setTimeout(()=>{if(!find(step.target) && !(step.fallback && find(step.fallback)))setMissing(true);},1500);
  window.addEventListener("resize",schedule);window.addEventListener("scroll",schedule,{passive:true});
  schedule();
  return()=>{cancelled=true;cancelAnimationFrame(frame);clearTimeout(timeout);observer.disconnect();resize.disconnect();window.removeEventListener("resize",schedule);window.removeEventListener("scroll",schedule);};
 },[index,pathname,route,router,step,loading,reposition]);
 return <dialog ref={dialog} className="buddy-walkthrough" aria-labelledby="byte-step-title" aria-describedby="byte-step-text" onCancel={e=>e.preventDefault()}>
  {box && <div aria-hidden="true" className="buddy-target-ring" style={box}/>}
  {box && <svg aria-hidden="true" className="buddy-pointer" width="100%" height="100%"><defs><marker id="byte-arrow" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="var(--color-lime)"/></marker></defs><path d={`M ${position.left+34} ${position.top < box.top ? position.top+(bubble.current?.offsetHeight ?? 250) : position.top} Q ${position.left+20} ${box.top+box.height/2} ${box.left+box.width/2} ${position.top < box.top ? box.top : box.top+box.height}`} stroke="var(--color-lime)" strokeWidth="2.5" fill="none" markerEnd="url(#byte-arrow)"/></svg>}
  <div ref={bubble} className="buddy-guide-bubble" style={box ? position : {left:12,top:12}}>
   <div className="flex items-center gap-3"><img src="/buddy/waving.svg" width="64" height="64" alt="Byte points to this section"/><p className="font-mono text-xs text-muted">BYTE’S BEGINNER GUIDE<br/>{index+1} / {BUDDY_TOUR.length}</p></div>
   <h2 id="byte-step-title" className="mt-2 text-xl">{step.title}</h2><p id="byte-step-text" className="mt-3 text-sm leading-6 text-muted">{step.text}</p>
   {loading && !error && <p role="status" className="mt-3 text-sm">Loading your guide…</p>}
   {!loading && !box && !missing && <p role="status" className="mt-3 text-sm">Finding this section…</p>}
   {missing && <p role="status" className="mt-3 text-sm text-muted">This section is not available on this page yet. You can retry or continue with Byte’s explanation.</p>}
   {error && <p role="alert" className="mt-3 text-sm text-rust">{error}</p>}
   <div className="mt-4 flex flex-wrap justify-end gap-2">{missing && <button className="btn btn-ghost" onClick={()=>setReposition(n=>n+1)}>Find section again</button>}<button ref={next} disabled={busy || (loading && !error) || (!loading && !box && !missing)} className="btn btn-lime" onClick={loading ? onRetry : onNext}>{busy ? "Saving…" : loading ? error ? "Retry guide" : "Loading…" : index===BUDDY_TOUR.length-1 ? "Start learning" : "Next →"}</button></div>
  </div>
 </dialog>;
}
