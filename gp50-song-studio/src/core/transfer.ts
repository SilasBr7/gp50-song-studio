// SPDX-License-Identifier: GPL-3.0-only
import {type Artifact,equalBytes,sha256,decodeStrict,compile} from './preset.ts';
import {CATALOG,isHardwareCatalog,type Catalog} from './catalog.ts';
import {DEVICES,isCrcValid,parsePrst} from '../../vendor/gp5/prst.mjs';
import {ControlSession} from '../transports/session.ts';
import type {Store} from './storage.ts';
import {errorMessage} from './errors.ts';
export class TransferFailure extends Error{
 readonly step:string;readonly slot:number;readonly acked:number;
 constructor(error:unknown,step:string,slot:number,acked:number,stateUnknown=false){super(`Slot ${String(slot).padStart(2,'0')} · ${step} · ${errorMessage(error)}`+(stateUnknown?' Gerätezustand unbekannt. Neu verbinden und prüfen.':''),{cause:error});this.name='TransferFailure';this.step=step;this.slot=slot;this.acked=acked;}
}
export type Stage='preflight'|'backup_saved'|'writing'|'verifying'|'stored_verified'|'state_unknown'|'restore_required'|'restoring'|'restored_verified'|'unchanged_observed';
export type Journal={id:string;identity:string;firmware:string;slot:number;mode:'simulator'|'ble';stage:Stage;createdAt:string;before:number[];beforeHash:string;target:number[];targetHash:string;acked:number;message:string;attempt?:number;observedHash?:string;restoreBefore?:number[];batchId?:string};
export type Progress={stage:Stage;done:number;total:number;message:string};
export function assertBackup(bytes:Uint8Array){if(bytes.length!==552||!DEVICES.gp50.header.every((v:number,i:number)=>bytes[i]===v)||!isCrcValid(bytes))throw Error('Gerätesicherung ungültig. Kein Schreibbeginn.');parsePrst(bytes);}
export const pending=(j?:Journal)=>j&&!['stored_verified','restored_verified','unchanged_observed'].includes(j.stage);
const transactionSessions=new WeakSet<ControlSession>();
export class TransferService{
 private store:Store;private catalog:Catalog;private busy=false;
 constructor(store:Store,catalog:Catalog=CATALOG){this.store=store;this.catalog=catalog;}
 private async lock<T>(session:ControlSession,fn:()=>Promise<T>){if(this.busy||transactionSessions.has(session))throw Error('Übertragung läuft bereits.');this.busy=true;transactionSessions.add(session);try{return await fn();}finally{this.busy=false;transactionSessions.delete(session);}}
 private async save(j:Journal){await this.store.set('transaction:'+j.id,j);await this.store.set('active-transaction',j);}
 async transfer(session:ControlSession,a:Artifact,slot:number,progress:(p:Progress)=>void=()=>{},_legacyExperimental=false,attempt=1,confirmedBeforeHash?:string,batchId?:string):Promise<Journal>{return this.lock(session,async()=>{
  let step='artifact-validation',acked=0;try{
  if(!Number.isInteger(attempt)||attempt<1||attempt>2)throw Error('Maximal zwei geprüfte Gesamtversuche.');
  if(!Number.isInteger(slot)||slot<0||slot>99)throw Error('Zielslot muss zwischen 00 und 99 liegen.');
  decodeStrict(a.bytes,this.catalog,a.draft);if(!equalBytes(compile(a.draft,this.catalog),a.bytes))throw Error('Entwurf und Datei unterscheiden sich.');if(a.sha256!==await sha256(a.bytes))throw Error('Artefakthash stimmt nicht.');
  step='pending-check';if(pending(await this.store.get<Journal>('active-transaction')))throw Error('Offener Vorgang: zuerst Zustand prüfen oder Sicherung wiederherstellen.');
  progress({stage:'preflight',done:0,total:29,message:'Gerät und Zielslot prüfen …'});
  step='identify';const identity=await session.identify();
  if(session.link.kind==='ble'&&(identity.firmware!=='1.1.0'||!isHardwareCatalog(this.catalog)))throw Error('Firmware-/Katalogkombination unbekannt. Schreiben gesperrt; Datei-Fallback möglich.');
  if(session.link.kind==='ble'&&!confirmedBeforeHash)throw Error('Zielslot mit frisch gelesenem Original zuerst bestätigen.');
  step='backup-read';const before=await session.readPreset(slot);assertBackup(before);
  if(confirmedBeforeHash&&await sha256(before)!==confirmedBeforeHash)throw Error('Slotinhalt seit Bestätigung geändert. Erneut lesen und bestätigen.');
  const j:Journal={id:crypto.randomUUID(),identity:identity.identity,firmware:identity.firmware,slot,mode:session.link.kind,stage:'backup_saved',createdAt:new Date().toISOString(),before:[...before],beforeHash:await sha256(before),target:[...a.bytes],targetHash:a.sha256,acked:0,attempt,...(batchId?{batchId}:{}),message:'Frische Sicherung lokal gespeichert.'};
  // Every persistence failure before this point prevents ALL write commands.
  step='backup-persist';await this.save(j);const index=await this.store.get<string[]>('transaction-index')??[];await this.store.set('transaction-index',[j.id,...index]);progress({stage:j.stage,done:0,total:29,message:j.message});
  try{
   step='slot-ready';await session.assertReady(slot);j.stage='writing';step='journal-persist';await this.save(j);
   step='ble-write';await session.writePreset(slot,a.bytes,(done,total)=>{j.acked=done;acked=done;progress({stage:'writing',done,total,message:`Bestätigung ${done} / ${total}`});});
   step='journal-persist';j.stage='verifying';j.message='Slot wechseln, Name und Inhalt erneut lesen …';await this.save(j);progress({stage:j.stage,done:29,total:29,message:j.message});
   step='readback';const read=await session.verify(slot);if(!equalBytes(read,a.bytes))throw Error('Name oder Inhalt beim Rücklesen abweichend.');
   step='journal-persist';j.stage='stored_verified';j.message=j.mode==='simulator'?'Im Simulator gespeichert und bytegenau zurückgelesen.':'Zurückgelesen. Hardware-Neustart und Klangtest ausstehend.';await this.save(j);progress({stage:j.stage,done:29,total:29,message:j.message});return j;
  }catch(error){j.stage='state_unknown';j.message=`Slot ${String(slot).padStart(2,'0')} · ${step}: ${errorMessage(error)}`;await this.save(j).catch(()=>{});progress({stage:j.stage,done:j.acked,total:29,message:j.message});throw new TransferFailure(error,step,slot,acked,true);}
  }catch(error){throw error instanceof TransferFailure?error:new TransferFailure(error,step,slot,acked);}
 });}
 async retry(session:ControlSession,a:Artifact,j:Journal,progress:(p:Progress)=>void=()=>{},_legacyExperimental=false):Promise<Journal>{
  if((j.attempt??1)>=2)throw Error('Maximal zwei Gesamtversuche. Zustand prüfen und manuell entscheiden.');
  if(a.sha256!==j.targetHash)throw Error('Retry benötigt exakt das ursprüngliche Zielpreset.');
  const read=await this.inspect(session,j);
  if(read.stage==='stored_verified')return read;
  if(read.stage!=='unchanged_observed')throw Error('Slotinhalt abweichend. Kein automatischer Wiederholungsversuch.');
  return this.transfer(session,a,j.slot,progress,_legacyExperimental,(j.attempt??1)+1,j.beforeHash);
 }
 async inspect(session:ControlSession,j:Journal):Promise<Journal>{return this.lock(session,async()=>{
  const active=await this.store.get<Journal>('active-transaction');if(pending(active)&&active?.id!==j.id)throw Error('Anderen offenen Vorgang zuerst prüfen.');
  const identity=await session.identify();if(identity.identity!==j.identity||identity.firmware!==j.firmware||session.link.kind!==j.mode)throw Error('Geräteidentität oder Firmware stimmt nicht. Recovery gesperrt.');
  const bytes=await session.readPreset(j.slot);assertBackup(bytes);const hash=await sha256(bytes);j={...j,observedHash:hash};
  if(hash===j.targetHash){j.stage='stored_verified';j.message='Zielpreset nach neuer Verbindung vollständig zurückgelesen.';}
  else if(hash===j.beforeHash){j.stage='unchanged_observed';j.message='Ursprünglicher Inhalt jetzt zurückgelesen. Neuer Schreibversuch möglich.';}
  else{j.stage='restore_required';j.message='Abweichender Slotinhalt. Sicherung vorhanden; Wiederherstellung möglich.';}
  await this.save(j);return j;
 });}
 async restore(session:ControlSession,j:Journal,progress:(p:Progress)=>void=()=>{},_legacyExperimental=false):Promise<Journal>{return this.lock(session,async()=>{
  const active=await this.store.get<Journal>('active-transaction');if(pending(active)&&active?.id!==j.id)throw Error('Anderen offenen Vorgang zuerst prüfen.');
  const id=await session.identify();if(id.identity!==j.identity||id.firmware!==j.firmware||session.link.kind!==j.mode)throw Error('Falsches Gerät für Wiederherstellung.');
  const before=Uint8Array.from(j.before);assertBackup(before);if(await sha256(before)!==j.beforeHash)throw Error('Sicherungshash ungültig.');
  if(session.link.kind==='ble'&&(id.firmware!=='1.1.0'||!isHardwareCatalog(this.catalog)))throw Error('Firmware-/Katalogkombination unbekannt. Wiederherstellung gesperrt.');
  const current=await session.readPreset(j.slot);assertBackup(current);const observed=await sha256(current);if(!j.observedHash||observed!==j.observedHash)throw Error('Slot wurde verändert. Zuerst erneut Zustand prüfen.');
  j={...j,restoreBefore:[...current],stage:'restoring'};await this.save(j);
  try{await session.assertReady(j.slot);await session.writePreset(j.slot,before,(done,total)=>progress({stage:'restoring',done,total,message:'Sicherung zurückschreiben …'}));if(!equalBytes(await session.verify(j.slot),before))throw Error('Wiederherstellung nicht bestätigt.');j.stage='restored_verified';j.message='Sicherung vollständig zurückgelesen.';await this.save(j);return j;}
  catch(e){j.stage='state_unknown';j.message='Wiederherstellung abgebrochen; Zustand unbekannt.';await this.save(j).catch(()=>{});throw e;}
 });}
}

export async function importJournal(store:Store,text:string,requiredMode?:'ble'|'simulator'):Promise<Journal>{
 if(text.length>100000)throw Error('Sicherungsdatei zu groß.');
 const j=JSON.parse(text) as Journal;
 if(!j||typeof j.id!=='string'||j.id.length>80||typeof j.identity!=='string'||j.identity.length>256||typeof j.firmware!=='string'||!['simulator','ble'].includes(j.mode)||!Number.isInteger(j.slot)||j.slot<0||j.slot>99||![j.before,j.target].every(a=>Array.isArray(a)&&a.length===552&&a.every(v=>Number.isInteger(v)&&v>=0&&v<=255)))throw Error('Ungültiges Sicherungsjournal.');
 if(requiredMode&&j.mode!==requiredMode)throw Error('Simulatorjournal ist kein Hardwarebackup.');
 const before=Uint8Array.from(j.before),target=Uint8Array.from(j.target);assertBackup(before);decodeStrict(target);
 if(await sha256(before)!==j.beforeHash||await sha256(target)!==j.targetHash)throw Error('Sicherungshash stimmt nicht.');
 const current=await store.get<Journal>('active-transaction');if(pending(current))throw Error('Vorhandenen offenen Vorgang zuerst prüfen.');
 const imported:Journal={id:crypto.randomUUID(),identity:j.identity,firmware:j.firmware,slot:j.slot,mode:j.mode,stage:'state_unknown',createdAt:new Date().toISOString(),before:j.before,beforeHash:j.beforeHash,target:j.target,targetHash:j.targetHash,acked:0,attempt:2,message:'Sicherung importiert. Geräteidentität und Slot vor Wiederherstellung erneut prüfen.'};
 const index=await store.get<string[]>('transaction-index')??[];await store.set('transaction-index',[imported.id,...index]);await store.set('transaction:'+imported.id,imported);await store.set('active-transaction',imported);return imported;
}
