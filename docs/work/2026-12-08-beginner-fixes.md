# Beginner experience fixes

Owner: Codex (sole agent).

Plan: reset section navigation; persist validated roll numbers; add auth success/sound/redirect states; reduce tour waiting and layout work; replace pre-function labs with plain programs and clearer notes; verify runtime, curriculum, TypeScript and build.

## Completed implementation

- Route changes and lesson section clicks reset scroll instantly (hash destinations preserved). Quiz completion also resets the section.
- Registration persists a supplied roll number atomically with the roster claim, keeps existing authoritative numbers and rejects mismatches. Existing lost values need instructor correction; no live account was modified.
- Login/register use shared success toast/chime and retain a disabled Redirecting state until navigation. Sound respects the existing mute preference.
- Buddy advances the explanation optimistically while saving its sequential checkpoint; failed saves restore the previous step with retry. Removed broad class-mutation observation and shortened unavailable-target waiting from eight seconds to 1.5 seconds; route prefetch added.
- First nine labs use straight-line/choice/loop programs and exact output checks instead of custom function wrappers. Rewrote those notes and quizzes in simple English; introduced definition, call, parameters, indentation and return explicitly at lesson ten. Later OOP lessons retained.
- Updated reviewed references, seeder validation, fresh-install seed and added 0018 upgrade preserving lesson IDs/progress and private quizzes. XP remains exclusively through submit_solution.

## Verification

Passed TypeScript; production build; curriculum suite (all 18 lesson examples and both capstones); malformed seeder checks; PostgreSQL execution of 0009→0010→0018 with all content verified, reruns and ID/progress preservation; buddy sequential/RLS suite; actual worker Python harness with nine correct programs, wrong/empty/crashing output rejection and legacy function grading.

Live database migration/deployment and signed-in visual/audio checks have not been performed. Apply 0018 and deploy matching app code together. No Git repository exists in this workspace, so no commit/push was possible.
