"use client";
import { useEffect, useState } from "react";
import { CodeEditor } from "@/components/code-editor";
import { MarkdownDoc } from "@/components/markdown-doc";
import { usePythonRunner } from "@/hooks/use-python-runner";
import { TutorMarkdown } from "@/components/tutor-markdown";
import { PythonCode } from "@/components/python-code";
import { projectStatusLabel } from "@/lib/project-status";
import type { Capstone, CapstoneAssignment, ProjectSubmission } from "@/lib/capstone-types";
export function CapstoneWorkspace({ project, initialAssignment, initialSubmissions }: { project: Capstone; initialAssignment: CapstoneAssignment; initialSubmissions: ProjectSubmission[] }) {
  const [assignment,setAssignment] = useState(initialAssignment);
  const [submissions,setSubmissions] = useState(initialSubmissions);
  const [code,setCode] = useState(initialAssignment.code || project.starter);
  const [savedCode,setSavedCode] = useState(initialAssignment.code || project.starter);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [output,setOutput] = useState("");
  const { run, runPython, gradePython, status, retry, runtimeError } = usePythonRunner();
  useEffect(() => {
    if (busy || pending) return;
    let cancelled = false;
    let running = false;
    const controller = new AbortController();
    async function refreshFeedback() {
      if (document.hidden || running) return;
      running = true;
      try {
        const response = await fetch("/api/project", { cache: "no-store", signal: controller.signal });
        if (!response.ok) return;
        const data = await response.json();
        if (!cancelled && data.assignment) { setAssignment(data.assignment); setSubmissions(data.submissions); }
      } catch { /* Keep saved feedback visible while offline. */ }
      finally { running = false; }
    }
    const timer = window.setInterval(() => void refreshFeedback(), 20000);
    window.addEventListener("focus", refreshFeedback);
    return () => { cancelled = true; controller.abort(); clearInterval(timer); window.removeEventListener("focus", refreshFeedback); };
  }, [busy]);
  const pending = assignment.status === "pending";
  const pendingSubmission = submissions.find(s => s.id === assignment.latest_submission_id);
  async function act(action: "run" | "test" | "save" | "submit") {
    if (busy) return;
    setBusy(true); setMessage("");
    const snapshot = code;
    try {
      if (action === "run") {
        const result = await runPython(snapshot); setOutput(result.stderr ?? (result.stdout || "No output. Call your methods or print a result to inspect them.")); return;
      }
      if (action === "test" || action === "submit") {
        const result = await gradePython(snapshot,project.test_code);
        setOutput(result.error ?? result.stdout);
        if (!result.passed) { setMessage("Acceptance checks failed. Read the error, fix your implementation, and try again."); return; }
        if (action === "test") { setMessage("Acceptance checks passed. Add your own tests and review each milestone before submitting."); return; }
      }
      const response = await fetch("/api/project", { method: "POST", signal: AbortSignal.timeout(65000), headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: snapshot, submit: action === "submit" }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not save project");
      setAssignment(data.assignment); setSubmissions(data.submissions); setSavedCode(snapshot);
      setMessage(action === "submit" ? data.reviewPending ? "Your code is saved and pending review. Please wait. Editing and resubmission are locked for up to ten minutes." : "Your submission and review are saved. Read your feedback below." : "Draft saved to your account.");
    } catch(e) { setMessage(e instanceof Error ? e.message : "Operation failed. Please retry."); }
    finally { setBusy(false); }
  }
  function download() {
    const url = URL.createObjectURL(new Blob([code],{ type: "text/x-python" }));
    const link = document.createElement("a"); link.href = url; link.download = `${project.slug}.py`; link.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  }
  return <div className="mt-7 space-y-6">
    <div className="panel flex flex-wrap items-center justify-between gap-3 p-4"><p role="status" className="text-sm">Status: <strong>{projectStatusLabel[assignment.status]}</strong>{code !== savedCode && <span className="ml-2 text-amber">· Unsaved changes</span>}</p><p className="text-xs text-muted">{assignment.submitted_at ? `Submitted ${new Date(assignment.submitted_at).toLocaleString("en-GB",{timeZone:"UTC"})+" UTC"}` : "Save a draft before leaving this page."}</p></div>
    {pending && <PendingReviewNotice deadline={pendingSubmission?.review_deadline ?? null}/>}
    <div className="space-y-6"><section data-tour="project-brief" className="min-w-0 panel p-5 sm:p-8"><p className="eyebrow mb-4">Your assignment · requirements</p><MarkdownDoc markdown={project.brief} run={run} status={status}/></section><section data-tour="project-editor" className="min-w-0 space-y-4"><div><h2 className="text-2xl">Build your project</h2><p className="mt-2 text-sm text-muted">Use the requirements above. You can edit your code and submit a new version after the current review finishes. Each submission gets a fresh review. While it is Pending, you can view the code but cannot edit or submit again.</p></div>
      <fieldset disabled={busy || pending} className="panel overflow-hidden"><legend className="sr-only">Assigned project editor</legend><div className="flex flex-wrap items-center justify-between gap-2 p-4"><h2 className="break-all font-mono text-sm">{project.slug}.py</h2><button type="button" className="btn btn-ghost" onClick={download}>Download .py</button></div><CodeEditor value={code} onChange={setCode} ariaLabel="Final project Python code" minHeightClass="min-h-[32rem]"/><div className="project-actions grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-line p-4"><button type="button" className="btn" disabled={status !== "ready"} onClick={() => act("run")}>Run code</button><button type="button" className="btn" disabled={status !== "ready"} onClick={() => act("test")}>Check requirements</button><button type="button" className="btn" onClick={() => act("save")}>{pending ? "Review pending" : "Save draft"}</button><button type="button" className="btn btn-lime" disabled={status !== "ready"} onClick={() => act("submit")}>{pending ? "Review pending" : submissions.length ? "Resubmit project" : "Submit project"}</button></div></fieldset>
      {status === "loading" && <p role="status" className="text-sm text-muted">Loading Python runtime… You can write and save your draft now.</p>}
      {runtimeError && <p role="alert" className="text-sm text-rust">{runtimeError} <button className="underline" onClick={retry}>Retry runtime</button></p>}
      {busy && <p role="status" className="text-sm">Saving your project…</p>}
      {message && <p role="status" className="panel p-4 text-sm">{message}</p>}
      {output && <pre aria-label="Project output" className="panel max-h-80 overflow-auto whitespace-pre-wrap p-4 font-mono text-xs">{output}</pre>}
      <p className="text-xs text-muted">Your draft stays editable after a review finishes. Saving it keeps your latest submitted result. Submitting again creates a new version for Gemini Web2API to review. Your instructor can change the decision. The checks above run in your browser; Gemini reviews the submitted code.</p>
    </section></div>
    <section className="space-y-4" aria-label="Project reviews"><h2 className="text-2xl">Submissions & feedback</h2>{submissions.length ? submissions.map((submission,i) => <article key={submission.id} className="panel min-w-0 p-5"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-lg">{i===0 ? "Latest submission" : "Earlier submission"}</h3><span className={`chip ${submission.status === "approved" ? "chip-lime" : "chip-quiet"}`}>{projectStatusLabel[submission.status]}</span></div><p className="mt-2 text-xs text-muted">{new Date(submission.submitted_at).toLocaleString("en-GB",{timeZone:"UTC"})+" UTC"} · {submission.review_source === "gemini" ? "Gemini Web2API review" : submission.review_source === "admin" ? "Instructor review" : submission.review_source === "system" ? "Review timed out" : "Waiting for review"}</p><TutorMarkdown text={submission.feedback}/><details className="mt-4"><summary className="cursor-pointer text-sm">View code for this submission</summary><div className="mt-3 max-h-96 overflow-auto"><PythonCode code={submission.code}/></div></details></article>) : <p className="panel p-5 text-sm text-muted">Submit your project to receive feedback here. Your review stays saved when you return.</p>}</section>
  </div>;
}

function PendingReviewNotice({ deadline }: { deadline: string | null }) {
  const [now,setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const timer=window.setInterval(()=>setNow(Date.now()),1000); return ()=>clearInterval(timer); },[]);
  const secondsLeft = deadline && now !== null ? Math.max(0,Math.ceil((Date.parse(deadline)-now)/1000)) : null;
  return <div role="status" className="panel border border-lime/40 p-5"><h2 className="text-lg">Pending review</h2><p className="mt-2 text-sm text-muted">Gemini is checking your saved code. Editing, draft saving and resubmission are locked until a result arrives. You can still read your code.</p><p className="mt-3 font-mono text-sm">{secondsLeft === null ? "Review window: up to 10 minutes" : secondsLeft > 0 ? `Time remaining: ${Math.floor(secondsLeft/60)}:${String(secondsLeft%60).padStart(2,"0")}` : "Checking the final review status…"}</p></div>;
}
