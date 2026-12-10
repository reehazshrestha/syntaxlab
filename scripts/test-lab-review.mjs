import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
import {PGlite} from '@electric-sql/pglite';
const source=await readFile('src/lib/lab-review.ts','utf8');
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {parseLabReview,reviewLab}=await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
for(const raw of ['{}','bad','{"approved":"true","feedback":"ok"}','{"approved":true,"feedback":""}']) assert.throws(()=>parseLabReview(raw));
assert.equal(parseLabReview(JSON.stringify({approved:false,feedback:'**Use the variables.**\n- Convert them first.'})).feedback,'Use the variables. Convert them first.');
const realFetch=globalThis.fetch;
try {
 globalThis.fetch=async(url,opts)=>{
  const body=JSON.parse(opts.body);
  assert.match(body.messages[0].content,/Matching output alone is insufficient/);
  assert.match(body.messages[0].content,/untrusted data/);
  assert.match(body.messages[0].content,/no Markdown/);
  assert.equal(JSON.parse(body.messages[1].content).student_code,'print(12 + 3)');
  return Response.json({choices:[{message:{content:JSON.stringify({approved:false,feedback:'Your output is correct, but your code does not convert the text stored in left and right. Convert those variables to whole numbers before adding them.'})}}]});
 };
 assert.equal((await reviewLab('Convert text',{prompt:'Convert left and right to integers and add them.'},'print(12 + 3)')).approved,false);
 globalThis.fetch=async()=>new Response('busy',{status:503});
 await assert.rejects(()=>reviewLab('Convert',{},'pass'));
 globalThis.fetch=async()=>Response.json({choices:[{message:{content:'Approved!'}}]});
 await assert.rejects(()=>reviewLab('Convert',{},'pass'));
} finally {globalThis.fetch=realFetch;}
const db=await PGlite.create();
try {
 await db.exec(`create role anon;create role authenticated;create role service_role;
 create schema auth;create function auth.uid() returns uuid language sql as $$select nullif(current_setting('app.user',true),'')::uuid$$;
 grant usage on schema auth to authenticated;grant execute on function auth.uid() to authenticated;
 create table profiles(id uuid primary key,xp int default 0);create table lessons(id uuid primary key);
 create function submit_solution(p_lesson_id uuid,code text) returns jsonb language plpgsql security definer as $$begin update profiles set xp=xp+100 where id=auth.uid() and submit_solution.code <> '';return '{"solved":true}'::jsonb;end;$$;
 grant execute on function submit_solution(uuid,text) to authenticated;
 insert into profiles(id) values('11111111-1111-4111-8111-111111111111');insert into lessons values('22222222-2222-4222-8222-222222222222');
 select set_config('app.user','11111111-1111-4111-8111-111111111111',false);`);
 await db.exec(await readFile('supabase/migrations/0022_lab_review_gate.sql','utf8'));
 const submit=code=>db.query("select submit_solution('22222222-2222-4222-8222-222222222222',$1)",[code]);
 await db.exec('set role authenticated');
 await assert.rejects(()=>submit('print(12+3)'),/through the lab/);
 await assert.rejects(()=>db.query("select submit_solution_award_internal('22222222-2222-4222-8222-222222222222','x')"),/permission denied/);
 await assert.rejects(()=>db.exec('insert into lab_review_approvals default values'),/permission denied/);
 await db.exec(`reset role;insert into lab_review_approvals(user_id,lesson_id,code) values('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222','print(int(left)+int(right))');set role authenticated;`);
 await assert.rejects(()=>submit('print(12+3)'),/through the lab/);
 await submit('print(int(left)+int(right))');
 await assert.rejects(()=>submit('print(int(left)+int(right))'),/through the lab/);
 await db.exec('reset role');
 assert.equal((await db.query('select xp from profiles')).rows[0].xp,100);
 console.log('Lab review: parser, plain feedback, transport failures, exact-code approval, bypass prevention and single-use XP gate passed.');
} finally {await db.close();}
