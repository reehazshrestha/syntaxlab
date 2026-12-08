"""Statically validate generated Python without executing model-written code."""
import ast
import json
import re
import sys

lessons = json.load(sys.stdin)
for lesson in lessons:
    c = lesson['challenge']
    name = c['function_name']
    tree = ast.parse(c['starter_code'])
    if not name:
        assert not any(isinstance(n, (ast.FunctionDef, ast.ClassDef)) for n in ast.walk(tree)), 'Beginner starter must not introduce custom functions/classes'
        assert c['test_code'] == ''
        assert all(t['args'] == [] and isinstance(t['expected'], str) for t in c['tests'])
        assert all(t in c['tests'] for t in c['examples'])
        tests = ast.parse('')
    else:
        assert all(isinstance(n, (ast.FunctionDef, ast.ClassDef, ast.Import)) for n in tree.body), f'{name}: starter may only define functions/classes or import json'
        functions = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == name]
        assert len(functions) == 1, f'{name}: wrapper function required'
        assert functions[0].name == name and not functions[0].decorator_list, f'{name}: invalid function'
        tests = ast.parse(c['test_code'])
        assert tests.body and all(isinstance(n, ast.Assert) for n in tests.body), f'{name}: test_code must contain only asserts'
        checked = []
        for node in tests.body:
            expr = node.test
            assert isinstance(expr, ast.Compare) and len(expr.ops) == 1 and isinstance(expr.ops[0], ast.Eq), f'{name}: tests must compare a function call to an expected value'
            call = expr.left
            assert isinstance(call, ast.Call) and isinstance(call.func, ast.Name) and call.func.id == name and not call.keywords, f'{name}: test must call the challenge function'
            checked.append({'args': [ast.literal_eval(a) for a in call.args], 'expected': ast.literal_eval(expr.comparators[0])})
        assert checked == c['tests'], f'{name}: assert tests must match structured tests'
        assert all(t in checked for t in c['examples']), f'{name}: examples must be covered by tests'
    # Static contract checks only. Generated Python is never executed by this CLI.
    for node in ast.walk(tree):
        assert not isinstance(node, (ast.ImportFrom, ast.Global, ast.Nonlocal, ast.With, ast.AsyncFunctionDef)), f'{name}: unsupported side effects'
        if isinstance(node, ast.Import):
            assert all(n.name == 'json' and n.asname is None for n in node.names), f'{name}: only json import supported'
        if isinstance(node, ast.Attribute):
            assert not node.attr.startswith('__') or node.attr == '__init__', f'{name}: unsupported introspection'
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
            assert node.func.id not in {'input', 'open', 'eval', 'exec', 'compile', '__import__', 'getattr', 'setattr', 'globals', 'locals'}, f'{name}: side-effecting call forbidden'
    compile(tree, name, 'exec')
    compile(tests, name + '-tests', 'exec')
    for snippet in re.findall(r'```python(?:-run)?\s*\n(.*?)```', lesson['doc_markdown'], re.S):
        compile(snippet, name + '-snippet', 'exec')
print('Python syntax, pure starter functions, examples and assert contracts validated for all lessons.')
