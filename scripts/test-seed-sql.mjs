import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
const root = new URL('../',import.meta.url);
const read = path => readFile(new URL(path,root),'utf8');
const db=await PGlite.create();
const temp=await mkdtemp(join(tmpdir(),'syntaxlab-sql-'));
function generate(input,output) {
  return new Promise((resolve,reject) => {
    const proc=spawn(process.execPath,['--experimental-strip-types',new URL('scripts/seed-lessons.ts',root).pathname,'--input',input,'--output',output],{stdio:['ignore','pipe','pipe']});
    let error='';proc.stderr.on('data',chunk => {error+=chunk;});proc.stdout.resume();
    proc.on('error',reject);proc.on('close',code => code===0 ? resolve() : reject(new Error(error)));
  });
}
try {
  // Minimal real Postgres schema reproducing lesson IDs, unique slugs and FK behavior.
  await db.exec(`
    create table public.tracks(id text primary key,name text,language text,status text,blurb text,sort integer);
    create table public.lessons(
      id uuid primary key default gen_random_uuid(),track_id text references public.tracks(id),
      slug text unique not null,title text,summary text,doc_markdown text,video_url text,
      video_start_sec integer,video_end_sec integer,challenge jsonb,xp_reward integer,sort integer,published boolean);
    create table public.lesson_quizzes(lesson_id uuid primary key references public.lessons(id) on delete cascade,questions jsonb);
    create table public.lesson_progress(user_id uuid,lesson_id uuid references public.lessons(id) on delete cascade,code text,solved boolean,primary key(user_id,lesson_id));
  `);
  await db.exec(await read('supabase/migrations/0009_complete_curriculum.sql'));
  const original=(await db.query('select id,slug from public.lessons order by slug')).rows;
  const user='11111111-1111-4111-8111-111111111111';
  await db.query('insert into public.lesson_progress values ($1,$2,$3,true)',[user,original[0].id,'my saved code']);
  // Execute the generated file with actual PostgreSQL parsing and JSON decoding.
  await db.exec(await read('supabase/migrations/0010_python_through_oop.sql'));
  const migration=await read('supabase/migrations/0019_learning_experience.sql');
  await db.exec(migration);
  const expected=JSON.parse(await read('scripts/curriculum.json'));
  async function verify(content) {
    const {rows}=await db.query(`select l.*,q.questions from public.lessons l join public.lesson_quizzes q on q.lesson_id=l.id order by l.sort`);
    assert.equal(rows.length,18);
    for (let i=0;i<rows.length;i++) {
      const row=rows[i],lesson=content[i];
      for (const key of ['slug','title','summary','doc_markdown','video_url','video_start_sec','video_end_sec','video_segments','challenge']) assert.deepEqual(row[key],lesson[key],`${lesson.slug}: ${key}`);
      assert.deepEqual(row.questions,lesson.quizzes);
      assert.equal(row.sort,i+1);
    }
    assert.deepEqual((await db.query('select code,solved from public.lesson_progress where user_id=$1',[user])).rows,[{code:'my saved code',solved:true}]);
    for (const prior of original) assert.equal(rows.find(row=>row.slug===prior.slug).id,prior.id);
    return rows.map(({id,slug})=>({id,slug}));
  }
  const ids=await verify(expected);
  await db.exec(migration);
  assert.deepEqual(await verify(expected),ids,'rerun must preserve every lesson ID');
  // Exercise apostrophes, backslashes, apparent SQL and both dollar-quote markers.
  const fixture=structuredClone(expected);
  fixture[0].doc_markdown += '\n\nLiteral quoting test: a student\'s \\path; select * from a; $syntaxlab_data$ $syntaxlab_seed$';
  const input=join(temp,'lessons.json'),output=join(temp,'seed.sql');
  await writeFile(input,JSON.stringify(fixture));
  await generate(input,output);
  await db.exec(await readFile(output,'utf8'));
  assert.deepEqual(await verify(fixture),ids);
  console.log('PostgreSQL execution passed: 0009→0010→0019, all 18 lessons/quizzes match, IDs/progress preserved, repeat execution, and adversarial quoting.');
} finally { await db.close(); await rm(temp,{recursive:true,force:true}); }
