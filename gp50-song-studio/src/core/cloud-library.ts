// SPDX-License-Identifier: GPL-3.0-only
import type {Store} from './storage.ts';
import {verifySaved,type SavedPreset} from './library.ts';
import {sha256} from './preset.ts';
import {CLOUD_PAGE_SIZE,presetId,presetKey,validCloudId,type CloudRecord,type MutationResult,type PresetMutation} from './cloud-types.ts';
type LocalRecord=CloudRecord&{dirty:boolean};
type State={version:1;records:Record<string,LocalRecord>};
const STATE='library-cloud-v1';
export type SyncStatus={phase:'local'|'syncing'|'synced'|'login'|'error';message:string};
export interface CloudTransport{list(after:string):Promise<CloudRecord[]>;mutate(value:PresetMutation):Promise<MutationResult>}
export class CloudError extends Error{status:number;constructor(status:number,message:string){super(message);this.status=status;}}
export class HttpCloudTransport implements CloudTransport{
 private fetcher:typeof fetch;
 constructor(fetcher:typeof fetch=fetch){this.fetcher=fetcher.bind(globalThis);}
 private async request(path:string,body?:unknown){
  const r=await this.fetcher(path,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000),...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
  const value=await r.json();if(!r.ok)throw new CloudError(r.status,value.error??'Cloud-Speicher nicht erreichbar.');return value;
 }
 async list(after:string){const value=await this.request('/api/presets?after='+encodeURIComponent(after));if(!Array.isArray(value.records)||value.records.length>CLOUD_PAGE_SIZE)throw Error('Ungültige Cloud-Antwort.');return value.records as CloudRecord[];}
 async mutate(value:PresetMutation){return await this.request('/api/presets',value) as MutationResult;}
}
// One atomic IndexedDB value contains both the library and its durable outbox.
// The original `library` value is retained, unchanged, as a pre-migration backup.
export class CloudLibrary implements Store{
 private local:Store;private cloud:CloudTransport;private serial:Promise<unknown>=Promise.resolve();private running?:Promise<void>;private preserved=0;
 private changed:()=>void;private status:(s:SyncStatus)=>void;
 constructor(local:Store,cloud:CloudTransport=new HttpCloudTransport(),changed:()=>void=()=>{},status:(s:SyncStatus)=>void=()=>{}){this.local=local;this.cloud=cloud;this.changed=changed;this.status=status;}
 private exclusive<T>(work:()=>Promise<T>):Promise<T>{const next=this.serial.then(()=>typeof navigator!=='undefined'&&navigator.locks?navigator.locks.request('gp50-library',work):work());this.serial=next.catch(()=>{});return next;}
 private async state():Promise<State>{
  const saved=await this.local.get<State>(STATE);if(saved){if(saved.version!==1||!saved.records)throw Error('Lokaler Cloud-Speicher ungültig. Sicherung exportieren.');return saved;}
  const original=await this.local.get<SavedPreset[]>('library')??[],records:State['records']={};
  for(const p of original){await verifySaved(p);const id=await presetId(p);records[id]??={id,revision:0,mutationId:crypto.randomUUID(),preset:{...p,id},dirty:true};}
  const state:State={version:1,records};await this.local.set(STATE,state);return state;
 }
 async initialize(){await this.exclusive(()=>this.state());}
 private list(state:State){return Object.values(state.records).flatMap(r=>r.preset?[r.preset]:[]).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));}
 async get<T>(key:string):Promise<T|undefined>{if(key!=='library')return this.local.get<T>(key);return this.exclusive(async()=>structuredClone(this.list(await this.state())) as T);}
 async set(key:string,value:unknown){
  if(key!=='library')return this.local.set(key,value);
  await this.update<SavedPreset[]>(key,async()=>value as SavedPreset[]);
 }
 async update<T>(key:string,work:(value:T|undefined)=>Promise<T>):Promise<T>{
  if(key!=='library')return this.exclusive(async()=>{const next=await work(await this.local.get<T>(key));await this.local.set(key,next);return next;});
  const result=await this.exclusive(async()=>{
   const state=await this.state(),value=await work(structuredClone(this.list(state)) as T);
   const list=value as SavedPreset[];if(!Array.isArray(list))throw Error('Ungültige Sammlung.');
   const ids=new Set<string>();
   for(const input of list){await verifySaved(input);const id=validCloudId(input.id)?input.id:await presetId(input),p={...input,id};ids.add(id);const old=state.records[id];
    if(!old||JSON.stringify(old.preset)!==JSON.stringify(p))state.records[id]={id,revision:old?.revision??0,mutationId:crypto.randomUUID(),preset:p,dirty:true};
   }
   for(const r of Object.values(state.records))if(r.preset&&!ids.has(r.id))state.records[r.id]={...r,preset:null,dirty:true,mutationId:crypto.randomUUID()};
   await this.local.set(STATE,state);
   return this.list(state) as T;
  });
  this.changed();void this.sync();
  return result;
 }
 async remove(key:string){if(key==='library')return this.set(key,[]);return this.local.remove(key);}
 private async validateRecord(r:CloudRecord){
  if(!r||!validCloudId(r.id)||!Number.isSafeInteger(r.revision)||r.revision<1||typeof r.mutationId!=='string')throw Error('Ungültige Cloud-Version.');
  if(r.preset){if(r.preset.id!==r.id)throw Error('Cloud-Preset-ID stimmt nicht.');await verifySaved(r.preset);}
 }
 private async accept(result:MutationResult,sent:LocalRecord){
  const remote=result.record;await this.validateRecord(remote);
  await this.exclusive(async()=>{
   const state=await this.state(),local=state.records[sent.id];if(!local)return;
   if(!result.conflict&&remote.id===local.id){
    state.records[local.id]=local.mutationId===sent.mutationId?{...remote,dirty:false}:{...local,revision:remote.revision};
   }else{
    const same=local.preset&&remote.preset&&presetKey(local.preset)===presetKey(remote.preset);
    if(local.preset&&!same&&!(local.revision===0&&!remote.preset)){
     // Keep concurrent edits as a separate version. Never overwrite a newer sound.
     const id=await sha256(new TextEncoder().encode(local.id+local.mutationId));
     state.records[id]={id,revision:0,mutationId:crypto.randomUUID(),preset:{...local.preset,id},dirty:true};
     this.preserved++;this.status({phase:'syncing',message:'Gleichzeitige Änderung: beide Soundversionen bleiben erhalten.'});
    }
    if(remote.id!==local.id){if(local.revision>0)state.records[local.id]={...local,preset:null,mutationId:crypto.randomUUID(),dirty:true};else delete state.records[local.id];}
    const target=state.records[remote.id];
    if(remote.id===local.id||!target?.dirty)state.records[remote.id]={...remote,dirty:false};
    if(!local.preset&&remote.preset)this.preserved++;
   }
   await this.local.set(STATE,state);
  });this.changed();
 }
 async refresh():Promise<void>{if(this.running)await this.running;await this.sync();}
 sync():Promise<void>{
  if(this.running)return this.running;
  this.running=this.synchronize().catch(e=>this.status(e instanceof CloudError&&e.status===401?{phase:'login',message:'Lokal gespeichert · für Cloud-Sync anmelden.'}:{phase:'error',message:'Cloud-Sync ausstehend · lokal gespeichert. '+(e instanceof Error?e.message:'Verbindung prüfen.')})).finally(()=>{this.running=undefined;});return this.running;
 }
 private async synchronize(){
  this.preserved=0;this.status({phase:'syncing',message:'Sounds werden synchronisiert …'});
  // GET first verifies authentication before uploading any local migration data.
  let after='';
  for(let page=0;page<200;page++){
   const records=await this.cloud.list(after);for(const r of records)await this.validateRecord(r);
   if(records.some((r,i)=>r.id<=(i?records[i-1].id:after)))throw Error('Ungültige Cloud-Seitenfolge.');
   await this.exclusive(async()=>{const state=await this.state();for(const r of records){const local=state.records[r.id];if(!local||!local.dirty&&r.revision>local.revision)state.records[r.id]={...r,dirty:false};}await this.local.set(STATE,state);});this.changed();
   if(records.length<CLOUD_PAGE_SIZE)break;after=records[records.length-1].id;if(page===199)throw Error('Cloud-Sammlung zu groß. Lokale Sicherung bleibt erhalten.');
  }
  for(let n=0;n<1000;n++){
   const local=await this.exclusive(async()=>Object.values((await this.state()).records).find(r=>r.dirty));
   if(!local){this.status({phase:'synced',message:this.preserved?'Cloud gespeichert · neuere und gleichzeitig bearbeitete Sounds wurden erhalten.':'Alle Sounds in der Cloud gespeichert.'});return;}
   const result=await this.cloud.mutate({id:local.id,baseRevision:local.revision,mutationId:local.mutationId,preset:local.preset});await this.accept(result,local);
  }
  throw Error('Weitere Änderungen warten auf Synchronisierung.');
 }
}
