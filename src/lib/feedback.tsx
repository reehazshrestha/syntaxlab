"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { playSound } from "@/lib/sound";

export type ToastTone = "success" | "error" | "warning" | "info";

type Toast = {
  id: number;
  tone: ToastTone;
  title: string;
  message?: string;
  leaving?: boolean;
};

type ToastInput = { title: string; message?: string };

type FeedbackApi = {
  toast: (tone: ToastTone, input: ToastInput) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
};

const FeedbackContext = createContext<FeedbackApi | null>(null);

const TONE_TTL: Record<ToastTone, number> = {
  success: 4000,
  info: 4200,
  warning: 5200,
  error: 6500,
};

const TONE_ICON: Record<ToastTone, string> = {
  success: "M5 13l4 4L19 7",
  error: "M6 6l12 12M18 6L6 18",
  warning: "M12 8v5m0 3.5v.5",
  info: "M12 11v6m0-10v.5",
};

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const seq = useRef(0);

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    // The leave transition is 240ms; remove after it completes.
    window.setTimeout(() => {
      setItems((current) => current.filter((t) => t.id !== id));
    }, 260);
  }, []);

  const toast = useCallback(
    (tone: ToastTone, input: ToastInput) => {
      window.dispatchEvent(new CustomEvent("syntaxlab:feedback", { detail: { tone } }));
      const id = ++seq.current;
      setItems((current) => [...current.slice(-2), { id, tone, ...input }]);
      playSound(tone);
      window.setTimeout(() => dismiss(id), TONE_TTL[tone]);
    },
    [dismiss],
  );

  const api = useMemo<FeedbackApi>(
    () => ({
      toast,
      success: (title, message) => toast("success", { title, message }),
      error: (title, message) => toast("error", { title, message }),
      warning: (title, message) => toast("warning", { title, message }),
      info: (title, message) => toast("info", { title, message }),
    }),
    [toast],
  );

  return (
    <FeedbackContext.Provider value={api}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        {items.map((item) => (
          <ToastCard key={item.id} toast={item} onDismiss={() => dismiss(item.id)} />
        ))}
      </div>
    </FeedbackContext.Provider>
  );
}

function ToastCard({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  return (
    <div className={`toast toast-${toast.tone}`} data-leaving={toast.leaving ? "true" : "false"}>
      <span className="toast-icon" aria-hidden="true">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
          <path
            d={TONE_ICON[toast.tone]}
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="toast-title">{toast.title}</span>
        {toast.message && <span className="toast-message">{toast.message}</span>}
      </span>
      <button type="button" className="toast-close" onClick={onDismiss} aria-label="Dismiss alert">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
      <span className="toast-timer" style={{ animationDuration: `${TONE_TTL[toast.tone]}ms` }} aria-hidden="true" />
    </div>
  );
}

export function useFeedback(): FeedbackApi {
  const api = useContext(FeedbackContext);
  if (!api) {
    throw new Error("useFeedback must be used inside <FeedbackProvider>");
  }
  return api;
}

/** Keeps the tab title honest while a run/grading operation is in flight. */
export function usePendingTitle(pending: boolean, label: string) {
  useEffect(() => {
    if (!pending) return;
    const previous = document.title;
    document.title = `${label} — SyntaxLab`;
    return () => {
      document.title = previous;
    };
  }, [pending, label]);
}
