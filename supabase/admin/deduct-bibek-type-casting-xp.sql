-- One-time correction for the revoked Text, Numbers and Types completion.
-- Uses the recorded hint flag and lesson reward to subtract exactly the XP
-- submit_solution awarded. Safe to re-run: the correction key prevents repeats.
begin;

create table if not exists public.admin_xp_adjustments (
  adjustment_key text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  points integer not null check (points > 0),
  reason text not null,
  created_at timestamptz not null default now()
);
alter table public.admin_xp_adjustments enable row level security;
revoke all on public.admin_xp_adjustments from public, anon, authenticated;
grant all on public.admin_xp_adjustments to service_role;

do $$
declare
  target_user uuid;
  current_xp integer;
  lesson_reward integer;
  hint_used boolean;
  was_solved boolean;
  saved_code text;
  solved_at timestamptz;
  xp_to_reverse integer;
  recorded_points integer;
begin
  select id, xp into strict target_user, current_xp
  from public.profiles
  where lower(username) = 'bibek'
  for update;

  if exists (
    select 1 from public.admin_xp_adjustments
    where adjustment_key = 'bibek-type-casting-revoked-completion-2026-12-11'
  ) then
    raise notice 'Bibek lesson XP correction was already applied; no changes made.';
    return;
  end if;

  select l.xp_reward, coalesce(lp.used_ai_hint, false), lp.solved, lp.code, lp.completed_at
  into strict lesson_reward, hint_used, was_solved, saved_code, solved_at
  from public.lesson_progress lp
  join public.lessons l on l.id = lp.lesson_id
  where lp.user_id = target_user and l.slug = 'type-casting'
  for update of lp;

  if was_solved or saved_code is not null or solved_at is not null then
    raise exception 'Bibek type-casting progress is not reset yet; run the completion reset first.';
  end if;

  -- submit_solution awards base XP plus 25 when no AI hint was used.
  xp_to_reverse := lesson_reward + case when hint_used then 0 else 25 end;
  if current_xp < xp_to_reverse then
    raise exception 'Bibek has % XP, less than the % XP correction; no changes made.', current_xp, xp_to_reverse;
  end if;

  insert into public.admin_xp_adjustments (adjustment_key, user_id, points, reason)
  values (
    'bibek-type-casting-revoked-completion-2026-12-11',
    target_user,
    xp_to_reverse,
    'Reverse XP for revoked Text, Numbers and Types lab completion'
  )
  on conflict (adjustment_key) do nothing
  returning points into recorded_points;

  if recorded_points is not null then
    update public.profiles set xp = xp - recorded_points where id = target_user;
    raise notice 'Removed % XP from Bibek.', recorded_points;
  end if;
end;
$$;

select p.username, p.xp, a.points as xp_removed, a.reason, a.created_at
from public.profiles p
left join public.admin_xp_adjustments a
  on a.user_id = p.id
 and a.adjustment_key = 'bibek-type-casting-revoked-completion-2026-12-11'
where lower(p.username) = 'bibek';

commit;
