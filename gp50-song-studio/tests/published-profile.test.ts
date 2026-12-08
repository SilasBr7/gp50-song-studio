// SPDX-License-Identifier: GPL-3.0-only
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CATALOG,LEGACY_CATALOG,checkCatalog} from '../src/core/catalog.ts';
import {PUBLISHED_BINDINGS} from '../src/core/published-profile.ts';
import {initialDraft,compile,decodeStrict,equalBytes} from '../src/core/preset.ts';
import {parsePrst} from '../vendor/gp5/prst.mjs';
import {VERIFIED_BINDINGS,bindingFor} from '../src/core/model-matcher.ts';
test('112 explicit published mappings, no positional IDs, dependencies remain unavailable',()=>{
 checkCatalog(CATALOG);assert.equal(CATALOG.models.filter(m=>m.canEnable).length,110);assert.equal(VERIFIED_BINDINGS.length,112);
 assert.equal(PUBLISHED_BINDINGS.sourceBlob,'79f6bb3433340c98b1c3f2cac414a51ff8787119');
 assert(CATALOG.models.every(m=>m.block!=='NS'||!m.canEnable));assert(CATALOG.models.every(m=>m.block!=='CAB'||m.fxid<0x0a100000));
 for(const b of VERIFIED_BINDINGS){const m=bindingFor(b.referenceKey,CATALOG);if(!CATALOG.models.find(m=>m.key===b.profileKey)!.canEnable){assert.equal(m,undefined);continue;}assert(m);assert.equal(m.fxid,b.verifiedFxId);assert(b.evidence.some(e=>e.startsWith('https://github.com/')));}
});
for(const source of PUBLISHED_BINDINGS.models)test('published identity/slots and encoded floats: '+source.block+' '+source.name,()=>{
 const model=CATALOG.models.find(m=>m.block===source.block&&m.fxid===source.fxid)!;assert(model);assert.equal(model.title,source.name);
 for(const p of source.parameters){assert(Number.isInteger(p.slot)&&p.slot>=0&&p.slot<8);const actual=model.params[p.slot];assert(actual.min>=p.min&&actual.max<=p.max);assert.equal(actual.step,p.step);}
 const draft=initialDraft('mapping-proof');const block=draft.blocks.find(b=>b.block===source.block)!;
 block.modelKey=model.key;block.params=model.params.map(p=>p.default);block.enabled=model.canEnable;
 if(!model.canEnable){const on=structuredClone(draft);on.blocks.find(b=>b.block===source.block)!.enabled=true;assert.throws(()=>compile(on));}
 const bytes=compile(draft),parsed=parsePrst(bytes),out=parsed.blocks.find((b:any)=>b.name===source.block)!;
 assert.equal(out.fxid,source.fxid);assert.deepEqual(out.params,block.params.map(Math.fround));assert(equalBytes(compile(decodeStrict(bytes)),bytes));
 for(const [slot,p] of model.params.entries())if(p.min===p.max){const mutated=structuredClone(draft);mutated.blocks.find(b=>b.block===source.block)!.params[slot]=p.default+1;assert.throws(()=>compile(mutated));}
});
test('non-contiguous EV51 presence slot, spring decay slot and chorus tone are correctly mapped',()=>{
 const ev=CATALOG.models.find(m=>m.title==='EV 51')!,spring=CATALOG.models.find(m=>m.title==='Spring')!,chorus=CATALOG.models.find(m=>m.title==='A-Chorus')!;
 assert.equal(ev.params[6].label,'Presence');assert.equal(ev.params[5].label,'Reserviert');assert.equal(spring.params[1].label,'Decay');assert.equal(chorus.params[2].label,'Tone');assert.equal(chorus.params[3].label,'Sync');
 const hall=CATALOG.models.find(m=>m.title==='Hall')!;assert.equal(hall.params[2].label,'Decay');
 assert.equal(CATALOG.models.find(m=>m.key==='studio')!.title,'Air');assert.equal(LEGACY_CATALOG.models.find(m=>m.key==='studio')!.title,'Studio');
});
