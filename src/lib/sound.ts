"use client";

/**
 * Tiny Web Audio chimes — no audio files, no dependency.
 * Sounds are opt-out and persist in localStorage. Nothing plays until the
 * browser has had a user gesture, which is exactly when alerts appear.
 */

export type SoundName = "success" | "error" | "warning" | "info";

const STORAGE_KEY = "syntaxlab.sound";
export const SOUND_EVENT = "syntaxlab:sound";

let context: AudioContext | null = null;

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
  } catch {
    /* private mode — keep the session value only */
  }
  window.dispatchEvent(new CustomEvent(SOUND_EVENT, { detail: enabled }));
  if (enabled) playSound("info");
}

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!context) context = new Ctor();
  if (context.state === "suspended") void context.resume();
  return context;
}

type Note = {
  frequency: number;
  /** seconds from now */
  at: number;
  duration: number;
  gain: number;
  type: OscillatorType;
};

const RECIPES: Record<SoundName, Note[]> = {
  // Two rising notes: "done".
  success: [
    { frequency: 659.25, at: 0, duration: 0.16, gain: 0.1, type: "triangle" },
    { frequency: 987.77, at: 0.1, duration: 0.24, gain: 0.09, type: "triangle" },
  ],
  // Low, short, never harsh.
  error: [
    { frequency: 246.94, at: 0, duration: 0.14, gain: 0.1, type: "sawtooth" },
    { frequency: 196.0, at: 0.11, duration: 0.2, gain: 0.08, type: "sawtooth" },
  ],
  warning: [
    { frequency: 523.25, at: 0, duration: 0.1, gain: 0.07, type: "sine" },
    { frequency: 523.25, at: 0.14, duration: 0.1, gain: 0.06, type: "sine" },
  ],
  info: [{ frequency: 783.99, at: 0, duration: 0.1, gain: 0.05, type: "sine" }],
};

export function playSound(name: SoundName) {
  if (!isSoundEnabled()) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  for (const note of RECIPES[name]) {
    const oscillator = ctx.createOscillator();
    const amp = ctx.createGain();
    const start = now + note.at;
    const end = start + note.duration;

    oscillator.type = note.type;
    oscillator.frequency.setValueAtTime(note.frequency, start);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(note.gain, start + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, end);

    oscillator.connect(amp);
    amp.connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(end + 0.02);
  }
}
