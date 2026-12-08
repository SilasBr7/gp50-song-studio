// SPDX-License-Identifier: GPL-3.0-only
import {encode,packetize,parseSysex,decodePresetNames,decodeGlobals} from '../../vendor/gp5/protocol.mjs';
import {isCrcValid,rebuildPrst,refixCrc} from '../../vendor/gp5/prst.mjs';
import {BleMidiDecoder,encodeBleMidi,encodeGp50Ble,type BleTrace,type PacketLink} from './ble-midi.ts';
import {errorMessage} from '../core/errors.ts';
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
export type Timing={gap:number;timeout:number;settle:number;ackTimeout:number};
export const REAL_TIMING:Timing={gap:30,timeout:3500,settle:350,ackTimeout:3500};
export class ControlSession{
 readonly link:PacketLink; private decoder=new BleMidiDecoder('gp50');private parts:Uint8Array[]=[];private total=0;
 private waiter?:{match:(p:Uint8Array)=>boolean;resolve:(p:Uint8Array)=>void;reject:(e:Error)=>void;timer?:ReturnType<typeof setTimeout>};
 private unsubs:(()=>void)[]=[];private lastSend=0;private closed=false;private poisoned=false;private running=false;
 timing:Timing;badPackets=0;private rxPackets=0;private txPackets=0;private trace:BleTrace;
 get usable(){return !this.closed&&!this.poisoned;}
 diagnostic(){return{identity:this.link.identity,mode:this.link.kind,usable:this.usable,closed:this.closed,poisoned:this.poisoned,running:this.running,timing:{...this.timing},rxPackets:this.rxPackets,txPackets:this.txPackets,badPackets:this.badPackets,partialFrames:this.parts.length,totalFrames:this.total};}
 record(stage:string,detail:string){this.trace(stage,detail);}
 constructor(link:PacketLink,timing:Partial<Timing>={},trace:BleTrace=()=>{}){this.trace=trace;this.link=link;this.timing={...REAL_TIMING,...timing};this.unsubs=[link.onPacket(p=>this.receive(p)),link.onDisconnect(()=>{this.trace('session-disconnect','Pending request rejected; session fenced');this.closed=true;this.reject(Error('Verbindung abgebrochen. Gerätezustand unbekannt.'));})];}
 private reject(e:Error){const w=this.waiter;if(w){clearTimeout(w.timer);this.waiter=undefined;w.reject(e);}this.parts=[];this.decoder.reset();}
 private receive(packet:Uint8Array){
  this.rxPackets++;
  let messages:Uint8Array[];try{messages=this.decoder.push(packet);}catch(e){this.badPackets++;this.parts=[];this.trace('decode-error',e instanceof Error?e.message:String(e));return;}
  for(const message of messages){if(message[0]!==0xf0)continue;const frame=parseSysex(message);
   if(!frame||!frame.crcOk||!frame.lenOk||frame.total<1||frame.total>120||frame.index>=frame.total){this.badPackets++;this.parts=[];this.trace('frame-error','Invalid Valeton CRC/length/index');continue;}
   if(frame.index===0){this.parts=[];this.total=frame.total;}
   if(frame.total!==this.total||frame.index!==this.parts.length){this.badPackets++;this.parts=[];this.trace('frame-error','Out-of-order Valeton frame');continue;}
   this.trace('frame',`${frame.index+1}/${frame.total} payload=${frame.payload.length}`);this.parts.push(frame.payload.slice());if(this.parts.length!==this.total)continue;
   const p=Uint8Array.from(this.parts.flatMap(p=>[...p]));this.parts=[];
   const w=this.waiter;this.trace('response',`kind=0x${p[0]?.toString(16)} selector=0x${p[1]?.toString(16)} bytes=${p.length} matched=${Boolean(w?.match(p))}`);if(w?.match(p)){clearTimeout(w.timer);this.waiter=undefined;w.resolve(p);}
  }
 }
 private async sendMessage(message:Uint8Array){if(!this.usable)throw Error('Sitzung geschlossen; neu verbinden und Zustand prüfen.');for(const packet of (this.link.kind==='ble'?encodeGp50Ble(message):encodeBleMidi(message))){const wait=this.lastSend+this.timing.gap-performance.now();if(wait>0)await sleep(wait);if(!this.usable)throw Error('Sitzung geschlossen; neu verbinden und Zustand prüfen.');let timer:ReturnType<typeof setTimeout>|undefined;try{this.txPackets++;await Promise.race([this.link.send(packet),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error('GATT-Write-Zeitlimit. Neu verbinden.')),this.timing.timeout);})]);}finally{clearTimeout(timer);}this.lastSend=performance.now();}}
 private async exchange(message:Uint8Array,match:(p:Uint8Array)=>boolean,timeout:number){
  if(this.waiter)throw Error('Es darf nur eine Anfrage gleichzeitig laufen.');
  let resolve!:(p:Uint8Array)=>void,reject!:(e:Error)=>void;const response=new Promise<Uint8Array>((a,b)=>{resolve=a;reject=b;});
  // Attach a rejection observer before async GATT write; notification may arrive before send resolves.
  void response.catch(()=>{});const waiter={match,resolve,reject,timer:undefined as ReturnType<typeof setTimeout>|undefined};this.waiter=waiter;
  try{await this.sendMessage(message);if(this.waiter===waiter)waiter.timer=setTimeout(()=>{this.poisoned=true;this.trace('timeout',`No matching reply after ${timeout} ms; rx=${this.rxPackets} tx=${this.txPackets}; invalid packets=${this.badPackets}; partial frames=${this.parts.length}/${this.total}`);this.reject(Error('Zeitlimit: Bestätigung fehlt. Bluetooth-Diagnose herunterladen; neu verbinden und Zielzustand prüfen.'));},timeout);return await response;}
  catch(e){this.poisoned=true;this.reject(Error(errorMessage(e)));throw e;}
 }
 private async exclusive<T>(fn:()=>Promise<T>):Promise<T>{if(!this.usable)throw Error('Sitzung geschlossen; neu verbinden und Zustand prüfen.');if(this.running)throw Error('Gerät beschäftigt.');this.running=true;try{return await fn();}finally{this.running=false;}}
 private async query(selector:number):Promise<Uint8Array>{this.trace('query',`GET 0x${selector.toString(16)}`);this.parts=[];this.total=0;const frames=packetize(encode.read(selector));if(frames.length!==1)throw Error('Unzulässige Abfrage.');const p=await this.exchange(frames[0],p=>p[0]===0x12&&p[1]===selector,this.timing.timeout);await sleep(this.timing.settle);return p;}
 async identify():Promise<{model:'gp50';firmware:string;identity:string}>{return this.exclusive(async()=>{const body=await this.query(0x41);if(body.length!==513)throw Error('Kein GP-50 erkannt (511-Byte-Body fehlt).');const globals=decodeGlobals(await this.query(0x10),'gp50') as {firmware?:string;cabSimBypass?:number};const modified=await this.query(0x45);if(modified.length!==3||modified[2]!==0)throw Error('Ungespeicherte oder unbekannte Änderungen am Pedal. Zuerst in Suite sichern.');if(globals.cabSimBypass!==0)throw Error('Globalen No-CAB-Modus zuerst in Suite prüfen: CAB muss aktiv bleiben.');return{model:'gp50',firmware:globals.firmware??'unknown',identity:this.link.identity};});}
 private async select(slot:number){await this.assertUnmodified();if(!Number.isInteger(slot)||slot<0||slot>99)throw Error('Slot ungültig.');await this.sendMessage(Uint8Array.of(0xc0,slot));await sleep(this.timing.settle);const p=await this.query(0x43);if(p.length!==4||p[2]!==slot||p[3]!==0)throw Error('Angewählter Slot stimmt nicht.');}
 async assertReady(slot:number){return this.exclusive(async()=>{await this.assertUnmodified();const p=await this.query(0x43);if(p.length!==4||p[2]!==slot||p[3]!==0)throw Error('Zielslot am Pedal geändert. Erneut bestätigen.');});}
 private async assertUnmodified(){const p=await this.query(0x45);if(p.length!==3||p[2]!==0)throw Error('Ungespeicherte oder unbekannte Änderungen am Pedal. Zuerst in Suite sichern.');}
 private async readSelected(slot:number){await this.select(slot);const body=(await this.query(0x41)).slice(2);const names=await this.readNamesPayload();if(body.length!==511)throw Error('Falsches Gerätemodell.');await this.assertUnmodified();const selected=await this.query(0x43);if(selected.length!==4||selected[2]!==slot||selected[3]!==0)throw Error('Slot während Rücklesen geändert.');const bytes=rebuildPrst('',body,'gp50');bytes.set(names.subarray(2+20*slot+4,2+20*slot+20),25);return refixCrc(bytes);}
 async readPreset(slot:number):Promise<Uint8Array>{return this.exclusive(()=>this.readSelected(slot));}
 private async readNamesPayload(){const p=await this.query(0x40);if(p.length!==2002)throw Error('Unvollständige Namensliste.');return p;}
 private async readNames(){return decodePresetNames(await this.readNamesPayload()) as {slot:number;name:string}[];}
 async names():Promise<{slot:number;name:string}[]>{return this.exclusive(()=>this.readNames());}
 async writePreset(slot:number,bytes:Uint8Array,onProgress?:(done:number,total:number)=>void):Promise<{acked:number;frames:number}>{return this.exclusive(async()=>{
  // ACK format has no demonstrated per-frame correlation ID. Never blindly resend a
  // timed-out frame: close/quarantine, reconnect, fresh identity + readback first.
  if(!Number.isInteger(slot)||slot<0||slot>99||bytes.length!==552||!isCrcValid(bytes))throw Error('Ungültiger GP-50-Schreibauftrag.');
  const frames=packetize(encode.writePreset(slot,bytes));if(frames.length!==29)throw Error('Unerwartete Framezahl.');for(let i=0;i<frames.length;i++){
   this.trace('write-frame',`slot=${String(slot).padStart(2,'0')} frame=${i+1}/${frames.length}`);
   try{await this.exchange(frames[i],p=>p.length===3&&p[0]===0x14&&p[1]===0x08&&p[2]===0,this.timing.ackTimeout);}
   catch(e){throw Error(`Slot ${String(slot).padStart(2,'0')}, ACK ${i+1}/${frames.length}: ${errorMessage(e)}`,{cause:e});}
   onProgress?.(i+1,frames.length);
  }await sleep(this.timing.settle);return{acked:frames.length,frames:frames.length};
 });}
 async verify(slot:number):Promise<Uint8Array>{return this.exclusive(async()=>{await this.select(slot===99?98:slot+1);return this.readSelected(slot);});}
 async close(){this.closed=true;this.reject(Error('Sitzung beendet.'));this.unsubs.forEach(f=>f());await this.link.close();}
}
