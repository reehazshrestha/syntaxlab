/** Opportunistic work only: never preload on constrained connections or devices. */
export function canWarmInBackground() {
  if (typeof window === "undefined" || document.visibilityState !== "visible" || !navigator.onLine) return false;
  const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  return !device.connection?.saveData
    && !["slow-2g", "2g", "3g"].includes(device.connection?.effectiveType ?? "")
    && (device.deviceMemory ?? 8) > 4
    && (device.hardwareConcurrency || 8) > 4
    && document.documentElement.dataset.lite !== "true";
}

/** Wait for initial resources, a quiet interval, and then the browser's idle time. */
export function scheduleBackgroundWork(work: () => void, delay = 1200) {
  let cancelled = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let idle: number | undefined;
  function schedule() {
    timer = setTimeout(() => {
      if (cancelled || !canWarmInBackground()) return;
      const run = () => { if (!cancelled && canWarmInBackground()) work(); };
      if ("requestIdleCallback" in window) idle = window.requestIdleCallback(run);
      else run();
    }, delay);
  }
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
  return () => {
    cancelled = true;
    clearTimeout(timer);
    if (idle !== undefined) window.cancelIdleCallback(idle);
    window.removeEventListener("load", schedule);
  };
}

const warmed = new Map<string, number>();
export function warmRoute(href: string, prefetch: (href: string) => void) {
  if (!canWarmInBackground() || !href.startsWith("/") || href.startsWith("//") || href.startsWith("/api/") || href.includes("#")) return;
  const now = Date.now();
  if (now - (warmed.get(href) ?? 0) < 30_000) return;
  // Bound memory and allow fresh progress/auth payloads after a short interval.
  if (warmed.size >= 32) warmed.delete(warmed.keys().next().value!);
  warmed.set(href, now);
  try { prefetch(href); } catch { warmed.delete(href); /* Navigation remains available. */ }
}
