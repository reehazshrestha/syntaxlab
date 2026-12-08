# Performance and Gemini code blocks

Owner: Codex (primary agent; no delegation)
Status: code/checks complete; live profiling and clipboard verification pending

Plan: inspect route/runtime costs; bound idle background warming and respect slow connections/device limits; split nonessential lesson UI; deduplicate viewer reads within a server render; render highlighted Gemini Python blocks with preserved whitespace and accessible copy feedback. Verify scheduling safeguards, escaping/formatting, TypeScript and production bundle output.

Milestones (Codex):
- Replaced bulk viewport link prefetch with conservative hover/focus intent warming. Shared scheduler waits for initial window load, a quiet delay and requestIdleCallback where supported; cancels abandoned intent/unmounted work; rechecks visibility, connection, data-saver and device limits before execution. It skips offline, hidden, <=4GB/<=4-core, lite-mode and <=3G clients. Routes are deduplicated for 30 seconds with a bounded 32-entry map; external/API/hash destinations are excluded.
- Dashboard warms only the next unlocked lesson (or unlocked final project). Lesson warms at most two relevant routes after 1.8-second spacing. Warming downloads route data/chunks without mounting other screens, starting their Python runtime, playing video or making Gemini requests. Navigation remains available when warming is disabled or fails. Next controls its internal fetch queue; zero overhead is not claimed.
- Split quiz/lab/video/tutor UI with Next dynamic imports, themed loading placeholders, idle warming of the next relevant module, and cancellable tab hover/focus warming. Existing notes/quiz/lab local-state preservation remains intact.
- Wrapped getViewer with React cache to share auth/profile reads between navigation and page within one server render; no persistent global/user-data cache introduced.
- Added memoized tutor Markdown/code rendering with the existing escaped Python tokenizer. Python fences (including py/python3 aliases and unlabelled course code) have theme-aware colors; other languages retain escaped plain code. Indentation, tabs and blank lines are preserved, code scrolls horizontally, and a keyboard-accessible copy icon copies the original code with copied/error status. Server prompt requests four-space Python indentation. No highlighter dependency added.

Verification:
- `npm run test:background`: passed idle/load deferral, cancellation, hidden/offline/save-data/slow-device gating, deduplication and target checks.
- `npm run test:tutor-code`: actual TSX rendering passed Python tokens, indentation/blank-line preservation, copy icon/accessibility, HTML escaping, inline-code and plaintext fallback fixtures. Live clipboard permission success/failure still needs a browser session.
- TypeScript passed. Production build passed on retry after the first worker exited without a diagnostic during page generation.
- Build comparison: lesson initial JS 242 KB → 232 KB; lesson-specific chunk 14.8 KB → 5.87 KB. Homepage initial JS 107 KB → 108 KB (shared warming overhead). These are build bundle measurements, not real-user latency measurements. Live signed-in network/CPU/navigation profiling remains pending.
- Reference used for supported router prefetch/loading behavior: https://nextjs.org/docs/app/guides/prefetching and https://nextjs.org/docs/15/app/guides/caching .

No database migrations or authorization/grading/XP changes.
