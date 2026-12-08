-- SyntaxLab seed: Python track + 3 full lessons.
-- Video slices are placeholders on purpose: `ix9cRaBkVe0` timestamps are
-- approximate and should be re-cut to the real video chapters.

insert into public.tracks (id, name, language, status, blurb, sort) values
  ('python', 'Python', 'python', 'active', 'The language of data, scripting and first interviews.', 1),
  ('javascript', 'JavaScript', 'javascript', 'coming_soon', 'The language of the browser. Next stop.', 2)
on conflict (id) do update
  set name = excluded.name, blurb = excluded.blurb, status = excluded.status, sort = excluded.sort;

-- Wipe lesson content for a repeatable seed (safe: dev seed only).
delete from public.lessons where slug in ('variables-and-print', 'conditionals', 'lists-and-loops');

insert into public.lessons
  (track_id, slug, title, summary, doc_markdown, video_url, video_start_sec, video_end_sec, challenge, xp_reward, sort)
values
(
  'python',
  'variables-and-print',
  'Variables & Output',
  'Store a value in a name, then print it. The smallest useful Python program.',
  $doc$# Variables & Output

A **variable** is a name attached to a value. Python creates it the moment you assign it.

```python-run
name = "Ada"
age = 20
print(name, age)
```

There is no declaration keyword. `name = "Ada"` creates the variable, and later lines can read it.

## Types you will meet first

| Type | Example | Notes |
| --- | --- | --- |
| `str` | `"Ada"` | Text. Quotes required. |
| `int` | `20` | Whole number. |
| `float` | `3.14` | Decimal number. |
| `bool` | `True` | `True` or `False`. Capital letters. |

## Printing

`print()` writes to standard output and separates arguments with a space.

```python-run
print("score:", 10 + 5)
```

You can join text with `+`. Both sides must be text.

```python-run
name = "Ada"
print("Hello, " + name + "!")
```

`f-string` is shorter and safer. Put `f` before the quote and wrap expressions in braces.

```python-run
name = "Ada"
score = 42
print(f"{name} scored {score} points")
```

## Common mistake

`print("Total: " + 5)` raises `TypeError`, because text and number cannot be joined.
Use `str(5)` or an f-string.

```python-run
print(f"Total: {5}")
```
$doc$,
  'https://www.youtube.com/watch?v=ix9cRaBkVe0',
  0,
  420,
  $challenge${
    "prompt": "Write a function `greet(name)` that returns `Hello, <name>!` exactly.",
    "function_name": "greet",
    "starter_code": "def greet(name):\n    # return the greeting string\n    return \"\"\n",
    "examples": [
      { "args": ["Ada"], "expected": "Hello, Ada!" }
    ],
    "tests": [
      { "args": ["Ada"], "expected": "Hello, Ada!" },
      { "args": ["Bashir"], "expected": "Hello, Bashir!" },
      { "args": [""], "expected": "Hello, !" }
    ]
  }$challenge$::jsonb,
  50,
  1
),
(
  'python',
  'conditionals',
  'Conditionals & Logic',
  'Branch on a condition with if, elif and else. Comparisons return booleans.',
  $doc$# Conditionals & Logic

An `if` statement runs a block only when its condition is `True`.

```python-run
score = 72
if score >= 50:
    print("pass")
else:
    print("fail")
```

Indentation defines the block. Four spaces is the convention. A missing indent is a `SyntaxError`.

## Comparisons

| Operator | Meaning |
| --- | --- |
| `==` | equal |
| `!=` | not equal |
| `<`, `<=`, `>`, `>=` | ordering |

Use `==` to compare. A single `=` assigns.

```python-run
print(3 == 3)
print(3 != 3)
```

## elif

`elif` checks another condition only when the earlier ones were false.

```python-run
temperature = 12
if temperature > 25:
    label = "hot"
elif temperature > 15:
    label = "warm"
else:
    label = "cold"
print(label)
```

## Combining conditions

`and` requires both sides true. `or` requires at least one. `not` flips the value.

```python-run
age = 20
has_id = True
print(age >= 18 and has_id)
```
$doc$,
  'https://www.youtube.com/watch?v=ix9cRaBkVe0',
  420,
  840,
  $challenge${
    "prompt": "Write `sign_label(n)` returning `\"positive\"`, `\"negative\"` or `\"zero\"` for the number `n`.",
    "function_name": "sign_label",
    "starter_code": "def sign_label(n):\n    # return one of: positive, negative, zero\n    return \"\"\n",
    "examples": [
      { "args": [5], "expected": "positive" },
      { "args": [-2], "expected": "negative" },
      { "args": [0], "expected": "zero" }
    ],
    "tests": [
      { "args": [5], "expected": "positive" },
      { "args": [-2], "expected": "negative" },
      { "args": [0], "expected": "zero" },
      { "args": [999], "expected": "positive" }
    ]
  }$challenge$::jsonb,
  50,
  2
),
(
  'python',
  'lists-and-loops',
  'Lists & Loops',
  'Collect values in a list and walk them with for. The base of almost every program.',
  $doc$# Lists & Loops

A **list** holds an ordered sequence. Square brackets, commas between items.

```python-run
scores = [90, 72, 48]
print(scores[0])
print(len(scores))
```

Indexes start at `0`. Negative indexes count from the end: `scores[-1]` is the last item.

## Looping

`for` visits each item in order.

```python-run
scores = [90, 72, 48]
total = 0
for score in scores:
    total = total + score
print(total)
```

## Building a new list

Start empty, append inside the loop.

```python-run
doubled = []
for n in [1, 2, 3]:
    doubled.append(n * 2)
print(doubled)
```

A **list comprehension** does the same in one line.

```python-run
doubled = [n * 2 for n in [1, 2, 3]]
print(doubled)
```

## Filtering inside a loop

```python-run
total = 0
for n in [1, 2, 3, 4, 5, 6]:
    if n % 2 == 0:
        total += n
print(total)
```

`%` is the remainder. `n % 2 == 0` means "n is even".
$doc$,
  'https://www.youtube.com/watch?v=ix9cRaBkVe0',
  840,
  1260,
  $challenge${
    "prompt": "Write `sum_evens(numbers)` that returns the sum of all even numbers in the list. Return 0 for an empty list.",
    "function_name": "sum_evens",
    "starter_code": "def sum_evens(numbers):\n    total = 0\n    # add the even numbers\n    return total\n",
    "examples": [
      { "args": [[1, 2, 3, 4]], "expected": 6 },
      { "args": [[]], "expected": 0 }
    ],
    "tests": [
      { "args": [[1, 2, 3, 4]], "expected": 6 },
      { "args": [[]], "expected": 0 },
      { "args": [[2, 4, 6, 8]], "expected": 20 },
      { "args": [[1, 3, 5]], "expected": 0 },
      { "args": [[-2, 7, 10]], "expected": 8 }
    ]
  }$challenge$::jsonb,
  50,
  3
);

-- Quizzes: `answer` is the 0-based index of the correct option.
insert into public.lesson_quizzes (lesson_id, questions)
select l.id, q.questions::jsonb
from public.lessons l
join (values
  ('variables-and-print', $q$[
    {"question":"Which line creates a variable named score with value 10?","options":["var score = 10","score = 10","let score: 10","score := 10"],"answer":1},
    {"question":"What does print(\"a\", \"b\") output?","options":["ab","a b","a,b","an error"],"answer":1},
    {"question":"Which value is a string?","options":["42","True","\"42\"","4.2"],"answer":2},
    {"question":"What is the type of True?","options":["str","int","bool","float"],"answer":2},
    {"question":"Which f-string is valid?","options":["f\"Hi {name}\"","f\"Hi (name)\"","f\"Hi [name]\"","\"f Hi {name}\""],"answer":0}
  ]$q$),
  ('conditionals', $q$[
    {"question":"Which operator tests equality?","options":["=","==","!=","=>"],"answer":1},
    {"question":"What does if score >= 50 do?","options":["Runs the block when score is at least 50","Runs the block when score is above 50 only","Assigns 50 to score","Repeats the block 50 times"],"answer":0},
    {"question":"When does elif run?","options":["Always","When the previous conditions were false","Only after else","Only inside a loop"],"answer":1},
    {"question":"What is 3 != 3?","options":["True","False","3","an error"],"answer":1},
    {"question":"Which condition is true only when both sides are true?","options":["a or b","not a","a and b","a != b"],"answer":2}
  ]$q$),
  ('lists-and-loops', $q$[
    {"question":"What is the first index of a list?","options":["1","0","-1","depends on length"],"answer":1},
    {"question":"What does len([4, 5, 6]) return?","options":["6","3","2","an error"],"answer":1},
    {"question":"How do you add an item to the end of a list named xs?","options":["xs.add(1)","xs.push(1)","xs.append(1)","xs + 1"],"answer":2},
    {"question":"What does scores[-1] return?","options":["The first item","The last item","An error","Nothing"],"answer":1},
    {"question":"What does [n * 2 for n in [1, 2]] produce?","options":["[1, 2]","[2, 4]","[1, 4]","an error"],"answer":1}
  ]$q$)
) as q(slug, questions) on q.slug = l.slug
on conflict (lesson_id) do update set questions = excluded.questions;

-- First admin bootstrap (run manually after registering):
--   update public.profiles set role = 'admin' where username = 'your_username';
--
-- Roster example (or add through /admin after bootstrap):
--   insert into public.allowed_students (full_name, norm_name)
--   values ('Demo Student', 'demo student');
