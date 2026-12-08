import assert from 'node:assert/strict';
import ts from 'typescript';
import { readFile } from 'node:fs/promises';
const source = await readFile(new URL('../src/lib/youtube.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { clipElapsed, clipSeekMax, clipTime } = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
for (const current of [NaN, Infinity, -Infinity, undefined, null, 'oops']) {
 assert.equal(clipElapsed(current, 10, 30), 0);
 assert.equal(clipTime(current), '0:00');
}
assert.equal(clipElapsed(15,10,30),5);
assert.equal(clipElapsed(4,10,30),0);
assert.equal(clipElapsed(100,10,30),20);
assert.equal(clipElapsed(NaN,10,30),0);
assert.equal(clipElapsed(16,10,30),6,'valid time recovers after invalid reading');
for(const duration of [0,0.5,1,NaN,Infinity,-1]) assert.equal(clipSeekMax(duration),0);
assert.equal(clipSeekMax(20),19);
assert.equal(clipTime(75.9),'1:15');
console.log('Video time: nonfinite/malformed provider readings, clamping, recovery, short clip seeking and formatting pass.');
