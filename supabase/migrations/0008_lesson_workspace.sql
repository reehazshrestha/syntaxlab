-- 0008_lesson_workspace.sql
-- Lesson workspace pass:
--   * per-question explanations, returned only after grading
--   * lesson_progress.used_ai_hint + mark_ai_hint()
--   * 100 XP base reward, +25 when no AI hint was used
--   * first-solve / zero-hint-hero / python-track-complete badges

-- ---------- used_ai_hint ----------

alter table public.lesson_progress
  add column if not exists used_ai_hint boolean not null default false;

-- Called by the BYOK helper after a successful Gemini response.
create or replace function public.mark_ai_hint(p_lesson_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  if not exists (
    select 1 from public.lessons where id = p_lesson_id and published
  ) then
    raise exception 'lesson not found';
  end if;

  insert into public.lesson_progress (user_id, lesson_id, used_ai_hint)
  values (uid, p_lesson_id, true)
  on conflict (user_id, lesson_id) do update
    set used_ai_hint = true,
        updated_at = now();
end;
$$;

grant execute on function public.mark_ai_hint(uuid) to authenticated;

-- ---------- quiz explanations ----------
-- Explanations are stored beside the answer index. `get_lesson_quiz` still
-- returns only question + options, so nothing leaks before submission.

with explanations (slug, idx, explanation) as (
  values
    ('variables-and-print', 0, '`score = 10` assigns 10 to a new name. Python needs no `var` or `let`.'),
    ('variables-and-print', 1, '`print()` separates arguments with a single space, so "a", "b" becomes `a b`.'),
    ('variables-and-print', 2, 'Quotes make text: "42" is a `str`, while 42 is an `int` and True is a `bool`.'),
    ('variables-and-print', 3, '`True` and `False` are the two values of the `bool` type.'),
    ('variables-and-print', 4, 'An f-string puts `f` before the quotes and expressions inside `{}`.'),
    ('conditionals', 0, '`==` compares two values. A single `=` assigns a value.'),
    ('conditionals', 1, '`>=` means "at least", so 50 passes the check.'),
    ('conditionals', 2, '`elif` is only evaluated when every earlier condition in the chain was false.'),
    ('conditionals', 3, '`3 != 3` is false because both sides are equal.'),
    ('conditionals', 4, '`and` is true only when both operands are true.'),
    ('lists-and-loops', 0, 'Python lists are zero-indexed, so the first item is at index 0.'),
    ('lists-and-loops', 1, '`len` counts items, and [4, 5, 6] has three values.'),
    ('lists-and-loops', 2, '`.append()` adds one item at the end. `.add()` and `.push()` are not list methods.'),
    ('lists-and-loops', 3, 'Negative indexes count from the end, so `-1` is the last item.'),
    ('lists-and-loops', 4, 'The comprehension doubles every value: 1 becomes 2 and 2 becomes 4.')
),
rewritten as (
  select
    q.lesson_id,
    jsonb_agg(
      elem.value || jsonb_build_object('explanation', coalesce(e.explanation, ''))
      order by elem.ordinality
    ) as questions
  from public.lesson_quizzes q
  join public.lessons l on l.id = q.lesson_id
  cross join lateral jsonb_array_elements(q.questions) with ordinality as elem(value, ordinality)
  left join explanations e
    on e.slug = l.slug and e.idx = (elem.ordinality - 1)::int
  group by q.lesson_id
)
update public.lesson_quizzes q
set questions = r.questions
from rewritten r
where q.lesson_id = r.lesson_id;

-- Grade on the server and return per-question feedback after submission.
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
  results jsonb := '[]'::jsonb;
  chosen integer;
  correct integer;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  select questions into quiz_questions from public.lesson_quizzes where lesson_id = p_lesson_id;
  if quiz_questions is null then
    raise exception 'quiz not found';
  end if;

  for q in select * from jsonb_array_elements(quiz_questions) loop
    chosen := answers[i + 1];
    correct := (q ->> 'answer')::integer;

    if chosen is not distinct from correct then
      score := score + 1;
    end if;

    results := results || jsonb_build_array(
      jsonb_build_object(
        'selected', chosen,
        'answer', correct,
        'correct', chosen is not distinct from correct,
        'explanation', coalesce(q ->> 'explanation', '')
      )
    );
    i := i + 1;
  end loop;

  passed := score * 5 >= jsonb_array_length(quiz_questions) * 4; -- >= 80%

  insert into public.lesson_progress (user_id, lesson_id, quiz_score, quiz_passed)
  values (uid, p_lesson_id, score, passed)
  on conflict (user_id, lesson_id) do update
    set quiz_score = greatest(public.lesson_progress.quiz_score, excluded.quiz_score),
        quiz_passed = public.lesson_progress.quiz_passed or excluded.quiz_passed;

  perform public.record_activity(uid);

  return jsonb_build_object('score', score, 'total', i, 'passed', passed, 'results', results);
end;
$$;

-- ---------- rewards ----------

update public.lessons
set xp_reward = 100
where track_id = 'python' and published;

create or replace function public.award_badges(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_solved integer;
begin
  select count(*) into v_solved
  from public.lesson_progress
  where user_id = p_user and solved;

  insert into public.badges (user_id, badge_slug, badge_name)
  select p_user, 'first-solve', 'First solve'
  where v_solved >= 1
  on conflict (user_id, badge_slug) do nothing;

  -- At least one solved lesson and no AI hint was ever used.
  insert into public.badges (user_id, badge_slug, badge_name)
  select p_user, 'zero-hint-hero', 'Zero-hint hero'
  where v_solved >= 1
    and not exists (
      select 1 from public.lesson_progress
      where user_id = p_user and used_ai_hint
    )
  on conflict (user_id, badge_slug) do nothing;

  insert into public.badges (user_id, badge_slug, badge_name)
  select p_user, 'python-track-complete', 'Python track complete'
  where exists (
      select 1 from public.lessons l
      where l.track_id = 'python' and l.published
    )
    and not exists (
      select 1
      from public.lessons l
      where l.track_id = 'python'
        and l.published
        and not exists (
          select 1 from public.lesson_progress lp
          where lp.lesson_id = l.id and lp.user_id = p_user and lp.solved
        )
    )
  on conflict (user_id, badge_slug) do nothing;
end;
$$;

revoke execute on function public.award_badges(uuid) from public, anon, authenticated;

create or replace function public.submit_solution(p_lesson_id uuid, code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  reward integer;
  bonus integer;
  was_solved boolean;
  is_passed boolean;
  hint_used boolean;
begin
  if uid is null then
    raise exception 'not authenticated';
  end if;

  select xp_reward into reward from public.lessons where id = p_lesson_id and published;
  if reward is null then
    raise exception 'lesson not found';
  end if;

  select quiz_passed, solved, used_ai_hint
  into is_passed, was_solved, hint_used
  from public.lesson_progress
  where user_id = uid and lesson_id = p_lesson_id;

  if not coalesce(is_passed, false) then
    raise exception 'quiz gate not passed';
  end if;

  if coalesce(was_solved, false) then
    update public.lesson_progress
    set code = submit_solution.code, updated_at = now()
    where user_id = uid and lesson_id = p_lesson_id;
    perform public.award_badges(uid);
    return jsonb_build_object('solved', true, 'xp_awarded', 0);
  end if;

  insert into public.lesson_progress (user_id, lesson_id, solved, code, completed_at)
  values (uid, p_lesson_id, true, submit_solution.code, now())
  on conflict (user_id, lesson_id) do update
    set solved = true, code = excluded.code, completed_at = now(), updated_at = now();

  -- 100 XP base, +25 when the student never used the AI helper on this lesson.
  bonus := case when coalesce(hint_used, false) then 0 else 25 end;

  update public.profiles set xp = xp + reward + bonus where id = uid;
  perform public.record_activity(uid);
  perform public.award_badges(uid);

  return jsonb_build_object('solved', true, 'xp_awarded', reward + bonus, 'bonus_xp', bonus);
end;
$$;

-- Backfill the new badges for existing progress.
do $$
declare
  r record;
begin
  for r in select id from public.profiles loop
    perform public.award_badges(r.id);
  end loop;
end;
$$;
