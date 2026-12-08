import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
const db=await PGlite.create();
try {
 const user='fa0799df-189e-4f4d-8e99-3595f9e6cf98';
 const other='11111111-1111-4111-8111-111111111111';
 await db.exec(`create table profiles(id uuid primary key,username text,xp integer);
 create table lessons(id uuid primary key,track_id text,published boolean);
 create table lesson_progress(user_id uuid,lesson_id uuid,quiz_passed boolean default false,solved boolean default false,code text,quiz_score integer default 0,used_ai_hint boolean default false,completed_at timestamptz,updated_at timestamptz,primary key(user_id,lesson_id));
 insert into profiles values('${user}','reehaz',450),('${other}','other',100);
 insert into lessons select md5(n::text)::uuid,'python',true from generate_series(1,18) n;
 insert into lesson_progress(user_id,lesson_id,code,quiz_score,used_ai_hint) values('${user}',md5('1')::uuid,'saved code',2,true),('${other}',md5('1')::uuid,'other code',1,false);`);
 const sql=await readFile(new URL('../supabase/admin/preview-reehaz-completion.sql',import.meta.url),'utf8');
 await db.exec(sql);await db.exec(sql);
 assert.equal((await db.query(`select count(*)::int as n from lesson_progress where user_id='${user}' and quiz_passed and solved`)).rows[0].n,18);
 const saved=(await db.query(`select code,quiz_score,used_ai_hint from lesson_progress where user_id='${user}' and lesson_id=md5('1')::uuid`)).rows[0];
 assert.deepEqual(saved,{code:'saved code',quiz_score:2,used_ai_hint:true});
 assert.equal((await db.query(`select xp from profiles where id='${user}'`)).rows[0].xp,450);
 assert.equal((await db.query(`select solved from lesson_progress where user_id='${other}'`)).rows[0].solved,false);
 await db.exec(`update profiles set username='changed' where id='${user}'`);
 await assert.rejects(()=>db.exec(sql),/Expected @reehaz/);await db.exec('rollback');
 console.log('Completion preview: 18 gates, repeat execution, saved code/scores/hints and XP preservation, other-account isolation and identity guard pass.');
}finally{await db.close();}
