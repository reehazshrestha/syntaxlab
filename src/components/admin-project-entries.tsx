"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { TutorMarkdown } from "@/components/tutor-markdown";
import { PythonCode } from "@/components/python-code";
import { projectStatusLabel } from "@/lib/project-status";
import type { ProjectSubmission } from "@/lib/capstone-types";
export type ProjectEntry = ProjectSubmission & { username: string; project_title: string; latest: boolean };
export function AdminProjectEntries({ entries }: { entries: ProjectEntry[] }) {
 const [filter,setFilter] = useState("all");
 const [query,setQuery] = useState("");
 const visible = entries.filter(e => (filter === "all" ? e.status!=="removed" : e.status===filter) && `${e.username} ${e.project_title}`.toLowerCase().includes(query.toLowerCase()));
 return <div className="mt-7 space-y-5"><div className="panel flex flex-wrap gap-3 p-4"><input aria-label="Search project entries" placeholder="Search username or project" value={query} onChange={e=>setQuery(e.target.value)} className="field min-w-0 flex-1"/><select aria-label="Filter project status" className="field w-auto max-w-full" value={filter} onChange={e=>setFilter(e.target.value)}>{["all","pending","submitted","approved","rejected","removed"].map(s=><option key={s} value={s}>{s==="all" ? "All active entries" : projectStatusLabel[s]}</option>)}</select></div>{visible.length ? visible.map(entry=><Entry key={entry.id} entry={entry}/>) : <p className="panel p-6 text-muted">No project entries match.</p>}</div>;
}
function Entry({ entry }: { entry: ProjectEntry }) {
 const router=useRouter();
 const [feedback,setFeedback]=useState("");
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 async function act(action: string) {
  if (busy) return;
  setBusy(true);setMessage("");
  try {
   const response=await fetch(`/api/admin/projects/${entry.id}`,{method:"POST",signal:AbortSignal.timeout(65000),headers:{"Content-Type":"application/json"},body:JSON.stringify({action,feedback})});
   const data=await response.json();if(!response.ok)throw new Error(data.error);
   setMessage("Entry updated.");setFeedback("");router.refresh();
  }catch(e){setMessage(e instanceof Error?e.message:"Could not update entry.");}finally{setBusy(false);}
 }
 return <article className="panel min-w-0 p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg">@{entry.username} · {entry.project_title}</h2><p className="mt-1 text-xs text-muted">{new Date(entry.submitted_at).toLocaleString("en-GB",{timeZone:"UTC"})+" UTC"} · {entry.latest ? "Latest submission" : "Earlier version"} · {entry.review_source === "gemini" ? "Gemini review" : entry.review_source === "admin" ? "Instructor review" : entry.review_source === "system" ? "Review timed out" : "Awaiting review"}</p></div><span className={`chip ${entry.status==="approved"?"chip-lime":"chip-quiet"}`}>{projectStatusLabel[entry.status]}</span></div><TutorMarkdown text={entry.feedback}/><details className="mt-4"><summary className="cursor-pointer text-sm">View submitted code</summary><div className="mt-3 max-h-[36rem] overflow-auto"><PythonCode code={entry.code}/></div></details>
 {entry.status!=="removed" && <fieldset disabled={busy} className="mt-5 space-y-3"><legend className="sr-only">Review project entry</legend><label className="block text-sm">Message to student (optional)<textarea rows={4} className="field mt-2 w-full" value={feedback} maxLength={12000} onChange={e=>setFeedback(e.target.value)} placeholder="Use short, clear sentences."/></label><div className="flex flex-wrap gap-2"><button className="btn btn-lime" onClick={()=>act("approved")}>Approve</button><button className="btn" onClick={()=>act("rejected")}>Request changes</button><button className="btn btn-ghost" onClick={()=>act("removed")}>Remove entry</button>{entry.latest && entry.status==="pending" && entry.review_source==="pending" && <button className="btn" onClick={()=>act("review")}>Retry Gemini review</button>}</div><p className="text-xs text-muted">Removing an entry hides it from the active list. The student keeps their assignment and editable draft. Decisions on earlier versions do not change the latest result.</p></fieldset>}
 {busy && <p role="status" className="mt-3 text-sm">Updating entry…</p>}{message && <p role="status" className="mt-3 text-sm">{message}</p>}</article>;
}
