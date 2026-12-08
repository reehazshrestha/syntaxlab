"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import { highlightPython } from "@/lib/python-highlight";

export const TutorCodeBlock = memo(function TutorCodeBlock({ code, language = "python" }: { code: string; language?: string }) {
  const python = ["python", "py", "python3"].includes(language.toLowerCase());
  const highlighted = useMemo(() => python ? highlightPython(code) : null, [code, python]);
  const lineCount = Math.max(1, code.replace(/\n$/, "").split("\n").length);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy() {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(code);
      setCopyState("copied");
      timer.current = setTimeout(() => setCopyState("idle"), 2000);
    } catch { setCopyState("failed"); }
  }
  return <div className="tutor-code overflow-hidden rounded-xl border border-line">
    <div className="flex items-center justify-between gap-3 border-b border-line bg-ink/[0.03] px-3 py-2">
      <span className="font-mono text-[10px] uppercase tracking-wider text-muted">{python ? "Python" : language}</span>
      <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-ink hover:bg-ink/[0.07]" aria-label={copyState === "copied" ? "Code copied" : "Copy code"}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          {copyState === "copied" ? <path d="m5 12 4 4L19 6" strokeLinecap="round" strokeLinejoin="round" /> : <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></>}
        </svg>
        {copyState === "copied" ? "Copied" : "Copy"}
      </button>
    </div>
    <div className="tutor-code-scroll">
    <pre className="tutor-line-numbers" aria-hidden="true">{Array.from({ length: lineCount }, (_, index) => index + 1).join("\n")}</pre>
    <pre className="tutor-code-source" tabIndex={0} aria-label={`${python ? "Python" : language} code`}>
      {highlighted === null ? <code>{code}</code> : <code dangerouslySetInnerHTML={{ __html: highlighted }} />}
    </pre>
    </div>
    <span role="status" className={copyState === "failed" ? "block px-3 py-2 text-xs text-amber" : "sr-only"}>
      {copyState === "failed" ? "Copy is unavailable. Select the code and copy it manually." : copyState === "copied" ? "Code copied to clipboard." : ""}
    </span>
  </div>;
});
