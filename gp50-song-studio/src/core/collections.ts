// SPDX-License-Identifier: GPL-3.0-only
import type {SavedPreset} from './library.ts';
export type SongGroup={id:string;title:string;artist:string;edition:string;presets:SavedPreset[]};
export type CollectionItem={id:string;songId:string;presetIds:string[]};
export type Folder={id:string;name:string;parentId:string|null;items:CollectionItem[]};
export type CollectionData={version:1;folders:Folder[];favorites:string[];recent:string[]};
export const emptyCollections=():CollectionData=>({version:1,folders:[],favorites:[],recent:[]});
const textKey=(v:string)=>v.normalize('NFKC').toLocaleLowerCase('en').trim().replace(/\s+/g,' ');
// Preserve punctuation and recording suffixes: "Live" is never silently merged with studio.
export const songIdentity=(title:string,artist:string,edition='')=>JSON.stringify([textKey(title),textKey(artist),textKey(edition)]);
export function groupSongs(presets:SavedPreset[]):SongGroup[]{
 const groups=new Map<string,SongGroup>();const rank={clean:0,rhythm:1,lead:2};
 for(const p of presets){const edition=p.edition??'',id=songIdentity(p.title,p.artist,edition);const group=groups.get(id)??{id,title:p.title,artist:p.artist,edition,presets:[]};group.presets.push(p);groups.set(id,group);}
 for(const g of groups.values())g.presets.sort((a,b)=>rank[a.draft.variant]-rank[b.draft.variant]||a.createdAt.localeCompare(b.createdAt)||a.id.localeCompare(b.id));
 return [...groups.values()].sort((a,b)=>a.title.localeCompare(b.title));
}
export function validateCollections(value:unknown):CollectionData{
 const d=value as CollectionData;
 if(!d||d.version!==1||!Array.isArray(d.folders)||d.folders.length>1000||!Array.isArray(d.favorites)||!Array.isArray(d.recent)||JSON.stringify(d).length>500000)throw Error('Ungültige Sammlungsdaten.');
 const ref=(v:unknown)=>typeof v==='string'&&v.length>0&&v.length<1000;
 if(![...d.favorites,...d.recent].every(ref)||d.favorites.length>1000||d.recent.length>100)throw Error('Ungültige Songreferenz.');
 const ids=new Set(d.folders.map(f=>f.id));if(ids.size!==d.folders.length)throw Error('Doppelte Ordner-ID.');
 const itemIds=new Set<string>();
 for(const f of d.folders){
  if(!ref(f.id)||typeof f.name!=='string'||!f.name.trim()||f.name.length>100||!Array.isArray(f.items)||f.items.length>2000||f.parentId!==null&&!ids.has(f.parentId))throw Error('Ungültiger Ordner.');
  for(const i of f.items){if(!ref(i.id)||itemIds.has(i.id)||!ref(i.songId)||!Array.isArray(i.presetIds)||i.presetIds.length>200||!i.presetIds.every(ref)||new Set(i.presetIds).size!==i.presetIds.length)throw Error('Ungültiger Setlist-Eintrag.');itemIds.add(i.id);}
  const seen=new Set([f.id]);let parent=f.parentId;while(parent!==null){if(seen.has(parent))throw Error('Ordner dürfen keinen Kreis bilden.');seen.add(parent);parent=d.folders.find(x=>x.id===parent)!.parentId;}
 }
 return structuredClone(d);
}
export function moveFolder(data:CollectionData,id:string,parentId:string|null){const d=structuredClone(data),f=d.folders.find(f=>f.id===id);if(!f)throw Error('Ordner fehlt.');f.parentId=parentId;return validateCollections(d);}
export function removeFolder(data:CollectionData,id:string){const d=structuredClone(data),parent=d.folders.find(f=>f.id===id)?.parentId??null;d.folders=d.folders.filter(f=>f.id!==id);for(const f of d.folders)if(f.parentId===id)f.parentId=parent;return validateCollections(d);}
export function folderPath(data:CollectionData,id:string|null){const out:Folder[]=[];while(id){const f=data.folders.find(f=>f.id===id);if(!f)break;out.unshift(f);id=f.parentId;}return out;}
export function addSongs(data:CollectionData,folderId:string,songs:SongGroup[]){const d=structuredClone(data),f=d.folders.find(f=>f.id===folderId);if(!f)throw Error('Ordner fehlt.');for(const s of songs){const existing=f.items.find(i=>i.songId===s.id);if(existing)existing.presetIds=[...new Set([...existing.presetIds,...s.presets.map(p=>p.id)])];else f.items.push({id:crypto.randomUUID(),songId:s.id,presetIds:s.presets.map(p=>p.id)});}return validateCollections(d);}
export function reorder<T>(values:T[],from:number,to:number){const result=[...values];if(from<0||to<0||from>=result.length||to>=result.length)return result;result.splice(to,0,result.splice(from,1)[0]);return result;}
export function mergeCollections(current:CollectionData,incoming:CollectionData){
 const d=validateCollections(current),source=validateCollections(incoming),remap=new Map<string,string>();
 for(const f of source.folders){const old=d.folders.find(x=>x.id===f.id);if(old&&JSON.stringify(old)!==JSON.stringify(f))remap.set(f.id,crypto.randomUUID());}
 let changed=true;while(changed){changed=false;for(const f of source.folders)if(f.parentId&&remap.has(f.parentId)&&d.folders.some(x=>x.id===f.id)&&!remap.has(f.id)){remap.set(f.id,crypto.randomUUID());changed=true;}}
 for(const f of source.folders){if(d.folders.some(x=>x.id===f.id)&&!remap.has(f.id))continue;const copy=structuredClone(f);copy.id=remap.get(f.id)??f.id;copy.parentId=f.parentId?(remap.get(f.parentId)??f.parentId):null;copy.items=copy.items.map(i=>({...i,id:crypto.randomUUID()}));if(remap.has(f.id))copy.name=(copy.name.slice(0,85)+' (Import)');d.folders.push(copy);}
 d.favorites=[...new Set([...d.favorites,...source.favorites])];d.recent=[...new Set([...d.recent,...source.recent])].slice(0,100);return validateCollections(d);
}
