import {test} from 'node:test';
import assert from 'node:assert/strict';
import {SONG_INDEX,songPlan} from '../src/core/tone-library.ts';
import {compile,decodeStrict} from '../src/core/preset.ts';
import {intentFromSources,ENGINE_VERSION,evaluateQuality} from '../src/core/tone-engine.ts';
import {freshSongSelection,isLegacyPreset} from '../src/core/selection.ts';
import {customSong} from '../src/core/tone-library.ts';
import {savePreset,verifySaved} from '../src/core/library.ts';
import {MemoryStore} from '../src/core/storage.ts';
import {GenerationService,MemoryLedger,generationConfig} from '../server/generation-service.ts';
import {buildInfo} from '../scripts/build-info.ts';

const iris=SONG_INDEX.find(s=>s.title==='Iris'&&s.artist==='Goo Goo Dolls')!;
for(const role of ['clean','rhythm','lead'] as const)test('Iris / '+role+': clean source, no invented RAT or lead delay, exact roundtrip',()=>{
 const {draft,report}=songPlan(iris,role);
 assert.equal(report.intent.guitarTone.gainCharacter,'clean');
 for(const block of ['DST','DLY','NR'])assert.equal(draft.blocks.find(b=>b.block===block)!.enabled,false);
 assert.equal(draft.blocks.find(b=>b.block==='AMP')!.modelKey,'amp-match-cl');
 assert.equal(report.intent.variantKind,role==='lead'?'alternative':'song-reference');
 assert(report.matches.some(m=>m.desired==='Match CL'&&m.exact));
 assert(report.intent.originalGear.join(' ').includes('B D D D D D'));
 assert.deepEqual(compile(decodeStrict(compile(draft))),compile(draft));
});
test('Iris server path uses dataset with no model call, even in offline mode',async()=>{
 const ledger=new MemoryLedger(),service=new GenerationService(generationConfig({}),ledger,async()=>{throw Error('No paid network allowed');});
 const result=await service.plan({title:'Iris',artist:'Goo Goo Dolls',variant:'lead'});
 assert.equal(result.provenance.kind,'dataset');assert.equal(result.provenance.engine?.intent.variantKind,'alternative');
 assert(!result.draft.blocks.find(b=>b.block==='DLY')!.enabled);assert.equal(ledger.value.requests,0);
 const status=await service.status();assert.equal(status.engineVersion,ENGINE_VERSION);assert.equal(status.researchEnabled,false);
});
test('explicit regeneration uses current engine and preserves original saved preset byte for byte',async()=>{
 const store=new MemoryStore(),plan=songPlan(iris,'lead');
 const old=await savePreset(store,plan.draft,iris.title,iris.artist,undefined,{kind:'dataset',sourceUrls:[],uncertainty:'Legacy entry'});
 const before=JSON.stringify(await store.get('library'));assert(isLegacyPreset(old));
 const fresh=freshSongSelection(iris,'lead');assert.equal(fresh.provenance.engine?.version,ENGINE_VERSION);
 assert.equal(JSON.stringify(await store.get('library')),before);await verifySaved(old);
 assert.equal(fresh.provenance.engine?.draftSignature,JSON.stringify(fresh.draft));
});
test('unknown title produces explicit unanalysed starting point, never a song-reference report',()=>{
 const fresh=freshSongSelection(customSong('Totally new song','Unknown artist'),'lead');
 assert.equal(fresh.provenance.kind,'manual');assert.equal(fresh.provenance.engine,undefined);
 assert.match(fresh.provenance.uncertainty,/Noch kein Songpreset/);
});
test('delay timing declared in effect field is interpreted, not just gear prose',()=>{
 const source=structuredClone(iris.tones[0]);source.effects=['Tape Delay 450 ms, dotted eighth, 100 bpm'];
 const intent=intentFromSources(source.song,source.artist,'rhythm',[source]);
 assert.equal(intent.guitarTone.delay.timeMs,450);assert.equal(intent.guitarTone.delay.bpm,100);
 assert.equal(intent.guitarTone.delay.subdivision,'dotted-eighth');assert.equal(intent.guitarTone.delay.style,'tape');
});
test('public build identity exposes only validated commit and versions, never environment secrets',()=>{
 const info=buildInfo({VERCEL_GIT_COMMIT_SHA:'a'.repeat(40),VERCEL_ENV:'production',OPENROUTER_API_KEY:'SECRET'});
 assert.equal(info.commit,'a'.repeat(40));assert.equal(info.environment,'production');assert.equal(info.engine,ENGINE_VERSION);
 assert(!JSON.stringify(info).includes('SECRET'));assert.equal(buildInfo({VERCEL_GIT_COMMIT_SHA:'bad'}).commit,null);
});

 test('quality evaluator catches clean gain and sourced timing violations despite valid binary format',()=>{
 const plan=songPlan(iris,'clean'),loud=structuredClone(plan.draft);loud.blocks.find(b=>b.block==='AMP')!.params[0]=70;compile(loud);
 assert(evaluateQuality(plan.report.intent,loud).issues.some(s=>s.includes('zu viel Amp-Gain')));
 const source=structuredClone(iris.tones[0]);source.effects=['Digital Delay 450 ms'];
 const intent=intentFromSources(source.song,source.artist,'rhythm',[source]);
 const draft=structuredClone(plan.draft);const delay=draft.blocks.find(b=>b.block==='DLY')!;delay.enabled=true;delay.params[1]=600;compile(draft);
 assert(evaluateQuality(intent,draft).issues.some(s=>s.includes('belegten Timing')));
 });
