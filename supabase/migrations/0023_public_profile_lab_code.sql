-- Let visitors expand a completed lesson on a public profile to view its code.
-- This is the learner's submitted solution, not private quiz answer data.
alter table public.lesson_progress
  add column if not exists xp_awarded integer check (xp_awarded is null or xp_awarded >= 0);

-- Existing completions used a 25 XP no-hint bonus. Preserve their actual past award.
update public.lesson_progress lp
set xp_awarded = l.xp_reward + case when coalesce(lp.used_ai_hint, false) then 0 else 25 end
from public.lessons l
where l.id = lp.lesson_id and lp.solved and lp.xp_awarded is null;

create or replace function public.get_public_profile(p_username text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'profile', jsonb_build_object(
      'username', p.username,
      'full_name', p.full_name,
      'xp', p.xp,
      'streak', p.streak,
      'role', p.role,
      'created_at', p.created_at
    ),
    'badges', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'slug', b.badge_slug,
          'name', b.badge_name,
          'earned_at', b.earned_at
        ) order by b.earned_at
      )
      from public.badges b
      where b.user_id = p.id
    ), '[]'::jsonb),
    'solved', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'slug', l.slug,
          'title', l.title,
          'track_id', l.track_id,
          'xp_reward', coalesce(lp.xp_awarded, l.xp_reward + case when coalesce(lp.used_ai_hint, false) then 0 else 50 end),
          'used_ai_hint', coalesce(lp.used_ai_hint, false),
          'code', lp.code,
          'completed_at', lp.completed_at
        ) order by lp.completed_at
      )
      from public.lesson_progress lp
      join public.lessons l on l.id = lp.lesson_id
      where lp.user_id = p.id and lp.solved
    ), '[]'::jsonb)
  )
  from public.profiles p
  where lower(p.username) = lower(p_username);
$$;

grant execute on function public.get_public_profile(text) to anon, authenticated;
