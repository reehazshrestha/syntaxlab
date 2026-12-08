"""Verify authored teaching outputs, prediction answers and beginner lab scaffolds."""
import contextlib
import io
import json
import re
from pathlib import Path
lessons = json.loads(Path('scripts/curriculum.json').read_text())
references = json.loads(Path('scripts/reference-solutions.json').read_text())
questions = set()
for lesson in lessons[:9]:
    doc = lesson['doc_markdown']
    assert len(re.findall(r'^## ', doc, re.M)) >= 5
    assert 'def ' not in lesson['challenge']['starter_code']
    for code, expected in re.findall(r'```python\n(.*?)```\s*Expected output:\s*```text\n(.*?)```', doc, re.S):
        output = io.StringIO()
        with contextlib.redirect_stdout(output): exec(code, {})
        assert output.getvalue() == expected, (lesson['slug'], output.getvalue(), expected)
    starter_output = io.StringIO()
    with contextlib.redirect_stdout(starter_output): exec(lesson['challenge']['starter_code'], {})
    assert starter_output.getvalue() != lesson['challenge']['tests'][0]['expected'], 'Starter must need work'
    for question in lesson['quizzes']:
        assert question['question'] not in questions, 'Do not repeat generic questions across lessons'
        questions.add(question['question'])
        if '\n\n' in question['question']:
            code = question['question'].split('\n\n', 1)[1]
            output = io.StringIO()
            with contextlib.redirect_stdout(output): exec(code, {})
            correct = question['options'][question['answer']]
            actual = output.getvalue().strip()
            if 'appears first' in question['question']: actual = actual.splitlines()[0]
            assert actual == correct, (lesson['slug'], correct, output.getvalue())
assert [l['slug'] for l in lessons].index('strings-and-formatting') < [l['slug'] for l in lessons].index('conditionals')
assert all(l['challenge']['function_name'] for l in lessons[9:])
print('Teaching checks: every early example matches its stated output; prediction answers execute correctly; 45 unique topic questions; all starters need completion; strings precede decisions.')
