// SPDX-License-Identifier: GPL-3.0-only
import {test} from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {BLOCKS,CATALOG,checkCatalog,isHardwareCatalog,modelFor} from '../src/core/catalog.ts';
import {PUBLISHED_BINDINGS} from '../src/core/published-profile.ts';
import {MAX_ACTIVE_BLOCKS,FIXED_CORE,MODEL_CAPABILITIES,FILE_CAPABILITIES,CONTROL_CAPABILITIES,chainGroups,moveModule,assignFootswitch,resolveEffectConflicts,planSignalPath,validateCapabilityCombination,aiCapabilityContext} from '../src/core/capabilities.ts';
import {initialDraft,compile,decodeStrict,validateDraft} from '../src/core/preset.ts';
import {intentFromSources,synthesize,sonicRecipe,ENGINE_VERSION,comparePresets} from '../src/core/tone-engine.ts';
import {SONG_INDEX,songPlan} from '../src/core/tone-library.ts';
import {MemoryStore} from '../src/core/storage.ts';import {verifySaved,importLibrary} from '../src/core/library.ts';
import {OpenRouter} from '../server/openrouter.ts';

test('complete published native inventory: every identity and parameter is explicit; file slots never enabled',()=>{
 checkCatalog(CATALOG);assert.equal(MODEL_CAPABILITIES.length,112);assert.equal(CATALOG.models.length,113);assert.equal(CATALOG.models.filter(m=>m.canEnable).length,110);
 assert.equal(MODEL_CAPABILITIES.filter(m=>m.blockedReason).length,2);assert(MODEL_CAPABILITIES.every(m=>m.documented&&m.hardwareTested===false&&m.firmware.deviceVerified.length===0));
 assert.equal(FILE_CAPABILITIES.length,100);assert.equal(FILE_CAPABILITIES.filter(m=>m.block==='NS').length,80);assert.equal(FILE_CAPABILITIES.filter(m=>m.block==='CAB').length,20);
 for(const slot of FILE_CAPABILITIES){assert.equal(slot.enabled,false);assert(slot.blockedReason);assert(!CATALOG.models.some(m=>m.fxid===slot.fxid&&m.canEnable));}
 assert.equal(CONTROL_CAPABILITIES.expression.enabled,false);assert.equal(CONTROL_CAPABILITIES.snapTone.enabled,false);assert.equal(CONTROL_CAPABILITIES.userIR.enabled,false);
 const ac=CATALOG.models.find(m=>m.title==='AC')!;assert.equal(ac.fxid,0x0a00003c);assert.equal(ac.params[1].label,'Level');assert.equal(ac.params[0].min,ac.params[0].max);
 for(const name of ['AC Pre1','AC Pre2']){const m=CATALOG.models.find(m=>m.title===name)!;assert.equal(m.fxid>>>24,8);}
 for(const r of PUBLISHED_BINDINGS.models){assert.equal(new Set(r.parameters.map(p=>p.slot)).size,r.parameters.length);for(const p of r.parameters)assert(Number.isInteger(p.slot)&&p.slot>=0&&p.slot<8&&p.default>=p.min&&p.default<=p.max);}
 assert(isHardwareCatalog(CATALOG));const spoof=structuredClone(CATALOG);spoof.models.find(m=>m.title==='AC')!.fxid++;assert(!isHardwareCatalog(spoof));
});

function* permutations<T>(list:T[]):Generator<T[]>{if(!list.length){yield [];return;}for(let i=0;i<list.length;i++)for(const rest of permutations(list.filter((_,n)=>n!==i)))yield [list[i],...rest];}
test('all 720 legal core/group orders and touch moves compile and roundtrip; broken cores/permutations reject',()=>{
 let count=0;
 for(const groups of permutations([['NR'],['PRE'],FIXED_CORE,['MOD'],['DLY'],['RVB']])){
  const d=initialDraft('all-orders');d.order=groups.flat().map(b=>BLOCKS.indexOf(b as typeof BLOCKS[number]));
  assert.deepEqual(chainGroups(d.order),groups);assert.deepEqual(decodeStrict(compile(d),CATALOG,d),validateDraft(d));count++;
  for(const block of ['NR','PRE','MOD','DLY','RVB'] as const)for(const direction of [-1,1] as const){const moved=moveModule(d.order,block,direction);assert.equal(moved.length,10);assert.equal(chainGroups(moved).length,6);}
 }
 assert.equal(count,720);
 for(const order of [[0,1,2,3,9,4,5,6,7,8],[0,1,2,9,6,3,4,5,7,8],[0,0,2,9,3,4,5,6,7,8],[0,1,2,9,3,4,5,6,7,10]]){const d=initialDraft();d.order=order;assert.throws(()=>compile(d));}
 assert.throws(()=>moveModule(initialDraft().order,'AMP',1));
});
test('switch assignment is exclusive, sorted and limited, and actual masks survive compiler',()=>{
 const d=initialDraft();d.footswitches={fs1:[],fs2:[]};
 for(const b of ['RVB','PRE','DST'] as const)d.footswitches=assignFootswitch(d,b,'fs1');assert.deepEqual(d.footswitches.fs1,[1,2,8]);
 assert.throws(()=>assignFootswitch(d,'DLY','fs1'),/drei/);
 d.footswitches=assignFootswitch(d,'PRE','fs2');assert.deepEqual(d.footswitches,{fs1:[2,8],fs2:[1]});assert.deepEqual(decodeStrict(compile(d)).footswitches,d.footswitches);
 d.footswitches=assignFootswitch(d,'DST','off');assert.deepEqual(d.footswitches.fs1,[8]);
});
test('SnapTone exclusivity and nine-module limit are hard constraints; EXP/IR stay fail-closed',()=>{
 assert.equal(MAX_ACTIVE_BLOCKS,9);const d=initialDraft();d.blocks.forEach(b=>b.enabled=true);assert.throws(()=>validateCapabilityCombination(d),/neun/);d.blocks[0].enabled=false;assert.throws(()=>validateCapabilityCombination(d),/SnapTone/);
 const ir=structuredClone(CATALOG);ir.models.find(m=>m.block==='CAB')!.fxid=0x0a100000;assert.throws(()=>checkCatalog(ir));
 const ns=initialDraft();ns.blocks[9].enabled=true;assert.throws(()=>compile(ns));
});
test('planner chooses supported combinations and intentional pre/post modulation without adding effects',()=>{
 const i=intentFromSources('Planner','QA','rhythm');i.guitarTone.effects=['compressor','boost','wah','overdrive','fuzz','chorus','phaser'];i.guitarTone.gainCharacter='fuzz';
 const resolved=resolveEffectConflicts(i);assert.deepEqual(resolved.selected,['wah','fuzz','phaser']);assert.equal(resolved.omitted.length,4);
 const p=synthesize(i,'planner');assert(p.report.unsupported.filter(s=>s.includes('Blockkonflikt')).length>=4);assert(p.draft.order.indexOf(6)<p.draft.order.indexOf(2));assert.equal(p.draft.blocks[6].modelKey,'mod-o-phase');
 const chorus=structuredClone(i);chorus.guitarTone.effects=['chorus'];chorus.guitarTone.gainCharacter='crunch';const post=synthesize(chorus,'post');assert(post.draft.order.indexOf(6)>post.draft.order.indexOf(5));
 const normal=intentFromSources('No forced variety','QA','rhythm'),one=synthesize(normal,'one');normal.song='Other title';const two=synthesize(normal,'two');assert.deepEqual(sonicRecipe(one.draft),sonicRecipe(two.draft));
});
test('delay/reverb only move before gain on positive explicit placement evidence',()=>{
 const i=intentFromSources('Pre delay','QA','rhythm');i.guitarTone.delay.enabled=true;i.guitarTone.delay.mix=20;i.guitarTone.reverb.mix=15;
 i.originalGear=['Marshall','Delay before amp. Reverb before fuzz.'];const pre=synthesize(i,'pre');assert(pre.draft.order.indexOf(7)<pre.draft.order.indexOf(2));assert(pre.draft.order.indexOf(8)<pre.draft.order.indexOf(2));
 i.originalGear=['Marshall','No delay before amp. Later reverb before fuzz.'];const post=synthesize(i,'post');assert(post.draft.order.indexOf(7)>post.draft.order.indexOf(5));assert(post.draft.order.indexOf(8)>post.draft.order.indexOf(5));
});
test('newly mapped original amps/cabinets and acoustic architecture beat generic family fallback',()=>{
 for(const [gear,amp,cab] of [['ENGL Savage 120','Eagle 120','Eagle 4x12'],['ENGL Powerball II','Power LD','Eagle 4x12'],['Acoustic preamp','AC Pre1','AC'],['Laney Supergroup','UK 50JP','UK GRN 4x12']]){
  const i=intentFromSources('Model matching','QA','rhythm');i.originalGear=[gear];i.guitarTone.cabinetCharacter='4x12';const p=synthesize(i,'match');assert.equal(modelFor(CATALOG,p.draft.blocks[3].modelKey)!.title,amp);assert.equal(modelFor(CATALOG,p.draft.blocks[4].modelKey)!.title,cab);
  if(/Laney/.test(gear))assert(p.report.unsupported.some(s=>s.includes('kein identischer Laney')));
 }
});
test('V3 saved catalog, engine provenance and bytes load/import byte-identically without automatic regeneration',async()=>{
 const old=JSON.parse(readFileSync(new URL('./fixtures/v3-saved-preset.json',import.meta.url),'utf8')),before=JSON.stringify(old);await verifySaved(old);
 assert.equal(old.provenance.engine.version,'tone-engine-3.0.0');assert.equal(old.catalog.revision,'gp50-published-map-3');assert(isHardwareCatalog(old.catalog),'intact V3 profile remains eligible for guarded transfer');
 const changed=structuredClone(old.catalog);changed.models[0].params[0].max++;assert(!isHardwareCatalog(changed));
 const store=new MemoryStore();await importLibrary(store,JSON.stringify({version:1,presets:[old]}));const list=await store.get<any[]>('library');assert.equal(list!.length,1);assert.equal(JSON.stringify(list![0]),before);assert.notEqual(ENGINE_VERSION,old.provenance.engine.version);
});
test('AI sees compact capability constraints and original/model relationships in the same single analysis request',async()=>{
 const input={title:'Unknown song',artist:'QA',variant:'rhythm' as const};const provider=new OpenRouter({key:'not-used',model:'test/model',timeoutMs:100,maxInputPrice:1,maxOutputPrice:5});
 const request=provider.analysisRequest(input),context=JSON.stringify(aiCapabilityContext());assert(Buffer.byteLength(context)<6000);assert(request.messages[0].content.includes(context));assert(request.messages[0].content.includes('SnapTone excludes AMP/CAB'));assert(!request.messages[1].content.includes('fxid'));
 assert.equal(request.response_format.json_schema.name,'tone_analysis');assert.equal(request.max_tokens,2500);assert(!('tools' in request));
});
test('five musical references retain characteristic algorithms/limits and audibly meaningful parameter differences',()=>{
 const plans=['Numb','Mayonaise','Iris','Paradise City','Iron Man'].map(title=>songPlan(SONG_INDEX.find(s=>s.title===title)!,'rhythm'));
 for(const p of plans){assert.equal(compile(p.draft).length,552);assert.equal(p.report.quality.hardwareTested,false);assert(p.report.rationale.some(s=>s.startsWith('Gain-Staging:')));assert.equal(p.report.version,'tone-engine-4.0.0');}
 for(let a=0;a<plans.length;a++)for(let b=a+1;b<plans.length;b++)assert(!comparePresets(plans[a].draft,plans[b].draft).nearIdentical);
 assert.equal(plans[0].draft.blocks[3].modelKey,'amp-mess-dualm');assert.equal(plans[1].draft.blocks[2].modelKey,'dst-sora-fuzz');assert(!plans[2].draft.blocks[2].enabled);
 assert.equal(plans[3].draft.blocks[3].modelKey,'amp-uk-800');assert.equal(plans[4].draft.blocks[3].modelKey,'amp-uk-50jp');assert(plans[4].report.unsupported.some(s=>s.includes('Laney')));
});
