import {applyAuto} from './upstream/index.ts';
export const name='opendesign-auto-compat';
export const inject=['llm','configEditor','loader'];
export function apply(ctx) {
  let active=true;
  ctx.effect(()=>()=>{ active=false; });
  // Do not block the loader on itself: wait only after this fiber has returned.
  void ctx.loader.await().then(()=>{ if(active) applyAuto(ctx); }).catch(error=>{
    if(active) ctx.logger.error('OpenDesign compatibility failed to start',error);
  });
}
