"use client";
import { useEffect, useRef, useState } from "react";
import { clipElapsed, clipSeekMax, clipTime, loadYouTube, type YouTubePlayer } from "@/lib/youtube";
type Segment = { title: string; start_sec: number; end_sec: number };
function BoundedClip({ videoId, clip }: { videoId: string; clip: Segment }) {
  const mount = useRef<HTMLDivElement>(null);
  const player = useRef<YouTubePlayer | null>(null);
  const [started,setStarted] = useState(false);
  const [finished,setFinished] = useState(false);
  const [ready,setReady] = useState(false);
  const [playing,setPlaying] = useState(false);
  const [elapsed,setElapsed] = useState(0);
  const [error,setError] = useState("");
  const duration = clip.end_sec - clip.start_sec;
  const seekMax = clipSeekMax(duration);
  const seekValue = Math.min(clipElapsed(elapsed, 0, duration), seekMax);
  useEffect(() => {
    if (!started || finished || !mount.current) return;
    let cancelled = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    let instance: YouTubePlayer | null = null;
    const readyTimeout = setTimeout(() => { if (!cancelled) setError("The video did not load. Check your connection and retry."); },30000);
    const container = mount.current;
    function finish() { instance?.pauseVideo(); setFinished(true); setPlaying(false); setElapsed(duration); }
    loadYouTube().then(api => {
      if (cancelled) return;
      const target = document.createElement("div"); container.replaceChildren(target);
      instance = new api.Player(target, {
        host: "https://www.youtube-nocookie.com", videoId, width: "100%", height: "100%",
        playerVars: { start: clip.start_sec, end: clip.end_sec, controls: 0, disablekb: 1, rel: 0, playsinline: 1, cc_load_policy: 1, origin: window.location.origin },
        events: {
          onReady: ({ target: p }) => {
            if (cancelled) return;
            p.getIframe().title = clip.title;
            clearTimeout(readyTimeout); setReady(true);
            // The API receives an end boundary for every load, including seeking.
            p.loadVideoById({ videoId, startSeconds: clip.start_sec, endSeconds: clip.end_sec });
            timer = setInterval(() => {
              if (cancelled || !instance) return;
              const current = instance.getCurrentTime();
              if (!Number.isFinite(current)) return;
              setElapsed(clipElapsed(current, clip.start_sec, clip.end_sec));
              if (current >= clip.end_sec - 0.15) finish();
              else if (current < clip.start_sec - 0.5 && instance.getPlayerState() === 1) {
                instance.loadVideoById({ videoId, startSeconds: clip.start_sec, endSeconds: clip.end_sec });
              }
            }, 200);
          },
          onStateChange: ({ data }) => { if (cancelled) return; setPlaying(data === 1); if (data === 0) finish(); },
          onError: () => { if (!cancelled) setError("This clip could not play. Check your connection and try again."); },
        },
      });
      player.current = instance;
    }).catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : "Could not load video"); });
    return () => { cancelled = true; clearTimeout(readyTimeout); clearInterval(timer); instance?.destroy(); player.current = null; container.replaceChildren(); };
  }, [started,finished,videoId,clip.start_sec,clip.end_sec,clip.title,duration]);
  function restart() { setReady(false); setError(""); setElapsed(0); setFinished(false); setStarted(true); }
  return <div className="panel overflow-hidden">
    <div className="border-b border-line p-3"><h3 className="text-sm">{clip.title}</h3><p className="text-xs text-muted">{clipTime(duration)} clip · source {clipTime(clip.start_sec)}–{clipTime(clip.end_sec)}</p></div>
    {!started || finished ? <button type="button" onClick={restart} aria-label={`${finished ? "Replay" : "Play"} ${clip.title}`} className="relative grid aspect-video w-full place-items-center bg-void text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}<img src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
      <span className="relative rounded-full border border-white/40 bg-black/70 px-5 py-3">{finished ? "✓ Clip complete · Replay" : "▶ Play this clip"}</span>
    </button> : <div ref={mount} className="aspect-video min-h-[200px] w-full bg-void" />}
    {started && !finished && <div className="space-y-3 p-3">
      {error ? <p role="alert" className="text-sm text-rust">{error} <button className="underline" onClick={() => { setStarted(false); setError(""); setReady(false); }}>Retry</button></p> : <>
        {!ready && <p role="status" className="text-sm text-muted">Loading this chapter…</p>}
        <div className="flex items-center gap-3"><button type="button" className="btn btn-ghost" disabled={!ready} onClick={() => { if (playing) player.current?.pauseVideo(); else player.current?.playVideo(); }}>{playing ? "Pause" : "Play"}</button><span className="font-mono text-xs">{clipTime(elapsed)} / {clipTime(duration)}</span><label className="ml-auto text-xs">Volume <input aria-label="Video volume" type="range" min={0} max={100} defaultValue={100} className="w-20" onChange={e => player.current?.setVolume(Number(e.target.value))}/></label></div>
        <input type="range" aria-label="Position within this clip" disabled={!ready} min={0} max={seekMax} value={seekValue} step={1} className="w-full" onChange={e => { const position = clip.start_sec + Math.min(clipElapsed(Number(e.target.value), 0, duration), seekMax); player.current?.loadVideoById({ videoId, startSeconds: position, endSeconds: clip.end_sec }); setElapsed(position-clip.start_sec); }}/>
      </>}
    </div>}
  </div>;
}
export function VideoFacade(props: { videoId: string; title: string; startSec: number | null; endSec: number | null; segments?: Segment[] }) {
  const clips = (props.segments?.length ? props.segments : [{ title: props.title, start_sec: props.startSec ?? 0, end_sec: props.endSec ?? 0 }]).filter(c => Number.isFinite(c.start_sec) && Number.isFinite(c.end_sec) && c.start_sec >= 0 && c.end_sec > c.start_sec);
  const [selected,setSelected] = useState(0);
  const clip = clips[selected] ?? clips[0];
  if (!clip) return <p className="panel p-5 text-muted">No chapter clip is available yet. Use the lesson notes to continue.</p>;
  return <div className="space-y-3">
    <p className="text-sm text-muted">Only this lesson’s chapters play here. Each clip stops at its endpoint.</p>
    {clips.length > 1 && <div className="flex flex-wrap gap-2" aria-label="Lesson chapters">{clips.map((c,i) => <button type="button" key={c.start_sec} aria-pressed={selected===i} className={`btn ${selected===i ? "btn-lime" : "btn-ghost"}`} onClick={() => setSelected(i)}>{i+1}. {c.title} · {clipTime(c.end_sec-c.start_sec)}</button>)}</div>}
    <BoundedClip key={`${props.videoId}-${clip.start_sec}`} videoId={props.videoId} clip={clip}/>
  </div>;
}
