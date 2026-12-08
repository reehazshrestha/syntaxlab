# Gemini response formatting

Owner: Codex (primary agent; no delegation)
Status: complete; signed-in visual check pending

Plan: render responses with the existing safe React Markdown renderer and GFM support; style bold, lists, code, headings and tables for the compact themed tutor card; keep beginner-English instructions while allowing Markdown. Verify rendering fixtures, TypeScript and production build.

Milestone (Codex): replaced the plain text response paragraph with ReactMarkdown + existing remark-gfm. Added compact theme-token styles for bold/emphasis, lists, inline/fenced code, small headings, links, blockquotes and horizontally scrollable tables/code. Raw HTML is skipped; the renderer retains its default safe URL transformation. Updated server instructions to allow useful Markdown while preserving short beginner-English answers. No dependencies or migrations added.

Verification: static rendering fixtures passed for bold, numbered lists, inline/fenced Python code, skipped script HTML and blocked javascript links. TypeScript passed. Production build passed. Signed-in visual check pending.
