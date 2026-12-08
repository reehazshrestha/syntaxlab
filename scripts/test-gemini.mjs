import assert from 'node:assert/strict';
import { availableModels, generateGemini, connectGemini, generateGeminiWithFallback } from '../src/lib/gemini.ts';
const original = globalThis.fetch;
const key = 'test-key-not-a-real-secret';
try {
  const requests=[];
  globalThis.fetch=async (url,options) => {
    requests.push([url,options]);
    assert(!url.includes(key),'key must never be in request URL');
    assert.equal(options.headers['x-goog-api-key'],key);
    assert.equal(options.cache,'no-store');
    if (url.includes('/models?')) return Response.json({ models: [
      {name:'models/gemini-omni-1.2-flash',supportedGenerationMethods:['generateContent']},
      {name:'models/gemini-flash-latest',supportedGenerationMethods:['generateContent']},
      {name:'models/gemini-3.5-transcribe',supportedGenerationMethods:['generateContent']},
      {name:'models/gemini-2.5-flash',supportedGenerationMethods:['generateContent']},
      {name:'models/gemini-3-flash',supportedGenerationMethods:['generateContent']},
      {name:'models/gemini-3-flash-preview',supportedGenerationMethods:['generateContent']},
      {name:'models/gemini-embedding-001',supportedGenerationMethods:['embedContent']},
      {name:'models/gemini-3-flash-image',supportedGenerationMethods:['generateContent']},
    ] });
    const config=JSON.parse(options.body).generationConfig;
    assert.equal(config.maxOutputTokens,2048);
    if (url.includes('2.5-flash:')) assert.deepEqual(config.thinkingConfig,{thinkingBudget:0});
    else assert.equal(config.thinkingConfig,undefined);
    return Response.json({ candidates:[{ content:{parts:[{thought:true,text:'internal'},{text:'Check the return value.'}]},finishReason:'STOP'}] });
  };
  const models=await availableModels(key);
  assert.equal(models[0],'gemini-3-flash');
  assert(!models.some(m => /image|embedding|omni|transcribe/.test(m)));
  assert.equal(await generateGemini(key,models[0],'Tutor','Code'),'Check the return value.');
  await generateGemini(key,'gemini-2.5-flash','Tutor','Code');
  assert(requests.length>=3);
  for (const status of [400,401,403,404,429,503]) {
    globalThis.fetch=async () => Response.json({ error:{message:`Never echo ${key}`} },{status});
    await assert.rejects(() => generateGemini(key,'gemini-3-flash','Tutor','Code'),e => !e.message.includes(key) && e.upstreamStatus===status);
  }
  globalThis.fetch=async () => { throw new TypeError('network unavailable'); };
  await assert.rejects(() => availableModels(key),/could not reach Google/);
  globalThis.fetch=async () => Response.json({candidates:[{content:{parts:[]},finishReason:'MAX_TOKENS'}]});
  await assert.rejects(() => generateGemini(key,'gemini-3-flash','Tutor','Code'),/no answer/);
  globalThis.fetch=async () => Response.json({promptFeedback:{blockReason:'SAFETY'}});
  await assert.rejects(() => generateGemini(key,'gemini-3-flash','Tutor','Code'),/could not answer/);
  const discovered = ['gemini-omni-1.2-flash','gemini-3.8-flash','gemini-3.5-flash-lite','gemini-flash-latest'];
  let attempted=[];
  const listReply=() => Response.json({ models:discovered.map(m => ({name:`models/${m}`,supportedGenerationMethods:['generateContent']})) });
  globalThis.fetch=async url => {
    if (url.includes('/models?')) return listReply();
    attempted.push(url);
    if (url.includes('3.8-flash:')) return Response.json({error:{message:'Busy'}},{status:503});
    return Response.json({candidates:[{content:{parts:[{text:'Connected'}]},finishReason:'STOP'}]});
  };
  const connected = await connectGemini(key,'gemini-3.8-flash');
  assert.equal(connected.model,'gemini-3.5-flash-lite');
  assert.equal(attempted.length,2);
  assert(!attempted.some(url=>url.includes('omni')));
  attempted=[];
  globalThis.fetch=async url => {
    if (url.includes('/models?')) return listReply();
    attempted.push(url);
    if (url.includes('3.8-flash:')) return Response.json({error:{message:'Quota exceeded for free tier, limit: 0'}},{status:429});
    return Response.json({candidates:[{content:{parts:[{text:'Connected'}]}}]});
  };
  assert.equal((await connectGemini(key,'gemini-3.8-flash')).model,'gemini-3.5-flash-lite');
  assert.equal(attempted.length,2);
  attempted=[];
  globalThis.fetch=async url => {
    if (url.includes('/models?')) return listReply();
    attempted.push(url);
    return Response.json({error:{message:'Requests per minute exceeded; limit: 10'}},{status:429});
  };
  await assert.rejects(()=>connectGemini(key),e=>e.status===429 && !e.noModelQuota && /project/.test(e.message));
  assert.equal(attempted.length,1,'normal quota exhaustion must not trigger retry loops');
  // A stale Omni preference is discarded; automatic connections start on fast Lite.
  attempted=[];
  globalThis.fetch=async url => {
    if (url.includes('/models?')) return listReply();
    attempted.push(url);
    return Response.json({candidates:[{content:{parts:[{text:'Connected'}]}}]});
  };
  assert.equal((await connectGemini(key,'gemini-omni-1.2-flash')).model,'gemini-3.5-flash-lite');
  assert.equal(attempted.length,1);
  // Reproduce the exact bug: the selected model times out before fallback.
  for (const kind of ['connect','hint']) {
    attempted=[];
    globalThis.fetch=async url => {
      if (url.includes('/models?')) return listReply();
      attempted.push(url);
      if (url.includes('3.8-flash:')) throw new DOMException('timed out','TimeoutError');
      return Response.json({candidates:[{content:{parts:[{text:'Check the return value.'}]}}]});
    };
    const result = kind === 'connect' ? await connectGemini(key,'gemini-3.8-flash') : await generateGeminiWithFallback(key,'gemini-3.8-flash','Tutor','Code');
    assert.equal(result.model,'gemini-3.5-flash-lite');
    assert.equal(attempted.length,2,`${kind}: exactly one fallback`);
    if (kind==='hint') assert.equal(result.text,'Check the return value.');
  }
  // Timeouts while reading the response body must recover too.
  attempted=[];
  globalThis.fetch=async url => {
    if (url.includes('/models?')) return listReply();
    attempted.push(url);
    if (url.includes('3.8-flash:')) return {json:async () => {throw new DOMException('body aborted','AbortError');}};
    return Response.json({candidates:[{content:{parts:[{text:'Read the return line.'}]}}]});
  };
  assert.equal((await generateGeminiWithFallback(key,'gemini-3.8-flash','Tutor','Code')).model,'gemini-3.5-flash-lite');
  // No fallback on an exhausted quota or a blocked prompt.
  for (const status of [403,429]) {
    attempted=[];
    globalThis.fetch=async url=>{attempted.push(url);return Response.json({error:{message:'limit: 10'}},{status});};
    await assert.rejects(()=>generateGeminiWithFallback(key,'gemini-3.8-flash','Tutor','Code'));
    assert.equal(attempted.length,1);
  }
  let fetched=false;
  globalThis.fetch=async()=>{fetched=true;throw new Error('should not be called');};
  await assert.rejects(()=>generateGemini(key,'gemini-3.8-flash','Tutor','Code',{deadline:Date.now()-1}),e=>e.status===504);
  assert.equal(fetched,false,'expired overall deadline must not start a new request');
  // A stalled stream is actually aborted at the configured attempt deadline.
  globalThis.fetch=async (_url,options)=>await new Promise((_resolve,reject)=>options.signal.addEventListener('abort',()=>reject(options.signal.reason),{once:true}));
  const keepAlive=setTimeout(()=>{},1000);
  try { await assert.rejects(()=>generateGemini(key,'gemini-3.8-flash','Tutor','Code',{timeoutMs:10}),e=>e.status===504); }
  finally {clearTimeout(keepAlive);}
  console.log('Gemini tests passed: fast defaults, connect/hint/body timeout recovery, real abort timer, overall deadline, bounded alternatives, privacy and no retries on exhausted quota/denied access.');
} finally { globalThis.fetch=original; }
