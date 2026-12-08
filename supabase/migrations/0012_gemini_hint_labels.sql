-- Add recorded Gemini hint use to the solved-only peer comparison response.
begin;
drop function if exists public.get_classmate_solutions(uuid);
create function public.get_classmate_solutions(p_lesson_id uuid)
returns table (username text, full_name text, code text, solved_at timestamptz, used_ai_hint boolean)
language plpgsql security definer set search_path = public
as $$
begin
  if not exists (
    select 1 from public.lesson_progress
    where user_id = auth.uid() and lesson_id = p_lesson_id and solved
  ) then raise exception 'solve the lesson first'; end if;
  return query
    select p.username, p.full_name, lp.code, lp.completed_at, lp.used_ai_hint
    from public.lesson_progress lp join public.profiles p on p.id = lp.user_id
    where lp.lesson_id = p_lesson_id and lp.solved and lp.user_id <> auth.uid()
    order by lp.completed_at asc limit 50;
end;
$$;
revoke all on function public.get_classmate_solutions(uuid) from public, anon;
grant execute on function public.get_classmate_solutions(uuid) to authenticated;
commit;
