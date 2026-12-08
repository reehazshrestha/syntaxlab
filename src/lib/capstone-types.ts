export type Capstone = { slug: string; title: string; summary: string; brief: string; starter: string; test_code: string };
export type CapstoneAssignment = { user_id: string; project_slug: string; code: string; status: "assigned" | "in_progress" | "submitted" | "pending" | "approved" | "rejected"; assigned_at: string; updated_at: string; submitted_at: string | null; latest_submission_id?: string | null };

export type ProjectSubmission = { id: string; user_id: string; project_slug: string; code: string; status: "submitted" | "pending" | "approved" | "rejected" | "removed"; feedback: string; review_source: "pending" | "gemini" | "admin" | "system"; submitted_at: string; reviewed_at: string | null; review_deadline?: string | null };
