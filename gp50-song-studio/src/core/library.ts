// SPDX-License-Identifier: GPL-3.0-only
import {artifact,decodeStrict,sha256,compile,equalBytes,type Draft} from './preset.ts';
import {CATALOG,type Catalog,checkCatalog} from './catalog.ts';
import {validatePlanResult,provenanceForDraft,type Provenance} from './generation.ts';
import type {Store} from './storage.ts';
import {presetId,presetKey} from './cloud-types.ts';
async function mutate(store:Store,fn:(list:SavedPreset[])=>Promise<SavedPreset[]>){
 if(store.update)return store.update<SavedPreset[]>('library',list=>fn(list??[]));
 const list=await fn(await store.get<SavedPreset[]>('library')??[]);await store.set('library',list);return list;
}
export type SavedPreset={id:string;title:string;artist:string;edition?:string;createdAt:string;draft:Draft;bytes:number[];hash:string;catalog:Catalog;provenance?:Provenance};
export async function savePreset(store:Store,draft:Draft,title:string,artist:string,catalog:Catalog=CATALOG,provenance?:Provenance,replaceId?:string,expectedHash?:string,edition?:string):Promise<SavedPreset>{
 if(provenance?.engine)provenance=provenanceForDraft(provenance,draft,catalog);
 const a=await artifact(draft,catalog);if(provenance)validatePlanResult({draft,provenance,cacheHit:false},undefined,catalog);const entry:SavedPreset={id:crypto.randomUUID(),title:title.slice(0,120),artist:artist.slice(0,120),createdAt:new Date().toISOString(),draft:a.draft,bytes:[...a.bytes],hash:a.sha256,catalog:structuredClone(catalog),...(edition?.trim()?{edition:edition.trim().slice(0,120)}:{}),...(provenance?{provenance:structuredClone(provenance)}:{})};
 entry.id=replaceId??await presetId(entry);let saved=entry;
 await mutate(store,async list=>{
  const previous=list.find(p=>p.id===replaceId);let updating=replaceId;
  // A loaded editor may predate a background pull. Preserve that newer sound.
  if(replaceId&&expectedHash!==undefined&&previous?.hash!==expectedHash){entry.id=await presetId(entry);updating=undefined;}
  else if(replaceId&&!previous)throw Error('Preset wurde inzwischen gelöscht. Als neuen Sound speichern.');
  const duplicate=list.find(p=>presetKey(p)===presetKey(entry)&&p.id!==updating);if(duplicate&&!updating){saved=duplicate;return list;}
  if(previous&&updating){entry.createdAt=previous.createdAt;if(edition===undefined&&previous.edition)entry.edition=previous.edition;}if(!updating&&list.length>=200)throw Error('Sammlung voll (200). Exportiere die Sammlung als Sicherung.');return[entry,...list.filter(p=>p.id!==entry.id)];
 });return saved;
}
export async function verifySaved(p:SavedPreset){if(!p||typeof p.title!=='string'||typeof p.artist!=='string'||!Array.isArray(p.bytes)||p.bytes.length!==552||p.bytes.some(v=>!Number.isInteger(v)||v<0||v>255))throw Error('Sammlungseintrag ungültig.');if(p.provenance)validatePlanResult({draft:p.draft,provenance:p.provenance,cacheHit:false},undefined,checkCatalog(p.catalog));const catalog=checkCatalog(p.catalog),bytes=Uint8Array.from(p.bytes);if(await sha256(bytes)!==p.hash)throw Error('Sammlung: Hash stimmt nicht.');const draft=decodeStrict(bytes,catalog,p.draft);if(!equalBytes(compile(p.draft,catalog),bytes))throw Error('Sammlung: Entwurf und Datei unterscheiden sich.');return{bytes,catalog,draft};}
export async function importLibrary(store:Store,text:string){if(text.length>20_000_000)throw Error('Sammlung zu groß.');const data=JSON.parse(text);if(data.version!==1||!Array.isArray(data.presets)||data.presets.length>200)throw Error('Unbekannte Sammlungsversion.');for(const p of data.presets)await verifySaved(p);return mutate(store,async existing=>{const incoming:SavedPreset[]=[];const keys=new Set(existing.map(presetKey)),ids=new Set(existing.map(p=>p.id));for(const p of data.presets as SavedPreset[])if(!keys.has(presetKey(p))){keys.add(presetKey(p));let id=await presetId(p);if(ids.has(id))id=await sha256(new TextEncoder().encode(id+p.hash+crypto.randomUUID()));ids.add(id);incoming.push({...p,id});}const merged=[...incoming,...existing];if(merged.length>200)throw Error('Zu viele Presets.');return merged;});}
export async function deletePreset(store:Store,id:string){return mutate(store,async list=>list.filter(p=>p.id!==id));}
