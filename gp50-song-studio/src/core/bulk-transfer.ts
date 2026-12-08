// SPDX-License-Identifier: GPL-3.0-only
import {verifySaved,type SavedPreset} from './library.ts';
import {sha256,type Artifact} from './preset.ts';
import {isHardwareCatalog} from './catalog.ts';
import {TransferService,TransferFailure,assertBackup,pending,type Journal,type Progress} from './transfer.ts';
import {errorDetails,errorMessage} from './errors.ts';
import type {Store} from './storage.ts';
import type {ControlSession} from '../transports/session.ts';
export const slotLabel=(slot:number)=>String(slot).padStart(2,'0');
export function planSlots(start:number,count:number){if(!Number.isInteger(start)||start<0||start>99||!Number.isInteger(count)||count<1||count>100||start+count>100)throw Error('Die Auswahl passt nicht bis Slot 99. Weniger Presets oder einen früheren Startslot wählen.');return Array.from({length:count},(_,i)=>start+i);}
type BatchEntry={preset:SavedPreset;slot:number;beforeHash:string;beforeName:string;status:'waiting'|'writing'|'complete'|'unknown';journalId?:string;attempt:number};
export type Batch={version:1;id:string;name:string;identity:string;firmware:string;mode:'ble'|'simulator';createdAt:string;phase:'ready'|'running'|'stopped'|'complete';entries:BatchEntry[];message:string};
export type BulkDiagnostic={version:1;operation:'prepare'|'run'|'recover';at:string;batchId?:string;slot?:number;step:string;completedSlots:number[];acked:number;error:ReturnType<typeof errorDetails>;causes:ReturnType<typeof errorDetails>[];session:ReturnType<ControlSession['diagnostic']>;persistenceError?:string};
const artifactFor=async(p:SavedPreset):Promise<Artifact>=>{const v=await verifySaved(p);return{draft:v.draft,bytes:v.bytes,sha256:p.hash,catalogRevision:v.catalog.revision,compiler:'1.0.0',dependencies:[]};};
export class BulkTransfer{
 private store:Store;private busy=false;
 diagnostic?:BulkDiagnostic;
 constructor(store:Store){this.store=store;}
 private async exclusive<T>(fn:()=>Promise<T>){if(this.busy)throw Error('Setlist-Übertragung läuft.');this.busy=true;try{return await fn();}finally{this.busy=false;}}
 private async save(b:Batch){await this.store.set('batch:'+b.id,b);await this.store.set('active-batch',b);}
 private async failure(session:ControlSession,operation:BulkDiagnostic['operation'],step:string,error:unknown,b?:Batch,slot?:number){
  const causes:BulkDiagnostic['causes']=[];let cause=error;for(let i=0;i<4&&cause&&typeof cause==='object'&&'cause' in cause;i++){cause=cause.cause;causes.push(errorDetails(cause));}
  const diagnostic:BulkDiagnostic={version:1,operation,at:new Date().toISOString(),batchId:b?.id,slot,step:error instanceof TransferFailure?error.step:step,completedSlots:b?.entries.filter(e=>e.status==='complete').map(e=>e.slot)??[],acked:error instanceof TransferFailure?error.acked:0,error:errorDetails(error),causes,session:session.diagnostic()};
  this.diagnostic=diagnostic;session.record('bulk-error',JSON.stringify(diagnostic));
  try{await this.store.set('bulk-diagnostic',diagnostic);}catch(e){diagnostic.persistenceError=errorMessage(e);}
  return `Slot ${slot===undefined?'–':slotLabel(slot)} · ${diagnostic.step}: ${errorMessage(error)} Übertragung gestoppt; ${diagnostic.completedSlots.length} Presets bestätigt. Diagnose herunterladen. Vor Fortsetzung Zustände prüfen.`;
 }
 async prepare(session:ControlSession,presets:SavedPreset[],start:number,name:string,onStep:(message:string)=>void=()=>{}):Promise<Batch>{return this.exclusive(async()=>{
  this.diagnostic=undefined;let step='slot-plan',slot:number|undefined;
  try{
   const slots=planSlots(start,presets.length),active=await this.store.get<Batch>('active-batch');if(active&&active.phase!=='complete')throw Error('Zuerst die offene Setlist prüfen oder beenden.');
   if(pending(await this.store.get<Journal>('active-transaction')))throw Error('Offenen Slotvorgang zuerst prüfen.');
   // Validate ALL artifacts before any device read or write.
   step='artifact-validation';for(const [i,p] of presets.entries()){slot=slots[i];await artifactFor(p);if(session.link.kind==='ble'&&!isHardwareCatalog(p.catalog))throw Error('Presetkatalog für Hardware unbekannt.');}
   slot=undefined;step='identify';onStep('GP-50 und Firmware prüfen …');const id=await session.identify();if(session.link.kind==='ble'&&id.firmware!=='1.1.0')throw Error('Firmware unbekannt. Schreiben gesperrt.');
   const entries:BatchEntry[]=[];step='target-read';
   for(let i=0;i<presets.length;i++){slot=slots[i];onStep(`Slot ${slotLabel(slot)} lesen (${i+1}/${presets.length}) …`);session.record('bulk-prepare',`slot=${slotLabel(slot)} ${i+1}/${presets.length}`);const original=await session.readPreset(slot);assertBackup(original);entries.push({preset:structuredClone(presets[i]),slot,beforeHash:await sha256(original),beforeName:new TextDecoder().decode(original.subarray(25,41)).replace(/\0.*$/,''),status:'waiting',attempt:1});}
   const b:Batch={version:1,id:crypto.randomUUID(),name:name.slice(0,100),identity:id.identity,firmware:id.firmware,mode:session.link.kind,createdAt:new Date().toISOString(),phase:'ready',entries,message:'Aktuelle Zielinhalte gelesen. Gesamtplan bestätigen.'};
   step='plan-persist';await this.save(b);const index=await this.store.get<string[]>('batch-index')??[];await this.store.set('batch-index',[b.id,...index]);return b;
  }catch(error){throw Error(await this.failure(session,'prepare',step,error,undefined,slot),{cause:error});}
 });}
 async run(session:ControlSession,input:Batch,onChange:(b:Batch,p?:Progress)=>void=()=>{},shouldStop:()=>boolean=()=>false){return this.exclusive(async()=>{
  this.diagnostic=undefined;let step='plan-check',slot:number|undefined;const b=structuredClone(input);
  // Reject stale input without replacing a newer persisted plan.
  const stored=await this.store.get<Batch>('active-batch');if(stored?.id!==b.id||b.phase!=='ready'||JSON.stringify(stored)!==JSON.stringify(input))throw Error('Setlistplan geändert. Erneut prüfen.');
  try{
   step='identify';const id=await session.identify();if(id.identity!==b.identity||id.firmware!==b.firmware||session.link.kind!==b.mode)throw Error('Gerät geändert. Setlist erneut prüfen.');
   b.phase='running';step='progress-persist';await this.save(b);onChange(structuredClone(b));
   for(const e of b.entries){if(e.status==='complete')continue;slot=e.slot;if(shouldStop())throw Error('Nach dem letzten bestätigten Preset pausiert.');
    step='progress-persist';e.status='writing';await this.save(b);const currentSnapshot=structuredClone(b);onChange(currentSnapshot);
    session.record('bulk-slot',`slot=${slotLabel(slot)} attempt=${e.attempt} completed=${b.entries.filter(e=>e.status==='complete').length}`);
    try{step='artifact-validation';const a=await artifactFor(e.preset);step='transfer';const j=await new TransferService(this.store,e.preset.catalog).transfer(session,a,e.slot,p=>onChange(currentSnapshot,p),false,e.attempt,e.beforeHash,b.id);e.journalId=j.id;e.status='complete';}
    catch(error){
     // Storage failure must not hide the original transport failure. A fresh
     // recovery always consults active-transaction, even without a journal ID.
     e.status='unknown';try{const j=await this.store.get<Journal>('active-transaction');if(j?.batchId===b.id&&j.slot===e.slot)e.journalId=j.id;else e.status='waiting';}catch{}
     throw error;
    }
    step='progress-persist';await this.save(b);onChange(structuredClone(b));
   }
   b.phase='complete';b.message='Alle Presets vollständig zurückgelesen. Sicherungen bleiben im Journal.';
   step='progress-persist';await this.save(b);
  }catch(error){
   b.phase='stopped';b.message=await this.failure(session,'run',step,error,b,slot);
   try{await this.save(b);}catch(e){b.message+=' Fortschritt konnte nicht vollständig gespeichert werden: '+errorMessage(e)+'. Diagnose jetzt exportieren; vor Fortsetzung Zustände prüfen.';const d=this.diagnostic as BulkDiagnostic|undefined;if(d)d.persistenceError=errorMessage(e);}
  }
  onChange(structuredClone(b));return b;
 });}
 async recover(session:ControlSession,input:Batch):Promise<Batch>{return this.exclusive(async()=>{
  this.diagnostic=undefined;const stored=await this.store.get<Batch>('active-batch');if(stored?.id!==input.id||JSON.stringify(stored)!==JSON.stringify(input))throw Error('Setlist wurde inzwischen geändert. Erneut öffnen.');const b=structuredClone(stored);let step='identify',slot:number|undefined;
  try{
   const id=await session.identify();if(id.identity!==b.identity||id.firmware!==b.firmware||session.link.kind!==b.mode)throw Error('Falsches Gerät für diese Setlist.');
   for(const e of b.entries){slot=e.slot;step='recovery-read';
    if(e.status==='complete'){if(await sha256(await session.readPreset(e.slot))!==e.preset.hash)throw Error('Bereits übertragener Slot '+slotLabel(e.slot)+' wurde geändert. Kein automatisches Fortsetzen.');continue;}
    const active=await this.store.get<Journal>('active-transaction');const j=e.journalId?await this.store.get<Journal>('transaction:'+e.journalId):active?.batchId===b.id&&active.slot===e.slot?active:undefined;
    if(j){e.journalId=j.id;const observed=await new TransferService(this.store,e.preset.catalog).inspect(session,j);if(observed.stage==='stored_verified'){e.status='complete';continue;}if(observed.stage!=='unchanged_observed'&&observed.stage!=='restored_verified')throw Error('Slot '+slotLabel(e.slot)+': Sicherung zuerst wiederherstellen.');e.attempt=(j.attempt??1)+1;if(e.attempt>2)throw Error('Zwei Versuche erreicht. Batch beenden und einen neuen Plan erstellen.');}
    const original=await session.readPreset(e.slot);assertBackup(original);if(await sha256(original)!==e.beforeHash)throw Error('Slot '+slotLabel(e.slot)+' wurde seit der Bestätigung verändert. Neuen Plan erstellen.');e.status='waiting';
   }
   b.phase=b.entries.every(e=>e.status==='complete')?'complete':'ready';b.message='Alle Slotzustände frisch geprüft. Restliche Übertragung erneut bestätigen.';step='progress-persist';await this.save(b);return b;
  }catch(error){throw Error(await this.failure(session,'recover',step,error,b,slot),{cause:error});}
 });}
 async finish(input:Batch){return this.exclusive(async()=>{const active=await this.store.get<Batch>('active-batch');if(active?.id!==input.id)throw Error('Setlist wurde inzwischen geändert. Erneut öffnen.');if(active.phase==='running')throw Error('Laufende Setlist nicht beenden. Zuerst pausieren oder nach einem Abbruch die Zustände prüfen.');if(JSON.stringify(active)!==JSON.stringify(input))throw Error('Setlist wurde inzwischen geändert. Erneut öffnen.');const j=await this.store.get<Journal>('active-transaction');if(pending(j))throw Error('Unbekannten Slotzustand zuerst prüfen/wiederherstellen.');const b={...active,phase:'stopped' as const,message:'Beendet. Alle Slotbackups bleiben erhalten.'};await this.store.set('batch:'+b.id,b);await this.store.remove('active-batch');});}
}
