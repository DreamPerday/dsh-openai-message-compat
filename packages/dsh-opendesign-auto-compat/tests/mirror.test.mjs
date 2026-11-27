import test from 'node:test';
import assert from 'node:assert/strict';
import {Context} from '@deepseek-ai/cordis';
import Loader from '@deepseek-ai/cordis-plugin-loader';
const profile=(baseURL)=>({api:'openai-completions',baseURL,models:[{id:'test',contextWindow:10000,maxTokens:128,input:['text']}]});
test('live mirror reads original volatile config, adds and removes routes, and retains settings namespace',async()=>{
 const ctx=new Context();const root=ctx.plugin(Loader,{baseUrl:import.meta.url});await root;
 const configEditor=ctx.plugin({name:'test-config-editor',inject:['loader'],apply(c){c.provide('configEditor',{entries:()=>[c.loader.resolve('llm-pi-ai')].filter(Boolean)})}});await configEditor;
 try{
   await ctx.loader.create({id:'global-llm',name:'./llm-fixture.mjs'});
   await ctx.loader.create({id:'private-llm',name:'./llm-fixture.mjs',isolate:{llm:'source-compat-test'}});
   await ctx.loader.create({id:'llm-pi-ai',name:'@deepseek-ai/dsh-llm-pi-ai',isolate:{llm:'source-compat-test'},config:{providers:{opendesign:profile('https://amr-link.open-design.ai/v1')}}});
   await ctx.loader.await();
   await ctx.loader.create({id:'auto',name:'./auto-fixture.mjs'});await ctx.loader.await();
   assert.deepEqual(ctx.llm.listProviders().map(p=>p.id),['opendesign']);
   assert.equal(ctx.llm.listConfigurableProviders().find(p=>p.provider==='opendesign')?.settingsNs,'llm-pi-ai');
   const changed={opendesign:profile('https://amr-link.open-design.ai/v1'),newroute:profile('https://amr-link.open-design.ai/v1')};
   await ctx.loader.update('llm-pi-ai',{config:{providers:changed}}); await ctx.loader.await();
   ctx.emit('settings/document-updated','llm-pi-ai',1);
   assert.deepEqual(ctx.llm.listProviders().map(p=>p.id).sort(),['newroute','opendesign']);
   await ctx.loader.update('llm-pi-ai',{config:{providers:{newroute:changed.newroute}}});await ctx.loader.await();
   ctx.emit('app-boot/config-reload');
   assert.deepEqual(ctx.llm.listProviders().map(p=>p.id),['newroute']);
   await ctx.loader.remove('auto');
   assert.deepEqual(ctx.llm.listProviders(),[]);
 }finally{await configEditor.dispose();await root.dispose()}
});
