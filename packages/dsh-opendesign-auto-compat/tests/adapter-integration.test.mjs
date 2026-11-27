import test from 'node:test';
import assert from 'node:assert/strict';
import { PiAiAdapter, resolveProfiles } from './adapter-fixture.generated.mjs';

test('prepared calls normalize only OpenDesign requests and retain snapshot on profile update', async () => {
  let current=resolveProfiles({
    target:{api:'openai-completions',baseURL:'https://amr-link.open-design.ai/v1',models:[{id:'test',contextWindow:10000,maxTokens:128,input:['text']}]},
    other:{api:'openai-completions',baseURL:'https://unrelated.invalid/v1',models:[{id:'test',contextWindow:10000,maxTokens:128,input:['text']}]},
  });
  const fixtureKeys = { NEW_REF: 'fixture-key-v1' };
  const adapter=new PiAiAdapter({profiles:()=>current,resolveApiKey:async(_provider,profile)=> fixtureKeys[profile.apiKeyEnv] ?? 'fixture-key',auth:{}});
  const prepared=await adapter.prepareCall('target','test');
  const captured=[]; const previous=globalThis.fetch;
  globalThis.fetch=async (url,init)=>{
    captured.push({url:String(url),payload:JSON.parse(init.body),authorization:new Headers(init.headers).get('authorization')});
    return new Response('data: {"id":"x","object":"chat.completion.chunk","created":1,"model":"test","choices":[{"index":0,"delta":{"content":"OK"},"finish_reason":null}]}\n\ndata: {"id":"x","object":"chat.completion.chunk","created":1,"model":"test","choices":[{"index":0,"delta":{},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n',{status:200,headers:{'content-type':'text/event-stream'}});
  };
  try {
    const input=Object.freeze([{role:'user',content:Object.freeze([])},{role:'user',content:Object.freeze([{type:'text',text:'continue'}])}].map(Object.freeze));
    current=resolveProfiles({target:{api:'openai-completions',baseURL:'https://unrelated.invalid/v1',models:[{id:'test',contextWindow:10000,maxTokens:128,input:['text']}]},other:{api:'openai-completions',baseURL:'https://unrelated.invalid/v1',models:[{id:'test',contextWindow:10000,maxTokens:128,input:['text']}]},later:{api:'openai-completions',baseURL:'https://amr-link.open-design.ai/v1/',apiKeyEnv:'NEW_REF',models:[{id:'test',contextWindow:10000,maxTokens:128,input:['text']}]}});
    for await (const _ of prepared.stream({provider:'target',model:'test',messages:input})) {}
    for await (const _ of adapter.stream({provider:'other',model:'test',messages:input})) {}
    for await (const _ of adapter.stream({provider:'later',model:'test',messages:input})) {}
    fixtureKeys.NEW_REF='fixture-key-v2';
    for await (const _ of adapter.stream({provider:'later',model:'test',messages:input})) {}
    assert.equal(captured.length,4);
    assert.equal(captured[2].authorization,'Bearer fixture-key-v1');
    assert.equal(captured[3].authorization,'Bearer fixture-key-v2');
    assert.equal(captured[2].payload.messages.length,1);
    assert.equal(current.get('later').apiKeyEnv,'NEW_REF');
    assert.equal(captured[0].payload.messages.length,1);
    assert.equal(captured[0].payload.messages[0].content,'continue');
    assert.equal(captured[1].payload.messages.length,2);
    assert.equal(captured[1].payload.messages[0].content,'');
    assert.equal(input.length,2);
  } finally {globalThis.fetch=previous;}
});
