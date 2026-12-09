import { NextResponse } from "next/server";
import { getViewer } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) {
    return NextResponse.json({ error: "Invalid lesson." }, { status: 400 });
  }

  const { supabase, profile } = await getViewer();
  if (!supabase || !profile) {
    return NextResponse.json({ error: "Sign in to submit the quiz." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const answers = body.answers;
  if (!Array.isArray(answers) || answers.length === 0 || !answers.every(Number.isInteger)) {
    return NextResponse.json({ error: "Send the selected options for every question." }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("submit_quiz", {
    p_lesson_id: id,
    answers,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const payload = data as { score?: number; total?: number; passed?: boolean } | null;
  if (!payload || !payload.passed) {
    return NextResponse.json({
      score: payload?.score ?? 0,
      total: payload?.total ?? 0,
      passed: false,
      results: [],
    });
  }

  // `submit_quiz` is the only writer of quiz_passed; it is idempotent.
  return NextResponse.json(payload);
}
