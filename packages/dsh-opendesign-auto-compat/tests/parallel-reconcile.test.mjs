import test from 'node:test';
import assert from 'node:assert/strict';
import {Context} from '@deepseek-ai/cordis';
import Loader from '@deepseek-ai/cordis-plugin-loader';
const profile=(baseURL)=>({api:'openai-completions',baseURL,models:[{id:'test',contextWindow:10000,maxTokens:128,input:['text']}]});
test('parallel loader reconciliation installs and removes isolate bundle without losing source configuration',async()=>{
 const ctx=new Context();const root=ctx.plugin(Loader,{baseUrl:import.meta.url});await root;
 const configEditor=ctx.plugin({name:'test-config-editor',inject:['loader'],apply(c){c.provide('configEditor',{entries:()=>{try{return [c.loader.resolve('llm-pi-ai')]}catch{return []}}})}});await configEditor;
 const config={providers:{opendesign:profile('https://amr-link.open-design.ai/v1'),other:profile('https://other.invalid/v1')}};
 const base=[{id:'global-llm',name:'./llm-fixture.mjs'},{id:'llm-pi-ai',name:'@deepseek-ai/dsh-llm-pi-ai',config}];
 const enabled=[base[0],{...base[1],isolate:{llm:'source-compat-test'}},{id:'private-llm',name:'./llm-fixture.mjs',isolate:{llm:'source-compat-test'}},{id:'auto',name:'./auto-fixture.mjs'}];
 try {
  await ctx.loader.root.update(base);await ctx.loader.await();
  assert.deepEqual(ctx.llm.listProviders().map(x=>x.id).sort(),['opendesign','other']);
  await ctx.loader.root.update(enabled);await ctx.loader.await();
  // The auto fiber schedules its work after loader.await; allow promise jobs to run.
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(ctx.llm.listProviders().map(x=>x.id).sort(),['opendesign','other']);
  assert.deepEqual(ctx.loader.resolve('llm-pi-ai').options.config,config);
  await ctx.loader.root.update(base);await ctx.loader.await();
  assert.deepEqual(ctx.llm.listProviders().map(x=>x.id).sort(),['opendesign','other']);
  await ctx.loader.root.update([]);await ctx.loader.await();
  await ctx.loader.root.update(enabled);await ctx.loader.await();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(ctx.llm.listProviders().map(x=>x.id).sort(),['opendesign','other']);
  await ctx.loader.root.update(base);await ctx.loader.await();
  assert.deepEqual(ctx.llm.listProviders().map(x=>x.id).sort(),['opendesign','other']);
  assert.deepEqual(ctx.loader.resolve('llm-pi-ai').options.config,config);
 }finally{await configEditor.dispose();await root.dispose()}
});
