-- One-time, narrowly scoped correction requested by the project owner.
-- Clears completion/code for whichever of Bibek's two reported labs is solved,
-- while preserving quiz results, all other progress, and profile XP.
begin;

do $$
declare
  target_user uuid;
  target_lessons uuid[];
  changed_rows integer;
begin
  select id into strict target_user
  from public.profiles
  where lower(username) = 'bibek';

  select array_agg(id) into target_lessons
  from public.lessons
  where slug in ('type-casting', 'collections-and-mutation');

  if coalesce(cardinality(target_lessons), 0) <> 2 then
    raise exception 'Expected exactly two target lessons; no progress was changed.';
  end if;

  update public.lesson_progress
  set solved = false,
      code = null,
      completed_at = null,
      updated_at = now()
  where user_id = target_user
    and lesson_id = any(target_lessons)
    and solved;

  get diagnostics changed_rows = row_count;
  raise notice 'Cleared completion for % lab(s).', changed_rows;
end;
$$;

select p.username, l.title, lp.quiz_passed, lp.quiz_score, lp.solved,
       lp.code, lp.completed_at
from public.profiles p
join public.lesson_progress lp on lp.user_id = p.id
join public.lessons l on l.id = lp.lesson_id
where lower(p.username) = 'bibek'
  and l.slug in ('type-casting', 'collections-and-mutation')
order by l.sort;

commit;
