import test from 'node:test';
import assert from 'node:assert/strict';
import {Context} from '@deepseek-ai/cordis';
import Loader from '@deepseek-ai/cordis-plugin-loader';
import SettingsForms from '@deepseek-ai/dsh-settings';
const profile=(baseURL)=>({api:'openai-completions',baseURL,models:[{id:'test',contextWindow:10000,maxTokens:128,input:['text']}]});
test('official settings service publishes committed additions into mirrored main registry',async()=>{
 const ctx=new Context(); const root=ctx.plugin(Loader,{baseUrl:import.meta.url});await root;
 const fixture=ctx.plugin({name:'fixture-services',inject:['loader'],apply(c){
   c.provide('profileContext',{home:'D:/__dsh_auto_compat_fixture_absent__'});
   c.provide('configEditor',{
    entries:()=>[c.loader.resolve('llm-pi-ai')].filter(Boolean),
    configuration:()=>[c.loader.resolve('llm-pi-ai')].filter(Boolean).map(entry=>({entry,inherited:{},override:entry.options.config??{}})),
    edit:async(entry,change)=>{const next=change(structuredClone(entry.options.config??{}),{}); await c.loader.update(entry.options.id,{config:next});await c.loader.await()},
   });
 }});await fixture;
 const settings=ctx.plugin(SettingsForms);await settings;
 try {
  await ctx.loader.create({id:'global-llm',name:'./llm-fixture.mjs'});
  await ctx.loader.create({id:'private-llm',name:'./llm-fixture.mjs',isolate:{llm:'source-compat-test'}});
  await ctx.loader.create({id:'llm-pi-ai',name:'@deepseek-ai/dsh-llm-pi-ai',isolate:{llm:'source-compat-test'},config:{providers:{opendesign:profile('https://amr-link.open-design.ai/v1')}}});await ctx.loader.await();
  await ctx.loader.create({id:'auto',name:'./auto-fixture.mjs'});await ctx.loader.await();
  assert.deepEqual(ctx.llm.listProviders().map(p=>p.id),['opendesign']);
  ctx.settings.describe();
  await ctx.settings.update('llm-pi-ai',{providers:{newroute:profile('https://amr-link.open-design.ai/v1')}});
  assert.deepEqual(ctx.llm.listProviders().map(p=>p.id).sort(),['newroute','opendesign']);
  assert.equal(ctx.llm.listConfigurableProviders().find(p=>p.provider==='newroute').settingsNs,'llm-pi-ai');
 }finally{await settings.dispose();await fixture.dispose();await root.dispose()}
});
