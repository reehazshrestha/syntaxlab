"use client";

import { memo, type ReactElement } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { TutorCodeBlock } from "@/components/tutor-code-block";

const components: Components = {
  pre({ children }) {
    const child = children as ReactElement<{ className?: string; children?: string }>;
    const language = /language-([\w+-]+)/.exec(child?.props?.className ?? "")?.[1] ?? "python";
    return <TutorCodeBlock code={String(child?.props?.children ?? "")} language={language} />;
  },
};

export const TutorMarkdown = memo(function TutorMarkdown({ text }: { text: string }) {
  return <div className="tutor-markdown mt-2 text-sm leading-relaxed text-ink/85">
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components} skipHtml>{text}</ReactMarkdown>
  </div>;
});
