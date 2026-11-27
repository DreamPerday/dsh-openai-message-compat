import test from 'node:test';
import assert from 'node:assert/strict';
import {isTargetBaseUrl} from '../src/match.js';
test('matches only exact OpenDesign HTTPS /v1 base',()=>{
 for(const url of ['https://amr-link.open-design.ai/v1','https://amr-link.open-design.ai/v1/','https://AMR-LINK.OPEN-DESIGN.AI:443/v1']) assert.equal(isTargetBaseUrl(url),true,url);
 for(const url of ['http://amr-link.open-design.ai/v1','https://amr-link.open-design.ai.evil.test/v1','https://amr-link.open-design.ai/v10','https://amr-link.open-design.ai/v1/chat','https://amr-link.open-design.ai:444/v1','https://u@amr-link.open-design.ai/v1','https://amr-link.open-design.ai/v1?x=1',undefined,'']) assert.equal(isTargetBaseUrl(url),false,String(url));
});
