import { after, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/supabase/server";
import { processProjectReviews } from "@/lib/review-submission";
export const maxDuration = 120;
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
 const { supabase, profile } = await getViewer();
 if (!supabase || profile?.role !== "admin") return NextResponse.json({ error: "Admin access required" }, { status: 403 });
 const { id } = await params;
 if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return NextResponse.json({ error: "Invalid submission" }, { status: 400 });
 let body;
 try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
 if (!body || !["approved","rejected","removed","review"].includes(body.action) || (body.feedback !== undefined && (typeof body.feedback !== "string" || body.feedback.length > 12000))) return NextResponse.json({ error: "Invalid review action" }, { status: 400 });
 try {
  if (body.action === "review") {
   const { data, error } = await supabase.from("project_submissions").select("*").eq("id",id).single();
   if (error || !data) return NextResponse.json({ error: "Submission not found" }, { status: 404 });
   if (data.status !== "pending" || data.review_source !== "pending") return NextResponse.json({ error: "This entry already has a decision." }, { status: 409 });
   after(async () => { try { await processProjectReviews(id); } catch { /* Scheduler will retry. */ } });
  } else {
   const { error } = await supabase.rpc("moderate_project_submission", { p_id: id, p_action: body.action, p_feedback: body.feedback ?? "" });
   if (error) return NextResponse.json({ error: "Could not update this entry. Refresh and try again." }, { status: 409 });
  }
  for (const path of ["/project","/leaderboard","/admin/projects","/"]) revalidatePath(path);
  return NextResponse.json({ ok: true });
 } catch { return NextResponse.json({ error: "Gemini could not finish the review. The submission is safe. Retry or review it yourself." }, { status: 503 }); }
}
