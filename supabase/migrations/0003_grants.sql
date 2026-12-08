-- 0003_grants.sql
-- Repair migration for projects created before this fix.
--
-- Tables created through the SQL editor did not inherit the API-role grants,
-- so auth worked (auth schema is managed by Supabase) while every table read
-- from `service_role` / `authenticated` failed with 42501 permission denied.
-- RLS still restricts what each role can actually see and write; these grants
-- only restore the table-level privileges PostgREST needs.

grant usage on schema public to anon, authenticated, service_role;

-- Profiles: public read for the app, self update via the column grant in 0001,
-- service role needs insert/update for roster-checked registration.
grant select on public.profiles to authenticated, service_role;
grant insert, update, delete on public.profiles to service_role;
grant update (username, full_name) on public.profiles to authenticated;

-- Catalog reads for signed-in students and the server.
grant select on public.tracks, public.lessons to authenticated, service_role;

-- Roster: admins operate through their authenticated session; RLS policies
-- (is_admin()) decide row access. Registration uses service_role.
grant select, insert, update, delete on public.allowed_students to authenticated, service_role;

-- Progress is read directly, never written directly.
grant select on public.lesson_progress to authenticated, service_role;
revoke insert, update, delete on public.lesson_progress from authenticated, anon;

-- Quiz answer keys stay server-side; only the service role may inspect them.
grant select on public.lesson_quizzes to service_role;
