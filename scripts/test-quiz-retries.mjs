import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
const db=await PGlite.create();
try {
 await db.exec(`create schema auth;
 create function auth.uid() returns uuid language sql as $$select '11111111-1111-4111-8111-111111111111'::uuid$$;
 create table lesson_quizzes(lesson_id uuid primary key,questions jsonb);
 create table lesson_progress(user_id uuid,lesson_id uuid,quiz_score integer,quiz_passed boolean,primary key(user_id,lesson_id));
 create function record_activity(uuid) returns void language sql as $$select$$;`);
 await db.exec(await readFile(new URL('../supabase/migrations/0020_quiz_retry_privacy.sql',import.meta.url),'utf8'));
 await db.exec(await readFile(new URL('../supabase/migrations/0021_quiz_wrong_selection_feedback.sql',import.meta.url),'utf8'));
 const id='22222222-2222-4222-8222-222222222222';
 await db.query('insert into lesson_quizzes values ($1,$2)',[id,JSON.stringify(Array.from({length:5},()=>({answer:0,explanation:'Secret answer',options:['yes','no']})))]);
 for (const score of [0,3,4,5,2]) {
  const answers=Array.from({length:5},(_,i)=>i<score?0:1);
  const {rows}=await db.query('select submit_quiz($1,$2) as result',[id,answers]);
  const result=rows[0].result;
  assert.equal(result.score,score);
  assert.equal(result.passed,score>=4);
  assert.equal(result.results.length,5,'every submitted selection receives correctness feedback');
  if(score>=4) {
   assert.equal(result.results[0].answer,0);
   assert.equal(result.results[0].explanation,'Secret answer');
  } else {
   assert.deepEqual(result.results[0],{selected:answers[0],correct:score>0});
   assert.equal('answer' in result.results[0],false,'failed attempts hide the answer index');
   assert.equal('explanation' in result.results[0],false,'failed attempts hide explanations');
  }
 }
 console.log('Quiz RPC: failed attempts reveal only selected-answer correctness; answer indexes and explanations appear only after passing.');
} finally {await db.close();}
