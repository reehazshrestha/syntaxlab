"use client";

export function RecoveryPanel({ reset, digest }: { reset: () => void; digest?: string }) {
  return (
    <section className="shell py-16" role="alert">
      <div className="feedback-glass mx-auto max-w-xl p-6 sm:p-9">
        <span className="chip text-amber">Temporarily unavailable</span>
        <h1 className="display mt-4 text-3xl">We couldn’t load this page.</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">The server may be busy or your connection may have dropped. Wait a moment, then try again.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className="btn btn-lime" onClick={reset}>Try again</button>
          <a className="btn btn-ghost" href="/">Go to dashboard</a>
        </div>
        {digest && <p className="mt-5 text-xs text-muted">Error reference: {digest}</p>}
      </div>
    </section>
  );
}
