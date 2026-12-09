-- Withhold answer keys and explanations until this attempt reaches 80%.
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

  return jsonb_build_object('score', score, 'total', i, 'passed', passed, 'results', case when passed then results else '[]'::jsonb end);
end;
$$;

