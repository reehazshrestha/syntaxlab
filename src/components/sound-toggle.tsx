"use client";

import { useEffect, useState } from "react";
import { isSoundEnabled, setSoundEnabled, SOUND_EVENT } from "@/lib/sound";

export function SoundToggle() {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    setEnabled(isSoundEnabled());
    function onSound(event: Event) {
      setEnabled((event as CustomEvent<boolean>).detail);
    }
    window.addEventListener(SOUND_EVENT, onSound);
    return () => window.removeEventListener(SOUND_EVENT, onSound);
  }, []);

  return (
    <button
      type="button"
      onClick={() => setSoundEnabled(!enabled)}
      className="theme-toggle"
      aria-label={enabled ? "Mute alert sounds" : "Unmute alert sounds"}
      aria-pressed={enabled}
      title={enabled ? "Sound on" : "Sound muted"}
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M4 9.5h3l4-3.5v12l-4-3.5H4z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        {enabled ? (
          <path
            d="M15 9a4 4 0 0 1 0 6M17.5 6.5a7.5 7.5 0 0 1 0 11"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M15.5 9.5l5 5m0-5l-5 5"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        )}
      </svg>
    </button>
  );
}
