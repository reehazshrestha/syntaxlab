# Task: Liquid-glass GUI refresh

- **ID:** 2026-12-07-liquid-glass-redesign
- **Status:** done
- **Owner:** Buffy
- **Continued from:** opencode (hit their rate limit mid-project)
- **Started:** 2026-12-07
- **Finished:** 2026-12-07

## Objective

Replace the cream editorial interface with a dark liquid-glass system that reads as both minimal
and maximal: quiet chrome and generous space around a few loud typographic moments (oversized
serif display, acid-lime fields, spectral gradients). Increase perceived interactivity without
adding a UI or animation dependency.

The data layer, routes, auth, RPC calls, Pyodide behaviour and seed content were left untouched.

## Design direction — "Aqueous Obsidian"

| Dimension | Decision |
| --- | --- |
| Base | Near-black mineral canvas (`#04050a`) with a fixed aurora of lime, iris and cyan blobs |
| Glass | Layered white highlights over blurred translucent ink; 1.35rem radius; specular top edge |
| Accent | Acid lime `#c8ff3e` as the single loud action colour, iris/cyan only as atmosphere |
| Type | Instrument Serif display with italic gradient accents; Instrument Sans body; JetBrains Mono labels |
| Layout | Asymmetric bento (5/4/3, 7/5, 8/4) instead of the previous divided editorial grid |
| Interaction | Pointer spotlight on every glass surface, aurora pointer tracking, nav glow on scroll, scroll-driven reveals and progress, marquees, test-result stagger |
| Motion | 160–720ms, expo-out easing; all decorative motion disabled under `prefers-reduced-motion` |

The token layer is semantic: `ink` is foreground, `paper` is the page background, so a future
light theme can be added by re-pointing tokens rather than editing components. Existing class
names (`.panel`, `.glass`, `.btn`, `.chip`, `.field`, `.doc`) were kept so all data screens
inherit the new theme consistently.

## Implementation

- `src/app/globals.css` — rewritten theme: tokens, body aurora + grain, glass surfaces,
  spotlight variables, buttons/chips/fields, nav, docs typography, marquee, reveal/scroll motion.
- `src/components/ambient-glass.tsx` — now renders the aurora layer and sets `--pointer-x/y`,
  per-card `--mx/--my` spotlight coordinates, and `body[data-scrolled]`.
- `src/app/layout.tsx` — layered stacking (aurora < content), sticky footer layout, restyled
  env banner and footer.
- `src/components/site-nav.tsx` — glass nav, glass logo mark, underline links, compact mobile CTA.
- `src/components/landing.tsx` — asymmetric hero with floating terminal, stat strip, marquee,
  three-step loop, Python/JavaScript bento, lime access panel, closing CTA.
- `src/components/dashboard.tsx` — glass stat block, roadmap timeline, progress gradient,
  badges, leaderboard, lime "loop" card.
- `src/components/lesson-workspace.tsx` — sticky tab pill with lime active state, glass sidebars,
  gated-state styling, solutions glass.
- `src/components/code-lab.tsx` — dark editor, runtime status dot, staggered test rows, lime XP banner.
- `src/components/quiz-gate.tsx` — lime gate header, tactile radio options, answered progress bar.
- `src/components/ai-tutor.tsx` — glass BYOK panel, iris tutor messages, themed key form.
- `src/components/markdown-doc.tsx` — dark runnable snippet chrome.
- `src/app/login/page.tsx`, `register/page.tsx`, `u/[username]/page.tsx`, `admin/page.tsx`,
  `admin/students/[id]/page.tsx`, `learn/[slug]/page.tsx` — restyled surfaces and spotlights.

## Acceptance criteria

- [x] Dark liquid-glass theme replaces the cream theme across every route.
- [x] Minimal chrome with maximal type/bento moments; one dominant accent.
- [x] Glass responds to the pointer; nav reacts to scroll; scroll progress and reveals in place.
- [x] Reduced-motion preference respected.
- [x] No new dependencies, no data-layer or RPC changes.
- [x] Typecheck and production build pass.
- [x] Landing (desktop + 390px) and login (desktop) visually inspected in production mode.
- [ ] Signed-in surfaces (dashboard, lesson workspace, admin, profile) visually inspected against
      real data — blocked: no Supabase project configured.

## Verification

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | passed |
| `npm run build` | passed (Next 15.5.29, 10 routes) |
| `npm run start` status codes `/`, `/login`, `/register` | 200, 200, 200 |
| Landing screenshot 1440px | passed; terminal stat strip no longer overlaps content |
| Landing screenshot 390px | passed; nav CTAs no longer wrap |
| Login screenshot 1440px | passed; footer sits at viewport bottom on short pages |
| Signed-in screens visual check | not run (needs Supabase) |
| Interaction (spotlight/scroll) | implemented; observed only as static screenshots |

## Notes and limits

- The dev server produced transient `__webpack_modules__[moduleId]` / "missing required error
  components" errors after hot edits in this environment. A clean `npm run build` + `npm run start`
  served every checked route with 200. Re-run `npm run dev` once after editing if the overlay appears.
- The `reveal` scroll animation is progressive-enhancement only (`@supports (animation-timeline: view())`).
- The glass blur is capped to a few large surfaces; there is no runtime animation loop beyond the
  pointer rAF and the CSS aurora, so the performance profile is close to the previous build.

## Follow-up pass — light mode, performance, icons

Added after the first review, same owner and date.

### Theme toggle

- `src/components/theme-toggle.tsx` toggles `html[data-theme]`, saves the choice in
  `localStorage` (`syntaxlab.theme`) and falls back to the OS preference on first visit.
- A tiny inline script in `layout.tsx` applies the theme before first paint (no light/dark flash);
  `suppressHydrationWarning` on `<html>` covers the pre-hydration attribute.
- Light mode re-points the semantic tokens (`ink`, `canvas`, `muted`, `line`, accent hues) and the
  material variables (`--glass-*`, `--panel-*`, `--nav-*`, `--btn-*`, `--field-*`). Acid lime fills
  stay bright via `--color-acid`; `--color-lime` becomes a readable deep green for text in light mode.
- Hard-coded `border-white/*` and `bg-white/*` surfaces were replaced with `border-line` /
  `bg-ink/*` so every card, table, tab and form adapts. Dark code blocks stay dark in both themes.

### Performance for low-end devices and small screens

- Removed the body background repaint on pointer move: the canvas gradients are static now, and only
  the hovered card receives `--mx/--my` updates.
- Dropped `backdrop-filter` from every panel, button and chip. Only `.glass` (footer, floating cards,
  closing panel) and `.glass-nav` keep a blur; panels use an opaque fill.
- Removed the 90px filter blur from the aurora blobs (the radial gradients are already soft) and
  slowed their drift; removed `background-attachment: fixed`; removed the blur from the entrance
  keyframes and the blanket `will-change`.
- Touch devices skip pointer tracking entirely and hide the spotlight; the aurora is hidden below
  768px; blur radius and animation duration shrink on small screens.
- A pre-paint `data-lite` flag (`hardwareConcurrency <= 4`, `deviceMemory <= 4`, or `update: slow`)
  hides the aurora, lowers blur and disables hover lift and the pulse ring.

No FPS benchmark was run; these are structural paint-cost reductions, not a measured speedup.

### Terminal and icons

- The hero terminal was rebuilt from a manually spaced JSX `<pre>` into tokenised lines with line
  numbers, so indentation and string literals render consistently (the old extra spaces and stray
  gaps are gone).
- Added local brand SVGs at `public/icons/python.svg` and `public/icons/javascript.svg` (Simple
  Icons), used in the hero terminal header, nav sublabel, landing track cards and the dashboard
  roadmap heading. `lang-badge` renders them on a fixed dark tile for contrast in both themes.

### Follow-up verification

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | passed |
| `npm run build` | passed |
| Production `/`, `/login`, `/register` | 200; CSS asset 200 |
| Theme toggle via DevTools Protocol | light → dark, `localStorage` written, applied after reload |
| Light + dark landing (1440px, full page) | inspected |
| Light + dark login (1440px) | inspected |
| 390px landing, light | inspected; nav fits, wordmark readable, terminal clean |
| Signed-in dashboard/lesson/admin screens | still not visually verified (needs a registered session) |

### Follow-up notes

- `.env.local` now contains a Supabase URL and anon key: the setup banner is gone in the production
  build. The service-role key was not verified; `/api/register` still needs it.
- Stop and restart the dev server after pulling these changes; a stale Next server will keep serving
  the previous CSS/build.

## Handoff

Next agent: configure Supabase (see `docs/STATUS.md` next steps), then do a live signed-in visual
pass on `/`, `/learn/[slug]`, `/admin` and `/u/[username]` and adjust density if real lesson copy
overflows. Theme tokens live in the `@theme` block of `src/app/globals.css`; theme material variables
and light-mode overrides sit immediately below it.
