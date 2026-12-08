import { highlightPython } from "@/lib/python-highlight";
/** Escaped tokenizer HTML; gutter is separate so copied code contains no numbers. */
export function PythonCode({ code }: { code: string }) {
  return <div className="flex overflow-x-auto bg-[#070910] font-mono text-[12.5px] leading-6 text-[#eef2ea]">
    <pre aria-hidden="true" className="python-example-pre sticky left-0 select-none border-r border-white/10 bg-[#070910] px-3 py-3 text-right text-white/30">{code.split("\n").map((_, i) => i + 1).join("\n")}</pre>
    <pre tabIndex={0} aria-label="Python example" className="python-example-pre min-w-0 flex-1 px-4 py-3"><code dangerouslySetInnerHTML={{ __html: highlightPython(code) }} /></pre>
  </div>;
}
