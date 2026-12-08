"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/supabase/server";
import { normalizeName, normalizeRoll } from "@/lib/roster";

async function requireAdmin() {
  const { supabase, profile } = await getViewer();
  if (!supabase || !profile || profile.role !== "admin") {
    throw new Error("Admin access required");
  }
  return supabase;
}

export async function addStudent(formData: FormData) {
  const supabase = await requireAdmin();
  const fullName = String(formData.get("fullName") ?? "").trim();
  const rollNumber = String(formData.get("rollNumber") ?? "").trim().slice(0, 40);
  if (fullName.length < 2) return;

  const norm = normalizeName(fullName);
  const roll = normalizeRoll(rollNumber);

  // Two students may legitimately share a name; the roll number separates them.
  const { data: open, error: readError } = await supabase
    .from("allowed_students")
    .select("*")
    .eq("norm_name", norm);

  if (readError) throw new Error("Could not check existing students");
  const duplicate = (open ?? []).some(
    (row: { roll_number?: string | null }) => normalizeRoll(row.roll_number ?? "") === roll,
  );

  if (!duplicate) {
    const { error } = await supabase.from("allowed_students").insert({
      full_name: fullName,
      norm_name: norm,
      roll_number: rollNumber || null,
    });
    if (error) throw new Error("Could not add student");
  }
  revalidatePath("/admin");
}

export async function bulkImport(formData: FormData) {
  const supabase = await requireAdmin();
  const raw = String(formData.get("names") ?? "");
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.split(",").map((cell) => cell.trim()))
    .filter((cells) => (cells[0] ?? "").length >= 2);

  if (lines.length === 0) return;

  const rows = new Map<string, { full_name: string; norm_name: string; roll_number: string | null }>();
  for (const [name, roll] of lines) {
    if (["name", "full name", "student", "student name"].includes(name.toLowerCase())) continue;
    const norm = normalizeName(name);
    if (!norm) continue;
    const rollNumber = (roll ?? "").slice(0, 40);
    rows.set(`${norm}|${normalizeRoll(rollNumber)}`, {
      full_name: name,
      norm_name: norm,
      roll_number: rollNumber || null,
    });
  }

  const { data: open, error: readError } = await supabase
    .from("allowed_students")
    .select("*");

  if (readError) throw new Error("Could not check existing students");
  const existing = new Set(
    (open ?? []).map((row: { norm_name?: string | null; full_name: string; roll_number?: string | null }) =>
      `${row.norm_name ?? normalizeName(row.full_name)}|${normalizeRoll(row.roll_number ?? "")}`,
    ),
  );
  const fresh = [...rows.values()].filter(
    (row) => !existing.has(`${row.norm_name}|${normalizeRoll(row.roll_number ?? "")}`),
  );

  if (fresh.length > 0) {
    const { error } = await supabase.from("allowed_students").insert(fresh);
    if (error) throw new Error("Could not import students");
  }
  revalidatePath("/admin");
}

async function removeLinkedAccount(id: string) {
  const supabase = await requireAdmin();
  const { data: row, error } = await supabase.from("allowed_students").select("claimed_by").eq("id", id).single();
  if (error) throw new Error("Could not load roster entry");
  if (row.claimed_by) {
    const { data: owner, error: ownerError } = await supabase.from("profiles").select("role").eq("id", row.claimed_by).single();
    if (ownerError || owner.role === "admin") throw new Error("Admin accounts cannot be removed through the student roster");
    const { error: deletionError } = await createAdminClient().auth.admin.deleteUser(row.claimed_by);
    if (deletionError) throw new Error("Could not revoke student account; roster entry was retained");
  }
  return supabase;
}

export async function resetClaim(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = await removeLinkedAccount(id);
  const { error } = await supabase.from("allowed_students").update({ claimed_by: null, claimed_at: null }).eq("id", id);
  if (error) throw new Error("Could not reset claim");
  revalidatePath("/admin");
}
export async function deleteStudent(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = await removeLinkedAccount(id);
  const { error } = await supabase.from("allowed_students").delete().eq("id", id);
  if (error) throw new Error("Could not delete student");
  revalidatePath("/admin");
}
