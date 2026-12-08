# SyntaxLab — product & data spec

SyntaxLab is a roster-gated Python course: read a lesson, pass its quiz, solve a
coding challenge in the browser, earn XP. There is no public sign-up; only
students on the instructor's roster can claim a seat.

Stack: Next.js (App Router, TypeScript) · Tailwind v4 · Supabase (auth, Postgres,
RLS, RPCs) · Pyodide in `public/pyodide-worker.js`, wrapped by
`src/lib/pyodide.ts` (`runPython`, `gradePython`, 5 s kill/restart guard).

## Data model

Authoritative SQL lives in `supabase/migrations/`:

| Migration | Contents |
| --- | --- |
| `0001_init.sql` | tables, RLS, `submit_quiz` / `submit_solution` / profile RPCs |
| `0002_seed.sql` | Original three-lesson baseline; superseded by 0009 |
| `0003_grants.sql` | API-role table grants (repair migration) |
| `0004_roster_norm.sql` | lowercase `norm_name` trigger + backfill |
| `0005_schema_completion.sql` | `badges`, `allowed_students.roll_number`, `profiles.email`, `tracks.runtime` |
| `0006_public_catalog.sql` | `get_public_catalog()` for the anon landing page; `get_public_profile()` now returns earned `badges` |
| `0007_badges_award.sql` | `award_badges()` called from `submit_solution`; backfills existing students |
| `0008_lesson_workspace.sql` | quiz explanations, `lesson_progress.used_ai_hint`, `mark_ai_hint()`, 100 / 125 XP rewards, `first-solve` / `zero-hint-hero` / `python-track-complete` badges |

| `0009_complete_curriculum.sql` | Six complete beginner lessons with chapter-aligned video segments, assert tests and explained quizzes; preserves lesson IDs |

| `0010_python_through_oop.sql` | 18 lessons in simple English with examples, expected output, private quizzes and OOP challenges |
| `0011_capstone_assignments.sql` | One permanent random project per student, gated claim/save RPCs, RLS |
| `0012_gemini_hint_labels.sql` | Adds recorded hint attribution to solved-only peer solutions |

### `tracks`

`id text primary key` (`python`, `javascript`), `name`, `language`,
`runtime` (`pyodide` \| `js_sandbox`, default `pyodide`), `status`
(`active` \| `coming_soon`), `blurb`, `sort int`.

### `allowed_students`

`id uuid pk`, `full_name`, `norm_name` (lowercase, punctuation-stripped),
`roll_number text null`, `claimed_by uuid unique → profiles(id) on delete set null`,
`claimed_at`, `created_at`. A seat is open while `claimed_by is null`; there is no
separate `is_claimed` flag, so the two can never disagree.

### `profiles`

`id uuid pk → auth.users(id) on delete cascade`, `username` (unique on
`lower(username)`), `full_name`, `email`, `role` (`student` \| `admin`),
`xp`, `streak`, `last_active`, `created_at`.

### `lessons`

`id uuid pk`, `track_id → tracks(id)`, `slug` unique, `title`, `summary`,
`doc_markdown`, `video_url` + `video_start_sec` / `video_end_sec`,
`video_segments jsonb` (ordered clips with `title`, `start_sec`, `end_sec`),
`challenge jsonb` (`prompt`, `starter`, `tests`), `xp_reward`, `sort`,
`published`.

### `lesson_quizzes`

`lesson_id uuid pk → lessons(id)`, `questions jsonb` (each question carries its
answer index). **Never readable by students**: no select policy, no grant to
`authenticated`. The client calls `get_lesson_quiz`, which strips answers.

### `lesson_progress`

`(user_id, lesson_id)` primary key, `quiz_score`, `quiz_passed`, `solved`,
`code`, `completed_at`, `updated_at`. Direct writes are revoked; XP and
`solved` are only set by `submit_solution`, quiz state only by `submit_quiz`.

### `badges`

`id serial pk`, `user_id → profiles(id) on delete cascade`, `badge_slug`,
`badge_name`, `earned_at`, unique `(user_id, badge_slug)`. Students read their
own rows (admins read all); only the service role writes.

## Registration contract

`POST /api/auth/register` with `{ fullName, username, email, password, rollNumber? }`.
Server-side only, using the service role:

1. **Exact match.** Case-insensitive, whitespace/punctuation-normalized
   `fullName` against open (`claimed_by is null`) roster rows, comparing both
   `norm_name` and the canonical form of `full_name`.
2. **Duplicates.** If several open rows share the exact name:
   - no `rollNumber` → `409 { code: "roll_number_required" }`, asking for it;
   - `rollNumber` supplied → compare normalized roll numbers, exactly one wins.
3. **Verifier fallback.** If the name still does not resolve, POST the entered
   name, roll number and the open roster (`id`, `full_name`, `roll_number`) to
   `GEMINI_WEB2API_URL` asking for strict JSON
   `{ "matched_id": number | null, "confidence": number }`.
   Accept only `confidence >= 0.90` **and** a `matched_id` present in the open
   roster.
4. **Claim.** Create the auth user (`email_confirm: true`), upsert the
   `profiles` row (username, roster `full_name`, email), then update the roster
   row with `claimed_by`/`claimed_at` guarded by `claimed_by is null`. If the
   claim loses a race, the auth user is deleted and `409` is returned.

Unmatched names get `403`; taken usernames/emails get `409`.

## Routes

`/`, `/login`, `/register`, `/learn/[slug]`, `/u/[username]`, `/admin`,
`/admin/students/[id]`, `/api/auth/register`, `/api/lessons/[id]/quiz-pass`,
`/api/lessons/[id]/submit`, `/api/ping`.

`quiz-pass` and `submit` are authenticated thin wrappers: they validate input
and call `submit_quiz` / `submit_solution` with the student's session, so the
RPCs remain the only writers of quiz state and XP.

`vercel.json` hits `/api/ping` every 3 days to keep the free-tier project warm.

## Rules that must hold

- Quiz answers never ship to the browser before grading; grade through `submit_quiz`.
  Per-question explanations and the answer index are returned only in the
  graded response.
- XP is only awarded by `submit_solution` (100 XP, +25 when no AI hint was used).
- `SUPABASE_SERVICE_ROLE_KEY` is server-only; never `NEXT_PUBLIC_`.
- Lessons unlock sequentially from `lesson_progress.solved`.

## Curriculum and admin operations

The current curriculum has 18 lessons from first print statements through OOP.
New terms are explained in simple English. Examples show expected output and have
highlighting, line numbers, copy and run controls. Topic-scoped video segments use
the chapter index at https://github.com/stealer14/bro_code_2024. Player controls
show time within the selected clip, enforce its start/end and unload it at the end.

`npm run seed:lessons` calls Gemini and statically validates JSON and Python before
writing `supabase/seed.sql`; `--offline` reproduces the reviewed 18-lesson version.
Original six lesson slugs remain unchanged. No generated Python is executed by the CLI.

### Final projects

`capstone_assignments`: user_id PK/FK to profiles, project_slug (library-manager or
expense-tracker), code (max 60,000 characters), status (assigned/in_progress/submitted),
assigned_at, updated_at and submitted_at. Users read their own rows; admins read all.
No authenticated direct insert/update/delete grants exist.

`claim_capstone()` requires all published Python lessons (at least 18) to have
quiz_passed and solved, locks the profile row, and inserts one random choice only
if no assignment exists. It returns the existing choice on future calls.
`save_capstone(p_code, p_submit)` rechecks completion and saves only the caller's
existing assignment; it accepts no project identifier. A new draft clears prior
submission state. No capstone XP is awarded. Browser acceptance tests precede the
normal UI submission, which is explicitly for instructor review rather than a
server-verified pass. `/project` is authenticated and `/api/project` wraps the RPC.
The admin student dialog includes the assigned project, status and latest code.

### Gemini requests and attribution

`POST /api/ai/gemini` accepts a per-request student key. It requires authentication.
The connect action lists current generateContent-capable text models and tests a
real response. The help action validates a published lesson and passed quiz,
uses the authoritative lesson prompt, and relays to Google server-side. Keys are
not saved or logged on the server and are passed in x-goog-api-key rather than URLs.
The user's browser storage remains the only durable key store.

Hint/error replies are withheld unless mark_ai_hint succeeds. Review requires a
solved task and does not set hint usage. “Used Gemini for hints” is shown on the
student's lesson/dashboard, solved-only peer comparisons and admin progress.
This is recorded SyntaxLab helper usage, not detection of external AI.
Existing submit_solution remains the sole XP writer. Quota, key, model, timeout
and empty/blocked-response failures have actionable messages.

`/admin` uses server authorization plus middleware; `/api/admin/*` returns 403
for non-admins, with an independent check in the student detail GET route.
Roster and progress tabs are searchable and include unclaimed seats. Student
inspection returns every published lesson and the latest persisted `code`.
Reset claim deletes a linked auth account (and its cascaded profile/progress)
and opens the seat; delete also removes the seat. The UI states this explicitly
and asks for confirmation. Admin accounts cannot be deleted through roster actions.
