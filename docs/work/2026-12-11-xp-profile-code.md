# Clarify lesson XP, correct Bibek XP, and show submitted profile code

Owner: Codex (sole agent).

Plan: Show 150 XP for a lesson completed without Gemini hints and 100 XP when a hint is used, reverse XP from Bibek's revoked `type-casting` completion exactly once using the historical award rule, and allow expanding completed lessons on public profiles to view their submitted code.

Progress: Dashboard and lesson sidebar labels explain the 150/100 XP reward. Follow-up audit found the lab header still passed a 25 XP bonus and the tutor still said 125; these now show 150 without Gemini hints and 100 after a hint. A further audit found the solved lesson sidebar fallback still used the old 25 XP bonus; corrected it to 50. Dashboard completed rows prefer the exact `xp_awarded` value saved at completion; older rows can correctly show 125 because that was the historical payout, while current no-hint submissions receive 150. Migration `0024_lab_xp_bonus.sql` updates the award to 100 base +50 for no hints; migration `0023_public_profile_lab_code.sql` adds solution code and the computed award to the public-profile RPC. Public profile lesson rows expand to show submitted code and hint use. Prepared `deduct-bibek-type-casting-xp.sql` to reverse Bibek's historical 125/100 XP award based on the preserved hint flag, with an idempotent adjustment record.

Lab review latency: reduced the Gemini prompt/context to the task instructions, function name, examples/tests and student code; capped the answer at 120 tokens; reduced the provider timeout from 45 to 18 seconds; and show a live “Gemini reviewing…” button plus clear progress copy while the review runs. The model name remains configurable through `GEMINI_MODEL`.

Verification: `npm run build` passes after the latest XP and review-latency changes. Earlier `node scripts/test-lab-review.mjs` passed before the latest latency optimization. Browser host is unavailable, so no live visual pass. SQL scripts not executed; they require the owner in Supabase SQL Editor. The XP adjustment is scoped to username `bibek` and lesson `type-casting`; it preserves quiz results and other progress.

Delivery: User's separate clone is at `176e6a8` (`Show lesson XP and profile code`). It predates the XP label, solved-sidebar fallback and AI latency fixes. This workspace cannot write to the sibling clone, and outbound GitHub access is unavailable; publish is pending. Run migrations `0022`, `0023`, then `0024` in order, and the one-time Bibek SQL script after confirming the earlier completion reset succeeded.
