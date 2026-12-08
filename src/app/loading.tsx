export default function Loading() {
  return (
    <div className="shell py-12" role="status" aria-live="polite" aria-busy="true">
      <div className="feedback-glass p-6 sm:p-8"><p className="flex items-center gap-3 text-sm text-ink"><span className="busy-spinner" aria-hidden="true" />Loading page…</p>
      <div className="mt-6 h-8 w-2/3 rounded-xl bg-ink/[0.06]" />
      <div className="mt-4 h-48 rounded-2xl border border-line bg-ink/[0.03]" />
      </div>
    </div>
  );
}
