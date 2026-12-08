"use client";

import Link from "@/components/navigation-link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useFeedback } from "@/lib/feedback";
import { createClient, supabaseConfigured } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const feedback = useFeedback();
  const [redirecting, setRedirecting] = useState(false);
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const { error: authError } = await createClient().auth.signInWithPassword({ email, password });
      if (authError) {
        setError("Email or password is incorrect.");
        return;
      }
      setRedirecting(true);
      feedback.success("Login successful", "Redirecting to your lessons…");
      const next = params.get("next");
      router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
      router.refresh();
    } catch {
      setError("Supabase is not configured on this deployment.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} data-spotlight className="panel raised p-6 sm:p-7">
      <div className="mb-6 flex items-center justify-between">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Session / sign in</p>
        <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-lime">
          <span className="pulse-dot" aria-hidden="true" />
          secure
        </span>
      </div>

      <label className="eyebrow block" htmlFor="email">
        Email
      </label>
      <input
        id="email"
        type="email"
        required
        autoComplete="email"
        className="field mt-2"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <label className="eyebrow mt-5 block" htmlFor="password">
        Password
      </label>
      <input
        id="password"
        type="password"
        required
        autoComplete="current-password"
        className="field mt-2"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      {error && (
        <p role="alert" className="mt-4 border-l-2 border-rust pl-3 font-mono text-[11px] leading-relaxed text-rust">
          {error}
        </p>
      )}

      <button type="submit" disabled={pending || redirecting} className="btn btn-lime mt-6 w-full">
        {redirecting ? "Login successful · Redirecting…" : pending ? "Checking…" : "Enter the lab"}
      </button>

      <p className="mt-5 text-center font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
        No seat yet?{" "}
        <Link href="/register" className="text-lime underline">
          Claim one
        </Link>
      </p>

      {!supabaseConfigured() && (
        <p className="mt-4 font-mono text-[10px] leading-relaxed text-rust">
          Env missing: NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY.
        </p>
      )}
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="shell rise grid gap-12 py-16 lg:grid-cols-12 lg:items-center">
      <div className="lg:col-span-6">
        <p className="eyebrow flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-cyan shadow-[0_0_10px_var(--color-cyan)]" aria-hidden="true" />
          Returning student
        </p>
        <h1 className="display mt-5 text-[clamp(2.9rem,6.4vw,5rem)]">
          Sign in.
          <br />
          <em>Stay sharp.</em>
        </h1>
        <p className="mt-6 max-w-md text-sm leading-relaxed text-muted">
          Same roster, same seat. Your XP, streak and solved lessons are waiting on the other side.
        </p>

        <div className="mt-9 grid max-w-md gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
          {[
            ["01", "roster seat already claimed"],
            ["02", "progress saved per lesson"],
            ["03", "tutor key stays in this browser"],
          ].map(([n, label]) => (
            <div
              key={n}
              className="flex items-center gap-3 rounded-xl border border-line bg-ink/[0.03] px-3.5 py-2.5"
            >
              <span className="text-lime">{n}</span>
              {label}
            </div>
          ))}
        </div>
      </div>
      <div className="lg:col-span-5 lg:col-start-8">
        <Suspense fallback={<div className="panel p-6 text-sm text-muted">Loading form…</div>}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
