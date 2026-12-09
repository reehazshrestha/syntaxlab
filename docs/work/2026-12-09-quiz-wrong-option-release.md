# Publish wrong quiz selection feedback

Owner: Codex (sole agent).

Plan: Publish the quiz UI/API feedback and migration 0021, preserve answer privacy, wait for GitHub CI and Vercel production, and record actual release receipts.

Progress: Pushed quiz UI/API, migration 0021, privacy regression update and task notes. Initial CI found an optional-index type error; guarded explanation rendering and pushed the fix. Supabase migrations 0020 and 0021 remain to be run in order by the project owner.

Verification: GitHub Actions run 48265392428 passed. Vercel deployment `dpl_ASdt62vpENDEnRowu8gX2p7jUHAX` is READY for commit `2a9b9966d29e7a428d819cbe019034667f2d8511`, with alias `syntaxlab-code.vercel.app`; live home returned HTTP 200.

Delivery: source deployed; database migrations remain pending.
