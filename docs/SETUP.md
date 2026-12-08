# SyntaxLab

A roster-gated coding lab for college students. Read a lesson, pass a five-question gate, solve a pure-function challenge in the browser. Python first. $0 infrastructure.

- **Framework:** Next.js App Router + TypeScript + Tailwind CSS
- **Auth & data:** Supabase (Postgres + RLS, email/password)
- **Execution:** Pyodide in a Web Worker, 5-second timeout guard, zero backend compute
- **AI:** roster fuzzy-name check server-side; student tutor uses a student’s own Gemini key through an authenticated server relay

## What you need (accounts, keys, cost)

Everything runs on free tiers. No paid API is required to use the app.

| Requirement | Needed for | Notes / cost |
| --- | --- | --- |
| Node.js 20+ and npm | local dev, build, start | free |
| **Supabase** account + project | Postgres, auth, RLS, RPCs, profiles | free tier; pauses after inactivity, `/api/ping` keeps it warm when deployed |
| **Google AI Studio** API key | the in-lesson AI tutor | **optional and per-student (BYOK)**; the student pastes their key in the browser; requests use their Gemini quota; the server never stores the key |
| Gemini Web2API endpoint + key | fuzzy roster-name matching during registration | optional; exact roster matches work without it. Third-party endpoint, set `GEMINI_WEB2API_URL` / `GEMINI_WEB2API_KEY` |
| Vercel Hobby account | deploy + cron `/api/ping` | optional; free |

Server env vars required: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`. Optional: `GEMINI_WEB2API_URL`, `GEMINI_WEB2API_KEY`, `GEMINI_MODEL`.
No `NEXT_PUBLIC_` AI key exists. The tutor sends the student's key with each authenticated request to `/api/ai/gemini`; the server passes it to Google without saving it.

## 1. Create the Supabase project

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run, in order:
   - `supabase/migrations/0001_init.sql`
   - `supabase/migrations/0002_seed.sql`
   - `supabase/migrations/0003_grants.sql` (repair for projects that expose tables but deny API access; safe to re-run)
   - `supabase/migrations/0004_roster_norm.sql` (backfills and enforces lowercase `norm_name`; safe to re-run)
   - `supabase/migrations/0005_schema_completion.sql` (badges, roster roll numbers, `profiles.email`, `tracks.runtime`)
   - `supabase/migrations/0006_public_catalog.sql` (anon-readable track catalog + earned badges on public profiles; run after 0005)
   - `supabase/migrations/0007_badges_award.sql` (awards badge rows from real progress in `submit_solution`, backfills existing students; run after 0005)
   - `supabase/migrations/0008_lesson_workspace.sql` (quiz explanations, `used_ai_hint`, 100/125 XP, `first-solve` / `zero-hint-hero` / `python-track-complete` badges; run after 0007)
   - `supabase/migrations/0009_complete_curriculum.sql` (six complete lessons and verified video chapters; preserves existing progress)
   - `supabase/migrations/0010_python_through_oop.sql` (18 lessons in simple English, including OOP; preserves existing IDs and progress)
   - `supabase/migrations/0011_capstone_assignments.sql` (persistent random final-project assignment and draft/submission RPCs)
   - `supabase/migrations/0012_gemini_hint_labels.sql` (recorded Gemini hint use on peer solutions)
3. In **Authentication → Providers**, keep Email enabled. Turn **Confirm email** off (the roster already gates sign-up).
4. Copy **Project URL** (`https://<project-ref>.supabase.co`, under **Project Settings → API Keys** / **Data API**, or via the **Connect** button), the **anon/publishable key** and the **service_role/secret key**.

## 2. Environment

```bash
cp .env.example .env.local
```

Fill in:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
```

`NEXT_PUBLIC_SUPABASE_URL` must be the **project URL only** — `https://<project-ref>.supabase.co`.
Do not append `/rest/v1` (that is the Data API path, and the keys shown next to it belong to the API,
not the project URL). The app normalizes a pasted `/rest/v1` suffix at runtime, but keep the env clean.

`SUPABASE_SERVICE_ROLE_KEY` is server-only. It is used by `/api/auth/register` (roster check + account creation) and never shipped to the client.

## 3. Bootstrap the first admin

1. Add your own name to the roster (SQL Editor):

   ```sql
   insert into public.allowed_students (full_name, norm_name, roll_number)
   values ('Your Full Name', 'your full name', null);
   ```

   `norm_name` must be the normalized form (lowercase, accents and punctuation removed):
   `"Reehaz Shrestha"` → `'reehaz shrestha'`, `"O'Brien"` → `'o brien'`. Prefer adding students
   through `/admin`, which normalizes this for you and accepts an optional roll number. If two
   students share a name, give them different roll numbers so registration can tell them apart.
   `0004_roster_norm.sql` adds a trigger that
   lowercases `norm_name` for hand-inserted rows, and the matcher normalizes `full_name` at read
   time, so a display-cased `norm_name` still works.

2. Run the app, register with that name, then promote yourself:

   ```sql
   update public.profiles set role = 'admin' where username = 'your_username';
   ```

3. Open `/admin` and bulk-import the rest of the class roster.

## 4. Run

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## UI system

The interface is a liquid-glass theme ("Aqueous Obsidian"): an aurora canvas, blurred glass
surfaces with a pointer-following specular highlight, acid-lime actions, Instrument Serif display
type and asymmetric bento layouts. It has a light and a dark mode — the nav toggle saves the choice
in `localStorage` and otherwise follows the OS preference; the theme is applied before first paint.
Theme tokens live in the `@theme` block of `src/app/globals.css`; `src/components/ambient-glass.tsx`
drives the pointer/scroll variables. Motion is CSS-only and disabled under `prefers-reduced-motion`.

Performance: panels use an opaque fill rather than a backdrop blur, the canvas gradients are static
(no repaint on pointer move), the aurora and heavy blur are removed on small screens, and slow
devices get a `data-lite` profile that hides the aurora and disables hover lift. Language icons are
served locally from `public/icons`.

Design and verification notes: `docs/work/2026-12-07-liquid-glass-redesign.md`.

## 5. Deploy to Vercel Hobby

1. Push the repo, import it in Vercel.
2. Add the same env vars (all four, including the service role key).
3. Deploy. `vercel.json` schedules `/api/ping` every three days so the free Supabase project does not pause.

## Troubleshooting setup

- **Registration returns 500 with “Could not check the roster.”** The identity call worked but the
  `allowed_students` read failed. Run `supabase/migrations/0003_grants.sql` in the SQL Editor; it
  grants the API roles table access (RLS still gates rows). Then retry.
- **Auth fails with “Invalid path specified in request URL”.** The URL env contains `/rest/v1` or a
  trailing slash. Use the project URL only and restart the dev server (public env is read at boot).
- **`permission denied for table …` (code `42501`).** Same missing grants; run `0003_grants.sql`.
- **Registration returns 500 asking for `0005_schema_completion.sql`.** The roster claimed the seat but
  `profiles.email` does not exist yet. Run `supabase/migrations/0005_schema_completion.sql`.
- **Registration asks for a roll number (409).** Two open roster rows share the entered name. Add the
  student's roll number in `/admin` and retry with it; normalizing ignores punctuation and case.
- **Registration says the name is not on the roster.** Check the exact `full_name`/`norm_name` in
  `allowed_students`; roster matching is exact unless the optional Gemini verifier is configured.

## Seeded content

The current course has **18 lessons**, installed by `0010_python_through_oop.sql` after migration 0009. Every lesson uses simple English, explains new words, includes small examples with expected output, and finishes with a quiz and coding task.

| Stage | Lessons |
| --- | --- |
| First steps | print, variables and types, type casting, arithmetic and functions |
| Making decisions and repeating | conditions, lists and loops |
| Working with data | strings, collections and mutation, dictionaries |
| Writing useful programs | functions and scope, comprehensions, modules and testing, errors, files and JSON |
| OOP | classes and objects, inheritance and super(), polymorphism and composition, properties and object design |

Examples have syntax highlighting, line numbers, Copy and Run controls. Notes explain both expected output and common mistakes. Functions receive test arguments rather than blocking on input(). Later OOP challenges include class definitions plus a function wrapper used by the lesson harness.

Video chapters come from Bro Code's [Python Full Course](https://www.youtube.com/watch?v=ix9cRaBkVe0), using the [chapter index](https://github.com/stealer14/bro_code_2024). Each lesson shows only its related clips. The player loads on click, uses a clip-relative seek bar, passes start/end boundaries to YouTube on every load/seek, and removes the player at the endpoint. Switching chapters destroys the old player. This uses YouTube streaming; it does not download or host a cut copy of the video.

Existing installations: apply 0010, 0011 and 0012 in order after 0009. Paste the entire current SQL file into a fresh SQL Editor tab and run all of it together; clear any partial text selection. 0010 stores curriculum text in a collision-safe dollar-quoted JSON payload. Do not rerun 0002 on an existing class: the old baseline deletes lesson rows. New curriculum SQL uses upserts, so existing lesson IDs and progress remain intact.

### Final project

After every published Python lesson has both a passed quiz and a solved task, `/project` assigns **one** of two substantial projects: Campus Library Manager or Student Expense Tracker. The database chooses randomly once and stores the choice by user ID. Reloading, opening two tabs, or sending a different project slug cannot change it. Assignment and saving/submission RPCs each recheck course completion. Direct student writes to assignments are revoked.

Both projects have classes, a manager that owns record objects, validation rules, searching, reports, JSON saving/loading, acceptance checks, and milestones. Students can run code, check requirements, save drafts, download a .py file and submit for instructor review. Submitted code and its status appear in the admin student dialog. Saving a new draft after submission returns the project to In progress and clears its submission timestamp. Projects do not award XP or claim that browser tests are authoritative grading.

### Gemini helper

Open a lesson's coding task, choose **Gemini helper → settings**, paste a Google AI Studio key and click **Test & save**. The app lists models available to that key and verifies a real short response. Automatic selection prefers a stable Flash Lite text model for short tutoring replies. A supported model explicitly selected in settings is still respected. Connection tests and real hints can try one alternative after a timeout, unavailable/busy model, server error, or explicit zero quota allocation. Ordinary quota exhaustion and denied access are reported without repeated model retries. Keys stay in browser storage; `/api/ai/gemini` receives them transiently and calls Google server-side, avoiding the direct browser call that failed previously. Keys are not placed in provider URLs, persisted in the database, or logged by this code.

Requests require a signed-in student and a passed lesson quiz. A hint or error explanation is shown only after `mark_ai_hint` succeeds. The lesson, dashboard, peer solutions and admin view show **Used Gemini for hints**. This reports help requested inside SyntaxLab; it cannot detect code copied from other AI tools. A review after solving is not counted as a solving hint. XP still comes only from `submit_solution`: 100 XP with a recorded hint, 125 without one.

Connection errors distinguish invalid keys, denied permissions, unavailable models, zero quota allocation, exhausted quotas, network failures and empty/blocked responses. A model appearing in Google’s list does not establish that the project has generation quota for it. A key limited to browser referrers must be configured for this server relay in Google AI Studio. Use the connection test again if a saved model becomes unavailable. Each provider generation attempt has an 18-second limit, discovery calls have an 8-second limit, and the complete provider operation has a 50-second budget. The browser allows 75 seconds for the authenticated app route. Response-body reading is included in the provider timeout. If a hint succeeds on another model, the browser saves that working model for the next request.

### Offline seeder

Requires Node 22.18+ and Python 3 for static syntax/contract checks. The generator covers all 18 lessons through OOP. It writes SQL
only; it never connects to Supabase or executes model-generated code.

```bash
# Reproduce reviewed content without a network call:
npm run seed:lessons -- --offline
# Generate from Gemini (optional GEMINI_WEB2API_KEY and GEMINI_MODEL):
npm run seed:lessons
# Validate previously generated JSON:
npm run seed:lessons -- --input path/to/lessons.json --output /tmp/seed.sql
```

The default endpoint is `https://gemini-web2api-one.vercel.app/v1/chat/completions`;
`GEMINI_WEB2API_URL` overrides it. Pass optional environment variables through the
shell (the CLI does not load `.env.local`). Validation rejects missing topics,
incorrect clip boundaries, incomplete notes, malformed quizzes, interactive
starter code and assert tests inconsistent with challenge cases. Review generated
content before applying its SQL in Supabase's SQL Editor. Quiz answers are written
only to the private `lesson_quizzes` table.

### Admin panel

`/admin` offers searchable Roster Manager and Student Progress tabs. Import accepts
`Full Name` or `Full Name, Roll Number`, skipping existing claimed and unclaimed
entries. Inspect any roster student to see every published lesson and saved code.
Reset Claim removes a linked login and its progress while reopening the seat;
Delete Student removes both login and seat. Each action explains and confirms the
removal. Admin accounts are protected from roster deletion. The server and
middleware check the admin role; admin APIs return 403 to other callers.

The JavaScript track row exists with `status = 'coming_soon'`. Add lessons to it and flip the status when ready.

## Security model and known limits

- Students can read only published lessons. Quiz answer keys are in `lesson_quizzes`, which has no student RLS policy; the browser receives a sanitized quiz through `get_lesson_quiz`.
- XP is awarded by `submit_solution`, only once per lesson, and only after `quiz_passed`.
- Classmates' code is visible only through `get_classmate_solutions`, which refuses callers who have not solved the lesson.
- **Limit:** tests run in the student's browser, so a determined student can call `submit_solution` without genuinely passing. This is a learning lab, not an exam proctor. Move tests server-side if that changes.
- Self-service password reset is not wired. Add Supabase's reset flow if students need it.

## Checks

```bash
npm run test:curriculum  # all reviewed examples, reference lesson solutions, both project suites
npm run test:seeder      # deterministic SQL and malformed-content rejection
npm run test:sql         # actual PostgreSQL execution, reruns and progress preservation
npm run test:gemini      # mocked Google responses; does not use a real key
npx tsc --noEmit
npm run build
```

Live database migrations, signed-in flows and a real Gemini connection still need verification in the configured app. Automated Gemini tests use mocked provider responses and do not establish that a particular account/key has working quota or access.

### Gemini hint allowance and recovery UI (0013)

Run `supabase/migrations/0013_gemini_hint_limit.sql` in the Supabase SQL Editor before deploying the hint-limit update. Each student gets five successful hints/error explanations per lesson, shared across tabs and sessions. Connection tests and reviews do not use this allowance. Failed requests release their reservation; requests interrupted by a server crash expire after five minutes. Previous hints cannot be counted retrospectively; existing lessons start with five available slots when this migration is installed.

The authenticated API reserves and completes hints through service-role-only database functions. Configure `SUPABASE_SERVICE_ROLE_KEY` on the server; it must never be public. The browser can read only its own usage and cannot change it. If usage cannot be checked, hint requests pause with a retry message. Verify with `npm run test:hint-limit`.

Loading and recovery surfaces follow the light/dark liquid-glass tokens. Page errors offer retry/dashboard actions, detected backend outages return a 503 recovery page, and an open app shows an offline notice. A total hosting outage before the app loads requires a fallback page configured at the hosting provider.

### Pointing buddy tour and project reviews

Apply `0014_buddy_tour.sql` if not already installed, then
`0015_project_reviews.sql` and `0016_pointing_buddy_tour.sql` before deploying this version.
Migration 0015 depends on 0011; migration 0016 depends on 0014.
The new guide restarts once for existing accounts. Byte highlights real dashboard,
lesson and navigation sections, explains locked controls, and saves each required step.
No quiz gates or lesson progress are changed by the tour.

The final project displays its assignment above the editable code workspace.
Saving drafts preserves the latest submitted result. Each submission creates an
immutable version and asks Gemini Web2API to inspect every required milestone.
Set `GEMINI_WEB2API_URL`, optional `GEMINI_WEB2API_KEY`, and `GEMINI_MODEL` on the
server (the same OpenAI-compatible chat endpoint used by roster verification).
A successful complete review approves correct work or rejects work needing changes.
Reviews use code inspection; they do not run student Python on the server.
The existing browser acceptance checks run before the UI submits.
If the provider fails or returns malformed data, work stays Submitted for instructor
review; it is never automatically approved. Provider work is capped at 45 seconds.
Students can view the review and each of their latest ten submitted versions,
edit their draft and resubmit. Feedback refreshes while the page is open or focused.

Admins open **Admin → Project entries** (`/admin/projects`) to inspect the latest
200 submissions, filter/search entries, approve, request changes, retry a pending
Gemini review, or remove an entry from the active list. Removal preserves the
student's assignment and editable draft. Earlier versions remain available to the
owner and admin; only the latest entry affects the current result. An instructor
decision cannot be overwritten by a pending AI review.

`/leaderboard` is available to signed-in users. It lists username, assigned project,
latest project status and XP; approved work ranks first, then submitted, rejected
and unfinished work, with XP as a tie-breaker. Code and review messages stay private
to the submitting student and admins. Project reviews award no XP.

Checks: `npm run test:projects`, `npm run test:buddy`,
`node scripts/test-project-ui-render.mjs`, `npx tsc --noEmit`, `npm run build`.
