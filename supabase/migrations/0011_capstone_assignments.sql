-- Apply after 0010. Project assignments are persistent and chosen only by the server.
begin;
create table if not exists public.capstone_assignments (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  project_slug text not null check (project_slug in ('library-manager', 'expense-tracker')),
  code text not null default '' check (length(code) <= 60000),
  status text not null default 'assigned' check (status in ('assigned','in_progress','submitted')),
  assigned_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  submitted_at timestamptz
);
alter table public.capstone_assignments enable row level security;
drop policy if exists capstone_read on public.capstone_assignments;
create policy capstone_read on public.capstone_assignments for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
revoke all on public.capstone_assignments from anon, authenticated;
grant select on public.capstone_assignments to authenticated;
grant all on public.capstone_assignments to service_role;

create or replace function public.python_course_complete(p_user_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select p_user_id = auth.uid() and exists (select 1 from public.profiles where id = p_user_id)
    and (select count(*) from public.lessons where track_id = 'python' and published) >= 18
    and not exists (
      select 1 from public.lessons l
      left join public.lesson_progress p on p.lesson_id = l.id and p.user_id = p_user_id
      where l.track_id = 'python' and l.published
        and (p.quiz_passed is distinct from true or p.solved is distinct from true)
    );
$$;
revoke all on function public.python_course_complete(uuid) from public, anon;
grant execute on function public.python_course_complete(uuid) to authenticated;

create or replace function public.claim_capstone()
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  assignment public.capstone_assignments;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if not public.python_course_complete(uid) then raise exception 'complete all Python lessons and quizzes first'; end if;
  -- Lock the learner row: concurrent first opens cannot reroll the assignment.
  perform 1 from public.profiles where id = uid for update;
  insert into public.capstone_assignments (user_id, project_slug)
    values (uid, case when random() < 0.5 then 'library-manager' else 'expense-tracker' end)
    on conflict (user_id) do nothing;
  select * into assignment from public.capstone_assignments where user_id = uid;
  return to_jsonb(assignment);
end;
$$;
revoke all on function public.claim_capstone() from public, anon;
grant execute on function public.claim_capstone() to authenticated;

create or replace function public.save_capstone(p_code text, p_submit boolean default false)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  uid uuid := auth.uid();
  assignment public.capstone_assignments;
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if not public.python_course_complete(uid) then raise exception 'complete all Python lessons and quizzes first'; end if;
  if p_code is null or length(p_code) > 60000 then raise exception 'code must be at most 60000 characters'; end if;
  if p_submit and length(trim(p_code)) = 0 then raise exception 'write code before submitting'; end if;
  update public.capstone_assignments set code = p_code,
    status = case when p_submit then 'submitted' else 'in_progress' end,
    submitted_at = case when p_submit then now() else null end,
    updated_at = now()
    where user_id = uid returning * into assignment;
  if not found then raise exception 'open your assigned project first'; end if;
  -- Projects are submitted for instructor review; this RPC does not grade or award XP.
  return to_jsonb(assignment);
end;
$$;
revoke all on function public.save_capstone(text, boolean) from public, anon;
grant execute on function public.save_capstone(text, boolean) to authenticated;
commit;
