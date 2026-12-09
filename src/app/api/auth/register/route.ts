import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { findRosterMatch, normalizeName, normalizeRoll } from "@/lib/roster";

const USERNAME = /^[a-z0-9_]{3,20}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const fullName = String(body.fullName ?? "").trim();
  const rollNumber = String(body.rollNumber ?? body.roll_number ?? "").trim();
  const username = String(body.username ?? "").trim().toLowerCase();
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  if (fullName.length < 2 || fullName.length > 80) {
    return NextResponse.json({ error: "Enter your full name as it appears on the roster." }, { status: 400 });
  }
  if (rollNumber.length > 40) {
    return NextResponse.json({ error: "Roll number is too long." }, { status: 400 });
  }
  if (!USERNAME.test(username)) {
    return NextResponse.json(
      { error: "Username must be 3-20 characters: lowercase letters, numbers or underscore." },
      { status: 400 },
    );
  }
  if (!EMAIL.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }

  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return NextResponse.json({ error: "Server is not configured. Add the Supabase env vars." }, { status: 500 });
  }

  // Escape SQL ILIKE wildcards so a username containing '_' matches literally.
  const usernamePattern = username.replace(/[\\%_]/g, "\\$&");
  const { data: taken } = await admin
    .from("profiles")
    .select("id")
    .ilike("username", usernamePattern)
    .maybeSingle();
  if (taken) {
    return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
  }

  let match;
  try {
    match = await findRosterMatch(admin, fullName, rollNumber);
  } catch {
    return NextResponse.json({ error: "Could not check the roster. Try again." }, { status: 500 });
  }

  if (match.status === "ambiguous") {
    return NextResponse.json(
      {
        error: "More than one student on the roster has that exact name. Add your roll number to claim the right seat.",
        code: "roll_number_required",
      },
      { status: 409 },
    );
  }
  if (match.status === "none") {
    return NextResponse.json(
      { error: "Your name is not on the open roster, or it is already claimed. Contact your instructor." },
      { status: 403 },
    );
  }

  const row = match.row;
  if (rollNumber && row.roll_number && normalizeRoll(rollNumber) !== normalizeRoll(row.roll_number)) {
    return NextResponse.json({ error: "That roll number does not match your roster entry. Check it or contact your instructor." }, { status: 403 });
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: row.full_name, username },
  });

  if (createError || !created.user) {
    // The database's case-insensitive unique index is the final authority. If
    // two signups raced past the first lookup, report the winner clearly.
    const { data: usernameOwner } = await admin
      .from("profiles")
      .select("id")
      .ilike("username", usernamePattern)
      .maybeSingle();
    if (usernameOwner || /profiles_username_key/i.test(createError?.message ?? "")) {
      return NextResponse.json({ error: "That username is already taken." }, { status: 409 });
    }
    const duplicate = createError?.message?.toLowerCase().includes("already");
    return NextResponse.json(
      { error: duplicate ? "An account with that email already exists." : "Could not create the account." },
      { status: duplicate ? 409 : 500 },
    );
  }

  const userId = created.user.id;

  const { error: profileError } = await admin
    .from("profiles")
    .upsert(
      { id: userId, username, full_name: row.full_name, email, role: "student" },
      { onConflict: "id" },
    );
  if (profileError) {
    await admin.auth.admin.deleteUser(userId);
    const message = profileError.message;
    const staleSchema = /email|roll_number|schema cache/i.test(message);
    const usernameConflict = /profiles_username_key|username/i.test(message);
    return NextResponse.json(
      {
        error: staleSchema
          ? "The database is missing a recent migration. Run supabase/migrations/0005_schema_completion.sql."
          : usernameConflict
            ? "That username is already taken."
            : "Could not create the profile.",
      },
      { status: staleSchema ? 500 : 409 },
    );
  }

  const claim = { claimed_by: userId, claimed_at: new Date().toISOString(),
    ...(rollNumber && !row.roll_number ? { roll_number: rollNumber } : {}),
  };
  const { data: claimed, error: claimError } = await admin
    .from("allowed_students")
    .update(claim)
    .eq("id", row.id)
    .is("claimed_by", null)
    .select("id")
    .maybeSingle();

  if (claimError || !claimed) {
    await admin.auth.admin.deleteUser(userId);
    return NextResponse.json({ error: "That roster entry was just claimed. Contact your instructor." }, { status: 409 });
  }

  // Keep the stored normalized name in sync with the roster source of truth.
  await admin.from("allowed_students").update({ norm_name: normalizeName(row.full_name) }).eq("id", row.id);

  return NextResponse.json({ ok: true, email });
}
