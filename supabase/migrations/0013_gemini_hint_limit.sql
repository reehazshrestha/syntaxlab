-- Five hints/error explanations per student per lesson, across tabs and sessions.
-- Pending reservations count toward the limit; failed requests are released.
create table if not exists public.gemini_hint_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists gemini_hint_requests_owner on public.gemini_hint_requests(user_id, lesson_id);
alter table public.gemini_hint_requests enable row level security;
drop policy if exists hint_usage_self on public.gemini_hint_requests;
create policy hint_usage_self on public.gemini_hint_requests for select to authenticated using (user_id = auth.uid());
revoke all on public.gemini_hint_requests from anon, authenticated;
grant select on public.gemini_hint_requests to authenticated;
grant all on public.gemini_hint_requests to service_role;

create or replace function public.reserve_gemini_hint(p_user_id uuid, p_lesson_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare n integer; request_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || p_lesson_id::text, 0));
  -- A crashed request cannot hold an allowance forever. Provider work is capped at 50s.
  delete from public.gemini_hint_requests where user_id=p_user_id and lesson_id=p_lesson_id and not completed and created_at < now() - interval '5 minutes';
  select count(*) into n from public.gemini_hint_requests where user_id=p_user_id and lesson_id=p_lesson_id;
  if n >= 5 then return jsonb_build_object('remaining',0); end if;
  if not exists(select 1 from public.lesson_progress where user_id=p_user_id and lesson_id=p_lesson_id and quiz_passed and not solved) then
    raise exception 'Lesson is not eligible for hints';
  end if;
  insert into public.gemini_hint_requests(user_id,lesson_id) values(p_user_id,p_lesson_id) returning id into request_id;
  return jsonb_build_object('requestId',request_id,'remaining',4-n);
end;
$$;

create or replace function public.finish_gemini_hint(p_request_id uuid, p_success boolean)
returns void language plpgsql security definer set search_path = public as $$
declare r public.gemini_hint_requests;
begin
  select * into r from public.gemini_hint_requests where id=p_request_id;
  if not found then raise exception 'Hint request expired'; end if;
  perform pg_advisory_xact_lock(hashtextextended(r.user_id::text || ':' || r.lesson_id::text, 0));
  if p_success then
    update public.gemini_hint_requests set completed=true where id=p_request_id;
    update public.lesson_progress set used_ai_hint=true, updated_at=now() where user_id=r.user_id and lesson_id=r.lesson_id;
  else
    delete from public.gemini_hint_requests where id=p_request_id and not completed;
  end if;
end;
$$;
revoke all on function public.reserve_gemini_hint(uuid,uuid) from public, anon, authenticated;
revoke all on function public.finish_gemini_hint(uuid,boolean) from public, anon, authenticated;
grant execute on function public.reserve_gemini_hint(uuid,uuid) to service_role;
grant execute on function public.finish_gemini_hint(uuid,boolean) to service_role;
