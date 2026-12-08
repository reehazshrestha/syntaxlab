# Gemini timeout recovery

Owner: Codex (primary agent; no subagents)
Status: code and regression checks complete · live provider verified · signed-in app retry pending

User reports HTTP 502 with “Gemini took too long to reply”. Source audit: all Google calls have a 40-second abort; timeouts have no retry classification, so connectGemini stops instead of trying its Lite alternative. Hint generation has no fallback at all. Plan: prefer stable Flash Lite for short tutoring answers, add per-attempt plus overall deadlines, classify provider timeouts properly, support bounded fallback for both connection and actual hints, and preserve hint attribution only after a real answer is received. Do not retain or repeat the previously supplied key.


## Implementation and results · Codex

- User clarified the failure occurs in Test & save, not while asking for a hint. The connection timeout branch is directly covered by regression tests.
- Automatic model ranking now prefers stable numbered Flash Lite. Explicit supported selections remain respected; an older saved standard model gets one alternative attempt if it times out.
- Added 18 s generation attempt deadlines, 8 s discovery deadlines, and a shared 50 s provider-operation deadline. Both headers and JSON response-body consumption are inside the timed attempt. Actual timeouts are HTTP 504 and eligible for bounded model fallback rather than a generic non-recoverable 502.
- Connection and real hint generation use at most two model generation attempts. Temporary 404/408/5xx and zero allocation can use an alternative. Ordinary exhausted quota and denied access do not trigger retries. Expired budgets cannot start another fetch.
- Hint API returns the model that answered; the browser remembers that model. It still records hint use before showing the returned answer. Browser deadlines allow 75 s for provider work plus authenticated route/database overhead.
- No keys added to source, docs, fixtures or environment. Temporary mode-0600 curl credential and response files were removed after the authorized live test.

## Verification

- npm run test:gemini passed, including the exact connection TimeoutError→Lite recovery; real hint timeout recovery; AbortError while reading the body; a real short abort timer; expired overall deadline prevents fetch; fast Lite default and stale Omni rejection; at most one alternative; no quota/permission retry loop; request privacy and prior provider cases.
- npx tsc --noEmit passed.
- npm run build passed (all routes generated).
- Authorized live Google call with the previously provided key and an actual beginner hint prompt: gemini-3.5-flash-lite returned HTTP 200 in 1.177436 seconds, nonempty 207-character answer, finishReason STOP. This verifies the provider/model/key path, not an authenticated browser session.
- No database changes/migrations required. Restart/redeploy updated app and retry Gemini settings → Test & save. Signed-in end-to-end app flow remains user retry pending; local server binding was previously blocked by the execution environment.

Actual attribution: Codex only; no delegated agents.
