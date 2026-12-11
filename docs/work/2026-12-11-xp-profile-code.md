# Clarify lesson XP, correct Bibek XP, and show submitted profile code

Owner: Codex (sole agent).

Plan: Show 150 XP for a lesson completed without Gemini hints and 100 XP when a hint is used, reverse XP from Bibek's revoked `type-casting` completion exactly once using the historical award rule, and allow expanding completed lessons on public profiles to view their submitted code.

Progress: Dashboard and lesson sidebar labels now explain the 150/100 XP reward. Migration `0024_lab_xp_bonus.sql` updates the award to 100 base +50 for no hints; migration `0023_public_profile_lab_code.sql` adds solution code and the computed award to the public-profile RPC. Public profile lesson rows expand to show submitted code and hint use. Prepared `deduct-bibek-type-casting-xp.sql` to reverse Bibek's historical 125/100 XP award based on the preserved hint flag, with an idempotent adjustment record.

Verification: `npm run build` passes. SQL scripts not executed; they require the owner in Supabase SQL Editor. The XP adjustment is scoped to username `bibek` and lesson `type-casting`; it preserves quiz results and other progress.

Delivery: User's separate clone is at `f1f7265` (`Add Bibek XP correction script`) and does not contain the latest XP/profile changes or migrations `0023`/`0024`. This workspace cannot write to the sibling clone, and GitHub DNS/network access is unavailable here; publication is still pending. Run migrations `0022`, `0023`, then `0024` in order, and the one-time Bibek SQL script after confirming the earlier completion reset succeeded.
