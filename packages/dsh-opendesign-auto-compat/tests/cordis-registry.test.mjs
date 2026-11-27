import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {PiAiAdapter,resolveProfiles} from './adapter-fixture.generated.mjs';
const own=createRequire(import.meta.url), fromLlm=createRequire(own.resolve('@deepseek-ai/dsh-llm'));
const {Context}=await import(pathToFileURL(fromLlm.resolve('@deepseek-ai/cordis')));
const {default:LlmRuntime}=await import(pathToFileURL(own.resolve('@deepseek-ai/dsh-llm')));
const profile=(baseURL)=>({api:'openai-completions',baseURL,models:[{id:'test',contextWindow:10000,maxTokens:128,input:['text']}]});
function makeAdapter(get){return new PiAiAdapter({profiles:get,resolveApiKey:async()=> 'fixture-key',auth:{}})}

test('duplicate registration preserves original; disposal and re-registration preserve prepared calls',async()=>{
 const ctx=new Context(), root=ctx.plugin(LlmRuntime); await root;
 let profiles=resolveProfiles({opendesign:profile('https://amr-link.open-design.ai/v1'),other:profile('https://other.invalid/v1')});
 const old=makeAdapter(()=>profiles), next=makeAdapter(()=>profiles);
 let oldRegistration;
 const first=ctx.plugin({name:'old-fixture',inject:['llm'],apply(c){oldRegistration=c.llm.registerAdapter(['opendesign','other'],old)}});await first;
 const prepared=await ctx.llm.prepareCall({provider:'opendesign',model:'test'});
 assert.throws(()=>ctx.llm.registerAdapter(['opendesign'],next),/already|registered|adapter/i);
 assert.deepEqual(ctx.llm.listProviders().map(x=>x.id).sort(),['opendesign','other']);
 const oldFetch=globalThis.fetch; const captured=[];
 globalThis.fetch=async(url,init)=>{captured.push(JSON.parse(init.body));return new Response('data: {"id":"x","object":"chat.completion.chunk","created":1,"model":"test","choices":[{"index":0,"delta":{"content":"OK"},"finish_reason":null}]}\n\ndata: {"id":"x","object":"chat.completion.chunk","created":1,"model":"test","choices":[{"index":0,"delta":{},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n',{status:200,headers:{'content-type':'text/event-stream'}})};
 try {
  await first.dispose();
  assert.deepEqual(ctx.llm.listProviders(),[]);
  const second=ctx.plugin({name:'new-fixture',inject:['llm'],apply(c){c.llm.registerAdapter(['opendesign','other'],next)}});await second;
  assert.deepEqual(ctx.llm.listProviders().map(x=>x.id).sort(),['opendesign','other']);
  const messages=[{role:'user',content:[]},{role:'user',content:[{type:'text',text:'continue'}]}];
  for await(const _ of prepared.stream({...prepared.config,messages})){}
  for await(const _ of ctx.llm.stream({provider:'opendesign',model:'test',messages})){}
  assert.equal(captured.length,2);assert.equal(captured[0].messages.length,1);assert.equal(captured[1].messages.length,1);
  await second.dispose();
 } finally {globalThis.fetch=oldFetch;await root.dispose()}
});
