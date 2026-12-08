import Link from "@/components/navigation-link";
import type { Track } from "@/lib/types";

export type CatalogTrack = Pick<
  Track,
  "id" | "name" | "language" | "status" | "blurb" | "sort"
> & { lesson_count?: number };

const FALLBACK_TRACKS: CatalogTrack[] = [
  {
    id: "python",
    name: "Python",
    language: "python",
    status: "active",
    blurb: "Variables, conditionals, lists and loops. Pure functions only — no installs, no servers, no mystery stack traces.",
    sort: 1,
    lesson_count: 3,
  },
  {
    id: "javascript",
    name: "JavaScript",
    language: "javascript",
    status: "coming_soon",
    blurb: "The language of the browser. Same loop, browser-native runtime.",
    sort: 2,
    lesson_count: 0,
  },
];

function iconFor(language: string) {
  const lang = language.toLowerCase();
  if (lang.includes("python")) return "/icons/python.svg";
  if (lang.includes("javascript") || lang === "js") return "/icons/javascript.svg";
  return null;
}

const STEPS = [
  {
    n: "01",
    title: "Learn",
    body: "Short Markdown notes with runnable snippets, or a sliced chapter of the course video. No four-hour tab hoarding.",
    tag: "notes + video",
  },
  {
    n: "02",
    title: "Verify",
    body: "Five conceptual questions. Four correct unlocks the editor. The gate checks the idea, not memorized syntax.",
    tag: "4 / 5 to unlock",
  },
  {
    n: "03",
    title: "Code",
    body: "Python runs in a Web Worker via Pyodide. Your code, your machine, a five-second loop guard, zero server compute. Then compare with peers.",
    tag: "pyodide · local",
  },
];

const MARQUEE = [
  "read",
  "pass the gate",
  "solve in-browser",
  "python",
  "pyodide",
  "$0 infrastructure",
  "roster only",
  "byok tutor",
];

type Token = { text: string; tone?: "comment" | "kw" | "fn" | "str" };

const CODE_LINES: Token[][] = [
  [{ text: "# the lab asks for one honest function", tone: "comment" }],
  [{ text: "def ", tone: "kw" }, { text: "sign_label", tone: "fn" }, { text: "(n):" }],
  [{ text: "    if ", tone: "kw" }, { text: "n > 0:" }],
  [{ text: "        return ", tone: "kw" }, { text: '"positive"', tone: "str" }],
  [{ text: "    elif ", tone: "kw" }, { text: "n < 0:" }],
  [{ text: "        return ", tone: "kw" }, { text: '"negative"', tone: "str" }],
  [{ text: "    return ", tone: "kw" }, { text: '"zero"', tone: "str" }],
  [],
  [{ text: "# run → 4 / 4 checks passed", tone: "comment" }],
];

const TONE_CLASS: Record<NonNullable<Token["tone"]>, string> = {
  comment: "text-ink/30",
  kw: "text-lime",
  fn: "text-ink",
  str: "text-amber",
};

function Arrow() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12h13m0 0-5-5m5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Landing({ configured, tracks = [] }: { configured: boolean; tracks?: CatalogTrack[] }) {
  const catalog = (tracks.length ? tracks : FALLBACK_TRACKS)
    .slice()
    .sort((a, b) => a.sort - b.sort);

  return (
    <div className="overflow-x-clip">
      {/* ————— Hero ————— */}
      <section className="shell relative grid gap-14 py-12 lg:grid-cols-12 lg:items-center lg:gap-8 lg:py-20">
        <div className="reveal lg:col-span-7">
          <span className="chip chip-quiet normal-case tracking-[0.12em]">
            <span className="pulse-dot" aria-hidden="true" />
            roster-gated coding lab · $0 stack
          </span>

          <h1 className="display mt-7 text-[clamp(3.1rem,7.4vw,6.4rem)]">
            Learn the language.
            <br />
            <em>Prove</em> it runs.
          </h1>

          <p className="mt-7 max-w-xl text-[1.05rem] leading-relaxed text-ink/70">
            SyntaxLab is a small lab for college students. Official roster only. Read a concise
            lesson, pass a five-question gate, then write Python that actually executes — without a
            backend bill and without a login wall of noise. Once you have solved it yourself, compare
            your code with the rest of the class.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/register" className="btn btn-lime group">
              Claim your seat
              <Arrow />
            </Link>
            <Link href="/login" className="btn">
              I already have one
            </Link>
          </div>

          <dl className="mt-10 flex flex-wrap gap-x-8 gap-y-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
            {[
              ["01", "python active"],
              ["02", "javascript next"],
              ["03", "nothing leaves the browser"],
            ].map(([n, label]) => (
              <div key={label} className="flex items-center gap-2">
                <span className="text-lime/70">{n}</span>
                <dt className="sr-only">{n}</dt>
                <dd>{label}</dd>
              </div>
            ))}
          </dl>

          {!configured && (
            <p className="mt-7 flex max-w-xl items-start gap-3 rounded-2xl border border-rust/30 bg-rust/8 px-4 py-3 font-mono text-[11px] leading-relaxed text-rust/90">
              <span className="mt-1 size-1.5 shrink-0 rounded-full bg-rust shadow-[0_0_10px_var(--color-rust)]" aria-hidden="true" />
              Local preview mode: Supabase is not configured, so data is unavailable. Setup steps
              live in README.md.
            </p>
          )}
        </div>

        <div className="reveal-late relative lg:col-span-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-8 -z-10 rounded-[3rem] bg-[conic-gradient(from_140deg,rgba(200,255,62,.35),rgba(95,242,208,.2),rgba(160,140,255,.4),transparent_70%)] opacity-50 blur-3xl"
          />

          <div data-spotlight className="panel raised panel-sheen relative bg-paper/60">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
                <img
                  src="/icons/python.svg"
                  alt=""
                  width={14}
                  height={14}
                  className="size-3.5"
                />
                syntaxlab / lesson-01.py
              </span>
              <span className="flex items-center gap-1.5">
                <i className="block size-2 rounded-full bg-ink/20" />
                <i className="block size-2 rounded-full bg-ink/20" />
                <i className="block size-2 rounded-full bg-lime shadow-[0_0_12px_var(--color-lime)]" />
              </span>
            </div>

            <div className="overflow-x-auto px-4 py-5 font-mono text-[12.5px] leading-7">
              <div className="min-w-max">
                {CODE_LINES.map((line, i) => (
                  <div key={i} className="flex gap-3">
                    <span className="w-4 shrink-0 select-none text-right text-ink/20" aria-hidden="true">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="whitespace-pre">
                      {line.length === 0
                        ? "\u00A0"
                        : line.map((token, j) => (
                            <span
                              key={j}
                              className={token.tone ? TONE_CLASS[token.tone] : "text-ink/80"}
                            >
                              {token.text}
                            </span>
                          ))}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 border-t border-line">
              {[
                ["4/4", "checks"],
                ["0.4s", "runtime"],
                ["+50", "xp"],
              ].map(([big, small], i) => (
                <div
                  key={small}
                  className={`px-4 py-3 ${i < 2 ? "border-r border-line" : ""}`}
                >
                  <div className="display text-xl text-ink">{big}</div>
                  <div className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
                    {small}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-lime/20 bg-lime/8 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-lime">
              <span className="flex items-center gap-2">
                <span className="pulse-dot" aria-hidden="true" />
                tests green
              </span>
              <span>xp saved</span>
            </div>
          </div>

          <div
            data-spotlight
            className="glass mt-4 flex items-center justify-between gap-4 rounded-2xl px-4 py-3"
          >
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">current streak</p>
              <p className="display mt-0.5 text-2xl">
                07{" "}
                <span className="font-mono text-[0.65rem] uppercase tracking-[0.1em] text-lime">
                  days
                </span>
              </p>
            </div>
            <div className="flex flex-1 gap-1" aria-hidden="true">
              {[1, 1, 1, 1, 1, 1, 1].map((on, i) => (
                <span
                  key={i}
                  className={`h-1 flex-1 rounded-full ${on ? "bg-lime shadow-[0_0_8px_var(--color-lime)]" : "bg-ink/15"}`}
                />
              ))}
            </div>
            <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.12em] text-cyan">
              5 s loop guard
            </span>
          </div>
        </div>
      </section>

      {/* ————— Marquee ————— */}
      <section className="relative border-y border-line bg-ink/[0.03] py-3.5">
        <div className="marquee" aria-hidden="true">
          {[...MARQUEE, ...MARQUEE].map((item, i) => (
            <span
              key={`${item}-${i}`}
              className="flex items-center gap-6 font-mono text-[10px] uppercase tracking-[0.24em] text-muted"
            >
              {item}
              <span className="text-lime/60">✦</span>
            </span>
          ))}
        </div>
      </section>

      {/* ————— The loop ————— */}
      <section className="shell py-16 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="reveal">
            <p className="eyebrow">The loop / three moves</p>
            <h2 className="display mt-3 text-[clamp(2.4rem,4.5vw,3.8rem)]">
              Small steps. <em>Real output.</em>
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted">
            One lesson at a time, in order. No dashboards to decorate, no streak guilt — just the
            next proof.
          </p>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-12">
          {STEPS.map((step, i) => (
            <article
              key={step.n}
              data-spotlight
              className={`panel card-hover reveal flex flex-col justify-between p-6 ${
                i === 0 ? "lg:col-span-5" : i === 1 ? "lg:col-span-4" : "lg:col-span-3"
              }`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <span className="display text-[3.6rem] leading-none text-rust/90">{step.n}</span>
                  <span className="chip chip-quiet">{step.tag}</span>
                </div>
                <h3 className="mt-6 font-mono text-[11px] uppercase tracking-[0.16em] text-ink">
                  {step.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-ink/65">{step.body}</p>
              </div>
              <div className="mt-8 h-px w-full bg-gradient-to-r from-lime/50 via-white/10 to-transparent" aria-hidden="true" />
            </article>
          ))}
        </div>
      </section>

      {/* ————— Tracks ————— */}
      <section className="shell pb-16 lg:pb-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div className="reveal">
            <p className="eyebrow">Tracks</p>
            <h2 className="display mt-2 text-[clamp(2rem,4vw,3.2rem)]">One language at a time.</h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted">
            Finish a track sequentially. The schema is multi-track, so the next language slots in
            without a rewrite.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          {catalog.map((track) => {
            const live = track.status === "active";
            const icon = iconFor(track.language);
            const count = track.lesson_count ?? 0;

            if (!live) {
              return (
                <div
                  key={track.id}
                  className="panel relative flex flex-col justify-between overflow-hidden border-dashed p-7 opacity-80 lg:col-span-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="chip chip-quiet">Coming soon</span>
                      <span className="ledger text-muted">planned</span>
                    </div>
                    <div className="mt-8 flex items-center gap-4">
                      <span className="lang-badge opacity-90">
                        {icon ? (
                          <img src={icon} alt="" width={30} height={30} loading="lazy" />
                        ) : (
                          <span className="font-mono text-sm">{track.name.slice(0, 2)}</span>
                        )}
                      </span>
                      <h3 className="display text-[clamp(2.6rem,5vw,4rem)] text-ink/35">
                        {track.name}
                      </h3>
                    </div>
                    <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
                      {track.blurb || "Same loop, browser-native runtime."} Planned once Python
                      adoption is validated.
                    </p>
                  </div>
                  <div className="mt-8">
                    <span className="btn cursor-not-allowed opacity-50" aria-disabled="true">
                      Not yet open
                    </span>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={track.id}
                data-spotlight
                className="panel raised card-hover relative flex flex-col justify-between overflow-hidden p-7 lg:col-span-7"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-6 -top-10 select-none font-mono text-[11rem] font-extrabold leading-none text-ink/[0.04]"
                >
                  {track.name.slice(0, 2).toUpperCase()}
                </span>
                <div className="relative">
                  <div className="flex items-center justify-between gap-3">
                    <span className="chip chip-lime">Live</span>
                    <span className="ledger text-muted">
                      {count} lesson{count === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div className="mt-8 flex items-center gap-4">
                    <span className="lang-badge">
                      {icon ? (
                        <img src={icon} alt="" width={30} height={30} loading="lazy" />
                      ) : (
                        <span className="font-mono text-sm">{track.name.slice(0, 2)}</span>
                      )}
                    </span>
                    <h3 className="display text-[clamp(3.4rem,7vw,5.5rem)]">{track.name}</h3>
                  </div>
                  <p className="mt-4 max-w-md text-sm leading-relaxed text-ink/70">{track.blurb}</p>
                </div>
                <div className="relative mt-8 flex flex-wrap items-center gap-3">
                  <Link href="/register" className="btn btn-ink group">
                    Start with {track.name}
                    <Arrow />
                  </Link>
                  <span className="ledger text-muted">
                    {track.language === "python" ? "pyodide · in-browser" : "in-browser runtime"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ————— Access ————— */}
      <section className="shell pb-16 lg:pb-24">
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="reveal relative overflow-hidden rounded-[var(--radius-glass)] border border-lime/60 bg-acid p-7 text-void lg:col-span-5">
            <div
              aria-hidden="true"
              className="absolute -right-16 -top-16 size-56 rounded-full bg-white/30 blur-2xl"
            />
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-void/60">
              Access &amp; ownership
            </p>
            <h2 className="display mt-4 text-[clamp(2.4rem,4vw,3.6rem)] text-void">
              Your seat.
              <br />
              <em className="solid">Your key.</em>
            </h2>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-void/75">
              No public sign-up. The roster decides who gets in. Use your own Google AI Studio
              key for hints through the app. The server passes it to Google and does not save it.
            </p>
            <div className="mt-7 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-void/70">
              <span className="size-1.5 rounded-full bg-void" aria-hidden="true" />
              your key · your Gemini quota
            </div>
          </div>

          <div className="grid gap-5 lg:col-span-7">
            <div data-spotlight className="panel card-hover reveal p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="eyebrow">Gate 01 / roster</p>
                  <h3 className="mt-3 text-lg font-medium">Names must match the class list.</h3>
                </div>
                <span className="chip chip-quiet">exact first</span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink/65">
                An exact normalized match claims the seat atomically. Fuzzy matching runs only when
                the exact form fails, and it may only pick a name that already exists on the roster.
              </p>
            </div>

            <div data-spotlight className="panel card-hover reveal grid gap-6 p-6 sm:grid-cols-2">
              <div>
                <p className="eyebrow">Gate 02 / tutor</p>
                <h3 className="mt-3 text-lg font-medium">Bring your own key.</h3>
                <p className="mt-3 text-sm leading-relaxed text-ink/65">
                  Paste a free Google AI Studio key. It stays in localStorage and the browser calls
                  Gemini directly.
                </p>
              </div>
              <div className="rounded-2xl border border-line bg-ink/[0.04] p-4 font-mono text-[10px] leading-6 text-muted">
                <p className="text-lime">$ syntaxlab tutor --byok</p>
                <p>key: stored in your browser</p>
                <p>server: never sees it</p>
                <p className="text-cyan">status: gated by the quiz</p>
              </div>
            </div>

            <div data-spotlight className="panel card-hover reveal flex items-start justify-between gap-4 p-6">
              <div>
                <p className="eyebrow">Gate 03 / peers</p>
                <h3 className="mt-3 text-lg font-medium">Compare after you solve.</h3>
                <p className="mt-3 text-sm leading-relaxed text-ink/65">
                  Classmates&apos; solutions open only once your own tests pass. Seeing how a peer
                  solved it beats copying an answer you cannot explain.
                </p>
              </div>
              <span className="chip chip-quiet shrink-0">solve to unlock</span>
            </div>
          </div>
        </div>
      </section>

      {/* ————— Closing CTA ————— */}
      <section className="shell pb-10">
        <div
          data-spotlight
          className="glass relative overflow-hidden rounded-[2rem] px-6 py-14 text-center sm:px-12"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lime to-transparent"
          />
          <p className="eyebrow">One seat per name</p>
          <h2 className="display mx-auto mt-4 max-w-3xl text-[clamp(2.6rem,6vw,5rem)]">
            Your name is already <em>on the list.</em>
          </h2>
          <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-muted">
            Claim it, read the first lesson, and make something run before the coffee goes cold.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/register" className="btn btn-lime group">
              Claim your seat
              <Arrow />
            </Link>
            <Link href="/login" className="btn">
              Sign in
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
