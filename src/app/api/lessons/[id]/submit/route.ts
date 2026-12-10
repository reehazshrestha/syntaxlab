import { NextResponse } from "next/server";
import { getViewer } from "@/lib/supabase/server";

import { reviewLab } from "@/lib/lab-review";
import { createAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 60;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_CODE = 20_000;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) {
    return NextResponse.json({ error: "Invalid lesson." }, { status: 400 });
  }

  const { supabase, profile } = await getViewer();
  if (!supabase || !profile) {
    return NextResponse.json({ error: "Sign in to submit a solution." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const code = typeof body.code === "string" ? body.code : "";
  if (!code.trim()) {
    return NextResponse.json({ error: "Write some code before submitting." }, { status: 400 });
  }
  if (code.length > MAX_CODE) {
    return NextResponse.json({ error: "That solution is too large to save." }, { status: 413 });
  }

  const { data: lesson } = await supabase.from("lessons").select("title,challenge").eq("id", id).eq("published", true).single();
  if (!lesson) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  const { data: progress } = await supabase.from("lesson_progress").select("quiz_passed").eq("user_id", profile.id).eq("lesson_id", id).maybeSingle();
  if (!progress?.quiz_passed) return NextResponse.json({ error: "Pass the quiz before submitting the challenge." }, { status: 403 });

  let review;
  try {
    review = await reviewLab(lesson.title, lesson.challenge, code);
    if (!review.approved) return NextResponse.json({ error: review.feedback, reviewRejected: true }, { status: 422 });
    const { error: approvalError } = await createAdminClient().from("lab_review_approvals").upsert({ user_id: profile.id, lesson_id: id, code, reviewed_at: new Date().toISOString() });
    if (approvalError) throw approvalError;
  } catch {
    return NextResponse.json({ error: "Your code could not be reviewed right now. Please try submitting again in a moment. No solution was saved or XP awarded." }, { status: 503 });
  }

  // XP, `solved`, the streak and badges are only ever written by this RPC.
  const { data, error } = await supabase.rpc("submit_solution", {
    p_lesson_id: id,
    code,
  });

  if (error) {
    const gate = /quiz gate/i.test(error.message);
    return NextResponse.json(
      { error: gate ? "Pass the quiz before submitting the challenge." : error.message },
      { status: gate ? 403 : 400 },
    );
  }

  return NextResponse.json({ ...(data ?? { solved: true, xp_awarded: 0 }), feedback: review.feedback });
}
