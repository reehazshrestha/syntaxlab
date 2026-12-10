-- Server records a short-lived approval for the exact reviewed source.
create table public.lab_review_approvals (
 user_id uuid not null references public.profiles(id) on delete cascade,
 lesson_id uuid not null references public.lessons(id) on delete cascade,
 code text not null,
 reviewed_at timestamptz not null default now(),
 primary key(user_id, lesson_id)
);
alter table public.lab_review_approvals enable row level security;
revoke all on public.lab_review_approvals from public, anon, authenticated;
grant all on public.lab_review_approvals to service_role;

alter function public.submit_solution(uuid,text) rename to submit_solution_award_internal;
-- PL/pgSQL qualifies the code parameter with its function name.
do $migration$
begin
 execute replace(pg_get_functiondef('public.submit_solution_award_internal(uuid,text)'::regprocedure), 'submit_solution.code', 'submit_solution_award_internal.code');
end;
$migration$;
revoke all on function public.submit_solution_award_internal(uuid,text) from public, anon, authenticated;

create function public.submit_solution(p_lesson_id uuid, code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare result jsonb;
begin
 if auth.uid() is null then raise exception 'not authenticated'; end if;
 delete from public.lab_review_approvals a
 where a.user_id=auth.uid() and a.lesson_id=p_lesson_id
 and a.code=submit_solution.code and a.reviewed_at > now()-interval '2 minutes';
 if not found then raise exception 'Submit your code through the lab for review before saving.'; end if;
 result := public.submit_solution_award_internal(p_lesson_id, code);
 return result;
end;
$$;
revoke all on function public.submit_solution(uuid,text) from public, anon;
grant execute on function public.submit_solution(uuid,text) to authenticated;
