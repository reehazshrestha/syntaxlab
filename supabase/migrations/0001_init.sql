-- SyntaxLab initial schema
-- Run in Supabase SQL Editor (or `supabase db push`).

create extension if not exists pgcrypto;

-- ---------- enums & helpers ----------

do $$ begin
  create type public.user_role as enum ('student', 'admin');
exception when duplicate_object then null; end $$;

-- ---------- tables ----------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  full_name text not null,
  role public.user_role not null default 'student',
  xp integer not null default 0,
  streak integer not null default 0,
  last_active date,
  created_at timestamptz not null default now()
);

create unique index if not exists profiles_username_key on public.profiles (lower(username));
create index if not exists profiles_xp_idx on public.profiles (xp desc);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create table if not exists public.allowed_students (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  norm_name text not null,
  claimed_by uuid unique references public.profiles (id) on delete set null,
  claimed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists allowed_students_open_idx
  on public.allowed_students (norm_name) where claimed_by is null;

create table if not exists public.tracks (
  id text primary key,
  name text not null,
  language text not null,
  status text not null default 'coming_soon' check (status in ('active', 'coming_soon')),
  blurb text not null default '',
  sort integer not null default 0
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  track_id text not null references public.tracks (id) on delete cascade,
  slug text not null unique,
  title text not null,
  summary text not null default '',
  doc_markdown text not null default '',
  video_url text,
  video_start_sec integer,
  video_end_sec integer,
  challenge jsonb not null,
  xp_reward integer not null default 50,
  sort integer not null default 0,
  published boolean not null default true
);

create index if not exists lessons_track_sort_idx on public.lessons (track_id, sort);

-- Answers live outside the student-readable table.
create table if not exists public.lesson_quizzes (
  lesson_id uuid primary key references public.lessons (id) on delete cascade,
  questions jsonb not null
);

create table if not exists public.lesson_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  quiz_score integer not null default 0,
  quiz_passed boolean not null default false,
  solved boolean not null default false,
  code text,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create index if not exists lesson_progress_lesson_idx on public.lesson_progress (lesson_id);

-- ---------- profile bootstrap ----------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'username', 'student_' || substr(md5(new.id::text), 1, 6)),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, 'student'), '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- RLS ----------

alter table public.profiles enable row level security;
alter table public.allowed_students enable row level security;
alter table public.tracks enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_quizzes enable row level security;
alter table public.lesson_progress enable row level security;

-- profiles: public read (public profile pages), self update of username/full_name only
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select using (true);

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

revoke update on public.profiles from authenticated;
grant update (username, full_name) on public.profiles to authenticated;

-- allowed_students: admin only (registration uses the service role)
drop policy if exists allowed_students_admin on public.allowed_students;
create policy allowed_students_admin on public.allowed_students for all
  using (public.is_admin()) with check (public.is_admin());

-- tracks & lessons: readable by signed-in students
drop policy if exists tracks_read on public.tracks;
create policy tracks_read on public.tracks for select to authenticated using (true);

drop policy if exists lessons_read on public.lessons;
create policy lessons_read on public.lessons for select to authenticated using (published);

-- lesson_quizzes: no student policy on purpose. Answers stay server-side.

-- lesson_progress: own rows, admins read all
drop policy if exists progress_read_own on public.lesson_progress;
create policy progress_read_own on public.lesson_progress for select
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists progress_write_own on public.lesson_progress;
create policy progress_write_own on public.lesson_progress for insert
  with check (user_id = auth.uid());

drop policy if exists progress_update_own on public.lesson_progress;
create policy progress_update_own on public.lesson_progress for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- XP/solved are only settable through the functions below. Direct writes stay closed.
revoke insert, update, delete on public.lesson_progress from authenticated, anon;

-- ---------- activity / streak ----------

create or replace function public.record_activity(uid uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  last date;
  today date := current_date;
begin
  select last_active into last from public.profiles where id = uid for update;
  update public.profiles
  set
    streak = case
      when last = today then streak
      when last = today - 1 then streak + 1
      else 1
    end,
    last_active = today
  where id = uid;
end;
$$;

-- ---------- quiz ----------

create or replace function public.submit_quiz(p_lesson_id uuid, answers integer[])
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  quiz_questions jsonb;
  q jsonb;
  i integer := 0;
  score integer := 0;
  passed boolean;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  select questions into quiz_questions from public.lesson_quizzes where lesson_id = p_lesson_id;
  if quiz_questions is null then
    raise exception 'quiz not found';
  end if;

  for q in select * from jsonb_array_elements(quiz_questions) loop
    if (answers[i + 1]) = (q ->> 'answer')::integer then
      score := score + 1;
    end if;
    i := i + 1;
  end loop;

  passed := score * 5 >= jsonb_array_length(quiz_questions) * 4; -- >= 80%

  insert into public.lesson_progress (user_id, lesson_id, quiz_score, quiz_passed)
  values (uid, p_lesson_id, score, passed)
  on conflict (user_id, lesson_id) do update
    set quiz_score = greatest(public.lesson_progress.quiz_score, excluded.quiz_score),
        quiz_passed = public.lesson_progress.quiz_passed or excluded.quiz_passed;

  perform public.record_activity(uid);

  return jsonb_build_object('score', score, 'total', i, 'passed', passed);
end;
$$;

-- Sanitized quiz: questions and options only, never the answer index.
create or replace function public.get_lesson_quiz(p_lesson_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    jsonb_agg(jsonb_build_object('question', item ->> 'question', 'options', item -> 'options')),
    '[]'::jsonb
  )
  from public.lesson_quizzes q
  cross join lateral jsonb_array_elements(q.questions) as item
  where q.lesson_id = p_lesson_id;
$$;

-- ---------- solution submission ----------

create or replace function public.submit_solution(p_lesson_id uuid, code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  reward integer;
  was_solved boolean;
  is_passed boolean;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  select xp_reward into reward from public.lessons where id = p_lesson_id and published;
  if reward is null then
    raise exception 'lesson not found';
  end if;

  select quiz_passed, solved into is_passed, was_solved
  from public.lesson_progress where user_id = uid and lesson_id = p_lesson_id;

  if not coalesce(is_passed, false) then
    raise exception 'quiz gate not passed';
  end if;

  if coalesce(was_solved, false) then
    update public.lesson_progress
    set code = submit_solution.code, updated_at = now()
    where user_id = uid and lesson_id = p_lesson_id;
    return jsonb_build_object('solved', true, 'xp_awarded', 0);
  end if;

  insert into public.lesson_progress (user_id, lesson_id, solved, code, completed_at)
  values (uid, p_lesson_id, true, submit_solution.code, now())
  on conflict (user_id, lesson_id) do update
    set solved = true, code = excluded.code, completed_at = now(), updated_at = now();

  update public.profiles set xp = xp + reward where id = uid;
  perform public.record_activity(uid);

  return jsonb_build_object('solved', true, 'xp_awarded', reward);
end;
$$;

-- ---------- classmates' solutions ----------

create or replace function public.get_classmate_solutions(p_lesson_id uuid)
returns table (username text, full_name text, code text, solved_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.lesson_progress
    where user_id = auth.uid() and lesson_id = p_lesson_id and solved
  ) then
    raise exception 'solve the lesson first';
  end if;

  return query
    select p.username, p.full_name, lp.code, lp.completed_at
    from public.lesson_progress lp
    join public.profiles p on p.id = lp.user_id
    where lp.lesson_id = p_lesson_id and lp.solved and lp.user_id <> auth.uid()
    order by lp.completed_at asc
    limit 50;
end;
$$;

-- ---------- public profile ----------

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

-- ---------- grants ----------

grant execute on function public.get_public_profile(text) to anon, authenticated;
grant execute on function public.get_lesson_quiz(uuid) to authenticated;
grant execute on function public.submit_quiz(uuid, integer[]) to authenticated;
grant execute on function public.submit_solution(uuid, text) to authenticated;
grant execute on function public.get_classmate_solutions(uuid) to authenticated;
grant execute on function public.is_admin() to authenticated;

-- ---------- table grants ----------
-- SQL-editor-created tables do not always inherit API-role privileges.
-- RLS still decides row access; these grants only let PostgREST reach the tables.

grant usage on schema public to anon, authenticated, service_role;

grant select on public.profiles to authenticated, service_role;
grant insert, update, delete on public.profiles to service_role;
grant update (username, full_name) on public.profiles to authenticated;

grant select on public.tracks, public.lessons to authenticated, service_role;
grant select on public.lesson_progress to authenticated, service_role;
grant select, insert, update, delete on public.allowed_students to authenticated, service_role;
grant select on public.lesson_quizzes to service_role;

revoke insert, update, delete on public.lesson_progress from authenticated, anon;

-- ---------- realtime is not used; keep it off ----------
