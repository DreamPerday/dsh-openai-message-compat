import test from 'node:test';
import assert from 'node:assert/strict';
import {Context} from '@deepseek-ai/cordis';
import Loader from '@deepseek-ai/cordis-plugin-loader';
const profile=(baseURL)=>({api:'openai-completions',baseURL,models:[{id:'test',contextWindow:10000,maxTokens:128,input:['text']}]});
test('isolated LLM realm keeps source entry and volatile configuration while main realm remains free',async()=>{
 const ctx=new Context();const root=ctx.plugin(Loader,{baseUrl:import.meta.url});await root;
 try{
   const globalId=await ctx.loader.create({id:'global-llm',name:'./llm-fixture.mjs'});
   const privateId=await ctx.loader.create({id:'private-llm',name:'./llm-fixture.mjs',isolate:{llm:'source-compat-test'}});
   const sourceId=await ctx.loader.create({id:'llm-pi-ai',name:'@deepseek-ai/dsh-llm-pi-ai',isolate:{llm:'source-compat-test'},config:{providers:{opendesign:profile('https://amr-link.open-design.ai/v1')}}});
   await ctx.loader.await();
   const entry=ctx.loader.resolve(sourceId);
   assert.ok(entry?.fiber);assert.ok(entry.options.config.providers.opendesign);
   assert.equal(ctx.llm.listProviders().length,0);
   assert.deepEqual(entry.fiber.ctx.llm.listProviders().map(p=>p.id),['opendesign']);
   const before=entry.fiber;
   await ctx.loader.update(sourceId,{config:{providers:{opendesign:profile('https://amr-link.open-design.ai/v1'),added:profile('https://amr-link.open-design.ai/v1')}}});
   await ctx.loader.await();
   assert.equal(entry.fiber,before);
   assert.deepEqual(entry.fiber.ctx.llm.listProviders().map(p=>p.id).sort(),['added','opendesign']);
   assert.ok(entry.options.config.providers.added);
   assert.ok(ctx.loader.resolve(globalId));assert.ok(ctx.loader.resolve(privateId));
 }finally{await root.dispose()}
});
