"use client";

import { CodeEditor } from "@/components/code-editor";
import { memo, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { RunResult, RuntimeStatus } from "@/hooks/use-python-runner";

type Run = (code: string) => Promise<RunResult>;

const RUNNABLE = /\blanguage-python(-run)?\b/;

function Snippet({ code, run, status }: { code: string; run: Run; status: RuntimeStatus }) {
  const [draft, setDraft] = useState(code);
  const [result, setResult] = useState<RunResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const [pending, setPending] = useState(false);

  async function execute() {
    setPending(true);
    try { setResult(await run(draft)); }
    catch (e) { setResult({ ok: false, error: e instanceof Error ? e.message : "Execution failed", stdout: "", tests: [] }); }
    finally { setPending(false); }
  }

  return (
    <div className="not-prose overflow-hidden rounded-2xl border border-white/12 bg-[#070910] text-[#eef2ea] shadow-[inset_0_1px_0_rgba(255,255,255,.05),0_24px_50px_-32px_rgba(0,0,0,1)]">
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.02] px-3.5 py-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/50">
          python
        </span>
        <div className="flex items-center gap-3">
        <button type="button" className="font-mono text-xs text-white/70" onClick={async () => {
          try { await navigator.clipboard.writeText(draft); setCopied(true); setCopyError(""); setTimeout(() => setCopied(false), 1800); }
          catch { setCopyError("Copy unavailable. Select the code to copy it."); }
        }}>{copied ? "Copied" : "Copy"}</button>
        <button
          type="button"
          onClick={execute}
          disabled={pending || status === "loading"}
          className="rounded-full border border-lime/30 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-lime transition-opacity hover:border-lime/60 hover:opacity-80 disabled:opacity-50"
        >
          {pending ? "running…" : status === "loading" ? "Preparing Python…" : "▶ Run example"}
        </button>
        </div>
      </div>
      <div className="bg-paper text-ink"><CodeEditor ariaLabel="Editable Python example" value={draft} onChange={value => { if (!pending) { setDraft(value); setResult(null); } }} minHeightClass="min-h-[8rem]" /></div>
      <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-2 text-xs text-white/70">
        <span>Change a value, predict the output, then run it.</span>
        <button type="button" disabled={pending} className="shrink-0 underline" onClick={() => { setDraft(code); setResult(null); }}>Reset example</button>
      </div>
      {copyError && <p role="status" className="px-4 text-sm text-white/70">{copyError}</p>}
      {result && (
        <div className="border-t border-white/10 bg-white/[0.02] px-4 py-3 font-mono text-[12px] leading-5">
          {result.error ? (
            <pre className="whitespace-pre-wrap text-[#ff9b7a]">{result.error}</pre>
          ) : (
            <pre className="whitespace-pre-wrap text-white/85">
              {result.stdout.trim() ? result.stdout : "(no output)"}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}

export const MarkdownDoc = memo(function MarkdownDoc({
  markdown,
  run,
  status,
}: {
  markdown: string;
  run: Run;
  status: RuntimeStatus;
}) {
  const sections = useMemo(() => {
    const parts = markdown.split(/(?=^## )/m);
    const intro = parts[0].startsWith("## ") ? "" : parts.shift() ?? "";
    return { intro, pages: parts.map(part => ({ title: part.match(/^## (.+)/)?.[1] ?? "Lesson", text: part })) };
  }, [markdown]);
  const [page, setPage] = useState(0);
  const current = Math.min(page, Math.max(0, sections.pages.length - 1));
  function go(index: number) {
    setPage(index);
    document.getElementById("lesson-reader")?.scrollIntoView({ block: "start", behavior: "instant" });
  }
  return (
    <div id="lesson-reader" className="doc scroll-mt-40">
      {sections.pages.length > 1 && <nav aria-label="Topics in this lesson" className="not-prose mb-6 rounded-xl border border-line p-4">
        <p className="mb-3 text-xs text-muted">In this lesson · {current + 1} of {sections.pages.length}</p>
        <div className="flex flex-wrap gap-2">{sections.pages.map((section, index) => <button key={index} type="button" aria-current={current === index ? "step" : undefined} onClick={() => go(index)} className={`rounded-lg border px-3 py-2 text-left text-xs ${current === index ? "border-lime bg-lime/10 text-ink" : "border-line text-muted"}`}>{index + 1}. {section.title}</button>)}</div>
      </nav>}
      <div key={current}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre({ children }) {
            const child = Array.isArray(children) ? children[0] : children;
            const props = (child as { props?: { className?: string; children?: unknown } } | null)
              ?.props;
            const className = props?.className ?? "";

            // Any fenced ```python block is runnable, with or without the -run suffix.
            if (typeof className === "string" && RUNNABLE.test(className)) {
              const code = String(props?.children ?? "").replace(/\n$/, "");
              return <Snippet code={code} run={run} status={status} />;
            }
            return <pre>{children}</pre>;
          },
        }}
      >
        {sections.intro + (sections.pages.length ? sections.pages[current].text : "")}
      </ReactMarkdown>
      </div>
      {sections.pages.length > 1 && <nav aria-label="Move through lesson topics" className="not-prose mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <button type="button" className="btn btn-ghost" disabled={current === 0} onClick={() => go(current - 1)}>← Previous topic</button>
        {current < sections.pages.length - 1 ? <button type="button" className="btn btn-lime" onClick={() => go(current + 1)}>Next: {sections.pages[current + 1].title} →</button> : <p className="text-sm text-muted">Ready? Open Quiz to check what you learned.</p>}
      </nav>}
    </div>
  );
});
