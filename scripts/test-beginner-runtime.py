"""Exercise the actual worker harness with correct, wrong and crashing programs."""
import json
from pathlib import Path
worker = Path('public/pyodide-worker.js').read_text()
harness = worker.split('const HARNESS = String.raw`', 1)[1].split('`;', 1)[0]

def grade(code, expected, name=''):
    scope = {'__user_code__': code, '__tests_json__': json.dumps([{'args': [], 'expected': expected}]), '__fn_name__': name}
    # Last expression is returned by Pyodide; inspect the result variable in CPython.
    exec(harness, scope)
    return scope['result']

assert grade('print("Hello, world!")', 'Hello, world!\n')['tests'][0]['passed']
assert not grade('print("Wrong")', 'Hello, world!\n')['tests'][0]['passed']
assert not grade('', 'Hello, world!\n')['tests'][0]['passed']
assert not grade('print("Hello, world!")\nraise ValueError()', 'Hello, world!\n')['tests'][0]['passed']
assert grade('def welcome():\n    return "Hi"', 'Hi', 'welcome')['tests'][0]['passed']
lessons = json.loads(Path('scripts/curriculum.json').read_text())
solutions = json.loads(Path('scripts/reference-solutions.json').read_text())
for lesson in lessons[:9]:
    assert grade(solutions[lesson['slug']], lesson['challenge']['tests'][0]['expected'])['tests'][0]['passed']
print('Actual worker harness: nine beginner solutions, wrong/empty/crashing output and legacy function grading pass.')
