"use client";

import { PythonCode } from "@/components/python-code";
import { memo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { RunResult, RuntimeStatus } from "@/hooks/use-python-runner";

type Run = (code: string) => Promise<RunResult>;

const RUNNABLE = /\blanguage-python(-run)?\b/;

function Snippet({ code, run, status }: { code: string; run: Run; status: RuntimeStatus }) {
  const [result, setResult] = useState<RunResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const [pending, setPending] = useState(false);

  async function execute() {
    setPending(true);
    try { setResult(await run(code)); }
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
          try { await navigator.clipboard.writeText(code); setCopied(true); setCopyError(""); setTimeout(() => setCopied(false), 1800); }
          catch { setCopyError("Copy unavailable. Select the code to copy it."); }
        }}>{copied ? "Copied" : "Copy"}</button>
        <button
          type="button"
          onClick={execute}
          disabled={pending || status === "loading"}
          className="rounded-full border border-lime/30 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-lime transition-opacity hover:border-lime/60 hover:opacity-80 disabled:opacity-50"
        >
          {pending ? "running…" : status === "loading" ? "loading runtime…" : "▶ run snippet"}
        </button>
        </div>
      </div>
      <PythonCode code={code} />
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
  return (
    <div className="doc">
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
        {markdown}
      </ReactMarkdown>
    </div>
  );
});
