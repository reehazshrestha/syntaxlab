# Username based Blobatar avatars

Owner: Codex (sole agent).

Follow-up: enable Blobatar's own animations, with hover motion in lists and continuous motion on the public profile.

Plan: Add the official Blobatar React package; render stable, accessible avatars from each account's canonical username in navigation, dashboards, public profiles, leaderboards and peer solutions. Confirm registration's username normalization and uniqueness path; preserve case-insensitive database uniqueness and return a clear conflict if a competing registration wins the race.

Progress: Added a reusable username-based avatar in the desktop/mobile nav, dashboard, public profile, leaderboard and classmate solutions. It now uses the official `blobatar@2.7.0` React renderer: list avatars animate on hover, the public profile avatar animates continuously, and the official motion CSS honors `prefers-reduced-motion`. The npm registry stalled, so the MIT-licensed official distribution files are vendored locally with their license and source attribution. Registration escapes ILIKE wildcards (including `_`) and checks for a competing account after an auth-trigger uniqueness race. The existing `profiles_username_key` index on `lower(username)` remains the database-level uniqueness guarantee.

Verification: Confirmed the official Blobatar 2.7.0 React distribution uses React only, fetched its motion stylesheet and MIT license, and confirmed the stylesheet disables motion for `prefers-reduced-motion`. Inspected `0001_init.sql` and confirmed `profiles_username_key` uniquely indexes `lower(username)`. No build or automated tests were run.

Delivery: release requested on 2026-12-09. `npm run build` passes. GitHub publication is pending because `api.github.com` currently fails DNS resolution (`curl: (6) Could not resolve host`); retry before reporting release complete. Vercel deployment must follow the GitHub push. No database migration is needed; username uniqueness is already enforced by the lower(username) unique index.
