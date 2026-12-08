// SPDX-License-Identifier: GPL-3.0-only
export interface Store{get<T>(key:string):Promise<T|undefined>;set(key:string,value:unknown):Promise<void>;remove(key:string):Promise<void>;update?<T>(key:string,work:(value:T|undefined)=>Promise<T>):Promise<T>}
export class MemoryStore implements Store{
 data=new Map<string,unknown>(); failWrites=false;
 async get<T>(key:string){return structuredClone(this.data.get(key)) as T|undefined;}
 async set(key:string,value:unknown){if(this.failWrites)throw Error('Speicherung fehlgeschlagen. Übertragung gesperrt.');this.data.set(key,structuredClone(value));}
 async remove(key:string){this.data.delete(key);}
}
export class BrowserStore implements Store{
 private db:Promise<IDBDatabase>;
 constructor(name='setlist-gp50-v1'){this.db=new Promise((resolve,reject)=>{const req=indexedDB.open(name,1);req.onupgradeneeded=()=>req.result.createObjectStore('data');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(Error('Lokaler Speicher nicht verfügbar.'));});}
 private async run<T>(mode:IDBTransactionMode,action:(s:IDBObjectStore)=>IDBRequest):Promise<T>{const db=await this.db;return new Promise((resolve,reject)=>{const tx=db.transaction('data',mode),req=action(tx.objectStore('data'));let value:T;req.onsuccess=()=>{value=req.result;};req.onerror=()=>reject(Error('Lokaler Speicherfehler.'));tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(Error('Sicherung konnte nicht gespeichert werden.'));tx.onabort=()=>reject(Error('Speichern abgebrochen.'));});}
 get<T>(key:string){return this.run<T|undefined>('readonly',s=>s.get(key));}
 set(key:string,value:unknown){return this.run<void>('readwrite',s=>s.put(value,key));}
 remove(key:string){return this.run<void>('readwrite',s=>s.delete(key));}
}
