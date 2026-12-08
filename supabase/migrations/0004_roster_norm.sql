-- 0004_roster_norm.sql
-- Guarantee allowed_students.norm_name is stored lowercase.
--
-- The app already writes the fully canonical form via normalizeName()
-- (NFD, accents/punctuation removed, whitespace collapsed). This trigger is
-- the database backstop for rows added by hand in the SQL Editor: it lowercases
-- the normalized key without touching the display name in full_name.

update public.allowed_students
set norm_name = lower(btrim(norm_name))
where norm_name is distinct from lower(btrim(norm_name));

create or replace function public.set_allowed_student_norm()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.norm_name := lower(btrim(new.norm_name));
  return new;
end;
$$;

grant execute on function public.set_allowed_student_norm() to anon, authenticated, service_role;

drop trigger if exists allowed_students_norm on public.allowed_students;
create trigger allowed_students_norm
before insert or update on public.allowed_students
for each row execute function public.set_allowed_student_norm();
