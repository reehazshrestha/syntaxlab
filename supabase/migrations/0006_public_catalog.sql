-- Public catalog for logged-out visitors + earned badges on public profiles.
-- Requires 0005 (badges, tracks.runtime). Safe to re-run.

create or replace function public.get_public_catalog()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'tracks', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', t.id,
          'name', t.name,
          'language', t.language,
          'status', t.status,
          'blurb', t.blurb,
          'sort', t.sort,
          'lesson_count', (
            select count(*)
            from public.lessons l
            where l.track_id = t.id and l.published
          )
        ) order by t.sort
      )
      from public.tracks t
    ), '[]'::jsonb)
  );
$$;

grant execute on function public.get_public_catalog() to anon, authenticated;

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
          'xp_reward', l.xp_reward,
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
