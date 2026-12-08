// SPDX-License-Identifier: GPL-3.0-only
// Device facts, software evidence and musical policy are deliberately separate.
import {BLOCKS,CATALOG,modelFor,type Catalog,type Block} from './catalog.ts';
import {PUBLISHED_BINDINGS,QUARANTINED_MODELS} from './published-profile.ts';
import files from '../data/gp50-file-bindings.json' with {type:'json'};
import {REFERENCE_MODELS} from './reference-catalog.ts';
import {validateOrder,validateFootswitches} from '../../vendor/gp5/prst.mjs';
import type {Draft} from './preset.ts';
import type {ToneIntent,EffectFamily} from './tone-engine.ts';

export const CAPABILITY_VERSION='gp50-capabilities-4';
export const FIXED_CORE:Block[]=['DST','NS','AMP','CAB','EQ'];
export const MOVABLE:Block[]=['NR','PRE','MOD','DLY','RVB'];
export const MAX_ACTIVE_BLOCKS=9;
export const CAPABILITY_SOURCES={
 manual:'https://res.diversitone.com/Uploads/wp/download/1787705999178.GP-50_Online%C2%A0Manual_EN_Firmware%20V1.1.0.pdf',
 effectList:'https://res.valeton.net/Uploads/wp/download/1765332901545.GP-50_Online%C2%A0Manual_EN_Firmware%20V1.0.5_251128.pdf',
 suiteMap:PUBLISHED_BINDINGS.source
};
export const MODEL_CAPABILITIES=PUBLISHED_BINDINGS.models.map(r=>({
 block:r.block as Block,fxid:r.fxid,name:r.name,origin:r.origin,parameters:r.parameters,
 documented:REFERENCE_MODELS.some(m=>m.block===r.block&&m.officialName===r.name),
 softwareVerified:!QUARANTINED_MODELS[r.name],hardwareTested:false as const,
 firmware:{modelListManual:'1.0.5',routingManual:'1.1.0',suiteVersion:null,protocolProfile:'1.1.0',deviceVerified:[] as string[]},
 blockedReason:QUARANTINED_MODELS[r.name]??null,sourceBlob:PUBLISHED_BINDINGS.sourceBlob
}));
export const FILE_CAPABILITIES=files.models.map(r=>({...r,enabled:false as const,hardwareTested:false as const,
 blockedReason:r.block==='NS'?'SnapTone slot address only; installed capture, hash and full-rig content unverified.':'User IR slot address only; installed IR and hash unverified.'}));
export const CONTROL_CAPABILITIES={
 footswitches:{documented:true,softwareVerified:true,hardwareTested:false,maxPerSwitch:3,exclusive:true,requiresPedalMode:true},
 expression:{documented:true,softwareVerified:false,hardwareTested:false,enabled:false,reason:'Calibration/controller mode and parameter-address semantics have no independent GP-50 fixture.'},
 snapTone:{documented:true,enabled:false,maxSlots:80,excludes:['AMP','CAB'],reason:'No verified installed device-file manifest or capture-content identity.'},
 userIR:{documented:true,enabled:false,maxSlots:20,reason:'No verified installed device-file manifest or IR content hash.'}
} as const;

// Existing schema-1 drafts keep their original catalog and bytes. No migration of sound data.
export function validateCapabilityCombination(d:Draft){
 if(d.blocks.filter(b=>b.enabled).length>MAX_ACTIVE_BLOCKS)throw Error('GP-50: höchstens neun Effektmodule gleichzeitig.');
 const active=(block:Block)=>d.blocks.some(b=>b.block===block&&b.enabled);
 if(active('NS')&&(active('AMP')||active('CAB')))throw Error('SnapTone schließt AMP und CAB aus.');
}
export function chainGroups(order:number[]):Block[][]{
 if(validateOrder(order))throw Error('Ungültige GP-50-Reihenfolge.');
 const result:Block[][]=[];
 for(const n of order){const b=BLOCKS[n];if(b===FIXED_CORE[0])result.push([...FIXED_CORE]);else if(!FIXED_CORE.includes(b))result.push([b]);}
 return result;
}
// A touch button moves one supported module past an entire core atomically.
export function moveModule(order:number[],block:Block,direction:-1|1):number[]{
 if(!MOVABLE.includes(block))throw Error('Der feste GP-50-Kern kann nicht verschoben werden.');
 const groups=chainGroups(order),index=groups.findIndex(g=>g[0]===block),to=index+direction;
 if(to<0||to>=groups.length)return [...order];
 [groups[index],groups[to]]=[groups[to],groups[index]];
 const next=groups.flat().map(b=>BLOCKS.indexOf(b));if(validateOrder(next))throw Error('Verschiebung nicht zulässig.');return next;
}
export function assignFootswitch(d:Draft,block:Block,assignment:'off'|'fs1'|'fs2'){
 const index=BLOCKS.indexOf(block),next={fs1:d.footswitches.fs1.filter(n=>n!==index),fs2:d.footswitches.fs2.filter(n=>n!==index)};
 if(assignment!=='off')next[assignment].push(index);
 next.fs1.sort((a,b)=>a-b);next.fs2.sort((a,b)=>a-b);
 if(validateFootswitches(next.fs1,next.fs2))throw Error('Maximal drei Module je Fußschalter; jedes Modul nur einmal.');
 return next;
}

// Choose audible signature effects before utility processing; never add a family for variety.
export function resolveEffectConflicts(i:ToneIntent){
 const groups:EffectFamily[][]=[['wah','pitch','octave','detune','boost','compressor'],['fuzz','distortion','overdrive'],['flanger','phaser','vibe','rotary','chorus','vibrato','tremolo']];
 const selected:EffectFamily[]=[],omitted:string[]=[];
 const specific:Partial<Record<EffectFamily,RegExp>>={wah:/cry.?baby|c-wah/,pitch:/whammy|harmoniz/,octave:/octav/,detune:/detun/,boost:/ep.?booster|micro.?amp|bb.?preamp/,compressor:/ross|keeley|dyna.?comp/,fuzz:/muff|fuzz/,distortion:/\brat\b|ds.?[12]|distortion\+/,overdrive:/ts.?808|ts.?9|tube.?screamer|sd.?1/,chorus:/small.?clone|ce.?[12]|arion/,flanger:/electric.?mistress|flanger/,phaser:/phase.?90|small.?stone/,vibe:/uni.?vibe|micro.?vibe/,rotary:/leslie/,vibrato:/vibrato/,tremolo:/tremulator/};
 const gear=i.originalGear.slice(1).join(' ').toLowerCase();
 for(const families of groups){
  const requested=families.filter(f=>i.guitarTone.effects.includes(f));
  // A stated fuzz character must survive even if generic distortion is also listed.
  requested.sort((a,b)=>Number(b==='fuzz'&&i.guitarTone.gainCharacter==='fuzz')-Number(a==='fuzz'&&i.guitarTone.gainCharacter==='fuzz')||Number(!!specific[b]?.test(gear))-Number(!!specific[a]?.test(gear))||families.indexOf(a)-families.indexOf(b));
  if(requested[0])selected.push(requested[0]);
  for(const f of requested.slice(1))omitted.push('Blockkonflikt: '+f+' entfällt zugunsten von '+requested[0]+' (ein Modell je Block; Signatur vor Zusatzbearbeitung).');
 }
 return{selected,omitted};
}

export function planSignalPath(d:Draft,i:ToneIntent,catalog:Catalog=CATALOG){
 const rationale:string[]=[],warnings:string[]=[],before:Block[]=['NR','PRE'],after:Block[]=[];
 const gear=i.originalGear.join(' ').toLowerCase();
 const beforeGain=(name:string)=>gear.split(/[.;\n]/).filter(s=>! /\b(?:no|not|never|without|touring|later)\b/.test(s)).some(s=>new RegExp(name+'.{0,35}(?:before|into|ahead of).{0,20}(?:amp|gain|fuzz|distortion)').test(s));
 const active=(block:Block)=>d.blocks.find(b=>b.block===block)!;
 const mod=active('MOD'),family=REFERENCE_MODELS.find(m=>m.block==='MOD'&&m.officialName===modelFor(catalog,mod.modelKey)?.title)?.modelFamily;
 const preMod=mod.enabled&&(beforeGain('(?:phaser|flanger|vibe|modulation)')||(['phaser','vibe'].includes(family??'')&&!/post.?gain|after.{0,15}(?:amp|distortion)/.test(gear)));
 if(preMod){before.push('MOD');rationale.push('Modulation vor dem festen Gain-Kern: '+family+' färbt die Verzerrung; musikalische Routingentscheidung, kein gemessener Studioaufbau.');}
 else{after.push('MOD');if(mod.enabled)rationale.push('Modulation nach AMP/CAB/EQ erhält klare Tonhöhen-/Lautstärkebewegung.');}
 for(const block of ['DLY','RVB'] as Block[]){
  const name=block==='DLY'?'delay':'reverb';
  if(active(block).enabled&&beforeGain(name)){
   before.push(block);rationale.push(block+' vor Gain nach expliziter Referenzangabe; verzerrte Wiederholungen/Hallfahnen.');
  }else{after.push(block);if(active(block).enabled)rationale.push(block+' nach Gain für klare '+(block==='DLY'?'Wiederholungen.':'Hallfahnen.'));}
 }
 // A compressor before fuzz changes pick dynamics. Disclose, never claim transparency.
 if(active('PRE').enabled&&i.guitarTone.effects.includes('compressor')&&i.guitarTone.gainCharacter==='fuzz')warnings.push('Kompressor vor Fuzz verändert Anschlag und Volume-Poti-Reaktion; vor Ort vergleichen.');
 if(active('PRE').enabled)rationale.push('PRE vor Gain: Kompressor/Boost/Filter/Pitch nutzen den Gitarrenanschlag; PRE-Effekte teilen einen Block.');
 const order=[...before,...FIXED_CORE,...after].map(b=>BLOCKS.indexOf(b));if(validateOrder(order))throw Error('Routingplan verletzt GP-50-Blockgrenzen.');d.order=order;
 // Assign useful active effects only. Global pedal mode is not changed remotely.
 const fs1=(['DST','PRE'] as Block[]).filter(b=>active(b).enabled).map(b=>BLOCKS.indexOf(b)).sort((a,b)=>a-b);
 const fs2=(['MOD','DLY','RVB'] as Block[]).filter(b=>active(b).enabled).map(b=>BLOCKS.indexOf(b));
 d.footswitches={fs1,fs2};rationale.push('FS1: vorgeschaltete Effekte; FS2: Modulation/Delay/Hall. Wirksam im Pedal Mode des GP-50; globale Betriebsart unverändert.');
 validateCapabilityCombination(d);return{rationale,warnings};
}

// Gain policy uses control units, not invented dB/SPL predictions. Audio remains unmeasured.
export function gainStaging(i:ToneIntent){
 const t=i.guitarTone,fuzz=t.gainCharacter==='fuzz',overdrive=t.effects.includes('overdrive'),distortion=t.effects.includes('distortion');
 const gain=t.gainCharacter==='clean'?t.gain*10:fuzz?22+t.gain*1.8:distortion?24+t.gain*2:overdrive?Math.min(75,t.gain*9):t.gain*10;
 const gainStages=Number(t.gain>4)+Number(fuzz||overdrive||distortion)+Number(t.effects.includes('boost'));
 return{ampGain:gain,level:gainStages>=3?42:48,volume:gainStages>=3?42:45,rationale:'Gain-Staging: '+gainStages+' angeforderte Gain-Stufen; Amp-Gain '+Math.round(gain)+', Stufenpegel '+(gainStages>=3?42:48)+'. Konservative Reglerwerte; Headroom/Lautheit sind nicht gemessen.'};
}

export function aiCapabilityContext(){
 const enabled=new Set(CATALOG.models.filter(m=>m.canEnable).map(m=>m.block+':'+m.title));
 const names=(block:Block)=>REFERENCE_MODELS.filter(m=>m.block===block&&enabled.has(block+':'+m.officialName)&&!m.modelFamily.includes('capture')).map(m=>m.officialName+' ('+m.modelFamily+(m.basedOn.startsWith('Manufacturer')?'':'; '+m.basedOn)+')');
 return{version:CAPABILITY_VERSION,nativeModels:CATALOG.models.filter(m=>m.canEnable).length,
  amps:names('AMP'),effects:{PRE:names('PRE'),DST:names('DST'),MOD:names('MOD'),DLY:names('DLY'),RVB:names('RVB')},
  cabinets:'Matched factory combo/4x12/bass/acoustic models; engine selects the actual AMP/CAB pair.',
  constraints:['One model per block; PRE compressor/boost/wah/pitch compete. DST fuzz/OD/distortion compete. MOD effects compete. One delay and one reverb.',
   'At most nine active blocks. Fixed contiguous DST→NS→AMP→CAB→EQ; movable NR/PRE/MOD/DLY/RVB.',
   'SnapTone excludes AMP/CAB but is locked: no installed captures verified. User IR and EXP locked. No claimed hardware/listening tests.',
   'Return ToneIntent only, no FXIDs/parameters/order. Report original equipment and uncertainty; approximations do not prove the recording rig.',
   'Use only requested/sourced effects. No artificial preset diversity. Nonstandard routing only when originalGear evidence explicitly supports it.']};
}
