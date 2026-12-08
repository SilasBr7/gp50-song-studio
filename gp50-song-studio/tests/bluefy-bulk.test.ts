import {test} from 'node:test';import assert from 'node:assert/strict';
import {bluefyGatt} from './helpers/bluefy-gatt.ts';
import {ControlSession,REAL_TIMING} from '../src/transports/session.ts';
import {BluetoothDiagnostics} from '../src/transports/ble-midi.ts';
import {BulkTransfer,type BulkDiagnostic,type Batch} from '../src/core/bulk-transfer.ts';
import {MemoryStore} from '../src/core/storage.ts';
import {savePreset} from '../src/core/library.ts';import {initialDraft,equalBytes} from '../src/core/preset.ts';
import {type Journal} from '../src/core/transfer.ts';import {errorMessage} from '../src/core/errors.ts';
async function presets(store:MemoryStore,n:number){const result=[];for(let i=0;i<n;i++){const d=initialDraft();d.shortName='Async '+i;result.push(await savePreset(store,d,'Async '+i,'Regression'));}return result;}
for(const [count,start] of [[2,0],[5,50],[10,90]])test(`Bluefy legacy async GATT: ${count} sequential presets from ${start}, delayed second-write ACK, full backups/readback`,async()=>{
 const store=new MemoryStore(),gatt=await bluefyGatt(),session=new ControlSession(gatt.link,{gap:2,settle:2,timeout:1500}),bulk=new BulkTransfer(store),items=await presets(store,count);
 try{const originals=Array.from({length:count},(_,i)=>gatt.sim.flash.get(start+i)!.slice());const b=await bulk.prepare(session,items,start,'Async bulk');assert.equal(gatt.stats.writeStarts,0);const result=await bulk.run(session,b);assert.equal(result.phase,'complete',result.message);assert.equal(gatt.stats.maxInFlight,1);assert.equal(gatt.stats.writeStarts,count);assert.equal(gatt.stats.frames,count*29);assert.equal(gatt.sim.writes,count);
  for(const [i,e] of result.entries.entries()){assert.equal(e.status,'complete');const j=await store.get<Journal>('transaction:'+e.journalId);assert(j);assert.equal(j.acked,29);assert.equal(j.stage,'stored_verified');assert(equalBytes(Uint8Array.from(j.before),originals[i]));assert(equalBytes(gatt.sim.flash.get(e.slot)!,Uint8Array.from(items[i].bytes)));}
 }finally{await session.close();}
});
test('reproduces old 600ms cutoff: second preset stops after first success, late ACK cannot authorize another write',async()=>{
 const store=new MemoryStore(),gatt=await bluefyGatt(),session=new ControlSession(gatt.link,{gap:0,settle:0,timeout:1500,ackTimeout:600}),bulk=new BulkTransfer(store);
 try{const b=await bulk.prepare(session,await presets(store,2),0,'Old timing'),stopped=await bulk.run(session,b);assert.equal(stopped.phase,'stopped');assert.equal(stopped.entries[0].status,'complete');assert.equal(stopped.entries[1].status,'unknown');assert.equal(gatt.sim.writes,1);assert.equal(gatt.stats.writeStarts,2);assert.equal(session.usable,false);const d=await store.get<BulkDiagnostic>('bulk-diagnostic');assert.equal(d?.slot,1);assert.equal(d?.acked,0);assert.equal(d?.step,'ble-write');assert.deepEqual(d?.completedSlots,[0]);await new Promise(r=>setTimeout(r,200));await assert.rejects(session.identify(),/geschlossen/);assert.equal(gatt.stats.writeStarts,2);assert.equal(REAL_TIMING.ackTimeout,3500);
 }finally{await session.close();}
});
test('native bridge rejects mid-second-preset: technical cause exported; no third write or retry',async()=>{
 const store=new MemoryStore(),trace=new BluetoothDiagnostics(),gatt=await bluefyGatt(trace.record);gatt.behavior.slowWrite=0;gatt.behavior.rejectWrite=2;
 const session=new ControlSession(gatt.link,{gap:0,settle:0,timeout:1500},trace.record),bulk=new BulkTransfer(store);
 try{const b=await bulk.prepare(session,await presets(store,5),0,'Native failure'),stopped=await bulk.run(session,b);assert.equal(stopped.phase,'stopped');assert.equal(gatt.stats.writeStarts,2);assert.equal(gatt.sim.writes,1);assert.equal(stopped.entries[0].status,'complete');assert.equal(stopped.entries[1].status,'unknown');assert(stopped.entries.slice(2).every(e=>e.status==='waiting'));assert.match(stopped.message,/Slot 01.*ble-write.*NetworkError.*Bluefy native write rejected/);const d=await store.get<BulkDiagnostic>('bulk-diagnostic');assert.equal(d?.acked,10);assert(d?.causes.some(e=>e.name==='NetworkError'&&e.code===19));assert(trace.snapshot().entries.some(e=>e.stage==='bulk-error'));assert.deepEqual(await store.get('active-batch'),stopped);
 }finally{await session.close();}
});
test('missing ACK on second preset quarantines session, preserves first result and exact failure frame',async()=>{
 const store=new MemoryStore(),gatt=await bluefyGatt();gatt.behavior.slowWrite=0;gatt.behavior.dropWrite=2;
 const session=new ControlSession(gatt.link,{gap:0,settle:0,timeout:1500,ackTimeout:80}),bulk=new BulkTransfer(store);
 try{const stopped=await bulk.run(session,await bulk.prepare(session,await presets(store,5),0,'Lost ACK'));assert.equal(stopped.phase,'stopped');assert.equal(gatt.stats.writeStarts,2);assert.equal(gatt.stats.frames,40);assert.equal(gatt.sim.writes,1);assert.equal(session.usable,false);assert.match(stopped.message,/ACK 11\/29/);const j=await store.get<Journal>('active-transaction');assert.equal(j?.stage,'state_unknown');assert.equal(j?.acked,10);assert.equal((await store.get<BulkDiagnostic>('bulk-diagnostic'))?.slot,1);
 }finally{await session.close();}
});
test('error normalization preserves cross-realm/native objects, codes and string rejections',()=>{assert.equal(errorMessage({name:'UnknownError',message:'Bridge busy',code:7}),'UnknownError: Bridge busy (Code 7)');assert.equal(errorMessage('Native bridge offline'),'string: Native bridge offline');assert.match(errorMessage(new DOMException('denied','NotAllowedError')),/NotAllowedError.*denied/);});
