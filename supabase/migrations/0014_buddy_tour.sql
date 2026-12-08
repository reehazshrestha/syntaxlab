-- Sequential, account-scoped tour progress. No client table writes.
create table if not exists public.buddy_tours (
 user_id uuid primary key references public.profiles(id) on delete cascade,
 step integer not null default 0 check (step between 0 and 8),
 completed_at timestamptz
);
alter table public.buddy_tours enable row level security;
drop policy if exists buddy_tour_self on public.buddy_tours;
create policy buddy_tour_self on public.buddy_tours for select to authenticated using (user_id=auth.uid());
revoke all on public.buddy_tours from anon, authenticated;
grant select on public.buddy_tours to authenticated;
create or replace function public.advance_buddy_tour(expected_step integer)
returns integer language plpgsql security definer set search_path=public as $$
declare current_step integer;
begin
 if auth.uid() is null then raise exception 'Sign in first'; end if;
 insert into public.buddy_tours(user_id) values(auth.uid()) on conflict do nothing;
 select step into current_step from public.buddy_tours where user_id=auth.uid() for update;
 if expected_step=current_step and current_step<8 then
  current_step:=current_step+1;
  update public.buddy_tours set step=current_step, completed_at=case when current_step=8 then now() else null end where user_id=auth.uid();
 end if;
 return current_step;
end;
$$;
revoke all on function public.advance_buddy_tour(integer) from public, anon;
grant execute on function public.advance_buddy_tour(integer) to authenticated;
