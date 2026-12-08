# Migration 0010 SQL execution repair

Owner: Codex (primary agent)
Status: replacement SQL verified locally · Supabase retry pending

User reports PostgreSQL 42P01: relation "a" does not exist when applying 0010. Plan: reproduce generated SQL in PostgreSQL-compatible execution, fix the generator/artifact, and add a real SQL execution regression test. Preserve lesson IDs and progress. Do not infer the cause from the error alone.


## Findings and changes

- The exact original migration executed successfully in a fresh PGlite PostgreSQL engine with the lesson schema and created 18 lessons. The supplied Supabase error has no LINE/CONTEXT. Therefore the specific live cause of relation "a" is not reproduced or confirmed; do not claim it was conclusively a quoting bug.
- Hardened scripts/seed-lessons.ts to emit one dollar-quoted JSON data payload inside a PL/pgSQL DO block. Lesson prose/Python is never interpolated into ordinary SQL string expressions. Both dollar tags are chosen to avoid collisions with payload content. The transaction explicitly sets standard_conforming_strings=on.
- Regenerated supabase/seed.sql and 0010_python_through_oop.sql (byte-identical). All lesson upserts still preserve IDs/progress; quiz keys are inserted only into lesson_quizzes. Added a clear instruction to run the whole file together with no partial selection.
- Added @electric-sql/pglite as a dev-only test dependency, registry-resolved in package-lock.json (no /tmp paths). scripts/test-seed-sql.mjs executes actual PostgreSQL, not a SQL-parser approximation. npm run test:sql is the entry point.
- Updated the deterministic seeder test for the JSON payload format.

## Verification · Codex

- Original SQL: executes successfully in local PostgreSQL; user error remains unreproduced.
- Replacement SQL: actual 0009 → 0010 execution passes. All 18 lesson fields/challenge JSON/quizzes compare exactly with curriculum.json.
- Re-running replacement SQL preserves all 18 IDs, with no duplicate lessons or quizzes.
- Existing saved student code and solved state survive migration and rerun.
- Adversarial fixture containing apostrophes, backslashes, apparent `select * from a` text, and both chosen dollar-quote markers round-trips exactly and does not execute as SQL.
- npm run test:seeder passed, including invalid-input failure-before-write cases.
- npx tsc --noEmit passed.
- Current PGlite PostgreSQL rejects standard_conforming_strings=off, so that legacy setting was not tested; the production file explicitly enables standard strings and uses dollar quoting for all curriculum data.
- Live Supabase not modified: no SQL management credentials/connection available. User should replace the SQL Editor contents with the new full 0010 file and run the entire script, then proceed to 0011/0012 if successful.

Actual attribution: Codex only; no subagents.
