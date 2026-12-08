// SPDX-License-Identifier: GPL-3.0-only
import {test} from 'node:test';import assert from 'node:assert/strict';
import {CATALOG,LEGACY_CATALOG} from '../src/core/catalog.ts';
import {SONG_INDEX,songPlan,customSong} from '../src/core/tone-library.ts';
import {comparePresets,sonicRecipe,intentFromSources,synthesize,ENGINE_VERSION} from '../src/core/tone-engine.ts';
import {savePreset,verifySaved} from '../src/core/library.ts';import {MemoryStore} from '../src/core/storage.ts';
import {compile,initialDraft} from '../src/core/preset.ts';import {provenanceForDraft} from '../src/core/generation.ts';
const plan=(title:string,role:'rhythm'|'lead'|'clean'='rhythm')=>songPlan(SONG_INDEX.find(s=>s.title===title)!,role);
test('opposed clean, amp high-gain, fuzz and rhythmic-delay recipes differ in encoded algorithms',()=>{
 const iris=plan('Iris'),numb=plan('Numb'),mayo=plan('Mayonaise'),streets=plan('Where the Streets Have No Name');
 assert.equal(iris.draft.blocks[3].modelKey,'amp-match-cl');assert.equal(iris.draft.blocks[2].enabled,false);
 assert.equal(numb.draft.blocks[3].modelKey,'amp-mess-dualm');assert.equal(numb.draft.blocks[2].enabled,false);assert.equal(numb.draft.blocks[4].modelKey,'cab-mess-4x12');
 assert.equal(mayo.draft.blocks[2].modelKey,'dst-sora-fuzz');assert(mayo.report.unsupported.some(s=>/Big Muff/.test(s)));
 assert.equal(streets.draft.blocks[3].modelKey,'amp-foxy-30n');assert(streets.draft.blocks[7].enabled);
 for(const [a,b]of [[iris,numb],[iris,mayo],[numb,mayo],[iris,streets]]){assert(!comparePresets(a.draft,b.draft).nearIdentical);assert.notDeepEqual(sonicRecipe(a.draft),sonicRecipe(b.draft));assert.notDeepEqual(compile(a.draft),compile(b.draft));}
});
test('source negations, pedal-vs-amp, specific equipment and main amp precedence survive conversion',()=>{
 const funk=plan("Can't Stop"),acdc=plan('Back in Black'),mayer=plan('Slow Dancing in a Burning Room'),muse=plan('Supermassive Black Hole');
 assert(!funk.draft.blocks[2].enabled);assert(!funk.draft.blocks[6].enabled);assert(!funk.draft.blocks[8].enabled);assert(funk.draft.blocks[1].enabled);
 assert.equal(acdc.draft.blocks[3].modelKey,'amp-uk-50jp');assert(!acdc.draft.blocks[2].enabled);assert.equal(acdc.draft.blocks[4].modelKey,'cab-uk-grn-4x12');
 assert.equal(mayer.report.intent.guitarTone.ampFamily,'boutique');assert(mayer.report.unsupported.some(s=>/Familienannäherung/.test(s)));
 assert.equal(muse.report.intent.guitarTone.gainCharacter,'fuzz');assert.equal(muse.draft.blocks[2].modelKey,'dst-sora-fuzz');assert(muse.report.intent.uncertainties.some(s=>s.includes('Ableitung')));
});
test('similarity ignores metadata/inactive knobs, includes PRE, NR, active order, levels and timing',()=>{
 const a=plan('Iris').draft,b=structuredClone(a);b.shortName='Other';b.songId='other';b.variant='lead';b.bpm=200;b.footswitches={fs1:[1],fs2:[2]};b.blocks[2].params[0]++;
 assert(comparePresets(a,b).identical);b.volume+=2;assert(!comparePresets(a,b).identical);
 const c=structuredClone(a);c.blocks[1].enabled=true;assert(!comparePresets(a,c).nearIdentical);
 const d=structuredClone(a);d.order=[1,0,2,9,3,4,5,6,7,8];assert(comparePresets(a,d).identical); // both PRE/NR off
 const e=plan('Where the Streets Have No Name').draft,f=structuredClone(e);f.blocks[7].params[1]+=200;assert(!comparePresets(e,f).identical);
});
test('unknown songs remain explicitly unsourced, role alone adds no lead delay',()=>{
 const i=intentFromSources('No evidence','Artist','lead');assert.equal(i.variantKind,'alternative');assert.equal(i.references.length,0);const p=synthesize(i,customSong(i.song,i.artist).id);assert(!p.draft.blocks[7].enabled);assert(p.report.unsupported.some(s=>/Keine überprüfbare/.test(s)));
});
test('legacy catalogs/bytes remain loadable and separate versions never overwrite provenance',async()=>{
 const store=new MemoryStore(),old=initialDraft('legacy',LEGACY_CATALOG);const entry=await savePreset(store,old,'Old','Artist',LEGACY_CATALOG,{kind:'dataset',sourceUrls:[],uncertainty:'Old snapshot'});const before=JSON.stringify(entry);
 await verifySaved(entry);assert.equal(provenanceForDraft(entry.provenance!,old,LEGACY_CATALOG).kind,'dataset');
 const next=plan('Iris'),saved=await savePreset(store,next.draft,'Old','Artist',CATALOG,{kind:'dataset',sourceUrls:[],uncertainty:'New',engine:next.report});assert.notEqual(saved.id,entry.id);assert.equal(JSON.stringify((await store.get<any[]>('library'))!.find(p=>p.id===entry.id)),before);assert.equal(saved.provenance?.engine?.version,ENGINE_VERSION);
});
test('a supported closer Mesa alternative beats a generic clean fixture and is disclosed',()=>{
 const i=intentFromSources('High gain','QA','rhythm');i.guitarTone.ampFamily='mesa';i.guitarTone.gainCharacter='distortion';i.guitarTone.gain=8;i.guitarTone.cabinetCharacter='4x12';
 const c=structuredClone(CATALOG);c.models.find(m=>m.title==='Mess DualM')!.canEnable=false;const p=synthesize(i,'missing-modern',c);assert.equal(p.draft.blocks[3].modelKey,'amp-mess-dualv');assert(p.report.matches.some(m=>m.block==='AMP'&&!m.exact));assert(p.report.unsupported.some(s=>s.includes('Mess DualM')));
});
test('inconsistent AI analysis cannot silently lose a requested fuzz or add distortion to clean',()=>{
 const a=intentFromSources('Bad','AI','clean');a.guitarTone.gainCharacter='fuzz';assert.throws(()=>synthesize(a,'bad'),/widersprechen/);
 const b=intentFromSources('Bad','AI','clean');b.guitarTone.effects=['distortion'];assert.throws(()=>synthesize(b,'bad'),/widersprechen/);
});
test('specific supported pedals and amp channels beat generic family choices; signature delay survives an alternative role',()=>{
 const base=intentFromSources('Mapping','QA','rhythm');Object.assign(base,{originalGear:['Marshall JTM45','Boss DS-1 into amp']});Object.assign(base.guitarTone,{ampFamily:'marshall',gainCharacter:'distortion',gain:6,effects:['distortion']});const p=synthesize(base,'mapped');assert.equal(p.draft.blocks[3].modelKey,'amp-uk-45');assert.equal(p.draft.blocks[2].modelKey,'dst-sm-dist');
 const lead=plan('Where the Streets Have No Name','lead');assert.equal(lead.report.intent.variantKind,'alternative');assert(lead.draft.blocks[7].enabled);
});
test('a dual-delay range is not misparsed as the short-delay upper bound',()=>{const p=plan('Where the Streets Have No Name');assert.equal(p.draft.blocks[7].params[1],400);assert(p.report.unsupported.some(s=>s.includes('zwei Delaystufen')));assert(p.report.intent.uncertainties.some(s=>s.includes('Bereich gemittelt')));});
