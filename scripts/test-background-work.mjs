import assert from 'node:assert/strict';
import { canWarmInBackground, scheduleBackgroundWork, warmRoute } from '../src/lib/background-work.ts';
const timers=new Map(),idle=new Map(),listeners=new Map(); let id=0;
const device={onLine:true,hardwareConcurrency:8,deviceMemory:8,connection:{saveData:false,effectiveType:'4g'}};
Object.defineProperty(globalThis,'navigator',{value:device,configurable:true});
globalThis.document={visibilityState:'visible',readyState:'complete',documentElement:{dataset:{}}};
globalThis.window={requestIdleCallback:fn=>{idle.set(++id,fn);return id;},cancelIdleCallback:key=>idle.delete(key),addEventListener:(key,fn)=>listeners.set(key,fn),removeEventListener:(key,fn)=>{if(listeners.get(key)===fn)listeners.delete(key);}};
globalThis.setTimeout=fn=>{timers.set(++id,fn);return id;};
globalThis.clearTimeout=key=>timers.delete(key);
const flush=map=>{const jobs=[...map.values()];map.clear();jobs.forEach(job=>job());};
assert.equal(canWarmInBackground(),true);
for (const key of ['saveData','effectiveType']) {
 const before=device.connection[key];device.connection[key]=key==='saveData'?true:'3g';assert.equal(canWarmInBackground(),false);device.connection[key]=before;
}
for(const key of ['hardwareConcurrency','deviceMemory']) {device[key]=4;assert.equal(canWarmInBackground(),false);device[key]=8;}
document.visibilityState='hidden';assert.equal(canWarmInBackground(),false);document.visibilityState='visible';
device.onLine=false;assert.equal(canWarmInBackground(),false);device.onLine=true;
let ran=0;const cancel=scheduleBackgroundWork(()=>ran++);flush(timers);assert.equal(ran,0,'work must wait for browser idle');cancel();flush(idle);assert.equal(ran,0,'cleanup cancels idle work');
scheduleBackgroundWork(()=>ran++);flush(timers);document.visibilityState='hidden';flush(idle);assert.equal(ran,0,'visibility checked again at execution');document.visibilityState='visible';
scheduleBackgroundWork(()=>ran++);flush(timers);flush(idle);assert.equal(ran,1);
document.readyState='loading';const cancelLoad=scheduleBackgroundWork(()=>ran++);assert.ok(listeners.has('load'));assert.equal(timers.size,0);cancelLoad();assert.equal(listeners.has('load'),false);document.readyState='complete';
const routes=[];warmRoute('/learn/one',href=>routes.push(href));warmRoute('/learn/one',href=>routes.push(href));
for(const href of ['//evil.example','https://example.com','/api/test','/learn/one#code']) warmRoute(href,target=>routes.push(target));
assert.deepEqual(routes,['/learn/one'],'deduplicate and reject external/API/hash destinations');
console.log('Background-work safeguards passed: idle/load deferral, cleanup, visibility, offline/data saver/slow device checks, route deduplication and safe targets.');
