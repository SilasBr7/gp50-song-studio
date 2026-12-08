// SPDX-License-Identifier: GPL-3.0-only
import {BleMidiDecoder,encodeBleMidi,type PacketLink} from './ble-midi.ts';
import {parseSysex,packetize} from '../../vendor/gp5/protocol.mjs';
import {blankGp50Prst,rebuildPrst} from '../../vendor/gp5/prst.mjs';
import {compile,initialDraft} from '../core/preset.ts';
import type {Store} from '../core/storage.ts';
export type Fault='none'|'lost-ack'|'wrong-ack'|'disconnect'|'readback'|'delayed-ack'|'partial-reply';
export const FAULT_LABELS:Record<Fault,string>={'none':'Normaler Ablauf','lost-ack':'Bestätigung geht verloren','wrong-ack':'Falsche Bestätigung','disconnect':'Verbindung bricht ab','readback':'Rücklesen stimmt nicht','delayed-ack':'Bestätigung kommt zu spät','partial-reply':'Unvollständiges Rücklesen'};
const readName=(b:Uint8Array)=>new TextDecoder().decode(b.subarray(25,41)).replace(/\0.*$/,'');
export class SimulatorDevice{
 readonly identity='simulated-gp50-01';firmware='1.1.0';active=55;flash=new Map<number,Uint8Array>();writes=0;powerCycles=0;modified=false;noCab=false;fault:Fault='none';
 private store:Store;private changed=new Set<number>();
 private constructor(store:Store){this.store=store;for(let i=0;i<100;i++){if(i<55){const d=initialDraft();d.shortName='Factory '+String(i).padStart(2,'0');this.flash.set(i,compile(d));}else this.flash.set(i,blankGp50Prst());}}
 static async create(store:Store){const d=new SimulatorDevice(store);const saved=await store.get<{slots:Record<string,number[]>}>('simulator-flash');if(saved){for(const[k,b]of Object.entries(saved.slots)){if(Number(k)>=0&&Number(k)<=99&&Array.isArray(b)&&b.length===552){d.flash.set(Number(k),Uint8Array.from(b));d.changed.add(Number(k));}}}return d;}
 async commit(slot:number,bytes:Uint8Array){this.writes++;this.flash.set(slot,bytes.slice());this.changed.add(slot);await this.store.set('simulator-flash',{slots:Object.fromEntries([...this.changed].map(s=>[s,[...this.flash.get(s)!]]))});}
 powerCycle(){this.active=55;this.powerCycles++;}
 connect():PacketLink{
  const decoder=new BleMidiDecoder('gp50');const listeners=new Set<(p:Uint8Array)=>void>(),disconnects=new Set<()=>void>();let connected=true,parts:Uint8Array[]=[],total=0,writing=false,written=false;
  const disconnect=()=>{connected=false;disconnects.forEach(f=>f());decoder.reset();parts=[];};
  const reply=(payload:Uint8Array)=>{for(const msg of packetize(payload))for(const p of encodeBleMidi(msg))listeners.forEach(f=>f(p));};
  const emitAck=()=>reply(Uint8Array.of(0x14,0x08,0));
  return {kind:'simulator',identity:this.identity,
   onPacket(cb){listeners.add(cb);return()=>{listeners.delete(cb);};},onDisconnect(cb){disconnects.add(cb);return()=>{disconnects.delete(cb);};},
   close:async()=>{disconnect();listeners.clear();disconnects.clear();},
   send:async packet=>{
    if(!connected)throw Error('Simulator getrennt.');
    for(const message of decoder.push(packet)){
     if(message[0]===0xc0){this.active=message[1];continue;}
     const f=parseSysex(message);if(!f||!f.crcOk||!f.lenOk)throw Error('Simulator lehnt ungültigen Frame ab.');
     if(f.index===0){parts=[];total=f.total;writing=f.payload[0]===0x11&&f.payload[1]===0x4f;}
     if(f.total!==total||f.index!==parts.length)throw Error('Simulator: Frame-Reihenfolge ungültig.');
     parts.push(f.payload.slice());
     if(writing){
      if(f.index===10&&this.fault==='disconnect'){disconnect();throw Error('Simulierter Funkabbruch.');}
      if(f.index===10&&this.fault==='lost-ack')continue;
      if(f.index===10&&this.fault==='wrong-ack'){reply(Uint8Array.of(0x14,0x07,0));continue;}
      if(f.index===10&&this.fault==='delayed-ack'){setTimeout(()=>{if(connected)emitAck();},150);continue;}
      if(parts.length===total){const p=Uint8Array.from(parts.flatMap(p=>[...p]));const slot=p[2];if(slot<0||slot>99||p.length!==533)throw Error('Simulator: Schreibziel oder Nutzdaten ungültig.');const name=readName(Uint8Array.from([...new Uint8Array(25),...p.subarray(6,22)]));await this.commit(slot,rebuildPrst(name,p.slice(22),'gp50'));written=true;parts=[];}
      emitAck();continue;
     }
     if(parts.length!==total)continue;
     const p=Uint8Array.from(parts.flatMap(p=>[...p]));parts=[];
     if(p[0]!==0x12)throw Error('Simulator: Befehl nicht erlaubt.');
     const selector=p[1];
     if(selector===0x41){if(written&&this.fault==='partial-reply'){reply(Uint8Array.of(0x12,0x43,this.active,0));continue;}const body=this.flash.get(this.active)!.slice(41);if(written&&this.fault==='readback')body[160]^=1;reply(Uint8Array.from([0x12,0x41,...body]));}
     else if(selector===0x43)reply(Uint8Array.of(0x12,0x43,this.active,0));
     else if(selector===0x45)reply(Uint8Array.of(0x12,0x45,this.modified?1:0));
     else if(selector===0x10){const fw=this.firmware.split('.').map(Number);reply(Uint8Array.of(0x12,0x10,1,1,4,0,fw[2]??0,fw[1]??0,fw[0]??0,0,3,3,1,0,this.noCab?1:0));}
     else if(selector===0x40){const names:number[]=[0x12,0x40];for(let slot=0;slot<100;slot++)names.push(slot,0,0,0,...this.flash.get(slot)!.subarray(25,41));reply(Uint8Array.from(names));}
     else throw Error('Simulator: unbekannter Selector.');
    }
   }
  };
 }
}
