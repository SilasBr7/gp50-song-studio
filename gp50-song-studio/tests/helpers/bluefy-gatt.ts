// SPDX-License-Identifier: GPL-3.0-only
// Bluefy-shaped legacy GATT bridge. Native writes complete independently of
// notifications; the wire is reframed as 100-byte, bare-EOX Valeton responses.
// This is an emulator, never evidence from physical Bluefy or a physical GP-50.
import {BleMidiDecoder,WebBluetoothLink,type BluetoothDiagnostics} from '../../src/transports/ble-midi.ts';
import {parseSysex,buildFrame,frameToSysex} from '../../vendor/gp5/protocol.mjs';
import {SimulatorDevice} from '../../src/transports/simulator.ts';
import {MemoryStore} from '../../src/core/storage.ts';
const wait=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
export async function bluefyGatt(trace?:BluetoothDiagnostics['record']){
 const sim=await SimulatorDevice.create(new MemoryStore()),peripheral=sim.connect();
 const incoming=new BleMidiDecoder('gp50'),outgoing=new BleMidiDecoder();let captured:Uint8Array[]=[],parts:number[]=[];
 let connected=true,inFlight=0,maxInFlight=0,frames=0,writeStarts=0;const timers=new Set<ReturnType<typeof setTimeout>>();
 const behavior={delayMs:15,slowWrite:2,slowFrame:0,slowMs:750,rejectWrite:0,dropWrite:0,dropFrame:10,nativeError:{name:'NetworkError',message:'Bluefy native write rejected',code:19}};
 const c=Object.assign(new EventTarget(),{properties:{read:true,notify:true,write:false,writeWithoutResponse:true},value:undefined as DataView|undefined,
  readValue:async()=>new DataView(new ArrayBuffer(0)),startNotifications:async()=>c,stopNotifications:async()=>c,
  writeValue:async(packet:Uint8Array)=>{
   inFlight++;maxInFlight=Math.max(maxInFlight,inFlight);
   try{
    let frame:ReturnType<typeof parseSysex>|undefined;for(const msg of incoming.push(packet))if(msg[0]===0xf0)frame=parseSysex(msg);
    const writing=frame?.total===29;if(writing&&frame!.index===0)writeStarts++;
    if(writing){frames++;if(writeStarts===behavior.rejectWrite&&frame!.index===behavior.dropFrame)throw behavior.nativeError;}
    captured=[];await peripheral.send(packet);
    const packets=captured;
    if(writing&&writeStarts===behavior.dropWrite&&frame!.index===behavior.dropFrame)return;
    const delay=writing&&writeStarts===behavior.slowWrite&&frame!.index===behavior.slowFrame?behavior.slowMs:behavior.delayMs;
    // Native promise resolves BEFORE the device replies. Earlier fixtures did
    // the reverse and could not expose the 600ms ACK cutoff.
    const timer=setTimeout(()=>{timers.delete(timer);if(connected)for(const p of packets){c.value=new DataView(p.buffer,p.byteOffset,p.byteLength);c.dispatchEvent(new Event('characteristicvaluechanged'));}},delay);timers.add(timer);
    await wait(2);
   }finally{inFlight--;}
  }
 });
 peripheral.onPacket(packet=>{for(const msg of outgoing.push(packet)){const f=parseSysex(msg);if(!f?.crcOk||!f.lenOk)throw Error('Bad emulated response');parts.push(...f.payload);if(f.index!==f.total-1)continue;const payload=Uint8Array.from(parts);parts=[];const total=Math.ceil(payload.length/100);for(let index=0;index<total;index++)captured.push(Uint8Array.from([0x80,0x80,...frameToSysex(buildFrame(total,index,payload.slice(index*100,(index+1)*100)))]));}});
 const d=Object.assign(new EventTarget(),{id:'bluefy-emulated-gp50',name:'GP-50 Test',gatt:{connected:true,connect:async()=>({getPrimaryService:async()=>({getCharacteristic:async()=>c})}),disconnect:()=>{if(!connected)return;connected=false;d.gatt.connected=false;for(const timer of timers)clearTimeout(timer);timers.clear();d.dispatchEvent(new Event('gattserverdisconnected'));}}});
 Object.defineProperty(globalThis,'isSecureContext',{value:true,configurable:true});
 const link=await WebBluetoothLink.connect({requestDevice:async()=>d},1000,undefined,trace);
 return{sim,link,behavior,get stats(){return{maxInFlight,frames,writeStarts};}};
}
