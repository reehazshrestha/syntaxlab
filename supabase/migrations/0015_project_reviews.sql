begin;
alter table public.capstone_assignments drop constraint if exists capstone_assignments_status_check;
alter table public.capstone_assignments add constraint capstone_assignments_status_check check(status in ('assigned','in_progress','submitted','approved','rejected'));
alter table public.capstone_assignments add column if not exists latest_submission_id uuid;
create table if not exists public.project_submissions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 project_slug text not null check(project_slug in ('library-manager','expense-tracker')),
 code text not null check(length(code) between 1 and 60000),
 status text not null default 'submitted' check(status in ('submitted','approved','rejected','removed')),
 feedback text not null default 'Your project is submitted. A review is on the way.',
 review_source text not null default 'pending' check(review_source in ('pending','gemini','admin')),
 submitted_at timestamptz not null default now(),
 reviewed_at timestamptz
);
create index if not exists project_submissions_owner_date on public.project_submissions(user_id,submitted_at desc);
alter table public.project_submissions enable row level security;
drop policy if exists project_submission_read on public.project_submissions;
create policy project_submission_read on public.project_submissions for select to authenticated using(user_id=auth.uid() or public.is_admin());
revoke all on public.project_submissions from public,anon,authenticated;
grant select on public.project_submissions to authenticated;
grant all on public.project_submissions to service_role;
-- Preserve already submitted projects as reviewable snapshots.
insert into public.project_submissions(user_id,project_slug,code,submitted_at)
select user_id,project_slug,code,coalesce(submitted_at,now()) from public.capstone_assignments
where status='submitted' and latest_submission_id is null and length(trim(code))>0;
update public.capstone_assignments a set latest_submission_id=s.id from public.project_submissions s
where s.user_id=a.user_id and a.latest_submission_id is null and a.status='submitted';

create or replace function public.save_capstone(p_code text,p_submit boolean default false)
returns jsonb language plpgsql security definer set search_path=public as $$
declare uid uuid:=auth.uid(); assignment public.capstone_assignments; submission_id uuid;
begin
 if uid is null then raise exception 'not authenticated'; end if;
 if not public.python_course_complete(uid) then raise exception 'complete all Python lessons and quizzes first'; end if;
 if p_code is null or length(p_code)>60000 then raise exception 'code must be at most 60000 characters'; end if;
 if p_submit and length(trim(p_code))=0 then raise exception 'write code before submitting'; end if;
 select * into assignment from public.capstone_assignments where user_id=uid for update;
 if not found then raise exception 'open your assigned project first'; end if;
 if p_submit then
  if exists(select 1 from public.project_submissions where user_id=uid and submitted_at>now()-interval '10 seconds') then
   raise exception 'Wait ten seconds before submitting again';
  end if;
  insert into public.project_submissions(user_id,project_slug,code) values(uid,assignment.project_slug,p_code) returning id into submission_id;
 end if;
 update public.capstone_assignments set code=p_code,
  status=case when p_submit then 'submitted' when latest_submission_id is null then 'in_progress' else status end,
  latest_submission_id=case when p_submit then submission_id else latest_submission_id end,
  submitted_at=case when p_submit then now() else submitted_at end,updated_at=now()
 where user_id=uid returning * into assignment;
 return to_jsonb(assignment);
end; $$;

-- Only server-side reviewer may apply AI decisions; stale results are ignored.
create or replace function public.finish_project_review(p_id uuid,p_approved boolean,p_feedback text)
returns boolean language plpgsql security definer set search_path=public as $$
declare s public.project_submissions;
begin
 select * into s from public.project_submissions where id=p_id;
 if not found then return false; end if;
 perform 1 from public.capstone_assignments where user_id=s.user_id for update;
 select * into s from public.project_submissions where id=p_id for update;
 if s.status<>'submitted' or s.review_source<>'pending' then return false; end if;
 if not exists(select 1 from public.capstone_assignments where user_id=s.user_id and latest_submission_id=p_id) then return false; end if;
 update public.project_submissions set status=case when p_approved then 'approved' else 'rejected' end,
  feedback=left(p_feedback,12000),review_source='gemini',reviewed_at=now() where id=p_id;
 update public.capstone_assignments set status=case when p_approved then 'approved' else 'rejected' end where user_id=s.user_id and latest_submission_id=p_id;
 return true;
end; $$;
revoke all on function public.finish_project_review(uuid,boolean,text) from public,anon,authenticated;
grant execute on function public.finish_project_review(uuid,boolean,text) to service_role;

create or replace function public.moderate_project_submission(p_id uuid,p_action text,p_feedback text default '')
returns void language plpgsql security definer set search_path=public as $$
declare s public.project_submissions;
begin
 if public.is_admin() is not true then raise exception 'Admin access required'; end if;
 if p_action not in ('approved','rejected','removed') then raise exception 'Invalid action'; end if;
 select * into s from public.project_submissions where id=p_id;
 if not found then raise exception 'Submission not found'; end if;
 perform 1 from public.capstone_assignments where user_id=s.user_id for update;
 select * into s from public.project_submissions where id=p_id for update;
 if s.status='removed' then raise exception 'Submission already removed'; end if;
 update public.project_submissions set status=p_action,review_source='admin',reviewed_at=now(),
 feedback=case when length(trim(p_feedback))>0 then left(p_feedback,12000) when p_action='approved' then 'Your instructor approved your project. Well done!' when p_action='rejected' then 'Your instructor asked for changes. Update your code and submit it again.' else 'Your instructor removed this entry. Your assignment and draft are safe. You can submit again.' end where id=p_id;
 update public.capstone_assignments set status=case when p_action='removed' then 'in_progress' else p_action end,
 latest_submission_id=case when p_action='removed' then null else latest_submission_id end,updated_at=now()
 where user_id=s.user_id and latest_submission_id=p_id;
end; $$;
revoke all on function public.moderate_project_submission(uuid,text,text) from public,anon;
grant execute on function public.moderate_project_submission(uuid,text,text) to authenticated;

create or replace function public.project_leaderboard()
returns table(username text,project_slug text,status text,xp integer,submitted_at timestamptz)
language sql stable security definer set search_path=public as $$
 select p.username,a.project_slug,a.status,p.xp,a.submitted_at
 from public.capstone_assignments a join public.profiles p on p.id=a.user_id
 where auth.uid() is not null
 order by case a.status when 'approved' then 0 when 'submitted' then 1 when 'rejected' then 2 else 3 end,p.xp desc,p.username;
$$;
revoke all on function public.project_leaderboard() from public,anon;
grant execute on function public.project_leaderboard() to authenticated;
commit;
