<p align="center"><img src="public/icons/syntaxlab-mark.svg" width="88" alt="SyntaxLab logo"></p>

![SyntaxLab — one concept, one proof, one step forward](public/icons/syntaxlab-banner.svg)

<p align="center"><a href="https://github.com/reehazshrestha/syntaxlab/actions"><img alt="Build checks" src="https://github.com/reehazshrestha/syntaxlab/actions/workflows/ci.yml/badge.svg"></a> <img alt="Next.js 15" src="https://img.shields.io/badge/Next.js-15-111827?logo=nextdotjs"> <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&amp;logoColor=white"> <img alt="Supabase" src="https://img.shields.io/badge/Supabase-181818?logo=supabase"> <img alt="Python" src="https://img.shields.io/badge/Python-in%20your%20browser-3776AB?logo=python&amp;logoColor=white"></p>

SyntaxLab is a guided Python learning platform for a student roster. Read short notes, watch a chapter, pass a quiz and solve a coding task in the browser. Complete the course to receive a permanent final-project assignment.

## What’s inside

- **18 Python lessons**, from first steps through object-oriented programming, with sequential unlocks.
- **Browser coding lab** powered by Pyodide: numbered editor, syntax highlighting, runnable examples and acceptance checks.
- **Byte, your learning buddy**, with a required pointing tour, local activity reactions and quiet mode.
- **Gemini tutoring** with formatted beginner-friendly hints and per-lesson limits.
- **Final projects** with the brief above the editor, saved drafts, private submitted versions and clear review messages.
- **Pending review lock**: a ten-minute review window, visible countdown and server-enforced editing/resubmission locks.
- **Instructor project entries** to inspect code, approve work, request changes or remove an entry.
- **Project leaderboard** showing usernames, assigned projects, statuses and XP without exposing submitted code.
- **Responsive light/dark interface**, roster-gated access, student profiles, badges and progress management.

## Run locally

Requires Node.js 22 and a Supabase project.

```bash
npm ci
cp .env.example .env.local
# Fill in your Supabase and server-side provider settings.
npm run dev
```

Apply the SQL files in `supabase/migrations/` in numeric order. The project-review queue requires `0017_pending_project_reviews.sql`. See the [setup guide](docs/SETUP.md) for roster import, first-admin setup and migration details.

`SUPABASE_SERVICE_ROLE_KEY`, Gemini Web2API credentials and `PROJECT_REVIEW_CRON_SECRET` are **server-only**. Local environment files are ignored by Git. Quiz grading uses `submit_quiz`; XP is awarded only through `submit_solution`.

## Deploy on Vercel

Import this repository into Vercel as a Next.js project, configure the environment variables from `.env.example`, and apply all database migrations first. The verified production address is **[syntaxlab-code.vercel.app](https://syntaxlab-code.vercel.app)**. Both `syntaxlab.vercel.app` and `syntax-lab.vercel.app` are owned by other projects.

Review jobs are stored in Postgres and retried by a minute-based Supabase scheduler. Run [schedule-project-reviews.sql](supabase/admin/schedule-project-reviews.sql) after replacing its URL and secret placeholders. This lets reviews recover even after the student closes the page. The app sends a quick submission response instead of keeping a browser request open for ten minutes. See the [deployment guide](docs/DEPLOYMENT.md).

Gemini Web2API inspects the submitted code against each required milestone. The browser runs acceptance checks; student Python is never executed on the app server. Provider failures are retried within the review window. A timed-out review releases the lock with a clear message that the timeout is not a judgement of the code. Instructor decisions take priority over late AI results.

## Checks

```bash
npx tsc --noEmit
npm run test:projects
npm run test:pending-reviews
npm run test:buddy
node scripts/test-project-ui-render.mjs
npm run build
```

## Project map

| Path | Purpose |
| --- | --- |
| `src/app` | Pages, authentication and server API routes |
| `src/components` | Learning workspace, buddy, project editor and admin UI |
| `src/lib` | Supabase clients, typed models, provider transport and review worker |
| `public/pyodide-worker.js` | Browser Python execution |
| `supabase/migrations` | Database schema, row security and application RPCs |
| `supabase/admin` | Explicit one-off administration and scheduler setup |
| `scripts` | Curriculum tooling and regression checks |
| `docs` | Setup, deployment, specification and attributed work records |

## Credits

Byte’s mascot SVG assets come from [Arcrawls](https://github.com/fujiDevv/context-aware-browser-pet), adapted from [clawd-pet](https://github.com/abderrahimghazali/clawd-pet). Upstream notices and asset licenses are preserved in [public/buddy/LICENSE](public/buddy/LICENSE). The SyntaxLab mark and banner match the platform’s existing brace-and-lime identity.

### Beginner-first curriculum upgrade

Apply `supabase/migrations/0018_beginner_programs.sql` after the previous migrations, then deploy the matching app code. It keeps lesson IDs and student progress, replaces the first nine function-wrapper labs with plain programs checked against printed output, and introduces custom functions in the functions lesson. Existing saved code is preserved. New installations can use the updated `supabase/seed.sql`. Quiz answers remain in private `lesson_quizzes`; grading and XP still use the existing RPCs.

Registration now saves a supplied roll number on the claimed `allowed_students` row when that row has none. An existing roster roll is checked rather than overwritten. Previously discarded roll numbers cannot be recovered automatically; an instructor can enter them in the existing admin roster editor.

### Learning experience upgrade (0019)

Apply `supabase/migrations/0019_learning_experience.sql` after existing migrations and deploy the matching application. This original curriculum uses short focused topics, editable examples, topic-specific quizzes and scaffolded labs. Strings now come before decisions. All 18 lesson IDs and existing student progress are preserved; existing saved code remains available even where a task changed. Use Reset in the lab to begin the revised task. No W3Schools text or assets are copied.

Run `npm run test:learning`, `npm run test:curriculum`, `npm run test:seeder`, and `npm run test:sql` to check the content, expected outputs, actual worker harness, rendered learning components, seed validation and upgrade SQL.

### Reset learning progress while keeping accounts

The optional owner-run `supabase/admin/reset-progress.sql` clears progress, saved solutions, quiz results, XP/streaks, badges, hint usage, guide progress and project work for every user. It preserves sign-in accounts, roles, claimed roster entries/roll numbers and lesson IDs. It installs the current beginner curriculum in the same transaction. Run the entire file in the intended Supabase SQL Editor. It is deliberately outside migrations and is never run automatically by a deployment. `node scripts/test-progress-reset.mjs` verifies clearing, preservation, rollback and late-worker safety.
