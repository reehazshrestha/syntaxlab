"use client";
import { PythonCode } from "@/components/python-code";
import { useRef, useState } from "react";
import { addStudent, bulkImport, deleteStudent, resetClaim } from "@/app/admin/actions";
type Row = { id: string; full_name: string; roll_number: string | null; claimed_by: string | null; email: string | null; username: string | null; xp: number; streak: number; last_active: string | null; completed: number; quizzes: number; challenges: number };
type Detail = { title: string; quiz_passed: boolean; solved: boolean; used_ai_hint?: boolean; code: string | null };
export function AdminConsole({ rows }: { rows: Row[] }) {
  const [tab,setTab] = useState("roster");
  const [search,setSearch] = useState("");
  const [student,setStudent] = useState<Row | null>(null);
  const [capstone,setCapstone] = useState<{ project_slug: string; status: string; code: string; submitted_at: string | null } | null>(null);
  const [capstoneUnavailable,setCapstoneUnavailable] = useState(false);
  const [details,setDetails] = useState<Detail[]>([]);
  const [error,setError] = useState("");
  const [loading,setLoading] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef(0);
  async function inspect(row: Row) {
    const id = ++request.current;
    setStudent(row); setDetails([]); setCapstone(null); setCapstoneUnavailable(false); setError(""); setLoading(true); dialog.current?.showModal();
    try {
      const response = await fetch(`/api/admin/students/${row.id}`);
      if (!response.ok) throw new Error("Could not load student progress.");
      const data = await response.json();
      if (id === request.current) { setDetails(data.lessons); setCapstone(data.capstone); setCapstoneUnavailable(Boolean(data.capstoneUnavailable)); }
    } catch(e) { if (id === request.current) setError(e instanceof Error ? e.message : "Request failed"); }
    finally { if (id === request.current) setLoading(false); }
  }
  const filtered = rows.filter(r => `${r.full_name} ${r.roll_number ?? ""} ${r.email ?? ""} ${r.username ?? ""}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="mt-6 space-y-5">
    <div className="flex flex-wrap gap-3" role="tablist" aria-label="Admin sections">{[ ["roster","Roster manager"],["progress","Student progress"] ].map(([id,label]) => <button key={id} type="button" role="tab" aria-selected={tab===id} aria-controls={`admin-${id}`} className={`btn ${tab===id ? "btn-lime" : ""}`} onClick={() => setTab(id)}>{label}</button>)}</div>
    <section id={`admin-${tab}`} role="tabpanel" className="space-y-5">
    {tab === "roster" && <div className="grid gap-5 md:grid-cols-2">
      <form action={addStudent} className="panel space-y-3 p-5"><h2>Add one student</h2><input required name="fullName" aria-label="Full name" placeholder="Full name" className="field" /><input name="rollNumber" aria-label="Optional roll number" placeholder="Roll number (optional)" className="field" /><button className="btn btn-lime">Add student</button></form>
      <form action={bulkImport} className="panel space-y-3 p-5"><h2>Bulk import</h2><p className="text-sm text-muted">One Full Name or Full Name, Roll Number per line. Existing entries are skipped.</p><textarea required name="names" aria-label="Students to import" rows={3} className="field" placeholder={"Ada Lovelace, 01\nGrace Hopper"} /><button className="btn">Import students</button></form>
    </div>}
    <label className="block text-sm">Search students<input type="search" value={search} onChange={e => setSearch(e.target.value)} className="field mt-2" placeholder="Name, roll, email or username" /></label>
    <p className="text-sm text-muted">{filtered.length} of {rows.length} students · {rows.filter(r => r.claimed_by).length} active</p>
    {tab === "roster" && <p className="text-sm text-muted">Reset Claim and Delete Student remove a linked login and its progress, immediately revoking access. Reset keeps the roster seat available for registration.</p>}
    <p className="text-xs text-muted sm:hidden">Swipe the table sideways to see all columns.</p><div role="region" aria-label="Student records, scroll horizontally for more columns" tabIndex={0} className="panel max-w-full overflow-x-auto"><table className="w-full min-w-[42rem] text-left text-sm"><thead><tr className="border-b border-line">{(tab === "roster" ? ["Full name","Roll number","Claimed","Email / username","Actions"] : ["Full name","Email","Status","Lessons completed","Quizzes passed","Challenges passed","XP","Streak","Last active","Details"]).map(h => <th key={h} className="p-3">{h}</th>)}</tr></thead><tbody>
      {filtered.map(r => <tr key={r.id} className="border-b border-line"><td className="p-3"><button type="button" className="text-left underline" onClick={() => inspect(r)}>{r.full_name}</button></td>
        {tab === "roster" ? <><td className="p-3">{r.roll_number ?? "—"}</td><td className="p-3">{r.claimed_by ? "Yes" : "No"}</td><td className="p-3">{r.email ?? "—"}{r.username && <span className="block text-muted">@{r.username}</span>}</td><td className="p-3"><div className="flex gap-2">{r.claimed_by && <form action={resetClaim} onSubmit={e => { if (!confirm(`Reset ${r.full_name}'s claim and remove their login and progress?`)) e.preventDefault(); }}><input type="hidden" name="id" value={r.id}/><button className="btn btn-ghost">Reset claim</button></form>}<form action={deleteStudent} onSubmit={e => { if (!confirm(`Delete ${r.full_name}, including any linked login and progress?`)) e.preventDefault(); }}><input type="hidden" name="id" value={r.id}/><button className="btn btn-ghost text-rust">Delete</button></form></div></td></> : <><td className="p-3">{r.email ?? "—"}</td><td className="p-3">{r.claimed_by ? "Active" : "Unclaimed"}</td>{[r.completed,r.quizzes,r.challenges,r.xp,r.streak].map((n,i) => <td key={i} className="p-3">{n}</td>)}<td className="p-3">{r.last_active ?? "—"}</td><td className="p-3"><button className="btn btn-ghost" onClick={() => inspect(r)}>Inspect</button></td></>}
      </tr>)}
      {filtered.length === 0 && <tr><td colSpan={tab === "roster" ? 5 : 10} className="p-6 text-muted">No matching students.</td></tr>}
    </tbody></table></div></section>
    <dialog ref={dialog} onClose={() => { ++request.current; }} aria-labelledby="student-detail-title" className="panel fixed inset-0 m-auto max-h-[85dvh] w-[min(90vw,52rem)] overflow-y-auto p-6 text-ink backdrop:bg-black/70"><div className="flex items-center justify-between gap-3"><h2 id="student-detail-title" className="text-xl">{student?.full_name}</h2><button className="btn" onClick={() => dialog.current?.close()}>Close</button></div>{loading && <p role="status">Loading lesson progress…</p>}{error && <p role="alert">{error}</p>}<div className="mt-4 space-y-4">{details.map((l,i) => <article key={i} className="rounded-xl border border-line p-4"><h3>{l.title}</h3><p className="text-sm text-muted">Quiz: {l.quiz_passed ? "Passed" : "Not passed"} · Challenge: {l.solved ? "Passed" : "Not passed"}</p>{l.used_ai_hint && <p className="my-2 text-sm text-amber">Used Gemini for hints</p>}{l.code ? <PythonCode code={l.code}/> : <p className="mt-2 text-sm text-muted">No submitted code.</p>}</article>)}{capstone && <article className="rounded-xl border border-lime/40 p-4"><h3>Final project · {capstone.project_slug === "library-manager" ? "Campus Library Manager" : "Student Expense Tracker"}</h3><p className="my-2 text-sm text-muted">Status: {capstone.status}{capstone.submitted_at ? ` · Submitted ${new Date(capstone.submitted_at).toLocaleString()}` : ""}</p>{capstone.code ? <PythonCode code={capstone.code}/> : <p className="text-sm text-muted">No project draft saved yet.</p>}</article>}{capstoneUnavailable && <p className="text-sm text-muted">Project details need database migration 0011.</p>}</div></dialog>
  </div>;
}
