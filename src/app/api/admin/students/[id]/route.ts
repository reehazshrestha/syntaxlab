import { NextResponse } from "next/server";
import { getViewer } from "@/lib/supabase/server";
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, profile } = await getViewer();
  if (!supabase || profile?.role !== "admin") return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Invalid student ID" }, { status: 400 });
  const { data: student, error } = await supabase.from("allowed_students").select("claimed_by").eq("id",id).maybeSingle();
  if (error) return NextResponse.json({ error: "Could not load student" }, { status: 500 });
  if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 });
  const lessons = await supabase.from("lessons").select("id,title").eq("published",true).order("sort");
  const progress = student.claimed_by ? await supabase.from("lesson_progress").select("lesson_id,quiz_passed,solved,code,used_ai_hint").eq("user_id",student.claimed_by) : { data: [], error: null };
  if (lessons.error || progress.error) return NextResponse.json({ error: "Could not load progress" }, { status: 500 });
  const capstone = student.claimed_by ? await supabase.from("capstone_assignments").select("project_slug,status,code,submitted_at,updated_at").eq("user_id",student.claimed_by).maybeSingle() : { data: null, error: null };
  return NextResponse.json({ capstone: capstone.data ?? null, capstoneUnavailable: Boolean(capstone.error), lessons: (lessons.data ?? []).map(l => ({ ...l, ...(progress.data ?? []).find(p => p.lesson_id === l.id), quiz_passed: (progress.data ?? []).find(p => p.lesson_id === l.id)?.quiz_passed ?? false, solved: (progress.data ?? []).find(p => p.lesson_id === l.id)?.solved ?? false })) }, { headers: { "Cache-Control": "no-store" } });
}
