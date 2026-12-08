begin;
alter table public.capstone_assignments drop constraint if exists capstone_assignments_status_check;
alter table public.capstone_assignments add constraint capstone_assignments_status_check check(status in ('assigned','in_progress','submitted','pending','approved','rejected'));
alter table public.project_submissions drop constraint if exists project_submissions_status_check;
alter table public.project_submissions add constraint project_submissions_status_check check(status in ('submitted','pending','approved','rejected','removed'));
alter table public.project_submissions drop constraint if exists project_submissions_review_source_check;
alter table public.project_submissions add constraint project_submissions_review_source_check check(review_source in ('pending','gemini','admin','system'));
alter table public.project_submissions add column if not exists review_deadline timestamptz;
alter table public.project_submissions add column if not exists review_lease_token uuid;
alter table public.project_submissions add column if not exists review_lease_until timestamptz;
alter table public.project_submissions add column if not exists review_attempts integer not null default 0;
alter table public.project_submissions add column if not exists next_review_at timestamptz not null default now();
update public.project_submissions set status='pending',review_deadline=now()+interval '10 minutes',next_review_at=now(),feedback='Your project is pending review. This can take up to ten minutes. You can view your code, but editing and resubmission are locked until the review finishes.' where status='submitted' and review_source='pending';
update public.capstone_assignments a set status='pending' from public.project_submissions s where a.latest_submission_id=s.id and s.status='pending';
create index if not exists project_review_queue on public.project_submissions(next_review_at) where status='pending';

create or replace function public.expire_project_reviews(p_user_id uuid default null)
returns integer language plpgsql security definer set search_path=public as $$
declare s record; total integer:=0;
begin
 for s in select id,user_id from public.project_submissions where status='pending' and review_deadline<=now() and (p_user_id is null or user_id=p_user_id) order by user_id loop
  perform 1 from public.capstone_assignments where user_id=s.user_id for update;
  update public.project_submissions set status='rejected',review_source='system',reviewed_at=now(),review_lease_token=null,review_lease_until=null,
   feedback='**Review timed out**' || chr(10)||chr(10)||'Gemini could not finish within ten minutes. This is not a judgement of your code. Your saved code is safe. You can edit and submit again, or ask your instructor to review it.'
  where id=s.id and status='pending' and review_deadline<=now();
  if found then
   total:=total+1;
   update public.capstone_assignments set status='rejected',updated_at=now() where user_id=s.user_id and latest_submission_id=s.id;
  end if;
 end loop;
 return total;
end; $$;
revoke all on function public.expire_project_reviews(uuid) from public,anon,authenticated;
grant execute on function public.expire_project_reviews(uuid) to service_role;

create or replace function public.save_capstone(p_code text,p_submit boolean default false)
returns jsonb language plpgsql security definer set search_path=public as $$
declare uid uuid:=auth.uid(); assignment public.capstone_assignments; submission_id uuid;
begin
 if uid is null then raise exception 'not authenticated'; end if;
 if not public.python_course_complete(uid) then raise exception 'complete all Python lessons and quizzes first'; end if;
 if p_code is null or length(p_code)>60000 then raise exception 'code must be at most 60000 characters'; end if;
 if p_submit and length(trim(p_code))=0 then raise exception 'write code before submitting'; end if;
 perform public.expire_project_reviews(uid);
 select * into assignment from public.capstone_assignments where user_id=uid for update;
 if not found then raise exception 'open your assigned project first'; end if;
 if assignment.status='pending' then raise exception 'Project review is pending. Editing and resubmission are locked until it finishes'; end if;
 if p_submit then
  insert into public.project_submissions(user_id,project_slug,code,status,review_deadline,feedback)
  values(uid,assignment.project_slug,p_code,'pending',now()+interval '10 minutes','Your project is pending review. This can take up to ten minutes. Editing and resubmission are locked until the review finishes.') returning id into submission_id;
 end if;
 update public.capstone_assignments set code=p_code,
  status=case when p_submit then 'pending' when latest_submission_id is null then 'in_progress' else status end,
  latest_submission_id=case when p_submit then submission_id else latest_submission_id end,
  submitted_at=case when p_submit then now() else submitted_at end,updated_at=now()
 where user_id=uid returning * into assignment;
 return to_jsonb(assignment);
end; $$;

-- Queue claims are leased. A crashed worker cannot keep a project locked forever.
create or replace function public.claim_project_review(p_id uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare s public.project_submissions;
begin
 perform public.expire_project_reviews();
 select q.* into s from public.project_submissions q
 where q.status='pending' and q.review_deadline>now() and q.next_review_at<=now()
  and (q.review_lease_until is null or q.review_lease_until<now()) and (p_id is null or q.id=p_id)
  and exists(select 1 from public.capstone_assignments a where a.user_id=q.user_id and a.latest_submission_id=q.id and a.status='pending')
 order by q.next_review_at,q.submitted_at for update skip locked limit 1;
 if not found then return null; end if;
 update public.project_submissions set review_lease_token=gen_random_uuid(),review_lease_until=now()+interval '90 seconds',review_attempts=review_attempts+1 where id=s.id returning * into s;
 return to_jsonb(s);
end; $$;
revoke all on function public.claim_project_review(uuid) from public,anon,authenticated;
grant execute on function public.claim_project_review(uuid) to service_role;

-- Remove the old non-leased completion entry point.
drop function if exists public.finish_project_review(uuid,boolean,text);
create or replace function public.finish_project_review(p_id uuid,p_token uuid,p_approved boolean,p_feedback text)
returns boolean language plpgsql security definer set search_path=public as $$
declare s public.project_submissions;
begin
 select * into s from public.project_submissions where id=p_id;
 if not found then return false; end if;
 perform 1 from public.capstone_assignments where user_id=s.user_id for update;
 select * into s from public.project_submissions where id=p_id for update;
 if s.status<>'pending' or s.review_source<>'pending' or s.review_lease_token is distinct from p_token or p_token is null or s.review_lease_until<=now() or s.review_deadline<=now() then return false; end if;
 if not exists(select 1 from public.capstone_assignments where user_id=s.user_id and latest_submission_id=p_id and status='pending') then return false; end if;
 update public.project_submissions set status=case when p_approved then 'approved' else 'rejected' end,feedback=left(p_feedback,12000),review_source='gemini',reviewed_at=now(),review_lease_token=null,review_lease_until=null where id=p_id;
 update public.capstone_assignments set status=case when p_approved then 'approved' else 'rejected' end,updated_at=now() where user_id=s.user_id and latest_submission_id=p_id;
 return true;
end; $$;
revoke all on function public.finish_project_review(uuid,uuid,boolean,text) from public,anon,authenticated;
grant execute on function public.finish_project_review(uuid,uuid,boolean,text) to service_role;

create or replace function public.release_project_review(p_id uuid,p_token uuid)
returns void language sql security definer set search_path=public as $$
 update public.project_submissions set review_lease_token=null,review_lease_until=null,next_review_at=now()+interval '30 seconds'
 where id=p_id and status='pending' and review_lease_token=p_token;
$$;
revoke all on function public.release_project_review(uuid,uuid) from public,anon,authenticated;
grant execute on function public.release_project_review(uuid,uuid) to service_role;

create or replace function public.project_leaderboard()
returns table(username text,project_slug text,status text,xp integer,submitted_at timestamptz)
language sql stable security definer set search_path=public as $$
 select p.username,a.project_slug,a.status,p.xp,a.submitted_at from public.capstone_assignments a join public.profiles p on p.id=a.user_id
 where auth.uid() is not null
 order by case a.status when 'approved' then 0 when 'pending' then 1 when 'submitted' then 1 when 'rejected' then 2 else 3 end,p.xp desc,p.username;
$$;
commit;
