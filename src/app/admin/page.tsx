import Link from "@/components/navigation-link";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/supabase/server";
import { AdminConsole } from "@/components/admin-console";
export const dynamic = "force-dynamic";
export default async function AdminPage() {
  const { supabase, profile } = await getViewer();
  if (!supabase || !profile) redirect("/login?next=/admin");
  if (profile.role !== "admin") redirect("/");
  const results = await Promise.all([
    supabase.from("allowed_students").select("id,full_name,roll_number,claimed_by").order("full_name"),
    supabase.from("profiles").select("id,username,email,xp,streak,last_active"),
    supabase.from("lesson_progress").select("user_id,lesson_id,quiz_passed,solved"),
  ]);
  if (results.some(r => r.error)) throw new Error("Could not load admin data. Check database migrations and retry.");
  const profiles = new Map((results[1].data ?? []).map(p => [p.id,p]));
  const rows = (results[0].data ?? []).map(row => {
    const user = row.claimed_by ? profiles.get(row.claimed_by) : null;
    const progress = (results[2].data ?? []).filter(p => p.user_id === row.claimed_by);
    return { ...row, email: user?.email ?? null, username: user?.username ?? null, xp: user?.xp ?? 0, streak: user?.streak ?? 0, last_active: user?.last_active ?? null,
      completed: progress.filter(p => p.quiz_passed && p.solved).length, quizzes: progress.filter(p => p.quiz_passed).length, challenges: progress.filter(p => p.solved).length };
  });
  return <div className="shell rise py-10"><p className="eyebrow">Instructor console · @{profile.username}</p><h1 className="display mt-2 text-5xl">Roster &amp; progress</h1><Link href="/admin/projects" className="btn btn-lime mt-5">Project entries →</Link><AdminConsole rows={rows} /></div>;
}
