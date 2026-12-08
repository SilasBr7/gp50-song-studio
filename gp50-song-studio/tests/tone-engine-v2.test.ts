import {test} from 'node:test';
import assert from 'node:assert/strict';
import {REFERENCE_MODELS,EXECUTABLE_MODELS} from '../src/core/reference-catalog.ts';
import {bindingFor,rankModels} from '../src/core/model-matcher.ts';
import {intentFromSources,synthesize,validateIntent,validateEngineReport,comparePresets,matchEffects,portfolioDiagnostics} from '../src/core/tone-engine.ts';
import {SONG_INDEX,songPlan} from '../src/core/tone-library.ts';
import {CATALOG} from '../src/core/catalog.ts';
import {compile} from '../src/core/preset.ts';
import {savePreset,verifySaved} from '../src/core/library.ts';
import {MemoryStore} from '../src/core/storage.ts';
import {BENCHMARK_CASES,benchmarkPlan} from '../scripts/benchmark.ts';
test('112 documented effects/amps/cabs + 50 SnapTone files, no inferred binary IDs',()=>{
 assert.equal(REFERENCE_MODELS.length,162);assert.equal(new Set(REFERENCE_MODELS.map(m=>m.key)).size,162);
 for(const [block,count]of [['AMP',32],['CAB',21],['NR',1],['PRE',12],['DST',10],['EQ',5],['MOD',11],['DLY',10],['RVB',10],['NS',50]])assert.equal(REFERENCE_MODELS.filter(m=>m.block===block).length,count);
 assert.equal(REFERENCE_MODELS.filter(m=>m.verifiedFxId!==null).length,110);assert(EXECUTABLE_MODELS.every(m=>m.evidence.length&&m.hardwareVerified===false));
});
for(const row of BENCHMARK_CASES)test('musical benchmark: '+row.artist+' / '+row.song+' / '+row.role,()=>{
 const {draft,report}=benchmarkPlan(row);assert.equal(report.intent.guitarTone.ampFamily,row.family);
 if(row.effect)assert(report.intent.guitarTone.effects.includes(row.effect),'signature family must survive parsing');
 assert.equal(compile(draft).length,552);validateEngineReport(report);
 assert.equal(report.quality.hardwareTested,false);assert.equal(report.quality.listeningTested,false);
 assert(report.matches.every(m=>!m.exact||CATALOG.models.some(c=>c.key===m.selected&&c.fxid===bindingFor(REFERENCE_MODELS.find(r=>r.block===m.block&&r.officialName===m.desired)!.key,CATALOG)?.fxid)),'every exact binding must have published ID/slots');
 if(row.effect==='wah')assert(report.unsupported.some(s=>s.includes('EXP')));
});
test('semantic names cover product aliases without inventing binary models',()=>{
 assert.deepEqual(matchEffects(['TS808','Fuzz Face','Phase 90','Uni-Vibe','CryBaby','Electric Mistress']),['overdrive','fuzz','wah','flanger','phaser','vibe']);
});
test('clean/fuzz dynamics and signature delay are retained, lead never implies delay',()=>{
 const mayo=SONG_INDEX.find(s=>s.title==='Mayonaise')!,a=songPlan(mayo,'clean'),b=songPlan(mayo,'rhythm');
 assert.equal(a.draft.blocks.find(b=>b.block==='DST')!.enabled,false);assert.equal(b.draft.blocks.find(b=>b.block==='DST')!.enabled,true);assert(!comparePresets(a.draft,b.draft).identical);
 assert.equal(a.report.intent.variantKind,'alternative');
 const streets=benchmarkPlan(BENCHMARK_CASES.find(x=>x.artist==='U2')!);assert(streets.report.intent.guitarTone.delay.enabled);assert.equal(streets.report.intent.guitarTone.delay.subdivision,'dotted-eighth');
 const lead=benchmarkPlan(BENCHMARK_CASES.find(x=>x.song==='Master of Puppets'&&x.role==='lead')!);assert(!lead.draft.blocks.find(b=>b.block==='DLY')!.enabled);
});
test('tempo-aware dotted eighth, no fake audio score or random diversity',()=>{
 const intent=intentFromSources('Timing fixture','Test','clean');Object.assign(intent.guitarTone.delay,{enabled:true,bpm:120,timeMs:null,subdivision:'dotted-eighth'});
 const a=synthesize(intent,'test'),b=synthesize(intent,'test');assert.equal(a.draft.blocks.find(b=>b.block==='DLY')!.params[1],375);assert(comparePresets(a.draft,b.draft).identical);assert.deepEqual(a,b);
});
test('matcher excludes bass and acoustic rigs, scores original family and gain together',()=>{
 const i=intentFromSources('Metal','Test','rhythm');i.guitarTone.ampFamily='mesa';i.guitarTone.gain=8;i.guitarTone.gainCharacter='distortion';
 const candidates=rankModels(i,'AMP');assert(candidates[0].model.basedOn.includes('Mesa'));assert(candidates.every(c=>!['bass','acoustic'].includes(c.model.modelFamily)));
});
test('strict ToneIntent rejects unknown capabilities, nonfinite EQ and forged hardware flags',()=>{
 const base=intentFromSources('Test','Test','rhythm');
 for(const mutate of [(i:any)=>i.midi=[240],(i:any)=>i.guitarTone.gain=NaN,(i:any)=>i.guitarTone.eqProfile.mid=Infinity,(i:any)=>i.guitarTone.effects=['magic'],(i:any)=>i.guitarTone.delay.timeMs=-1]){const i=structuredClone(base);mutate(i);assert.throws(()=>validateIntent(i));}
 const {report}=synthesize(base,'test');report.quality.hardwareTested=true as false;assert.throws(()=>validateEngineReport(report));
});
test('old saved presets remain immutable; a changed sound becomes a separate entry',async()=>{
 const store=new MemoryStore(),s=SONG_INDEX[0],a=songPlan(s,'rhythm'),old=await savePreset(store,a.draft,s.title,s.artist);
 const edited=structuredClone(a.draft);edited.volume--;const next=await savePreset(store,edited,s.title,s.artist,undefined,{kind:'dataset',engine:a.report,sourceUrls:[],uncertainty:'test'});
 assert.notEqual(old.id,next.id);assert.equal(next.provenance?.kind,'manual');assert.equal(next.provenance?.engine,undefined);await verifySaved(old);await verifySaved(next);
});

test('portfolio detects collapsed model chains for different targets, accepts legitimately similar rigs',()=>{
 const i=intentFromSources('A','A','clean'),a=synthesize(i,'A'),j=structuredClone(i);j.song='B';j.artist='B';
 const b=synthesize(j,'B');assert.equal(portfolioDiagnostics([a,b]).length,0);
 j.guitarTone.ampFamily='vox';const other=synthesize(j,'B');assert.equal(portfolioDiagnostics([a,other]).length,0);assert.equal(portfolioDiagnostics([a,{draft:a.draft,report:other.report}]).length,1);
});
