import Link from "@/components/navigation-link";

export default function NotFound() {
  return <section className="shell py-16"><div className="feedback-glass mx-auto max-w-xl p-7 sm:p-9">
    <p className="eyebrow text-amber">Page not found · 404</p>
    <h1 className="display mt-4 text-3xl">This page isn’t here.</h1>
    <p className="mt-3 text-sm leading-relaxed text-muted">The link may be old or the address may be incorrect. Open your dashboard to find your lessons.</p>
    <Link href="/" className="btn btn-lime mt-6">Go to dashboard</Link>
  </div></section>;
}
