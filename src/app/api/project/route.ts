import { NextResponse } from "next/server";
import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/supabase/server";
import { processProjectReviews } from "@/lib/review-submission";
import type { CapstoneAssignment } from "@/lib/capstone-types";
export const maxDuration = 120;
export async function GET() {
 const { supabase, profile } = await getViewer();
 if (!supabase || !profile) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
 const expired = await createAdminClient().rpc("expire_project_reviews",{p_user_id:profile.id});
 if (expired.error) return NextResponse.json({ error: "Project reviews need database migration 0017." }, { status: 503 });
 const [assignment,submissions] = await Promise.all([
  supabase.from("capstone_assignments").select("*").eq("user_id",profile.id).maybeSingle(),
  supabase.from("project_submissions").select("*").eq("user_id",profile.id).order("submitted_at",{ascending:false}).limit(10),
 ]);
 if (assignment.error || submissions.error) return NextResponse.json({ error: "Could not load project feedback" }, { status: 503 });
 return NextResponse.json({ assignment: assignment.data, submissions: submissions.data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}
export async function POST(request: Request) {
 const { supabase, profile } = await getViewer();
 if (!supabase || !profile) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
 let body;
 try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
 if (!body || typeof body.code !== "string" || typeof body.submit !== "boolean") return NextResponse.json({ error: "Code and submission mode are required" }, { status: 400 });
 if (body.code.length > 60000) return NextResponse.json({ error: "Code must be at most 60,000 characters" }, { status: 413 });
 const { data, error } = await supabase.rpc("save_capstone", { p_code: body.code, p_submit: body.submit });
 if (error) return NextResponse.json({ error: /complete all Python/i.test(error.message) ? "Finish all Python lessons and quizzes first" : /review is pending/i.test(error.message) ? "Project review is pending. You can view your code, but editing and resubmission are locked until it finishes." : "Could not save your assigned project. Please retry." }, { status: /review is pending/i.test(error.message) ? 409 : /complete all Python/i.test(error.message) ? 403 : 400 });
 const assignment = data as CapstoneAssignment;
 if (body.submit && assignment.latest_submission_id) {
  const id = assignment.latest_submission_id;
  after(async () => { try { await processProjectReviews(id); } catch { /* Durable queue and lease recover on the next scheduler tick. */ } });
 }
 const history = await supabase.from("project_submissions").select("*").eq("user_id",profile.id).order("submitted_at",{ ascending: false }).limit(10);
 revalidatePath("/"); revalidatePath("/project"); revalidatePath("/leaderboard"); revalidatePath("/admin/projects");
 return NextResponse.json({ assignment, submissions: history.data ?? [], reviewPending: assignment.status === "pending" }, { headers: { "Cache-Control": "no-store" } });
}
