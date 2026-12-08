"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { highlightPython } from "@/lib/python-highlight";
export { highlightPython } from "@/lib/python-highlight";

const INDENT = "    ";
const PAIRS: Record<string, string> = {
  "(": ")",
  "[": "]",
  "{": "}",
  '"': '"',
  "'": "'",
};
const CLOSERS = new Set([")", "]", "}", '"', "'"]);

function lineIndexAt(value: string, position: number) {
  let line = 1;
  for (let i = 0; i < position && i < value.length; i += 1) {
    if (value[i] === "\n") line += 1;
  }
  return line;
}

export function CodeEditor({
  value,
  onChange,
  ariaLabel = "Python solution editor",
  minHeightClass = "min-h-[19rem]",
}: {
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
  minHeightClass?: string;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const pendingCaret = useRef<number | null>(null);
  const [activeLine, setActiveLine] = useState(1);

  const html = useMemo(() => `${highlightPython(value)}\n`, [value]);
  const lines = useMemo(() => value.split("\n").length, [value]);

  useEffect(() => {
    if (pendingCaret.current === null) return;
    const textarea = textareaRef.current;
    const caret = pendingCaret.current;
    pendingCaret.current = null;
    if (!textarea) return;
    textarea.focus();
    textarea.selectionStart = textarea.selectionEnd = caret;
    setActiveLine(lineIndexAt(value, caret));
  }, [value]);

  function commit(next: string, caret: number) {
    if (next === value) {
      const textarea = textareaRef.current;
      if (textarea) {
        textarea.focus();
        textarea.selectionStart = textarea.selectionEnd = caret;
        setActiveLine(lineIndexAt(next, caret));
      }
      return;
    }
    pendingCaret.current = caret;
    onChange(next);
  }

  function syncScroll(textarea: HTMLTextAreaElement) {
    if (highlightRef.current) {
      highlightRef.current.scrollTop = textarea.scrollTop;
      highlightRef.current.scrollLeft = textarea.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.style.transform = `translateY(${-textarea.scrollTop}px)`;
    }
    setActiveLine(lineIndexAt(textarea.value, textarea.selectionStart));
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    const textarea = event.currentTarget;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;

    if (event.metaKey || event.ctrlKey || event.altKey) return;

    if (event.key === "Tab") {
      event.preventDefault();
      if (start === end && !event.shiftKey) {
        commit(`${value.slice(0, start)}${INDENT}${value.slice(end)}`, start + INDENT.length);
        return;
      }
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      let lineEnd = value.indexOf("\n", end);
      if (lineEnd === -1) lineEnd = value.length;
      const block = value.slice(lineStart, lineEnd);
      const nextBlock = event.shiftKey
        ? block
            .split("\n")
            .map((line) => line.replace(/^( {1,4}|\t)/, ""))
            .join("\n")
        : block
            .split("\n")
            .map((line) => (line.length ? `${INDENT}${line}` : line))
            .join("\n");
      commit(`${value.slice(0, lineStart)}${nextBlock}${value.slice(lineEnd)}`, lineStart);
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      const lineStart = value.lastIndexOf("\n", start - 1) + 1;
      const currentLine = value.slice(lineStart, start);
      const baseIndent = currentLine.match(/^[ \t]*/)?.[0] ?? "";
      const indent = currentLine.trimEnd().endsWith(":") ? `${baseIndent}${INDENT}` : baseIndent;
      const before = value[start - 1];
      const after = value[start];
      const pairGap =
        start === end &&
        ((before === "(" && after === ")") ||
          (before === "[" && after === "]") ||
          (before === "{" && after === "}"));
      const insertion = pairGap ? `\n${indent}\n${baseIndent}` : `\n${indent}`;
      commit(`${value.slice(0, start)}${insertion}${value.slice(end)}`, start + 1 + indent.length);
      return;
    }

    if (event.key === "Backspace" && start === end && start > 0) {
      const previous = value[start - 1];
      if (previous && PAIRS[previous] && value[start] === PAIRS[previous]) {
        event.preventDefault();
        commit(`${value.slice(0, start - 1)}${value.slice(start + 1)}`, start - 1);
        return;
      }
      return;
    }

    if (CLOSERS.has(event.key) && start === end && value[start] === event.key) {
      event.preventDefault();
      commit(value, start + 1);
      return;
    }

    if (PAIRS[event.key]) {
      event.preventDefault();
      const selected = value.slice(start, end);
      const next = `${value.slice(0, start)}${event.key}${selected}${PAIRS[event.key]}${value.slice(end)}`;
      commit(next, start + 1 + selected.length);
    }
  }

  return (
    <div className="code-editor">
      <div className="code-gutter" aria-hidden="true">
        <div ref={gutterRef} className="code-gutter-inner">
          {Array.from({ length: lines }, (_, i) => (
            <span key={i} data-active={i + 1 === activeLine}>
              {i + 1}
            </span>
          ))}
        </div>
      </div>
      <div className={`code-field ${minHeightClass}`}>
        <pre ref={highlightRef} className="code-layer code-highlight" aria-hidden="true">
          <code dangerouslySetInnerHTML={{ __html: html }} />
        </pre>
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          onScroll={(event) => syncScroll(event.currentTarget)}
          onSelect={(event) => setActiveLine(lineIndexAt(event.currentTarget.value, event.currentTarget.selectionStart))}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          wrap="off"
          aria-label={ariaLabel}
          className="code-layer code-input"
        />
      </div>
    </div>
  );
}
