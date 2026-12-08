"""Execute only the checked-in reviewed examples and reference solutions, never live AI output."""
import contextlib
import io
import json
import os
from pathlib import Path
import re
import tempfile
root = Path(__file__).resolve().parent.parent
lessons = json.loads((root/'scripts/curriculum.json').read_text())
solutions = json.loads((root/'scripts/reference-solutions.json').read_text())
assert len(lessons) == 18 and len({l['slug'] for l in lessons}) == 18
with tempfile.TemporaryDirectory() as tmp:
    os.chdir(tmp)
    for lesson in lessons:
        challenge = lesson['challenge']
        namespace = {}
        if challenge['function_name']:
            exec(solutions[challenge['function_name']], namespace)
            exec(challenge['test_code'], namespace)
            for args_case in challenge['tests']:
                assert namespace[challenge['function_name']](*args_case['args']) == args_case['expected']
        else:
            output = io.StringIO()
            with contextlib.redirect_stdout(output): exec(solutions[lesson['slug']], namespace)
            assert output.getvalue() == challenge['tests'][0]['expected']
            assert 'def ' not in solutions[lesson['slug']]
        for code in re.findall(r'```python(?:-run)?\s*\n(.*?)```',lesson['doc_markdown'],re.S):
            with contextlib.redirect_stdout(io.StringIO()): exec(code, {'__name__': '__main__'})
        assert all(0 <= c['start_sec'] < c['end_sec'] for c in lesson['video_segments'])
        print('Passed:',lesson['slug'])
projects = json.loads((root/'src/lib/capstones.json').read_text())
references = json.loads((root/'scripts/capstone-reference-solutions.json').read_text())
for slug,project in projects.items():
    ns={};exec(references[slug],ns);exec(project['test_code'],ns)
    # Empty templates must fail acceptance tests, rather than allowing placeholder submissions.
    ns={};exec(project['starter'],ns)
    try: exec(project['test_code'],ns)
    except (AssertionError, TypeError, AttributeError): pass
    else: raise AssertionError('Starter unexpectedly passes: '+slug)
print('All 18 lessons, examples and two capstone reference suites passed; starters rejected.')
