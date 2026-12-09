import Link from "@/components/navigation-link";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/supabase/server";
import projects from "@/lib/capstones.json";
import { projectStatusLabel } from "@/lib/project-status";
import { UserAvatar } from "@/components/user-avatar";
export const dynamic = "force-dynamic";
type Row = { username: string; project_slug: string; status: string; xp: number; submitted_at: string | null };
export default async function LeaderboardPage() {
 const { supabase, profile } = await getViewer();
 if (!supabase || !profile) redirect("/login?next=/leaderboard");
 const { data, error } = await supabase.rpc("project_leaderboard");
 const rows = (data ?? []) as Row[];
 return <div className="shell py-10"><p className="eyebrow">Class progress</p><h1 className="display mt-2 text-4xl">Project leaderboard</h1><p className="mt-3 max-w-2xl text-sm text-muted">Approved projects come first, then pending projects, rejected projects and work in progress. XP breaks ties. Editing a draft keeps the last submitted result until the next submission.</p>
 <div data-tour="leaderboard" className="panel mt-7 overflow-x-auto">
 {error ? <p role="alert" className="p-6 text-muted">Project standings are unavailable. Check migration 0015 and refresh.</p> : rows.length ? <table className="w-full min-w-[540px] text-left text-sm"><thead><tr className="border-b border-line text-muted">{["Rank","Username","Assigned project","Status","XP"].map(t=><th key={t} className="p-4 font-normal">{t}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={r.username} className={`border-b border-line ${r.username===profile.username ? "bg-lime/10" : ""}`}><td className="p-4 font-mono">{i+1}</td><td className="p-4"><Link href={`/u/${r.username}`} className="inline-flex items-center gap-2 underline"><UserAvatar username={r.username} size={30}/>@{r.username}</Link></td><td className="p-4">{projects[r.project_slug as keyof typeof projects]?.title ?? "Final project"}</td><td className="p-4"><span className={`chip ${r.status==="approved" ? "chip-lime" : "chip-quiet"}`}>{projectStatusLabel[r.status] ?? r.status}</span></td><td className="p-4 font-mono">{r.xp}</td></tr>)}</tbody></table> : <p className="p-6 text-muted">No projects have been assigned yet. Finish the Python course to join the board.</p>}
 </div><Link href="/" className="btn mt-6">← Dashboard</Link></div>;
}
