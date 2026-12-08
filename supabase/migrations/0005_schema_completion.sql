-- 0005_schema_completion.sql
-- Completes the schema described in SPEC.md:
--   * profiles.email
--   * allowed_students.roll_number (disambiguates duplicate names)
--   * tracks.runtime ('pyodide' | 'js_sandbox')
--   * badges
--
-- Safe to re-run: every statement is guarded.

-- ---------- profiles.email ----------

alter table public.profiles add column if not exists email text not null default '';

-- Backfill from auth.users; new accounts get the value from the trigger below.
update public.profiles p
set email = coalesce(u.email, '')
from auth.users u
where u.id = p.id and p.email = '';

create index if not exists profiles_email_idx on public.profiles (lower(email));

-- Keep the bootstrap trigger in sync with the new column.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'username', 'student_' || substr(md5(new.id::text), 1, 6)),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, 'student'), '@', 1)),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ---------- allowed_students.roll_number ----------

alter table public.allowed_students add column if not exists roll_number text;

create index if not exists allowed_students_roll_idx
  on public.allowed_students (lower(roll_number));

-- ---------- tracks.runtime ----------

alter table public.tracks add column if not exists runtime text not null default 'pyodide';

update public.tracks set runtime = 'js_sandbox' where language <> 'python';

-- ---------- badges ----------

create table if not exists public.badges (
  id serial primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  badge_slug text not null,
  badge_name text not null,
  earned_at timestamptz not null default now(),
  unique (user_id, badge_slug)
);

create index if not exists badges_user_idx on public.badges (user_id);

alter table public.badges enable row level security;

-- A student can see their own badges; admins can see all. Nothing is writable
-- by clients: badges are awarded server-side (service_role).
drop policy if exists badges_read_own on public.badges;
create policy badges_read_own on public.badges for select
  using (user_id = auth.uid() or public.is_admin());

grant select on public.badges to authenticated, service_role;
grant insert, update, delete on public.badges to service_role;
grant usage, select on sequence public.badges_id_seq to service_role;
