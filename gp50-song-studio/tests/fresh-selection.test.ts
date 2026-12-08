// SPDX-License-Identifier: GPL-3.0-only
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {CATALOG} from '../src/core/catalog.ts';
import {SONG_INDEX,customSong,songPlan,songKey} from '../src/core/tone-library.ts';
import {recipe,normalize} from '../src/core/songs.ts';
import {freshSongSelection,songSelection} from '../src/core/selection.ts';
import {ENGINE_VERSION} from '../src/core/tone-engine.ts';
import {compile} from '../src/core/preset.ts';
import {savePreset,verifySaved} from '../src/core/library.ts';
import {MemoryStore} from '../src/core/storage.ts';
import {GenerationService,MemoryLedger,generationConfig} from '../server/generation-service.ts';

const numb=SONG_INDEX.find(s=>s.id==='numb')!;
for(const role of ['clean','rhythm','lead'] as const){
 test(`Numb ${role}: saved current/legacy presets cannot replace a fresh catalog calculation`,async()=>{
  const store=new MemoryStore(),baseline=songPlan(numb,role),edited=structuredClone(baseline.draft);edited.volume=13;
  const saved=await savePreset(store,edited,numb.title,numb.artist,undefined,{kind:'manual',sourceUrls:[],uncertainty:'Old user edit'});
  await store.set('active-transaction',{backup:'must survive'});
  const before=JSON.stringify([...store.data]);
  for(const p of [saved,{...saved,provenance:{kind:'dataset' as const,sourceUrls:[],uncertainty:'Current engine',engine:{...baseline.report,draftSignature:JSON.stringify(saved.draft)}}}]){
   const selected=songSelection(numb,role,[p]);assert.equal(selected.kind,'fresh');
   if(selected.kind!=='fresh')throw Error('Catalog selected a saved preset');
   assert.equal(selected.provenance.engine?.version,ENGINE_VERSION);
   assert.equal(selected.provenance.engine?.draftSignature,JSON.stringify(selected.draft));
   assert.deepEqual(compile(selected.draft),compile(baseline.draft));assert.notEqual(selected.draft.volume,13);
  }
  assert.equal(JSON.stringify([...store.data]),before);await verifySaved(saved);
 });
 test(`Numb ${role}: changing source evidence changes fresh output, no baked recipe wins`,()=>{
  const changed=structuredClone(numb);changed.tones[0].amp_settings.gain=1;changed.tones[0].amp_settings.bass=2;
  changed.tones[0].original_gear.amp='Fender Twin';
  const a=freshSongSelection(numb,role),b=freshSongSelection(changed,role);
  assert.notDeepEqual(compile(a.draft),compile(b.draft));assert.equal(b.provenance.engine?.intent.guitarTone.ampFamily,'fender');
  a.draft.blocks[3].params[0]=0;
  assert.deepEqual(compile(freshSongSelection(numb,role).draft),compile(songPlan(numb,role).draft));
 });
}
test('compatibility recipes share actual sources with catalog V4 for both priority songs and every part',()=>{
 for(const song of SONG_INDEX.slice(0,2))for(const role of ['clean','rhythm','lead'] as const)
  assert.deepEqual(compile(recipe(song.id,role)),compile(songPlan(song,role).draft));
});
test('Numb rhythm identical to reported old values is valid deterministic fresh synthesis',()=>{
 const a=freshSongSelection(numb,'rhythm'),b=freshSongSelection(numb,'rhythm');
 assert.notEqual(a.draft,b.draft);assert.deepEqual(compile(a.draft),compile(b.draft));
 assert.deepEqual(a.draft.blocks[3].params,[80,60,48,60,45,65,0,0]);
 assert.equal(a.draft.blocks[3].modelKey,'amp-mess-dualm');
 assert.equal(a.provenance.engine?.intent.guitarTone.gain,8);
});
test('all 1163 catalog songs and 3489 parts select fresh V4; custom saved AI/manual parts still load',async()=>{
 assert.equal(SONG_INDEX.length,1163);
 for(const song of SONG_INDEX)for(const role of ['clean','rhythm','lead'] as const){
  const selected=songSelection(song,role,[]);assert.equal(selected.kind,'fresh');
  if(selected.kind==='fresh'){assert.equal(selected.draft.variant,role);assert.equal(selected.provenance.engine?.version,ENGINE_VERSION);assert.equal(compile(selected.draft).length,552);}
 }
 const custom=customSong('User song','User artist'),saved=await savePreset(new MemoryStore(),songPlan(custom,'lead').draft,custom.title,custom.artist);
 assert.deepEqual(songSelection(custom,'lead',[saved]),{kind:'saved',saved});
});
test('known server references bypass even a current-key stale cache without ledger writes or paid requests',async()=>{
 const ledger=new MemoryLedger(),config=generationConfig({GENERATION_MODE:'mock'});
 for(const title of ['Numb','Mayonaise','Iris'])for(const role of ['clean','rhythm','lead'] as const){
  const song=SONG_INDEX.find(s=>s.title===title)!,input={title:song.title,artist:song.artist,variant:role};
  const old=structuredClone(songPlan(song,role).draft);old.songId=songKey(input.title,input.artist);old.volume=13;
  const exactKey=createHash('sha256').update(JSON.stringify([normalize(input.title),normalize(input.artist),role,CATALOG.revision,config.mode,ENGINE_VERSION,false])).digest('hex');
  ledger.value.cache[exactKey]={draft:old,cacheHit:false,provenance:{kind:'manual',sourceUrls:[],uncertainty:'Stale recipe'}};
  const before=JSON.stringify(ledger.value);
  const service=new GenerationService(config,ledger,async()=>{throw Error('Paid network forbidden');});
  const result=await service.plan(input);assert.equal(result.cacheHit,false);assert.notEqual(result.draft.volume,13);
  assert.equal(result.provenance.engine?.version,ENGINE_VERSION);assert.equal(JSON.stringify(ledger.value),before);
 }
});
