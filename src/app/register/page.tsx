"use client";

import Link from "@/components/navigation-link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useFeedback } from "@/lib/feedback";
import { createClient } from "@/lib/supabase/client";

const FIELDS = [
  { name: "fullName", label: "Full name (as on roster)", type: "text", autoComplete: "name", placeholder: "Ada Lovelace", required: true },
  { name: "rollNumber", label: "Roll number (optional)", type: "text", autoComplete: "off", placeholder: "CS-21-042", required: false },
  { name: "username", label: "Username", type: "text", autoComplete: "username", placeholder: "ada_l", required: true },
  { name: "email", label: "Email", type: "email", autoComplete: "email", placeholder: "ada@college.edu", required: true },
  { name: "password", label: "Password (8+ characters)", type: "password", autoComplete: "new-password", placeholder: "••••••••", required: true },
] as const;

type FieldName = (typeof FIELDS)[number]["name"];

export default function RegisterPage() {
  const router = useRouter();
  const feedback = useFeedback();
  const [redirecting, setRedirecting] = useState(false);
  const [form, setForm] = useState<Record<FieldName, string>>({
    fullName: "",
    rollNumber: "",
    username: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [needsRoll, setNeedsRoll] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const payload = (await res.json()) as { error?: string; code?: string };
      if (!res.ok) {
        setNeedsRoll(payload.code === "roll_number_required");
        setError(payload.error ?? "Registration failed.");
        return;
      }

      const { error: authError } = await createClient().auth.signInWithPassword({
        email: form.email.toLowerCase(),
        password: form.password,
      });
      if (authError) {
        feedback.success("Account created", "Sign in with your email and password.");
        router.push("/login");
        return;
      }
      setRedirecting(true);
      feedback.success("Account created", "Redirecting to your lessons…");
      router.push("/");
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="shell rise grid gap-12 py-16 lg:grid-cols-12">
      <div className="lg:col-span-6">
        <p className="eyebrow flex items-center gap-2">
          <span className="pulse-dot" aria-hidden="true" />
          Roster gate
        </p>
        <h1 className="display mt-5 text-[clamp(2.9rem,6.4vw,5rem)]">
          One seat.
          <br />
          <em>Your name on it.</em>
        </h1>
        <p className="mt-6 max-w-md text-sm leading-relaxed text-muted">
          Enter the full name from the official class list. An exact match claims the seat instantly.
          If the spelling differs, the roster verifier can map it — but only to a name that already
          exists. Claimed seats cannot be taken twice.
        </p>

        <ol className="mt-9 max-w-md space-y-2 font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
          {[
            ["01", "roster name checked"],
            ["02", "seat claimed once, permanently"],
            ["03", "private api key stays in your browser"],
          ].map(([n, label]) => (
            <li
              key={n}
              className="flex items-center gap-3 rounded-xl border border-line bg-ink/[0.03] px-3.5 py-2.5"
            >
              <span className="text-lime">{n}</span>
              {label}
            </li>
          ))}
        </ol>

        <p className="mt-8 max-w-md font-mono text-[10px] leading-relaxed text-muted/70">
          No public sign-up. If your name is missing, ask the instructor to add it in the admin
          console.
        </p>
      </div>

      <div className="lg:col-span-5 lg:col-start-8">
        <form onSubmit={onSubmit} data-spotlight className="panel raised p-6 sm:p-7">
          <div className="mb-6 flex items-center justify-between">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">New seat</p>
            <span className="chip chip-lime">roster only</span>
          </div>

          {FIELDS.map((field) => (
            <div key={field.name} className={field.name === "fullName" ? "" : "mt-4"}>
              <label className="eyebrow block" htmlFor={field.name}>
                {field.label}
              </label>
              <input
                id={field.name}
                name={field.name}
                type={field.type}
                required={field.required || (field.name === "rollNumber" && needsRoll)}
                autoComplete={field.autoComplete}
                placeholder={field.placeholder}
                className={`field mt-2 ${field.name === "rollNumber" && needsRoll ? "ring-1 ring-rust" : ""}`}
                value={form[field.name]}
                onChange={(e) =>
                  setForm((current) => ({
                    ...current,
                    [field.name]:
                      field.name === "username" ? e.target.value.toLowerCase() : e.target.value,
                  }))
                }
              />
              {field.name === "rollNumber" && (
                <p
                  className={`mt-1.5 font-mono text-[10px] leading-relaxed ${
                    needsRoll ? "text-rust" : "text-muted/70"
                  }`}
                >
                  {needsRoll
                    ? "Required now: two roster entries share your name."
                    : "Your roll number will be saved with your roster entry."}
                </p>
              )}
            </div>
          ))}

          {error && (
            <p role="alert" className="mt-4 border-l-2 border-rust pl-3 font-mono text-[11px] leading-relaxed text-rust">
              {error}
            </p>
          )}

          <button type="submit" disabled={pending || redirecting} className="btn btn-lime mt-6 w-full">
            {redirecting ? "Account created · Redirecting…" : pending ? "Checking roster…" : "Claim seat & enter"}
          </button>

          <p className="mt-5 text-center font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
            Already claimed?{" "}
            <Link href="/login" className="text-lime underline">
              Log in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
