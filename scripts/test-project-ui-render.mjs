import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
const root=fileURLToPath(new URL('../',import.meta.url));
const compiled=new Map();
const routerMock='data:text/javascript;base64,'+Buffer.from('export function useRouter(){return {push(){},refresh(){}}} export function usePathname(){return "/"}').toString('base64');
async function compile(file){
 if(compiled.has(file))return compiled.get(file);
 let js=ts.transpileModule(await readFile(file,'utf8'),{fileName:file,compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 for(const match of [...js.matchAll(/from ["']([^"']+)["']/g)]){
  const name=match[1];let url;
  if(name==='next/navigation')url=routerMock;
  else if(name.startsWith('@/')||name.startsWith('.')){
   const base=name.startsWith('@/')?path.join(root,'src',name.slice(2)):path.resolve(path.dirname(file),name);
   let found;for(const extension of ['','.tsx','.ts']){try{await access(base+extension);found=base+extension;break;}catch{}}
   if(!found)throw new Error('Cannot resolve '+name);
   url=await compile(found);
  }else url=import.meta.resolve(name);
  js=js.replace(match[0],`from ${JSON.stringify(url)}`);
 }
 const url='data:text/javascript;base64,'+Buffer.from(js).toString('base64');compiled.set(file,url);return url;
}
const {CapstoneWorkspace}=await import(await compile(path.join(root,'src/components/capstone-workspace.tsx')));
const projects=JSON.parse(await readFile(path.join(root,'src/lib/capstones.json'),'utf8'));
const snapshot={id:'one',user_id:'user',project_slug:'library-manager',code:'print("<script>")',status:'approved',submitted_at:'2026-12-08T10:00:00Z',review_source:'gemini',feedback:'**Project approved**\n\nClear work.\n\n1. Keep a copy.'};
for(const status of ['submitted','approved','rejected']){
 const html=renderToStaticMarkup(React.createElement(CapstoneWorkspace,{project:projects['library-manager'],initialAssignment:{...snapshot,status},initialSubmissions:[snapshot]}));
 assert.ok(html.indexOf('data-tour="project-brief"')<html.indexOf('data-tour="project-editor"'),'brief precedes editor');
 assert.match(html,/Resubmit project/);assert.match(html,/<strong>Project approved<\/strong>/);assert.match(html,/<ol>/);
 assert.match(html,/View code for this submission/);assert.ok(!html.includes('<script>'));
 assert.ok(!/<fieldset disabled/.test(html),'submitted/approved/rejected projects remain editable');
 assert.ok(!/<textarea[^>]*disabled/.test(html));
}
const pending=renderToStaticMarkup(React.createElement(CapstoneWorkspace,{project:projects['library-manager'],initialAssignment:{...snapshot,status:'pending',latest_submission_id:snapshot.id},initialSubmissions:[{...snapshot,status:'pending',review_deadline:'2026-12-08T10:10:00Z'}]}));
assert.match(pending,/<fieldset disabled/,'pending projects lock editor and submission controls');
assert.match(pending,/Pending review/);assert.match(pending,/up to 10 minutes/);
const {AdminProjectEntries}=await import(await compile(path.join(root,'src/components/admin-project-entries.tsx')));
const admin=renderToStaticMarkup(React.createElement(AdminProjectEntries,{entries:[{...snapshot,username:'learner',project_title:'Campus Library Manager',latest:true}]}));
for(const text of ['Approve','Request changes','Remove entry','View submitted code'])assert.ok(admin.includes(text));
assert.ok(!admin.includes('<script>'));
const {BuddySpotlight}=await import(await compile(path.join(root,'src/components/buddy-spotlight.tsx')));
const tour=renderToStaticMarkup(React.createElement(BuddySpotlight,{index:0,firstLessonSlug:'first',busy:false,loading:false,error:'',onNext(){},onRetry(){}}));
assert.match(tour,/<dialog/);assert.match(tour,/Byte points to this section/);assert.ok(!tour.includes('card.preview'));
console.log('UI rendering: assignment above editor, editable reviewed projects, resubmit controls, safe formatted feedback/code, admin controls and accessible buddy dialog pass.');
