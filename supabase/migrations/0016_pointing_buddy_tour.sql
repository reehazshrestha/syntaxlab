begin;
-- Version 2 replaces the slide guide with an actual guided walk through the UI.
alter table public.buddy_tours add column if not exists version integer not null default 1;
update public.buddy_tours set step=0,completed_at=null,version=2 where version<2;
alter table public.buddy_tours alter column version set default 2;
alter table public.buddy_tours drop constraint if exists buddy_tours_step_check;
alter table public.buddy_tours add constraint buddy_tours_step_check check(step between 0 and 12);
create or replace function public.advance_buddy_tour(expected_step integer)
returns integer language plpgsql security definer set search_path=public as $$
declare current_step integer;
begin
 if auth.uid() is null then raise exception 'Sign in first'; end if;
 insert into public.buddy_tours(user_id) values(auth.uid()) on conflict do nothing;
 select step into current_step from public.buddy_tours where user_id=auth.uid() for update;
 if expected_step=current_step and current_step<12 then
  current_step:=current_step+1;
  update public.buddy_tours set step=current_step,completed_at=case when current_step=12 then now() else null end where user_id=auth.uid();
 end if;
 return current_step;
end; $$;
commit;
