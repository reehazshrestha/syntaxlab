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

Import this repository into Vercel as a Next.js project, configure the environment variables from `.env.example`, and apply all database migrations first. The verified production address is **[syntaxlab-lemon.vercel.app](https://syntaxlab-lemon.vercel.app)**. Both `syntaxlab.vercel.app` and `syntax-lab.vercel.app` are owned by other projects.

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
