/** Offline curriculum generator. No database credentials or database writes. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { spawn } from 'node:child_process';

type Segment = { title: string; start_sec: number; end_sec: number };
type Test = { args: unknown[]; expected: unknown };
type Lesson = {
  slug: string; title: string; summary: string; doc_markdown: string;
  video_url: string; video_start_sec: number; video_end_sec: number; video_segments: Segment[];
  challenge: { prompt: string; function_name: string; starter_code: string; examples: Test[]; tests: Test[]; test_code: string };
  quizzes: { question: string; options: string[]; answer: number; explanation: string }[];
};
const root = resolve(import.meta.dirname, '..');
const canonical = JSON.parse(await readFile(resolve(root, 'scripts/curriculum.json'), 'utf8')) as Lesson[];
function check(ok: unknown, message: string): asserts ok { if (!ok) throw new Error(message); }
function text(value: unknown): value is string { return typeof value === 'string' && value.trim().length > 0; }
export function validate(value: unknown): asserts value is Lesson[] {
  check(Array.isArray(value) && value.length === canonical.length, `Expected exactly ${canonical.length} lessons`);
  value.forEach((item, index) => {
    const l = item as Lesson;
    const base = canonical[index];
    check(l && l.slug === base.slug, `Lesson ${index + 1}: incorrect topic/order/slug`);
    check([l.title,l.summary,l.doc_markdown].every(text) && l.doc_markdown.length >= 800, `${l.slug}: incomplete text`);
    check(l.video_url === base.video_url && l.video_start_sec === base.video_start_sec && l.video_end_sec === base.video_end_sec, `${l.slug}: incorrect video slice`);
    check(JSON.stringify(l.video_segments) === JSON.stringify(base.video_segments), `${l.slug}: use verified video segments unchanged`);
    const c = l.challenge;
    check(c && [c.prompt,c.starter_code].every(text) && typeof c.function_name === "string" && typeof c.test_code === "string", `${l.slug}: missing challenge`);
    if (index >= 9) {
    check(/^[a-z_][a-z0-9_]*$/.test(c.function_name) && c.starter_code.includes(`def ${c.function_name}(`), `${l.slug}: function signature required`);
    check(!/\binput\s*\(/.test(c.starter_code + c.test_code), `${l.slug}: input() is forbidden`);
    check(/^\s*assert\s+/m.test(c.test_code) && c.test_code.includes(`${c.function_name}(`), `${l.slug}: assert tests required`);
    } else {
      check(c.function_name === "" && c.test_code === "", `${l.slug}: beginner tasks must check output`);
      check(c.tests.every(t => t.args.length === 0 && typeof t.expected === "string"), `${l.slug}: output tests required`);
    }
    check(!/\binput\s*\(/.test(c.starter_code), `${l.slug}: input() is forbidden`);
    for (const tests of [c.examples,c.tests]) {
      check(Array.isArray(tests) && tests.length > 0, `${l.slug}: examples/tests required`);
      tests.forEach(t => check(t && Array.isArray(t.args) && Object.hasOwn(t, 'expected'), `${l.slug}: invalid test`));
    }
    check(Array.isArray(l.quizzes) && l.quizzes.length === 5, `${l.slug}: five quiz questions required`);
    l.quizzes.forEach(q => check(q && text(q.question) && text(q.explanation) && Array.isArray(q.options) && q.options.length >= 3 && q.options.every(text) && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length, `${l.slug}: invalid quiz question`));
  });
}
function dollarQuote(value: string, prefix: string) {
  let suffix = 0;
  let tag = `$${prefix}$`;
  while (value.includes(tag)) tag = `$${prefix}_${++suffix}$`;
  return `${tag}${value}${tag}`;
}
export function toSql(lessons: Lesson[]) {
  validate(lessons);
  // Data is parsed as JSON, never interpolated into SQL string expressions.
  const payload = dollarQuote(JSON.stringify(lessons, null, 2), 'syntaxlab_data');
  const block = `
declare
  lesson_data jsonb;
  lesson_order integer;
  saved_lesson_id uuid;
begin
  for lesson_data, lesson_order in
    select value, ordinality::integer
    from jsonb_array_elements(${payload}::jsonb) with ordinality
  loop
    insert into public.lessons
      (track_id,slug,title,summary,doc_markdown,video_url,video_start_sec,video_end_sec,video_segments,challenge,xp_reward,sort,published)
    values
      ('python', lesson_data->>'slug', lesson_data->>'title', lesson_data->>'summary',
       lesson_data->>'doc_markdown', lesson_data->>'video_url',
       (lesson_data->>'video_start_sec')::integer, (lesson_data->>'video_end_sec')::integer,
       lesson_data->'video_segments', lesson_data->'challenge',100,lesson_order,true)
    on conflict (slug) do update set
      title=excluded.title,summary=excluded.summary,doc_markdown=excluded.doc_markdown,
      video_url=excluded.video_url,video_start_sec=excluded.video_start_sec,
      video_end_sec=excluded.video_end_sec,video_segments=excluded.video_segments,
      challenge=excluded.challenge,xp_reward=excluded.xp_reward,sort=excluded.sort,published=excluded.published
    returning id into saved_lesson_id;

    insert into public.lesson_quizzes (lesson_id,questions)
      values (saved_lesson_id,lesson_data->'quizzes')
    on conflict (lesson_id) do update set questions=excluded.questions;
  end loop;
end;
`;
  return `-- Beginner Python through OOP; generated by scripts/seed-lessons.ts.
-- Run this ENTIRE file together in the Supabase SQL Editor (clear any text selection).
-- Chapter source: https://github.com/stealer14/bro_code_2024
-- Upserts preserve lesson IDs and student progress. Quiz answers stay private.
begin;
set local standard_conforming_strings = on;
alter table public.lessons add column if not exists video_segments jsonb not null default '[]'::jsonb;
insert into public.tracks (id,name,language,status,blurb,sort) values
  ('python','Python','python','active','Learn Python through 18 guided lessons from beginner Python through OOP.',1),
  ('javascript','JavaScript','javascript','coming_soon','The language of the browser. Next stop.',2)
on conflict (id) do nothing;

do ${dollarQuote(block,'syntaxlab_seed')};
commit;
`;
}

const args = process.argv.slice(2);
if (args.includes('--help')) {
  console.log('node --experimental-strip-types scripts/seed-lessons.ts [--offline | --input file.json] [--output file.sql]\nDefault: generate via Gemini. --offline uses reviewed curriculum. Does not connect to Supabase.');
} else {
  let data: unknown;
  const input = args.indexOf('--input');
  if (input >= 0) { check(args[input+1], '--input needs a filename'); data = JSON.parse(await readFile(resolve(args[input+1]), 'utf8')); }
  else if (args.includes('--offline')) data = canonical;
  else {
    const response = await fetch(process.env.GEMINI_WEB2API_URL ?? 'https://gemini-web2api-one.vercel.app/v1/chat/completions', {
      method: 'POST', signal: AbortSignal.timeout(120_000),
      headers: { 'Content-Type': 'application/json', ...(process.env.GEMINI_WEB2API_KEY ? { Authorization: `Bearer ${process.env.GEMINI_WEB2API_KEY}` } : {}) },
      body: JSON.stringify({ model: process.env.GEMINI_MODEL ?? 'gemini-2.5-flash', temperature: 0.2,
        messages: [{ role: 'system', content: 'Return only a JSON array of exactly 18 complete Python lessons from beginner through OOP using the provided schema and order. Keep slug, video_url, video_start_sec, video_end_sec and video_segments EXACTLY unchanged: these are verified chapter boundaries. Write original comprehensive notes in very simple English for someone who has never coded. Define every new coding term before using it. Include expected output and explain each small example. Write five quizzes with answer indexes and explanations per lesson, and plain-program output challenges for the first nine lessons (empty function_name and test_code, expected stdout strings), followed by function or class challenges with assert unit tests in test_code. Never use input(), filesystem or networking in challenge code. Only import json when needed. Class-based challenges must have a pure function wrapper matching function_name. Match the provided JSON structure exactly.' }, { role: 'user', content: JSON.stringify(canonical) }] }),
    });
    check(response.ok, `Generation failed: HTTP ${response.status}`);
    const body = await response.json();
    const content = body.choices?.[0]?.message?.content;
    check(text(content), 'No completion content returned');
    data = JSON.parse(content.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, ''));
  }
  validate(data);
  await new Promise<void>((resolveValidation, reject) => {
    const python = spawn('python3', [resolve(root, 'scripts/validate-python.py')], { stdio: ['pipe', 'pipe', 'pipe'] });
    let output = ''; let errors = '';
    const timer = setTimeout(() => { python.kill(); reject(new Error('Python validation timed out')); }, 30_000);
    python.stdout.on('data', chunk => { output += chunk; });
    python.stderr.on('data', chunk => { errors += chunk; });
    python.on('error', error => { clearTimeout(timer); reject(error); });
    python.on('close', code => { clearTimeout(timer); if (code === 0) { console.log(output.trim()); resolveValidation(); } else reject(new Error(`Python validation failed: ${errors}`)); });
    python.stdin.on('error', reject);
    python.stdin.end(JSON.stringify(data));
  });
  const outputIndex = args.indexOf('--output');
  check(outputIndex < 0 || args[outputIndex+1], '--output needs a filename');
  const output = resolve(outputIndex >= 0 ? args[outputIndex+1] : resolve(root, 'supabase/seed.sql'));
  await mkdir(resolve(output, '..'), { recursive: true });
  await writeFile(output, toSql(data));
  console.log(`Validated ${data.length} lessons; wrote ${output}. No database was modified.`);
}
