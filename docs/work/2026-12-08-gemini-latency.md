# Gemini hint latency

Owner: Codex, sole agent.

Reported POST /api/ai/gemini HTTP 504 after 33.152 s; following GET is usage refresh, not generation. Existing transport can spend 18 s on each of two attempts plus discovery, within a 50 s budget. Modern Gemini models use default dynamic reasoning because only 2.5 Flash received an explicit reasoning control.

Plan: model-appropriate low reasoning; tight provider budget with bounded fallback; current alias compatibility; shorter browser wait with clear status; retain server-side hint release on failure; regression tests for timing/configuration/privacy/fallback and build.

Documentation checked: https://aistudio.google.com/docs/thinking and https://firebase.google.com/docs/ai-logic/thinking (2026-12-08). Gemini 3.8 supports LOW, not MINIMAL. Lite 3.5 supports MINIMAL. Legacy 2.5 Flash/Pro redirect to modern replacements since December 1.

## Changes and verification

- 20 s total operation deadline begins before auth/progress/reservation work. Generation attempts are at most 8 s each; all model discovery pages share 3 s. At most one alternative remains. Normal exhausted quota, permission failures and safety blocks do not retry.
- Modern Gemini 3/4 receive LOW reasoning, with MINIMAL only for verified supporting Flash/Lite variants. Retired exact 2.5 Flash/Pro aliases normalize to 3.5 Flash Lite/3.8 Flash so they do not send obsolete zero-thinking configuration to redirected models. Existing 2.5 Flash Lite retains its own supported zero-budget configuration. Keep the 2048 output-token allowance to avoid cutting off reasoning into an empty answer.
- Endpoint maxDuration is 30 s with cleanup headroom after the shared operation deadline. Browser connect/help timeout is 30 s (previously 75); status changes after six seconds to explain the remaining wait. Actual successful fallback model is still saved by the browser.
- Passed transport suite: configuration compatibility, timeout/body aborts, privacy, bounded alternatives, stale aliases, quota behavior, real abort timer, simulated two-stall duration, setup deadline consumption and shared discovery pagination deadline.
- Added actual POST-route regression with mocked auth/DB/provider: timeout returns 504 and finishes reservation with success=false; success finalizes exactly once, returns chosen model/usage, and never exposes the fixture key. npm run test:gemini now includes this regression.
- Passed hint-limit PostgreSQL suite (refunds, concurrent cap, isolation/eligibility/privileges), TypeScript and production build.

No live provider timing claim: no current student Gemini key was supplied or accessed. No database migration is needed. Restart/redeploy the app; Test & save can refresh the selected model. No deployment performed from this workspace. All changes by Codex, no subagents.
