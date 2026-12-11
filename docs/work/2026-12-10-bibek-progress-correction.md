# Reset Bibek's two lab completions

Owner: Codex (sole agent).

Plan: Correct only the two reported invalid completions, retain their quiz results and all unrelated progress, and avoid changing XP unless specifically requested.

Progress: Identified the lessons as `type-casting` (Text, Numbers and Types) and `collections-and-mutation` (Changing Lists, Tuples and Sets). The owner's first run raised because only one of the two rows was solved; the transaction rolled back and changed nothing. Updated the script to clear whichever matching row(s) are solved, whether one or both. It preserves quiz scores/passes and profile XP.

Verification: Static review of the transaction's profile/lesson scoping and row-count guard. Not run because database SQL execution is only available to the owner in Supabase SQL Editor.

Delivery: Re-run `supabase/admin/reset-bibek-lab-completions.sql` in the Supabase SQL Editor. It reports how many rows it cleared and returns both rows for review in the same transaction. The first run rolled back; no production data has been changed yet.
