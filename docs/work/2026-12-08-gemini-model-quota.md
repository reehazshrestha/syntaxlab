# Gemini connection: model selection and zero quota

Owner: Codex (primary agent; no delegation)
Status: live key verified · selection fix and checks complete · app retry pending

User authorized a live test of their provided Gemini key. Do not store or reproduce that credential in source, docs, outputs or tests. Temporary private curl configuration is to be removed after testing.

Findings: models.list returns 200. Exact application sorting picks gemini-omni-1.2-flash. A minimal generation returns 429 RESOURCE_EXHAUSTED, free-tier quota limit 0 for that specific model. Therefore this is a model eligibility/selection issue, not evidence that every model's quota is exhausted. Standard Flash generation is being checked.

Plan: rank standard text Flash models ahead of special-purpose/Omni aliases; parse zero-allocation details safely; permit bounded connection fallback for model-specific zero allocation (not normal rate-limit exhaustion); add regression tests and report the actual live result.


## Live results (authorized key; no credential recorded)

- models.list: HTTP 200.
- Exact old automatic selection: gemini-omni-1.2-flash.
- gemini-omni-1.2-flash generation: HTTP 429 RESOURCE_EXHAUSTED. Provider details explicitly show free-tier request/token metrics with limit 0 for that model. This is no model allocation, not proof that other model quotas are exhausted.
- gemini-3.8-flash generation: HTTP 503 UNAVAILABLE, provider reports high demand.
- gemini-3.5-flash-lite generation: HTTP 200; response text exactly Connected, finishReason STOP.
- Temporary mode-0600 curl credential configuration and provider response files removed immediately after the checks. Key was not added to source, docs, fixtures, environment files, or logs.

## Implementation (Codex only)

- Exclude Omni and specialized image/audio/transcription/custom-tool models from the text tutor selector. Rank numbered standard Flash models above latest aliases and preview models.
- Parse zero quota allocation without exposing raw provider error text/credentials. Distinguish it from ordinary quota exhaustion in the student message.
- Extract connectGemini transport policy. Limit connection probes to three models; include a stable Flash Lite alternative. Try another model only for 404, 503 or explicit zero model allocation. Ordinary quota exhaustion stops immediately.
- Replace stale saved Omni preference with an eligible discovered text model during Test & save.
- Updated README and automated Gemini tests.

## Verification

- npm run test:gemini passed: old Omni sorting regression, alias ordering, busy/zero-allocation fallback to Flash Lite, normal 429 no-retry behavior, request-key privacy and all existing provider failure cases.
- npx tsc --noEmit passed.
- npm run build passed on retry. The first attempt compiled/type-checked but its static-generation worker exited with code 1 without a diagnostic. An unchanged rerun generated all pages and exited 0.
- Live key tests call the official Google API; no signed-in app/browser session was available for end-to-end Test & save. User must restart/redeploy the app, then run Test & save to replace the previously saved model. No database migration is needed for this fix.

Documentation checked: https://aistudio.google.com/docs/rate-limits (quotas vary by model/project; Omni free tier is unsupported).
