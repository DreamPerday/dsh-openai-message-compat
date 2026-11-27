import test from 'node:test';
import assert from 'node:assert/strict';
import {Context} from '@deepseek-ai/cordis';
import Loader from '@deepseek-ai/cordis-plugin-loader';
const profile=(baseURL)=>({api:'openai-completions',baseURL,models:[{id:'test',contextWindow:10000,maxTokens:128,input:['text']}]});
test('move original registration to isolated realm and restore it when compatibility is removed',async()=>{
 const ctx=new Context();const root=ctx.plugin(Loader,{baseUrl:import.meta.url});await root;
 const configEditor=ctx.plugin({name:'test-config-editor',inject:['loader'],apply(c){c.provide('configEditor',{entries:()=>[c.loader.resolve('llm-pi-ai')].filter(Boolean)})}});await configEditor;
 try {
  await ctx.loader.create({id:'global-llm',name:'./llm-fixture.mjs'});
  await ctx.loader.create({id:'llm-pi-ai',name:'@deepseek-ai/dsh-llm-pi-ai',config:{providers:{opendesign:profile('https://amr-link.open-design.ai/v1'),other:profile('https://other.invalid/v1')}}});await ctx.loader.await();
  assert.deepEqual(ctx.llm.listProviders().map(x=>x.id).sort(),['opendesign','other']);
  const initial=structuredClone(ctx.loader.resolve('llm-pi-ai').options.config);
  await ctx.loader.update('llm-pi-ai',{isolate:{llm:'source-compat-test'}});await ctx.loader.await();
  assert.deepEqual(ctx.llm.listProviders(),[]);
  await ctx.loader.create({id:'private-llm',name:'./llm-fixture.mjs',isolate:{llm:'source-compat-test'}});await ctx.loader.await();
  assert.deepEqual(ctx.llm.listProviders(),[]);
  await ctx.loader.create({id:'auto',name:'./auto-fixture.mjs'});await ctx.loader.await();
  assert.deepEqual(ctx.llm.listProviders().map(x=>x.id).sort(),['opendesign','other']);
  assert.deepEqual(ctx.loader.resolve('llm-pi-ai').options.config,initial);
  await ctx.loader.remove('auto');
  await ctx.loader.update('llm-pi-ai',{isolate:null});await ctx.loader.await();
  assert.deepEqual(ctx.llm.listProviders().map(x=>x.id).sort(),['opendesign','other']);
  assert.deepEqual(ctx.loader.resolve('llm-pi-ai').options.config,initial);
  await ctx.loader.remove('private-llm');
 }finally{await configEditor.dispose();await root.dispose()}
});
