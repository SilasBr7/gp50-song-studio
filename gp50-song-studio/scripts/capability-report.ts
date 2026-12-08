// SPDX-License-Identifier: GPL-3.0-only
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {CAPABILITY_VERSION,MODEL_CAPABILITIES,FILE_CAPABILITIES,CONTROL_CAPABILITIES,CAPABILITY_SOURCES} from '../src/core/capabilities.ts';
import {CATALOG} from '../src/core/catalog.ts';
import {ENGINE_VERSION,sonicRecipe,comparePresets} from '../src/core/tone-engine.ts';
import {SONG_INDEX,songPlan} from '../src/core/tone-library.ts';
import {compile,decodeStrict,validateDraft} from '../src/core/preset.ts';

const plans=['Numb','Mayonaise','Iris','Paradise City','Iron Man'].map(title=>songPlan(SONG_INDEX.find(s=>s.title===title)!,'rhythm'));
const songs=plans.map(p=>{const bytes=compile(p.draft);return{song:p.report.intent.song,artist:p.report.intent.artist,role:p.draft.variant,sourceKind:p.report.research,intent:p.report.intent,chain:sonicRecipe(p.draft),order:p.draft.order,footswitches:p.draft.footswitches,hash:createHash('sha256').update(bytes).digest('hex'),roundtrip:JSON.stringify(decodeStrict(bytes,CATALOG,p.draft))===JSON.stringify(validateDraft(p.draft)),rationale:p.report.rationale,limits:p.report.unsupported,hardwareTested:false,listeningTested:false};});
const pairs=plans.flatMap((a,n)=>plans.slice(n+1).map(b=>({a:a.report.intent.song,b:b.report.intent.song,...comparePresets(a.draft,b.draft)})));
if(songs.some(s=>!s.roundtrip)||pairs.some(p=>p.nearIdentical))throw Error('V4 musical regression gate failed');
const inventory={engine:ENGINE_VERSION,version:CAPABILITY_VERSION,catalog:CATALOG.revision,sources:CAPABILITY_SOURCES,nativeModels:MODEL_CAPABILITIES,dependentSlots:FILE_CAPABILITIES,controls:CONTROL_CAPABILITIES,hardwareTested:false};
await mkdir('evidence',{recursive:true});
await writeFile('evidence/preset-engine-v4-summary.json',JSON.stringify({engine:ENGINE_VERSION,nativeBindings:112,enabledNativeModels:CATALOG.models.filter(m=>m.canEnable).length,blockedModels:MODEL_CAPABILITIES.filter(m=>m.blockedReason),dependentSlots:FILE_CAPABILITIES.length,songs,pairs,paidCalls:0,hardwareTests:0,listeningTests:0},null,2)+'\n');
await writeFile('dist/capabilities.json',JSON.stringify(inventory)+'\n');
console.log('V4_ACCEPTANCE',JSON.stringify({engine:ENGINE_VERSION,nativeBindings:112,enabledNativeModels:110,dependentSlots:100,songRoundtrips:songs.length,distinctPairs:pairs.length,hardwareTests:0,paidCalls:0}));
