import Link from "@/components/navigation-link";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/supabase/server";
import { AdminProjectEntries, type ProjectEntry } from "@/components/admin-project-entries";
import projects from "@/lib/capstones.json";
export const dynamic = "force-dynamic";
export default async function ProjectEntriesPage() {
 const { supabase, profile }=await getViewer();
 if(!supabase || !profile)redirect("/login?next=/admin/projects");
 if(profile.role!=="admin")redirect("/");
 const [submissions,profiles,assignments]=await Promise.all([
  supabase.from("project_submissions").select("*").order("submitted_at",{ascending:false}).limit(200),
  supabase.from("profiles").select("id,username"),
  supabase.from("capstone_assignments").select("user_id,latest_submission_id"),
 ]);
 const unavailable=Boolean(submissions.error||profiles.error||assignments.error);
 const names=new Map((profiles.data??[]).map(p=>[p.id,p.username]));
 const latest=new Map((assignments.data??[]).map(a=>[a.user_id,a.latest_submission_id]));
 const entries=(submissions.data??[]).map(s=>({...s,username:names.get(s.user_id)??"student",project_title:projects[s.project_slug as keyof typeof projects]?.title??s.project_slug,latest:latest.get(s.user_id)===s.id})) as ProjectEntry[];
 return <div className="shell py-10"><Link href="/admin" className="btn btn-ghost">← Roster & progress</Link><p className="eyebrow mt-6">Instructor console</p><h1 className="display mt-2 text-4xl">Project entries</h1><p className="mt-3 text-sm text-muted">Review submitted versions, read Gemini feedback, approve work or ask for changes. Instructor decisions take priority over pending AI reviews. Showing the latest 200 entries.</p>{unavailable?<p role="alert" className="panel mt-6 p-5">Project entries are unavailable. Apply migration 0015 and refresh.</p>:<AdminProjectEntries entries={entries}/>}</div>;
}
