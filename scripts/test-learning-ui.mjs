import assert from 'node:assert/strict';
import {readFile, access} from 'node:fs/promises';
import ts from 'typescript';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const root=new URL('../',import.meta.url);
const cache=new Map();
async function compile(file) {
 if(cache.has(file))return cache.get(file);
 const source=await readFile(new URL(file,root),'utf8');
 let js=ts.transpileModule(source,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022},fileName:file}).outputText;
 for(const match of [...js.matchAll(/from ["']([^"']+)["']/g)]) {
  const spec=match[1];let url;
  if(spec.startsWith('@/')) {
   const stem=`src/${spec.slice(2)}`;let path;
   for(const ext of ['.ts','.tsx']){try{await access(new URL(stem+ext,root));path=stem+ext;break;}catch{}}
   assert(path,`resolve ${spec}`);url=await compile(path);
  } else url=import.meta.resolve(spec);
  js=js.replace(match[0],`from ${JSON.stringify(url)}`);
 }
 const url=`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`;cache.set(file,url);return url;
}
const {MarkdownDoc}=await import(await compile('src/components/markdown-doc.tsx'));
const {FeedbackProvider}=await import(await compile('src/lib/feedback.tsx'));
const {QuizGate}=await import(await compile('src/components/quiz-gate.tsx'));
const {CodeLab}=await import(await compile('src/components/code-lab.tsx'));
const lessons=JSON.parse(await readFile(new URL('scripts/curriculum.json',root),'utf8'));
const lesson=lessons[0];const noop=()=>{};
const run=async()=>({ok:true,stdout:'',tests:[]});
const render=element=>renderToStaticMarkup(React.createElement(FeedbackProvider,null,element));
const notes=render(React.createElement(MarkdownDoc,{markdown:lesson.doc_markdown,run,status:'ready'}));
assert.match(notes,/Topics in this lesson/);
assert.match(notes,/aria-current="step"/);
assert.match(notes,/<textarea[^>]+aria-label="Editable Python example"/);
assert.match(notes,/Reset example/);
assert.match(notes,/Next: Your first instruction/);
assert.equal((notes.match(/<textarea /g)||[]).length,1,'one focused topic and editable example');
assert.ok(!notes.includes('print(&quot;Ready&quot;)'),'later topic code should not be mounted yet');
const unsectioned=render(React.createElement(MarkdownDoc,{markdown:'# Example\n\n```python\nprint(1)\n```',run,status:'ready'}));
assert.match(unsectioned,/<textarea /,'examples remain editable without section headings');
const quiz=render(React.createElement(QuizGate,{lessonId:'test',questions:lesson.quizzes.map(({question,options})=>({question,options})),bestScore:0,onPassed:noop}));
assert.equal((quiz.match(/<fieldset /g)||[]).length,5);
assert.equal((quiz.match(/<fieldset[^>]+hidden=""/g)||[]).length,4,'one question visible');
assert.match(quiz,/aria-label="Quiz questions"/);
assert.match(quiz,/aria-label="Python example"/,'question code retains layout/highlighting');
assert.match(quiz,/type="radio"/);
const lab=render(React.createElement(CodeLab,{lessonId:'test',challenge:lesson.challenge,xpReward:100,xpBonus:25,usedAiHint:false,code:lesson.challenge.starter_code,setCode:noop,initiallySolved:false,run,runPython:async()=>({stdout:'',stderr:''}),status:'ready',retry:noop,onSolved:noop,onRunError:noop}));
assert.match(lab,/Hello, world!\nI am ready to learn\.\n/,'expected output uses real newlines');
assert.ok(!lab.includes('Hello, world!\\n'),'expected output does not show JSON escapes');
assert.match(lab,/Run code/);
assert.match(lab,/Submit solution/);
console.log('Actual React rendering: focused topic navigation, editable examples, one visible quiz question, formatted code/radios and readable multiline lab output pass.');
