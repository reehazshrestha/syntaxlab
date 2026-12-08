import assert from 'node:assert/strict';
import { highlightPython } from '../src/lib/python-highlight.ts';
for (const source of ['print("<img src=x onerror=alert(1)>") # & comment', 'class Book:\n    """First line\n    second line"""\n    pass', '@property\ndef quantity(self):\n    return 42']) {
  const html=highlightPython(source);
  assert(!html.includes('<img'));
  const restored=html.replace(/<\/?span[^>]*>/g,'').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
  assert.equal(restored,source);
  assert.equal(html.split('\n').length,source.split('\n').length);
}
assert.match(highlightPython('class Counter:\n    @property\n    def value(self):\n        return 42'),/tok-keyword/);
assert.match(highlightPython('@property'),/tok-builtin/);
console.log('Python highlighting preserves code and multiline line counts, and escapes HTML safely.');
