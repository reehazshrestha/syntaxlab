# Experience and navigation feedback

Owner: Codex (primary agent; no delegated agents)
Status: complete; signed-in visual/audio check pending

Plan: fix Gemini success color and sound; request plain beginner English for every tutor action; make lesson sections directly accessible; reduce section-switch work and add route/loading/pressed feedback. Preserve quiz and solution gates.

Verification: pending TypeScript, Gemini regressions and production build.

Milestones (Codex):
- Gemini connection success now uses a green status message and success chime; errors remain red with an error chime; completed answers have a soft sound. Existing sound mute preference is respected.
- Server instructions require plain beginner English, short paragraphs and one small next step for all helper actions.
- Direct section buttons remain available, with an explicit sidebar instruction and readable completed links. Visited notes/quiz/lab retain local state; markdown is memoized; tab styling transitions take 100ms. Videos still unmount when leaving so hidden audio cannot continue.
- Shared Next Link pending feedback uses Next's real navigation state. Added route loading UI, pressed states and keyboard focus outlines. Solution fetching shows loading instead of a premature empty state.
- Parallelized lesson progress with existing requests; moved peer solutions off the initial page load; keyed lesson workspaces by lesson to reset state correctly between routes.

Verification: Gemini regression suite passed. TypeScript passed. First production build compiled and type-checked but hit Next page-data error “no direct app page entry found for /_not-found”; unchanged build retry passed, including static generation and build traces. Signed-in interaction/audio and speed measurements require live browser verification. No database migrations or auth/XP/quiz grading changes.
