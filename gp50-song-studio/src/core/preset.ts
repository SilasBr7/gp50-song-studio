// SPDX-License-Identifier: GPL-3.0-only
import {CATALOG,BLOCKS,modelFor,DEFAULT_KEYS,type Block,type Catalog} from './catalog.ts';
import {applyEdits,blankGp50Prst,parsePrst,DEVICES,validateOrder,validateFootswitches,EXP_DEFAULTS} from '../../vendor/gp5/prst.mjs';
import {validateCapabilityCombination} from './capabilities.ts';
export type Variant='clean'|'rhythm'|'lead';
export type Draft={schemaVersion:1; target:'gp50'; catalogRevision:string; songId:string; shortName:string; variant:Variant; output:'pa'|'cube'; volume:number; bpm:number; order:number[]; footswitches:{fs1:number[];fs2:number[]}; blocks:{block:Block;modelKey:string;enabled:boolean;params:number[]}[]};
export type Artifact={draft:Draft;bytes:Uint8Array;sha256:string;catalogRevision:string;compiler:'1.0.0';dependencies:[]};
const fail=(reason:string):never=>{throw Error(reason)};
function shape(o:unknown,keys:string[],label:string){if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).sort().join('|')!==[...keys].sort().join('|'))fail(label+': unbekannte oder fehlende Felder.');}
export function validateDraft(input:unknown,catalog:Catalog=CATALOG):Draft{
 shape(input,['schemaVersion','target','catalogRevision','songId','shortName','variant','output','volume','bpm','order','footswitches','blocks'],'Preset');
 const d=input as Draft;
 if(d.schemaVersion!==1||d.target!=='gp50'||d.catalogRevision!==catalog.revision)fail('Unbekanntes Geräte-/Katalogprofil.');
 if(typeof d.songId!=='string'||d.songId.length<1||d.songId.length>160||!['clean','rhythm','lead'].includes(d.variant)||!['pa','cube'].includes(d.output))fail('Song, Variante oder Ausgang ungültig.');
 if(typeof d.shortName!=='string'||!/^[\x20-\x7e]{1,10}$/.test(d.shortName)||d.shortName!==d.shortName.trim())fail('Presetname: 1–10 druckbare ASCII-Zeichen.');
 if(!Number.isInteger(d.volume)||d.volume<0||d.volume>65||!Number.isInteger(d.bpm)||d.bpm<40||d.bpm>260)fail('Pegel/Tempo außerhalb des sicheren Geräteprofils.');
 if(validateOrder(d.order))fail('Ungültige Reihenfolge: DST → NS → AMP → CAB → EQ bleibt zusammen.');
 shape(d.footswitches,['fs1','fs2'],'Fußschalter');
 if(validateFootswitches(d.footswitches.fs1,d.footswitches.fs2))fail('Fußschalter: maximal drei Blöcke je Schalter, keine Doppelbelegung.');
 if(!Array.isArray(d.blocks)||d.blocks.length!==10)fail('Genau zehn eindeutige Blöcke sind erforderlich.');
 const seen=new Set();
 for(const b of d.blocks){
  shape(b,['block','modelKey','enabled','params'],'Block');
  if(!BLOCKS.includes(b.block)||seen.has(b.block))fail('Unbekannter oder doppelter Block.');seen.add(b.block);
  const m=modelFor(catalog,b.modelKey);if(!m||m.block!==b.block)throw Error('Unbekanntes Modell oder falscher Block: '+b.modelKey);
  if(typeof b.enabled!=='boolean'||(!m.canEnable&&b.enabled))fail('Dieses Modell darf im MVP nicht eingeschaltet werden.');
  if(!Array.isArray(b.params)||b.params.length!==8)fail('Acht explizite Parameter pro Block erforderlich.');
  b.params.forEach((v,i)=>{const p=m.params[i];const step=(v-p.min)/p.step;if(typeof v!=='number'||!Number.isFinite(v)||v<p.min-1e-6||v>p.max+1e-6||Math.abs(step-Math.round(step))>1e-4)fail(`${b.block} / ${p.label}: ungültiger Wert ${v}.`)});
 }
 if(!d.blocks.find(b=>b.block==='AMP')?.enabled||!d.blocks.find(b=>b.block==='CAB')?.enabled)fail('PA und CUBE Line In benötigen in diesem Profil AMP und CAB.');
 validateCapabilityCombination(d);
 // JSON object key order carries no preset meaning. Postgres JSONB reorders
 // keys, so rebuild every object in one canonical order before comparison.
 return{schemaVersion:1,target:'gp50',catalogRevision:d.catalogRevision,songId:d.songId,shortName:d.shortName,variant:d.variant,output:d.output,volume:d.volume,bpm:d.bpm,order:[...d.order],footswitches:{fs1:[...d.footswitches.fs1],fs2:[...d.footswitches.fs2]},blocks:BLOCKS.map(block=>{const b=d.blocks.find(b=>b.block===block)!;return{block:b.block,modelKey:b.modelKey,enabled:b.enabled,params:b.params.map(Math.fround)};})};
}
export function initialDraft(songId='manual',catalog:Catalog=CATALOG):Draft{
 return {schemaVersion:1,target:'gp50',catalogRevision:catalog.revision,songId,shortName:'My Sound',variant:'rhythm',output:'pa',volume:45,bpm:120,order:[0,1,2,9,3,4,5,6,7,8],footswitches:{fs1:[2],fs2:[7]},blocks:BLOCKS.map((block,i)=>{const m=modelFor(catalog,DEFAULT_KEYS[i])??catalog.models.find(m=>m.block===block)!;return{block,modelKey:m.key,enabled:block==='AMP'||block==='CAB',params:m.params.map(p=>p.default)}})};
}
function encodeDraft(d:Draft,c:Catalog){return applyEdits(blankGp50Prst(d.shortName),{name:d.shortName,volume:d.volume,bpm:d.bpm,order:d.order,footswitches:d.footswitches,blocks:Object.fromEntries(d.blocks.map(b=>[b.block,{enabled:b.enabled,fxid:modelFor(c,b.modelKey)!.fxid,params:Object.fromEntries(b.params.map((v,i)=>[i,v]))}]))});}
export const equalBytes=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
export function compile(input:unknown,catalog:Catalog=CATALOG):Uint8Array{
 const d=validateDraft(input,catalog),bytes=encodeDraft(d,catalog);
 const round=decodeStrict(bytes,catalog,d);
 if(JSON.stringify(round)!==JSON.stringify(d))fail('Semantischer Roundtrip fehlgeschlagen.');
 return bytes;
}
export function decodeStrict(bytes:Uint8Array,catalog:Catalog=CATALOG,metadata?:Draft):Draft{
 if(!(bytes instanceof Uint8Array)||bytes.length!==552||!DEVICES.gp50.header.every((v:number,i:number)=>bytes[i]===v)||![21,22,23,24].every(i=>bytes[i]===255))fail('Datei: GP-50-Header, Version oder 552-Byte-Länge ungültig.');
 const parsed=parsePrst(bytes) as unknown as {name:string;crcValid:boolean;settings:{volume:number;bpm:number;exp:Record<string,unknown>};order:number[];footswitches:{fs1:number[];fs2:number[]};blocks:{name:Block;enabled:boolean;fxid:number;params:number[]}[]};if(!parsed.crcValid)fail('Datei beschädigt: CRC stimmt nicht.');
 if(Object.entries(EXP_DEFAULTS).some(([k,v])=>parsed.settings.exp[k]!==v))fail('EXP ist im MVP gesperrt.');
 // Match the strict draft, then reconstruct ALL bytes. This rejects hidden mask bits,
 // malformed/duplicate TLVs, noncanonical headers/padding, unknown settings and FS bits.
 const d:Draft={...(metadata??initialDraft('imported',catalog)),shortName:parsed.name,volume:parsed.settings.volume,bpm:parsed.settings.bpm,order:parsed.order,footswitches:parsed.footswitches,blocks:parsed.blocks.map((b:{name:Block;enabled:boolean;fxid:number;params:number[]})=>{
 const m=catalog.models.find(m=>m.block===b.name&&m.fxid===b.fxid);if(!m)throw Error('Datei enthält unbekannte Modell-ID in '+b.name);return{block:b.name,modelKey:m.key,enabled:b.enabled,params:b.params};})};
 const canonical=validateDraft(d,catalog);
 if(!equalBytes(bytes,encodeDraft(d,catalog)))fail('Datei enthält unbekannte oder nicht kanonische Felder.');
 return canonical;
}
export async function sha256(bytes:Uint8Array):Promise<string>{return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(bytes).buffer)),b=>b.toString(16).padStart(2,'0')).join('');}
export async function artifact(d:Draft,c:Catalog=CATALOG):Promise<Artifact>{const canonical=validateDraft(d,c),bytes=compile(canonical,c);return{draft:canonical,bytes,sha256:await sha256(bytes),catalogRevision:c.revision,compiler:'1.0.0',dependencies:[]};}
