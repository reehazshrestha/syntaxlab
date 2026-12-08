import { createAdminClient } from "@/lib/supabase/admin";
import { reviewProject } from "@/lib/project-review";
import projects from "@/lib/capstones.json";
import type { ProjectSubmission } from "@/lib/capstone-types";

type ClaimedReview = ProjectSubmission & { review_lease_token: string };
/** One short worker invocation; durable leases/retries and the deadline live in Postgres. */
export async function processProjectReviews(id?: string) {
 const admin = createAdminClient();
 const { data, error } = await admin.rpc("claim_project_review", { p_id: id ?? null });
 if (error) throw new Error("Could not claim pending review");
 if (!data) return false;
 const submission = data as ClaimedReview;
 try {
  const project = projects[submission.project_slug as keyof typeof projects];
  if (!project) throw new Error("Unknown project");
  const result = await reviewProject(project,submission.code);
  const { data: applied, error: saveError } = await admin.rpc("finish_project_review", {
   p_id: submission.id, p_token: submission.review_lease_token, p_approved: result.approved, p_feedback: result.feedback,
  });
  if (saveError) throw new Error("Could not save review");
  return applied === true;
 } catch {
  const released = await admin.rpc("release_project_review", { p_id: submission.id, p_token: submission.review_lease_token });
  if (released.error) throw new Error("Review lease will recover automatically");
  return false;
 }
}
