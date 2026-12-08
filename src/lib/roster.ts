import type { SupabaseClient } from "@supabase/supabase-js";

export type OpenRosterRow = {
  id: string;
  full_name: string;
  norm_name?: string | null;
  roll_number?: string | null;
};

export type RosterLookup =
  /** Exactly one roster row was identified, either exactly or by the verifier. */
  | { status: "matched"; row: OpenRosterRow }
  /** Several open rows share this name and nothing distinguished them. */
  | { status: "ambiguous"; candidates: OpenRosterRow[] }
  /** No open row matched. */
  | { status: "none" };

export function normalizeName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Roll numbers are compared without punctuation: `CS-21/042` === `cs21042`. */
export function normalizeRoll(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

type GeminiResponse = {
  choices?: { message?: { content?: string } }[];
};

const VERIFIER_URL =
  process.env.GEMINI_WEB2API_URL || "https://gemini-web2api-one.vercel.app/v1/chat/completions";
const MIN_CONFIDENCE = 0.9;

/**
 * Resolve an entered name against the open roster.
 *
 * 1. Case-insensitive, whitespace-normalized exact match.
 * 2. If several open rows share that name, use the supplied roll number.
 * 3. Otherwise ask the roster verifier for `{ matched_id, confidence }` and
 *    accept only a roster id with confidence >= 0.90.
 *
 * `select("*")` is deliberate: the roster works before 0005 adds roll_number.
 */
export async function findRosterMatch(
  admin: SupabaseClient,
  fullName: string,
  rollNumber = "",
): Promise<RosterLookup> {
  const norm = normalizeName(fullName);
  if (!norm) return { status: "none" };

  const { data: openRows, error } = await admin
    .from("allowed_students")
    .select("*")
    .is("claimed_by", null);

  if (error) throw new Error(error.message);

  const rows = ((openRows ?? []) as OpenRosterRow[]).filter(
    (row) => row && typeof row.id === "string" && typeof row.full_name === "string",
  );
  if (rows.length === 0) return { status: "none" };

  // Rows inserted by hand can carry a stale norm_name (or none at all), so
  // compare the canonical form of full_name too.
  const nameMatches = rows.filter(
    (row) => normalizeName(row.full_name) === norm || (row.norm_name ?? "") === norm,
  );

  const roll = normalizeRoll(rollNumber);

  if (nameMatches.length === 1) {
    const row = nameMatches[0];
    if (roll && row.roll_number && normalizeRoll(row.roll_number) !== roll) return { status: "none" };
    return { status: "matched", row };
  }

  if (nameMatches.length > 1 && roll) {
    const byRoll = nameMatches.filter(
      (row) => row.roll_number && normalizeRoll(row.roll_number) === roll,
    );
    if (byRoll.length === 1) return { status: "matched", row: byRoll[0] };
  }

  const verified = await askVerifier(rows, fullName, roll);
  if (verified) return { status: "matched", row: verified };

  if (nameMatches.length > 1) {
    return { status: "ambiguous", candidates: nameMatches };
  }
  return { status: "none" };
}

/**
 * Strict-JSON verifier. It only ever picks an id that is already in the open
 * roster, and its confidence must clear `MIN_CONFIDENCE`.
 */
async function askVerifier(
  rows: OpenRosterRow[],
  fullName: string,
  roll: string,
): Promise<OpenRosterRow | null> {
  if (!VERIFIER_URL) return null;

  const roster = rows.map((row) => ({
    id: row.id,
    full_name: row.full_name,
    roll_number: row.roll_number ?? null,
  }));

  const prompt = [
    "Match a student's entered name to one entry on an official class roster.",
    "Names may differ by order, spelling, honorifics, middle names or typos.",
    "Use the roll number when provided. If nothing is a confident match, matched_id must be null.",
    'Reply with JSON only: {"matched_id": <roster id or null>, "confidence": <0..1>}.',
    "",
    `Entered full name: ${fullName}`,
    `Entered roll number: ${roll || "(not supplied)"}`,
    "Open roster:",
    JSON.stringify(roster),
  ].join("\n");

  try {
    const res = await fetch(VERIFIER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.GEMINI_WEB2API_KEY
          ? { Authorization: `Bearer ${process.env.GEMINI_WEB2API_KEY}` }
          : {}),
      },
      body: JSON.stringify({
        model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
        temperature: 0,
        messages: [{ role: "user", content: prompt }],
      }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) return null;

    const payload = (await res.json()) as GeminiResponse;
    const content = payload.choices?.[0]?.message?.content ?? "";
    const jsonText = content.match(/\{[\s\S]*\}/)?.[0];
    if (!jsonText) return null;

    const parsed = JSON.parse(jsonText) as { matched_id?: unknown; confidence?: unknown };
    const confidence = Number(parsed.confidence);
    if (!Number.isFinite(confidence) || confidence < MIN_CONFIDENCE) return null;
    if (parsed.matched_id === null || parsed.matched_id === undefined) return null;

    // Roster ids are uuid strings; accept a numeric-looking reply too.
    const matchedId = String(parsed.matched_id);
    return rows.find((row) => String(row.id) === matchedId) ?? null;
  } catch {
    return null;
  }
}
