export type YouTubePlayer = {
  loadVideoById(clip: { videoId: string; startSeconds: number; endSeconds: number }): void;
  playVideo(): void; pauseVideo(): void; destroy(): void;
  getCurrentTime(): number; getPlayerState(): number; setVolume(volume: number): void;
  getIframe(): HTMLIFrameElement;
};
type PlayerOptions = {
  videoId: string; host: string; width: string; height: string;
  playerVars: Record<string, string | number>;
  events: { onReady(event: { target: YouTubePlayer }): void; onStateChange(event: { data: number; target: YouTubePlayer }): void; onError(): void };
};
type YouTubeAPI = { Player: new (element: HTMLElement, options: PlayerOptions) => YouTubePlayer };
declare global { interface Window { YT?: YouTubeAPI; onYouTubeIframeAPIReady?: () => void } }
let pending: Promise<YouTubeAPI> | null = null;
export function loadYouTube(): Promise<YouTubeAPI> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (pending) return pending;
  pending = new Promise<YouTubeAPI>((resolve, reject) => {
    const script = document.createElement("script");
    const prior = window.onYouTubeIframeAPIReady;
    const timeout = setTimeout(() => { script.remove(); pending = null; reject(new Error("Video player timed out. Please retry.")); }, 20_000);
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timeout); prior?.();
      if (window.YT?.Player) resolve(window.YT); else { pending = null; reject(new Error("Video player unavailable")); }
    };
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => { clearTimeout(timeout); script.remove(); pending = null; reject(new Error("Could not load the video player. Check your connection.")); };
    document.head.appendChild(script);
  });
  return pending;
}
/** Provider time can be undefined/NaN while an iframe is starting or changing clips. */
export function clipElapsed(current: number, start: number, end: number): number {
  if (!Number.isFinite(current) || !Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0;
  return Math.max(0, Math.min(end - start, current - start));
}
export function clipSeekMax(duration: number): number {
  return Number.isFinite(duration) ? Math.max(0, duration - 1) : 0;
}
export function clipTime(seconds: number) {
  const value = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2,"0")}`;
}
