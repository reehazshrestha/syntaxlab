import Link from "@/components/navigation-link";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/supabase/server";
import projects from "@/lib/capstones.json";
import { CapstoneWorkspace } from "@/components/capstone-workspace";
import type { CapstoneAssignment } from "@/lib/capstone-types";
export const dynamic = "force-dynamic";
export default async function ProjectPage() {
  const { supabase, profile } = await getViewer();
  if (!supabase || !profile) redirect("/login?next=/project");
  const { data, error } = await supabase.rpc("claim_capstone");
  if (error) {
    const locked = /complete all Python/i.test(error.message);
    return <div className="shell py-12"><p className="eyebrow">Final project</p><h1 className="display mt-3 text-4xl">{locked ? "Finish the course to unlock your project" : "Project setup is pending"}</h1><p className="mt-4 max-w-xl text-muted">{locked ? "Pass every Python lesson quiz and coding challenge. Then you will receive one randomly assigned project, saved to your account." : "Your instructor needs to apply the project database migration (0011). Your lesson progress is safe."}</p><Link href="/" className="btn mt-6">Back to dashboard</Link></div>;
  }
  const assignment = data as CapstoneAssignment;
  const project = projects[assignment.project_slug as keyof typeof projects];
  if (!project) throw new Error("Assigned project is not available");
  const submissions = await supabase.from("project_submissions").select("*").eq("user_id",profile.id).order("submitted_at",{ascending:false}).limit(10);
  return <div className="shell py-8" data-tour="project-workspace"><Link href="/" className="btn btn-ghost">← Dashboard</Link><p className="eyebrow mt-5">Final project · assigned to @{profile.username}</p><h1 className="display mt-2 text-4xl">{project.title}</h1><p className="mt-3 max-w-3xl text-muted">{project.summary}</p><p className="mt-2 text-sm text-muted">One of two projects was randomly assigned to your account. This assignment stays the same when you return.</p>{submissions.error && <p role="alert" className="panel mt-5 p-4">Project reviews need database migration 0015. Your saved draft is safe.</p>}<CapstoneWorkspace project={project} initialAssignment={assignment} initialSubmissions={submissions.data ?? []}/></div>;
}
