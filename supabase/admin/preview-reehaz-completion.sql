-- One-off preview requested by the platform owner. Run in Supabase SQL Editor.
-- This marks learning gates complete without claiming genuine solutions or awarding XP.
-- Existing code, quiz scores, hint history and project work are preserved.
begin;
do $$
declare target uuid := 'fa0799df-189e-4f4d-8e99-3595f9e6cf98';
begin
 if not exists(select 1 from public.profiles where id=target and username='reehaz') then
  raise exception 'Expected @reehaz account was not found; no progress changed';
 end if;
 if (select count(*) from public.lessons where track_id='python' and published) <> 18 then
  raise exception 'Expected 18 published Python lessons; no progress changed';
 end if;
 insert into public.lesson_progress(user_id,lesson_id,quiz_passed,solved,completed_at)
 select target,id,true,true,now() from public.lessons where track_id='python' and published
 on conflict(user_id,lesson_id) do update
 set quiz_passed=true,solved=true,
     completed_at=coalesce(lesson_progress.completed_at,excluded.completed_at),
     updated_at=now();
end;
$$;
select p.username, count(*) filter(where lp.quiz_passed and lp.solved) as completed_lessons,
       p.xp as unchanged_xp
from public.profiles p
join public.lesson_progress lp on lp.user_id=p.id
join public.lessons l on l.id=lp.lesson_id
where p.id='fa0799df-189e-4f4d-8e99-3595f9e6cf98' and l.track_id='python' and l.published
group by p.username,p.xp;
commit;
-- Sign in as @reehaz and visit /project to claim the normal permanent random assignment.
