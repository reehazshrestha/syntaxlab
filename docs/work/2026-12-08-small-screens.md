# Small-screen GUI

Owner: Codex (primary agent; no delegation)
Status: code/build/layout checks complete; live touch/keyboard checks pending

Plan: audit narrow-screen layout; improve mobile navigation, lesson section switching, editor/action layout, dialogs, readability and overflow containment. Preserve the glass themes and desktop layout. Verify at 320/375/390/768px and desktop where tooling permits, plus TypeScript and production build.

Scope addition from user: glossy white Gemini code surface in light mode, dark readable syntax colors, and a separate line-number gutter excluded from copying.

Milestones (Codex):
- Added a native-details mobile navigation menu with dashboard/profile/admin or sign-in/register links, theme and sound controls, and sign-out. Supports outside-click/Escape dismissal and closes after navigation. Desktop navigation stays available above the small breakpoint; branding is readable below 380px.
- Replaced cramped mobile lesson tab scrolling with a 2×2 grid of 44px controls. The section bar scrolls away on phones, leaving space for content and the keyboard; fixed the desktop sticky offset. Deferred the sidebar split to wider screens, removed the repetitive path card below tablet widths, and added a direct mobile jump to Gemini.
- Added local overflow containment, wrapping challenge examples/long names, scrollable doc/admin tables, readable mobile metadata, 16px input/editor text to avoid input zoom, matched editor overlay/gutter metrics, and viewport-based editor height. Project actions stack and project headings wrap. Dialog/settings height is bounded by the dynamic viewport; landscape navigation is not sticky. Feedback respects mobile safe areas.
- Fixed Gemini code contrast: explicit theme-specific dark and glossy white code surfaces, transparent source/gutter backgrounds, readable dark syntax colors in light mode, separate sticky line-number gutter, and original-code-only copying. Added rendering regression assertions for numbering and the source element.

Verification:
- TypeScript, tutor-code rendering regressions and production build passed.
- Local HTTP server could not bind (EPERM). Used real component SSR fixtures with only navigation/auth/runtime integrations mocked, compiled production CSS, and headless Chrome file rendering in actual sized iframes. This checks CSS layout without claiming a signed-in live session.
- 50 browser checks passed: dashboard, lesson notes, lab, landing and tutor code, each at 320/375/390/768/1440px in light/dark themes. No page-wide horizontal overflow; opened mobile menus stayed inside viewport; tested menu/section controls met 44px height. Code and tables retain intentional local scrolling.
- Visually inspected 375px light-mode code and lab screenshots. Computed Gemini surface is a white (#fff→#eef2f8) gradient with source text rgb(32,43,60). Gutter/source align and the copy icon remains accessible. Fixtures/screenshots are under /tmp/syntaxlab-mobile; generator /tmp/render-syntaxlab-mobile.mjs.
- Signed-in touch/virtual-keyboard, live clipboard and live dialog interaction checks remain pending. Fixture auth/runner mocking does not validate backend behavior. No migrations or grading/XP/auth changes.
