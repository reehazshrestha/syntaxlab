import { NextResponse } from "next/server";
import { getViewer } from "@/lib/supabase/server";

export async function GET() {
 const { supabase, profile } = await getViewer();
 if (!supabase || !profile) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
 const { data, error } = await supabase.from("buddy_tours").select("step,version").eq("user_id", profile.id).maybeSingle();
 if (error || (data && data.version !== 2)) return NextResponse.json({ error: "The beginner guide is unavailable. Please retry." }, { status: 503 });
 return NextResponse.json({ step: data?.step ?? 0 }, { headers: { "Cache-Control": "no-store" } });
}
export async function POST(request: Request) {
 const { supabase, profile } = await getViewer();
 if (!supabase || !profile) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
 let step: unknown;
 try { step = (await request.json()).step; } catch { return NextResponse.json({ error: "Invalid step." }, { status: 400 }); }
 if (typeof step !== "number" || !Number.isInteger(step) || step < 0 || step > 11) return NextResponse.json({ error: "Invalid step." }, { status: 400 });
 const { data, error } = await supabase.rpc("advance_buddy_tour", { expected_step: step });
 if (error) return NextResponse.json({ error: "Could not save your guide. Please retry." }, { status: 503 });
 return NextResponse.json({ step: data });
}
