import assert from 'node:assert/strict';
import { availableModels, generateGemini, connectGemini, generateGeminiWithFallback, GEMINI_BUDGET_MS } from '../src/lib/gemini.ts';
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
    if (url.includes('2.5-flash-lite:')) assert.deepEqual(config.thinkingConfig,{thinkingBudget:0});
    else if (url.includes('3.5-flash-lite:') || url.includes('3-flash-preview:')) assert.deepEqual(config.thinkingConfig,{thinkingLevel:'MINIMAL'});
    else if (/gemini-[34]/.test(url)) assert.deepEqual(config.thinkingConfig,{thinkingLevel:'LOW'});
    else assert.equal(config.thinkingConfig,undefined);
    return Response.json({ candidates:[{ content:{parts:[{thought:true,text:'internal'},{text:'Check the return value.'}]},finishReason:'STOP'}] });
  };
  const models=await availableModels(key);
  assert.equal(models[0],'gemini-3.5-flash-lite');
  assert(!models.includes('gemini-2.5-flash'),'retired alias gets current model controls');
  assert(!models.some(m => /image|embedding|omni|transcribe/.test(m)));
  assert.equal(await generateGemini(key,models[0],'Tutor','Code'),'Check the return value.');
  await generateGemini(key,'gemini-2.5-flash','Tutor','Code');
  await generateGemini(key,'gemini-3.8-flash','Tutor','Code');
  await generateGemini(key,'gemini-4-hydrogen','Tutor','Code');
  await generateGemini(key,'gemini-2.5-flash-lite','Tutor','Code');
  await generateGemini(key,'gemini-2.5-pro','Tutor','Code');
  assert(requests.some(([url])=>url.includes('gemini-3.8-flash:')));
  assert(!requests.some(([url])=>url.includes('gemini-2.5-pro:') || url.includes('gemini-2.5-flash:')));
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
  const originalNow=Date.now;
  const originalTimeout=AbortSignal.timeout;
  const timeouts=[];
  let elapsed=0;
  Date.now=()=>1_000_000+elapsed;
  AbortSignal.timeout=ms=>{timeouts.push(ms);return originalTimeout(ms);};
  try {
    assert.equal(GEMINI_BUDGET_MS,20_000);
    globalThis.fetch=async url=>{
      if(url.includes('/models?')) {elapsed+=2500;return listReply();}
      elapsed+=8000;
      throw new DOMException('stalled provider','TimeoutError');
    };
    await assert.rejects(()=>generateGeminiWithFallback(key,'gemini-3.8-flash','Tutor','Code'),e=>e.status===504);
    assert.deepEqual(timeouts,[8000,3000,8000]);
    assert(elapsed<=20_000,'two stalled attempts plus discovery stay below old 33s path');
    // Setup time already spent in auth/DB reduces the remaining provider budget.
    elapsed=0;timeouts.length=0;
    await assert.rejects(()=>generateGeminiWithFallback(key,'gemini-3.8-flash','Tutor','Code',{deadline:1_004_000}),e=>e.status===504);
    assert.deepEqual(timeouts,[4000],'expired route budget cannot start discovery or fallback');
    // All discovery pages share 3s, rather than each page getting a fresh 3s.
    elapsed=0;timeouts.length=0;let pages=0;
    globalThis.fetch=async()=>{pages++;elapsed+=1600;return Response.json({models:[],nextPageToken:'another'});};
    await assert.rejects(()=>availableModels(key),e=>e.status===504);
    assert.equal(pages,2);assert.deepEqual(timeouts,[3000,1400]);
  } finally {Date.now=originalNow;AbortSignal.timeout=originalTimeout;}
  console.log('Gemini tests passed: fast defaults, connect/hint/body timeout recovery, real abort timer, overall deadline, bounded alternatives, privacy and no retries on exhausted quota/denied access.');
} finally { globalThis.fetch=original; }
