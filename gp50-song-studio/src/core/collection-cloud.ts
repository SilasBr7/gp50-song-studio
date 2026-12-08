// SPDX-License-Identifier: GPL-3.0-only
import type {Store} from './storage.ts';
import {emptyCollections,validateCollections,type CollectionData} from './collections.ts';
export type CollectionRecord={revision:number;mutationId:string;data:CollectionData};
export type CollectionState=CollectionRecord&{dirty:boolean;conflict?:CollectionRecord};
export interface CollectionTransport{read():Promise<CollectionRecord>;write(record:CollectionRecord):Promise<{record:CollectionRecord;conflict:boolean}>}
export class HttpCollectionTransport implements CollectionTransport{
 private async request(data?:CollectionRecord){const r=await fetch('/api/collections',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000),...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});const v=await r.json();if(!r.ok)throw Error(v.error??'Sammlungs-Sync ausstehend.');return v;}
 read(){return this.request() as Promise<CollectionRecord>;}
 write(record:CollectionRecord){return this.request(record) as Promise<{record:CollectionRecord;conflict:boolean}>;}
}
const KEY='collections-outbox-v1';
export class CollectionCloud{
 private store:Store;private transport:CollectionTransport;private changed:(s:CollectionState)=>void;private serial:Promise<unknown>=Promise.resolve();private running?:Promise<void>;
 constructor(store:Store,transport:CollectionTransport=new HttpCollectionTransport(),changed:(s:CollectionState)=>void=()=>{}){this.store=store;this.transport=transport;this.changed=changed;}
 private exclusive<T>(fn:()=>Promise<T>):Promise<T>{const work=()=>typeof navigator!=='undefined'&&navigator.locks?navigator.locks.request('gp50-collections',fn):fn();const p=this.serial.then(work);this.serial=p.catch(()=>{});return p;}
 private async state():Promise<CollectionState>{const s=await this.store.get<CollectionState>(KEY)??{revision:0,mutationId:crypto.randomUUID(),data:emptyCollections(),dirty:false};validateCollections(s.data);return s;}
 async load(){return this.exclusive(async()=>{const s=await this.state();this.changed(s);return s;});}
 async edit(fn:(d:CollectionData)=>CollectionData){await this.exclusive(async()=>{const s=await this.state();if(s.conflict)throw Error('Zuerst die gleichzeitige Sammlungsänderung auflösen.');s.data=validateCollections(fn(s.data));s.dirty=true;s.mutationId=crypto.randomUUID();await this.store.set(KEY,s);this.changed(s);});void this.sync().catch(()=>{});}
 private record(r:CollectionRecord){if(!Number.isSafeInteger(r?.revision)||r.revision<0||typeof r.mutationId!=='string')throw Error('Ungültige Sammlungsrevision.');validateCollections(r.data);return r;}
 sync(){if(this.running)return this.running;this.running=this.synchronize().finally(()=>{this.running=undefined;});return this.running;}
 private async synchronize(){
  const remote=this.record(await this.transport.read());
  await this.exclusive(async()=>{const local=await this.state();if(local.conflict)return;
   if(local.dirty){const sent=structuredClone(local),result=await this.transport.write({revision:sent.revision,mutationId:sent.mutationId,data:sent.data});const r=this.record(result.record);if(result.conflict){local.conflict=r;await this.store.set(KEY,local);this.changed(local);return;}const next:CollectionState={...r,dirty:false};await this.store.set(KEY,next);this.changed(next);}
   else if(remote.revision>=local.revision){const next={...remote,dirty:false};await this.store.set(KEY,next);this.changed(next);}
  });
 }
 async resolve(choice:'local'|'remote'){
  await this.exclusive(async()=>{const s=await this.state();if(!s.conflict)return;const conflicts=await this.store.get<CollectionState[]>('collection-conflict-backups')??[];await this.store.set('collection-conflict-backups',[s,...conflicts]);const next:CollectionState=choice==='remote'?{...s.conflict,dirty:false}:{revision:s.conflict.revision,mutationId:crypto.randomUUID(),data:s.data,dirty:true};await this.store.set(KEY,next);this.changed(next);});await this.sync();
 }
}
