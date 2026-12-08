import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import { NextRequest } from 'next/server.js';
const mock=`export function createServerClient(url,key,options){return {auth:{getUser:async()=>{if(globalThis.authFixture.refresh)options.cookies.setAll([{name:'sb-session',value:'refreshed',options:{path:'/',httpOnly:true,sameSite:'lax'}}]);return {data:{user:globalThis.authFixture.user},error:globalThis.authFixture.error};}}};}`;
const mockUrl='data:text/javascript;base64,'+Buffer.from(mock).toString('base64');
let js=ts.transpileModule(await readFile(new URL('../src/middleware.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
js=js.replace('"@supabase/ssr"',JSON.stringify(mockUrl)).replace('"next/server"',JSON.stringify(import.meta.resolve('next/server.js'))).replace('"@/lib/supabase/url"',JSON.stringify('data:text/javascript,export function supabaseUrl(){return "https://fixture.supabase.co"}'));
const {middleware}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const prior=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY='fixture';
try{
 for(const pathname of ['/login','/register']){
  globalThis.authFixture={user:{id:'signed-in'},error:null,refresh:true};
  const result=await middleware(new NextRequest('https://syntaxlab-code.vercel.app'+pathname+'?next=https://untrusted.invalid'));
  assert.equal(result.status,307);
  assert.equal(result.headers.get('location'),'https://syntaxlab-code.vercel.app/');
  assert.equal(result.cookies.get('sb-session')?.value,'refreshed');
  assert.equal(result.cookies.get('sb-session')?.httpOnly,true);
  globalThis.authFixture={user:null,error:null};
  const guest=await middleware(new NextRequest('https://syntaxlab-code.vercel.app'+pathname));
  assert.equal(guest.headers.get('location'),null);assert.equal(guest.status,200);
  globalThis.authFixture={user:null,error:{status:401}};
  assert.equal((await middleware(new NextRequest('https://syntaxlab-code.vercel.app'+pathname))).status,200,'expired session still allows sign-in');
 }
 globalThis.authFixture={user:null,error:null};
 const locked=await middleware(new NextRequest('https://syntaxlab-code.vercel.app/project'));
 assert.equal(new URL(locked.headers.get('location')).pathname,'/login');
 globalThis.authFixture={user:{id:'signed-in'},error:null};
 assert.equal((await middleware(new NextRequest('https://syntaxlab-code.vercel.app/'))).status,200,'dashboard does not redirect in a loop');
 globalThis.authFixture={user:null,error:{status:503}};
 assert.equal((await middleware(new NextRequest('https://syntaxlab-code.vercel.app/login'))).status,503,'auth outage uses recovery');
 console.log('Auth routes: signed-in redirects, safe dashboard destination, refresh-cookie preservation, guest/expired-session access, protected routes, no redirect loop and auth-outage recovery pass.');
}finally{if(prior===undefined)delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;else process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY=prior;delete globalThis.authFixture;}
