import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
const root = new URL('../',import.meta.url);
const compiled=new Map();
async function compile(file) {
  if(compiled.has(file)) return compiled.get(file);
  const source=await readFile(new URL(file,root),'utf8');
  let js=ts.transpileModule(source,{compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022},fileName:file}).outputText;
  for(const match of [...js.matchAll(/from ["']([^"']+)["']/g)]) {
    const name=match[1];
    const url=name.startsWith('@/') ? await compile(`src/${name.slice(2)}${name.includes('components/')?'.tsx':'.ts'}`) : import.meta.resolve(name);
    js=js.replace(match[0],`from ${JSON.stringify(url)}`);
  }
  const url=`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`;
  compiled.set(file,url);return url;
}
const {TutorMarkdown}=await import(await compile('src/components/tutor-markdown.tsx'));
const text='**Try this:**\n\n```python\ndef greet(name):\n    # Keep this indentation\n    print("<script>", name)\n\n    return 42\n```';
const html=renderToStaticMarkup(React.createElement(TutorMarkdown,{text}));
assert.match(html,/<strong>Try this:<\/strong>/);
assert.match(html,/aria-label="Copy code"/);
assert.match(html,/<pre class="tutor-line-numbers" aria-hidden="true">1\n2\n3\n4\n5<\/pre>/);
assert.match(html,/<pre class="tutor-code-source"/);
assert.match(html,/<svg/);
assert.match(html,/<span class="tok-keyword">def<\/span>/);
assert.match(html,/\n    <span class="tok-comment"># Keep this indentation<\/span>/);
assert.match(html,/\n\n    <span class="tok-keyword">return<\/span>/);
assert.match(html,/&lt;script&gt;/);
assert.ok(!html.includes('<script>'));
assert.match(html,/tabindex="0" aria-label="Python code"/);
const other=renderToStaticMarkup(React.createElement(TutorMarkdown,{text:'Use `total`.\n\n```text\n    exact text <img src=x>\n```'}));
assert.match(other,/<code>total<\/code>/);
assert.match(other,/    exact text &lt;img src=x&gt;/);
assert.ok(!other.includes('tok-keyword'));
console.log('Tutor code rendering passed: Python syntax tokens, exact indentation/blank lines, copy icon and accessible labels, escaped HTML, inline code and plain-text fallback.');
