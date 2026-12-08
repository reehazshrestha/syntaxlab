import Link from "@/components/navigation-link";
import { notFound, redirect } from "next/navigation";
import { getViewer } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type ProgressRow = {
  lesson_id: string;
  quiz_score: number;
  quiz_passed: boolean;
  solved: boolean;
  code: string | null;
  updated_at: string;
  lessons: { slug: string; title: string } | null;
};

export default async function AdminStudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await getViewer();
  if (!supabase) redirect("/");
  if (!profile) redirect(`/login?next=/admin/students/${id}`);
  if (profile.role !== "admin") redirect("/");

  const [studentResult, progressResult] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("lesson_progress")
      .select("lesson_id, quiz_score, quiz_passed, solved, code, updated_at, lessons(slug, title)")
      .eq("user_id", id)
      .order("updated_at", { ascending: false }),
  ]);

  if (!studentResult.data) notFound();
  const student = studentResult.data as {
    username: string;
    full_name: string;
    xp: number;
    streak: number;
    created_at: string;
  };
  const rows = (progressResult.data ?? []) as unknown as ProgressRow[];

  return (
    <div className="shell rise py-10">
      <Link href="/admin" className="btn btn-ghost text-[10px]">
        ← Roster
      </Link>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="eyebrow">Student inspector</p>
          <h1 className="display mt-2 text-5xl">{student.full_name}</h1>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
            @{student.username} · joined {new Date(student.created_at).toLocaleDateString()}
          </p>
        </div>
        <div data-spotlight className="panel grid grid-cols-2">
          <div className="border-r border-line px-5 py-3">
            <div className="stat-num">{student.xp}</div>
            <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">xp</div>
          </div>
          <div className="px-5 py-3">
            <div className="stat-num">{student.streak}</div>
            <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">streak</div>
          </div>
        </div>
      </div>

      <div className="mt-8 space-y-5">
        {rows.map((row) => (
          <article key={row.lesson_id} data-spotlight className="panel">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
              <span className="text-sm font-medium">
                {row.lessons?.title ?? "Unknown lesson"}{" "}
                <span className="font-mono text-[10px] text-muted">/{row.lessons?.slug}</span>
              </span>
              <span className="flex flex-wrap gap-2">
                <span className={`chip ${row.quiz_passed ? "chip-quiet" : "chip-quiet opacity-60"}`}>
                  quiz {row.quiz_score}/5
                </span>
                <span className={`chip ${row.solved ? "chip-lime" : "chip-quiet"}`}>
                  {row.solved ? "solved" : "unsolved"}
                </span>
              </span>
            </div>
            {row.code ? (
              <pre className="overflow-x-auto bg-[#070910] px-4 py-3 font-mono text-[12px] leading-6 text-[#eef2ea]">
                <code>{row.code}</code>
              </pre>
            ) : (
              <p className="px-4 py-4 text-sm text-muted">No saved code.</p>
            )}
            <p className="border-t border-line px-4 py-2 font-mono text-[9px] uppercase tracking-[0.1em] text-muted">
              updated {new Date(row.updated_at).toLocaleString()}
            </p>
          </article>
        ))}
        {rows.length === 0 && (
          <p className="rounded-2xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">
            This student has not opened a lesson yet.
          </p>
        )}
      </div>
    </div>
  );
}
