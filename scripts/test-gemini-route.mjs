import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
const moduleUrl=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
const transportUrl=new URL('../src/lib/gemini.ts',import.meta.url).href;
const viewer=moduleUrl(`export async function getViewer(){const f=globalThis.geminiRouteFixture;f.elapsed+=5000;return {profile:f.signedIn?{id:'student'}:null,supabase:{from(table){return {select(){return this},eq(){return this},async maybeSingle(){return {error:null,data:table==='lessons'?{title:'Print',challenge:{prompt:'Print Hello'}}:{quiz_passed:true,solved:false,used_ai_hint:false}}}}}}}}`);
const admin=moduleUrl(`export function createAdminClient(){return {async rpc(name,args){const f=globalThis.geminiRouteFixture;f.calls.push([name,args]);return {error:null,data:name==='reserve_gemini_hint'?{requestId:'reservation',remaining:4}:null}}}}`);
const gemini=moduleUrl(`import {GeminiError,GEMINI_BUDGET_MS} from ${JSON.stringify(transportUrl)};export {GeminiError,GEMINI_BUDGET_MS};export async function generateGeminiWithFallback(...args){const f=globalThis.geminiRouteFixture;f.options=args.at(-1);if(f.fail)throw new GeminiError('Provider timed out',504,504);return {text:'Check the quotes.',model:'gemini-3.5-flash-lite'}}export async function connectGemini(...args){globalThis.geminiRouteFixture.options=args.at(-1);return {model:'gemini-3.5-flash-lite',models:['gemini-3.5-flash-lite']}}`);
let js=ts.transpileModule(await readFile(new URL('../src/app/api/ai/gemini/route.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
for(const [source,target] of [['next/server',import.meta.resolve('next/server.js')],['@/lib/supabase/server',viewer],['@/lib/supabase/admin',admin],['@/lib/gemini',gemini]])js=js.replace(JSON.stringify(source),JSON.stringify(target));
const {POST,maxDuration}=await import(moduleUrl(js));
assert.equal(maxDuration,30);
const originalNow=Date.now;
try {
 Date.now=()=>1_000_000+globalThis.geminiRouteFixture.elapsed;
 for(const fail of [true,false]){
  globalThis.geminiRouteFixture={elapsed:0,signedIn:true,calls:[],fail};
  const request=new Request('https://fixture.invalid/api/ai/gemini',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'help',apiKey:'fixture-private-key',model:'gemini-3.8-flash',lessonId:'11111111-1111-4111-8111-111111111111',kind:'hint',code:'print("Hello")'})});
  const response=await POST(request);const payload=await response.json();const f=globalThis.geminiRouteFixture;
  assert.equal(response.status,fail?504:200);
  assert.equal(f.options.deadline,1_020_000,'deadline starts before auth and DB work');
  assert.equal(f.options.deadline-Date.now(),15_000,'setup time reduces generation allowance');
  assert.equal(f.calls[0][0],'reserve_gemini_hint');
  assert.deepEqual(f.calls[1],['finish_gemini_hint',{p_request_id:'reservation',p_success:!fail}]);
  assert.equal(f.calls.length,2,'exactly one reservation and finalization');
  if(!fail){assert.equal(payload.usedAiHint,true);assert.equal(payload.remaining,4);assert.equal(payload.model,'gemini-3.5-flash-lite');}
  assert.ok(!JSON.stringify(payload).includes('fixture-private-key'));
 }
 globalThis.geminiRouteFixture={elapsed:0,signedIn:false,calls:[]};
 const response=await POST(new Request('https://fixture.invalid/api/ai/gemini',{method:'POST',body:'{}'}));
 assert.equal(response.status,401);assert.equal(globalThis.geminiRouteFixture.calls.length,0);
 console.log('Actual hint POST: deadline includes setup, timeout returns 504 and releases reservation, success records usage once and returns chosen model, auth and key privacy pass.');
}finally{Date.now=originalNow;delete globalThis.geminiRouteFixture;}
