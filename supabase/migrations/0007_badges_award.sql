-- Real badge rows.
--
-- Until now `badges` was only ever read: the dashboard/profile chips were
-- computed milestones, so the table stayed empty. This migration awards rows
-- from actual progress, all server-side, and backfills existing students.

create or replace function public.award_badges(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_solved integer;
  v_streak integer;
begin
  select count(*) into v_solved
  from public.lesson_progress
  where user_id = p_user and solved;

  select coalesce(streak, 0) into v_streak
  from public.profiles where id = p_user;

  insert into public.badges (user_id, badge_slug, badge_name)
  select p_user, 'first-proof', 'First proof'
  where v_solved >= 1
  on conflict (user_id, badge_slug) do nothing;

  insert into public.badges (user_id, badge_slug, badge_name)
  select p_user, 'three-down', 'Three down'
  where v_solved >= 3
  on conflict (user_id, badge_slug) do nothing;

  -- Every published lesson in at least one track is solved.
  insert into public.badges (user_id, badge_slug, badge_name)
  select p_user, 'track-clear', 'Track clear'
  where exists (
    select 1
    from public.tracks t
    where exists (
        select 1 from public.lessons l where l.track_id = t.id and l.published
      )
      and not exists (
        select 1
        from public.lessons l
        where l.track_id = t.id
          and l.published
          and not exists (
            select 1 from public.lesson_progress lp
            where lp.lesson_id = l.id and lp.user_id = p_user and lp.solved
          )
      )
  )
  on conflict (user_id, badge_slug) do nothing;

  insert into public.badges (user_id, badge_slug, badge_name)
  select p_user, 'streak-3', 'Streak 3'
  where v_streak >= 3
  on conflict (user_id, badge_slug) do nothing;
end;
$$;

-- Internal only: called from submit_solution, never from the client.
revoke execute on function public.award_badges(uuid) from public, anon, authenticated;

create or replace function public.submit_solution(p_lesson_id uuid, code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  reward integer;
  was_solved boolean;
  is_passed boolean;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  select xp_reward into reward from public.lessons where id = p_lesson_id and published;
  if reward is null then
    raise exception 'lesson not found';
  end if;

  select quiz_passed, solved into is_passed, was_solved
  from public.lesson_progress where user_id = uid and lesson_id = p_lesson_id;

  if not coalesce(is_passed, false) then
    raise exception 'quiz gate not passed';
  end if;

  if coalesce(was_solved, false) then
    update public.lesson_progress
    set code = submit_solution.code, updated_at = now()
    where user_id = uid and lesson_id = p_lesson_id;
    return jsonb_build_object('solved', true, 'xp_awarded', 0);
  end if;

  insert into public.lesson_progress (user_id, lesson_id, solved, code, completed_at)
  values (uid, p_lesson_id, true, submit_solution.code, now())
  on conflict (user_id, lesson_id) do update
    set solved = true, code = excluded.code, completed_at = now(), updated_at = now();

  update public.profiles set xp = xp + reward where id = uid;
  perform public.record_activity(uid);
  perform public.award_badges(uid);

  return jsonb_build_object('solved', true, 'xp_awarded', reward);
end;
$$;

-- Backfill everyone who already has progress.
do $$
declare
  r record;
begin
  for r in select id from public.profiles loop
    perform public.award_badges(r.id);
  end loop;
end;
$$;
