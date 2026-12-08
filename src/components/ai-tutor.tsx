"use client";

import { useEffect, useState } from "react";
import { TutorMarkdown } from "@/components/tutor-markdown";
import { playSound } from "@/lib/sound";


const KEY_STORAGE = "syntaxlab.gemini.key";
const MODEL_STORAGE = "syntaxlab.gemini.model";

type HelperKind = "error" | "hint" | "review";

const ACTIONS: {
  kind: HelperKind;
  title: string;
  blurb: string;
  instruction: string;
  needs?: "error" | "solved";
}[] = [
  {
    kind: "error",
    title: "Explain error",
    blurb: "Plain-language read of the traceback and what to change first.",
    instruction:
      "Explain the error output below in plain language. Say what caused it and point at the line or value involved. Do not write the complete solution.",
    needs: "error",
  },
  {
    kind: "hint",
    title: "Give me a hint",
    blurb: "One small hint to help you work out the next step.",
    instruction:
      "Explain the bug you can see in this code, then ask exactly one guiding question that leads the student to the fix. Never reveal or write the full solution or the final function body.",
  },
  {
    kind: "review",
    title: "Review passing code",
    blurb: "Feedback on a solution that already passes every test.",
    instruction:
      "This code passes every test. Review it for correctness, readability and one concrete improvement. Do not rewrite it unless the student asks.",
    needs: "solved",
  },
];

export function AiTutor({
  lessonId,
  lessonTitle,
  challengePrompt,
  code,
  error,
  solved,
  usedAiHint,
  onHintUsed,
}: {
  lessonId: string;
  lessonTitle: string;
  challengePrompt: string;
  code: string;
  error: string | null;
  solved: boolean;
  usedAiHint: boolean;
  onHintUsed: () => void;
}) {
  const [remaining, setRemaining] = useState<number | null>(null);
  const [usageError, setUsageError] = useState(false);
  const [usageRetry, setUsageRetry] = useState(0);
  const [model, setModel] = useState("");
  const [models, setModels] = useState<string[]>([]);
  const [connecting, setConnecting] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [keyDraft, setKeyDraft] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [slow, setSlow] = useState(false);
  const [pending, setPending] = useState<HelperKind | null>(null);
  const [response, setResponse] = useState<{ title: string; text: string } | null>(null);
  const [messageTone, setMessageTone] = useState<"success" | "error">("error");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    try { setApiKey(localStorage.getItem(KEY_STORAGE) ?? ""); setModel(localStorage.getItem(MODEL_STORAGE) ?? ""); }
    catch { setMessage("Browser storage is blocked. You can connect for this tab, but the key will not be saved."); }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setUsageError(false);
    fetch(`/api/ai/gemini?lessonId=${encodeURIComponent(lessonId)}`, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]), cache: "no-store" })
      .then(async res => { if (!res.ok) throw new Error(); return res.json(); })
      .then(data => setRemaining(data.remaining))
      .catch(() => { if (!controller.signal.aborted) setUsageError(true); });
    return () => controller.abort();
  }, [lessonId, usageRetry]);

  useEffect(() => {
    if (!settingsOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setSettingsOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [settingsOpen]);

  useEffect(() => {
    setSlow(false);
    if (!pending && !connecting) return;
    const timer = window.setTimeout(() => setSlow(true), 6000);
    return () => window.clearTimeout(timer);
  }, [pending, connecting]);

  async function saveKey() {
    const trimmed = keyDraft.trim() || apiKey;
    if (!trimmed) { setMessageTone("error"); setMessage("Paste a key first."); return; }
    setConnecting(true); setMessage(null); setMessageTone("error");
    try {
      const res = await fetch("/api/ai/gemini", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "connect", apiKey: trimmed, model }), signal: AbortSignal.timeout(30_000) });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error ?? "Could not connect to Gemini.");
      setMessageTone("success"); playSound("success");
      setApiKey(trimmed); setModel(payload.model); setModels(payload.models); setKeyDraft("");
      try { localStorage.setItem(KEY_STORAGE,trimmed); localStorage.setItem(MODEL_STORAGE,payload.model); setMessage(`Connected to ${payload.model}. You can ask for a hint now.`); }
      catch { setMessage("Connected for this tab. Browser storage is blocked, so the key could not be saved."); }
      setSettingsOpen(false);
    } catch(e) { setMessageTone("error"); playSound("error"); setMessage(e instanceof TypeError ? "Could not reach the server. Check your connection and try again." : e instanceof SyntaxError ? "The server is temporarily unavailable. Please try again shortly." : e instanceof Error && e.name !== "TimeoutError" ? e.message : "Connection took too long. Please try again."); }
    finally { setConnecting(false); }
  }
  function removeKey() {
    try { localStorage.removeItem(KEY_STORAGE); localStorage.removeItem(MODEL_STORAGE); } catch { /* key is also cleared from memory */ }
    setApiKey(""); setModel(""); setModels([]); setResponse(null); setMessage(null); setSettingsOpen(false);
  }

  function openSettings() {
    setKeyDraft("");
    setMessage(null);
    setSettingsOpen(true);
  }

  async function requestHint(action: (typeof ACTIONS)[number]) {
    if (pending || connecting || (action.kind !== "review" && (remaining === null || remaining === 0 || usageError))) return;
    if (!apiKey || !model) {
      openSettings();
      return;
    }

    setMessageTone("error");
    setPending(action.kind);
    setMessage(null);
    setResponse(null);

    try {
      const activeModel = model;
      const res = await fetch("/api/ai/gemini", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(30_000),
        body: JSON.stringify({ action: "help", apiKey, model: activeModel, lessonId, kind: action.kind, code, error }),
      });
      const payload = await res.json();
      if (typeof payload.remaining === "number") setRemaining(payload.remaining);
      if (!res.ok) throw new Error(payload.error ?? "Gemini could not answer. Please try again.");
      if (typeof payload.model === "string" && payload.model !== model) {
        setModel(payload.model);
        setModels(current => current.includes(payload.model) ? current : [payload.model,...current]);
        try { localStorage.setItem(MODEL_STORAGE,payload.model); } catch { /* session-only */ }
      }
      if (payload.usedAiHint && !usedAiHint) onHintUsed();
      setResponse({ title: action.title, text: payload.text });
      playSound("info");
    } catch(e) {
      playSound("error");
      setMessage(e instanceof TypeError ? "Could not reach the server. Check your connection and try again." : e instanceof SyntaxError ? "The server is temporarily unavailable. Please try again shortly." : e instanceof Error && e.name !== "TimeoutError" ? e.message : "Gemini took too long. Please try again.");
    } finally {
      setPending(null);
      setUsageRetry(value => value + 1);
    }
  }

  return (
    <>
      <div data-spotlight className="panel">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em]">
            <span
              className="size-1.5 rounded-full bg-iris shadow-[0_0_10px_var(--color-iris)]"
              aria-hidden="true"
            />
            Gemini helper
          </h2>
          <button
            type="button"
            onClick={openSettings}
            className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted transition-colors hover:text-lime"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"
                stroke="currentColor"
                strokeWidth="1.7"
              />
              <path
                d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            settings
          </button>
        </div>

        <div className="space-y-2 px-4 py-4">
          {!apiKey && (
            <p className="rounded-xl border border-iris/25 bg-iris/[0.06] px-3 py-2 text-[12px] leading-relaxed text-ink/70">
              Add your Gemini key in settings, then test the connection. Your key is saved in this browser. The app passes it to Google when you ask for help and does not store it on the server.
            </p>
          )}

          <div className="feedback-glass px-3 py-2 text-sm" role="status">
            {usageError ? <>Could not check your hint allowance. <button type="button" className="underline" onClick={() => setUsageRetry(value => value + 1)}>Try again</button></> : remaining === null ? "Checking hint allowance…" : `${remaining} of 5 hints left for this lesson.`}
            <p className="mt-1 text-xs text-muted">Hints and error explanations share this limit. Failed requests do not use a hint. Reviews and connection tests are separate.</p>
            {remaining === 0 && <p className="mt-2 text-sm text-amber">All hints used. You can still use the notes, video, and code tests.</p>}
          </div>
          <div className="grid gap-2">
            {ACTIONS.map((action) => {
              const limited = action.kind !== "review" && (remaining === 0 || remaining === null || usageError);
              const blocked = limited || (action.needs === "solved" && !solved) || (action.kind !== "review" && solved) || (action.needs === "error" && !error);
              return (
                <button
                  key={action.kind}
                  type="button"
                  onClick={() => void requestHint(action)}
                  disabled={Boolean(pending) || connecting || blocked}
                  aria-busy={pending === action.kind}
                  className={`group rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    pending === action.kind
                      ? "border-iris/50 bg-iris/[0.09]"
                      : "border-line bg-ink/[0.02] hover:border-ink/25 hover:bg-ink/[0.05]"
                  } ${blocked ? "cursor-not-allowed opacity-45" : ""}`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink">
                      {action.title}
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
                      {pending === action.kind ? "thinking…" : blocked ? (limited ? remaining === 0 ? "limit reached" : "checking limit" : solved ? "use review" : action.needs === "error" ? "run code first" : "solve first") : "ask →"}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-muted">
                    {action.blurb}
                  </span>
                </button>
              );
            })}
          </div>

          {message && (
            <p role={messageTone === "success" ? "status" : "alert"} className={`rounded-xl border px-3 py-2 text-sm leading-relaxed ${messageTone === "success" ? "border-lime/40 bg-lime/[0.08] text-lime" : "border-rust/40 bg-rust/[0.08] text-rust"}`}>
              {message}
            </p>
          )}

          {pending && <p role="status" className="flex items-center gap-2 text-sm text-muted"><span className="busy-spinner" aria-hidden="true" />{slow ? "Still waiting for Gemini. This request will stop shortly if it cannot finish." : "Asking Gemini for one small next step…"}</p>}

          {response && (
            <div className="rise rounded-xl border border-iris/30 bg-iris/[0.07] px-3 py-2.5">
              <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
                {response.title}
              </p>
              <TutorMarkdown text={response.text} />
            </div>
          )}

          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
            <span>{usedAiHint ? "Used Gemini for hints" : "No Gemini hint used"}</span>
            <span aria-hidden="true">·</span>
            <span className={usedAiHint ? "text-amber" : "text-lime"}>
              {usedAiHint ? "100 xp reward" : "125 xp reward"}
            </span>
          </p>
        </div>
      </div>

      {settingsOpen && (
        <div
          className="settings-overlay fixed inset-0 z-50 grid place-items-center bg-void/70 p-3 sm:p-4 backdrop-blur-sm"
          role="presentation"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ai-settings-title"
            className="settings-dialog panel raised w-full max-w-md overflow-y-auto p-5 sm:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">AI helper settings</p>
                <h2 id="ai-settings-title" className="display mt-1 text-2xl">
                  Connect Gemini
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close settings"
                className="grid size-8 place-items-center rounded-full border border-line text-muted transition-colors hover:border-ink/30 hover:text-ink"
              >
                ✕
              </button>
            </div>

            <p className="mt-3 text-[13px] leading-relaxed text-muted">
              Paste a Gemini API key from Google AI Studio. The app tests the connection and finds an available model. The key is saved in this browser and sent through the app to Google only when needed. The server does not save it.
            </p>

            <input
              type="password"
              value={keyDraft}
              onChange={(event) => setKeyDraft(event.target.value)}
              placeholder={apiKey ? "•••••••••••• (saved)" : "AIza…"}
              aria-label="Gemini API key"
              className="field mt-4"
              autoComplete="off"
            />

            {models.length > 0 && <label className="mt-3 block text-sm">Gemini model<select className="field mt-1" value={model} onChange={e => setModel(e.target.value)}>{models.map(m => <option key={m} value={m}>{m}</option>)}</select></label>}
            <p className="mt-2 text-xs text-muted">Asking for a hint or an error explanation adds “Used Gemini for hints” to this lesson. Reviewing an already solved task does not add that label.</p>
            {message && <p role={messageTone === "success" ? "status" : "alert"} className={`mt-2 text-sm ${messageTone === "success" ? "text-lime" : "text-rust"}`}>{message}</p>}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted underline transition-colors hover:text-lime"
              >
                get a key ↗
              </a>
              <div className="flex items-center gap-2">
                {apiKey && (
                  <button
                    type="button"
                    onClick={removeKey}
                    className="font-mono text-[9px] uppercase tracking-[0.1em] text-muted underline transition-colors hover:text-rust"
                  >
                    remove
                  </button>
                )}
                <button type="button" disabled={connecting} aria-busy={connecting} className="btn btn-lime" onClick={saveKey}>
                  {connecting ? "Testing…" : "Test & save"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
