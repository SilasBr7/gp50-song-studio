// SPDX-License-Identifier: GPL-3.0-only
import raw from '../data/guitar-tones.json' with {type:'json'};
export const TONE_LICENSE={name:'GuitarToneAdapt',url:'https://guitartoneadapt.com',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',revision:'2add50ed43d51f4443c929a52f9d279096ae252a',changes:'Gruppiert, Bass ausgeschlossen; GP-50-Rezepte sind eigene begrenzte Annäherungen.'};
export type Tone={song:string;artist:string;genre:string;era:string;tone_type:string;part:string;amp_settings:Record<string,number>;original_gear:{amp:string;guitar:string;notes:string};effects:string[];pickup:string;confidence:number|'medium'|'high';sources:string[];url:string};
export function safeSource(value:string):boolean{try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password&&!['localhost','127.0.0.1','[::1]'].includes(u.hostname);}catch{return false;}}
export function parseToneDataset(input:unknown):Tone[]{
 if(!Array.isArray(input)||input.length>10000)throw Error('Tone-Daten: Array erwartet.');
 return input.map((value,index)=>{
  const r=value as Tone,fail=()=>{throw Error(`Tone-Daten: ungültiger Eintrag ${index}.`);};
  if(!r||typeof r!=='object'||Array.isArray(r))return fail();
  for(const key of ['song','artist','genre','era','tone_type','part','pickup','url'] as const)if(typeof r[key]!=='string'||(['song','artist','tone_type','part','url'].includes(key)&&!r[key].trim())||r[key].length>500)return fail();
  if(!['distorted','clean','overdriven','bass'].includes(r.tone_type)||!safeSource(r.url)||new URL(r.url).hostname!=='guitartoneadapt.com')return fail();
  if(!(typeof r.confidence==='number'&&Number.isFinite(r.confidence)&&r.confidence>=0&&r.confidence<=1)&&!['medium','high'].includes(String(r.confidence)))return fail();
  if(!r.original_gear||['amp','guitar','notes'].some(k=>typeof r.original_gear[k as keyof Tone['original_gear']]!=='string'||r.original_gear[k as keyof Tone['original_gear']].length>2000))return fail();
  if(!r.amp_settings||typeof r.amp_settings!=='object'||Array.isArray(r.amp_settings)||['gain','bass','mid','treble','presence'].some(k=>!(k in r.amp_settings)))return fail();
  for(const [k,v] of Object.entries(r.amp_settings))if(!['gain','bass','mid','treble','presence','reverb'].includes(k)||typeof v!=='number'||!Number.isFinite(v)||v<0||v>10)return fail();
  for(const k of ['effects','sources'] as const)if(!Array.isArray(r[k])||r[k].length>30||r[k].some(v=>typeof v!=='string'||v.length>2000))return fail();
  // Non-URL citations stay visible as plain text, never fetched or turned into links.
  return structuredClone(r);
 });
}
export const TONES=parseToneDataset(raw).filter(t=>t.tone_type!=='bass');
