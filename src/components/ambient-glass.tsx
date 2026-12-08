"use client";

import { useEffect } from "react";

// Ambient light rig for the glass theme.
// - Drifting aurora blobs sit behind all content.
// - The body tracks the pointer so glass edges catch the light.
// - Every [data-spotlight] surface gets a local specular highlight.
// - The sticky nav gains a lime edge once the page scrolls.
export function AmbientGlass() {
  useEffect(() => {
    let frame = 0;
    let spotlight: HTMLElement | null = null;

    function paint() {
      frame = 0;
      if (!spotlight) return;
      const rect = spotlight.getBoundingClientRect();
      const x = Number(spotlight.dataset.pointerX ?? "0");
      const y = Number(spotlight.dataset.pointerY ?? "0");
      spotlight.style.setProperty("--mx", `${x - rect.left}px`);
      spotlight.style.setProperty("--my", `${y - rect.top}px`);
    }

    function onMove(event: PointerEvent) {
      const target =
        (event.target as Element | null)?.closest?.<HTMLElement>("[data-spotlight]") ?? null;
      if (target !== spotlight) spotlight = target;
      if (spotlight) {
        spotlight.dataset.pointerX = String(event.clientX);
        spotlight.dataset.pointerY = String(event.clientY);
        if (!frame) frame = requestAnimationFrame(paint);
      }
    }

    function onLeave() {
      spotlight = null;
    }

    function onScroll() {
      document.body.dataset.scrolled = window.scrollY > 16 ? "true" : "false";
    }

    // Touch devices get no pointer spotlight: skip the per-move work entirely.
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const trackPointer = finePointer.matches;

    if (trackPointer) {
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerleave", onLeave, { passive: true });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    return () => {
      cancelAnimationFrame(frame);
      if (trackPointer) {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerleave", onLeave);
      }
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div className="aurora" aria-hidden="true">
      <div className="aurora-blob" />
      <div className="aurora-blob" />
      <div className="aurora-blob" />
    </div>
  );
}
