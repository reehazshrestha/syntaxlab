-- Increase the no-Gemini-hint bonus to 50 XP: 150 total without a hint,
-- 100 total after a hint. Requires 0022_lab_review_gate.sql first.
create or replace function public.submit_solution_award_internal(p_lesson_id uuid, code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  reward integer;
  bonus integer;
  was_solved boolean;
  is_passed boolean;
  hint_used boolean;
  total_award integer;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  select xp_reward into reward
  from public.lessons
  where id = p_lesson_id and published;
  if reward is null then
    raise exception 'lesson not found';
  end if;

  select quiz_passed, solved, used_ai_hint
  into is_passed, was_solved, hint_used
  from public.lesson_progress
  where user_id = uid and lesson_id = p_lesson_id;

  if not coalesce(is_passed, false) then
    raise exception 'quiz gate not passed';
  end if;

  if coalesce(was_solved, false) then
    update public.lesson_progress
    set code = submit_solution_award_internal.code, updated_at = now()
    where user_id = uid and lesson_id = p_lesson_id;
    perform public.award_badges(uid);
    return jsonb_build_object('solved', true, 'xp_awarded', 0);
  end if;

  bonus := case when coalesce(hint_used, false) then 0 else 50 end;
  total_award := reward + bonus;

  insert into public.lesson_progress (user_id, lesson_id, solved, code, completed_at, xp_awarded)
  values (uid, p_lesson_id, true, submit_solution_award_internal.code, now(), total_award)
  on conflict (user_id, lesson_id) do update
    set solved = true, code = excluded.code, completed_at = now(),
        xp_awarded = excluded.xp_awarded, updated_at = now();

  update public.profiles set xp = xp + total_award where id = uid;
  perform public.record_activity(uid);
  perform public.award_badges(uid);

  return jsonb_build_object('solved', true, 'xp_awarded', total_award, 'bonus_xp', bonus);
end;
$$;
