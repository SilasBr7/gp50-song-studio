// SPDX-License-Identifier: GPL-3.0-only
// Independent protocol peer, NOT a device capture or a hardware test.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BleMidiDecoder,encodeBleMidi,encodeGp50Ble,WebBluetoothLink,BluetoothDiagnostics,type PacketLink} from '../src/transports/ble-midi.ts';
import {ControlSession} from '../src/transports/session.ts';

// Deliberately does not use production packetize/buildFrame/CRC/encodeBleMidi.
function peripheralFrames(body:number[]){
 const frames:Uint8Array[]=[];const count=Math.ceil(body.length/100);
 for(let index=0;index<count;index++){
  const chunk=body.slice(index*100,(index+1)*100),data=[count,index,chunk.length,...chunk];let crc=0;
  for(const byte of data){crc^=byte;for(let bit=0;bit<8;bit++)crc=((crc<<1)^((crc&128)?7:0))&255;}
  const wire=[0x80,0x80,0xf0];for(const byte of [crc,...data])wire.push(byte>>>4,byte&15);wire.push(0xf7);frames.push(Uint8Array.from(wire));
 }
 return frames;
}
const GET41='8080f0000900010000000201020401f7';
function peer(fault='none',fragment=false){
 let packetListener=(p:Uint8Array)=>{},disconnectListener=()=>{};const requests:number[]=[];
 const link:PacketLink={kind:'ble',identity:'independent-peer',onPacket(cb){packetListener=cb;return()=>{};},onDisconnect(cb){disconnectListener=cb;return()=>{};},close:async()=>{},send:async packet=>{
  // Requires complete raw Valeton frame in one GATT value, including bare F7.
  assert.equal(packet[0],0x80);assert.equal(packet[1],0x80);assert.equal(packet[2],0xf0);assert.equal(packet.at(-1),0xf7);
  assert(packet.subarray(3,-1).every(v=>v<16),'peer rejects timestamp before EOX');
  const selector=packet[13]*16+packet[14];if(requests.length===0)assert.equal(Buffer.from(packet).toString('hex'),GET41);
  requests.push(selector);assert([0x41,0x10,0x45,0x40].includes(selector),'read-only handshake');
  if(fault==='silent')return;if(fault==='disconnect'){disconnectListener();return;}
  const body=selector===0x41?[0x12,0x41,...new Array(511).fill(0)]:selector===0x10?[0x12,0x10,1,1,4,0,0,1,1,0,3,3,1,0,0]:selector===0x45?[0x12,0x45,0]:[0x12,0x40,...new Array(2000).fill(0)];
  const frames=peripheralFrames(body);
  if(fault==='crc')frames[0][3]^=1;
  if(fault==='missing')frames.splice(1,1);
  if(fault==='wrong-selector')frames.splice(0,frames.length,...peripheralFrames([0x12,0x43,55,0]));
  for(const frame of frames){if(fragment&&frame.length>20){packetListener(frame.slice(0,20));packetListener(Uint8Array.from([0x80,...frame.slice(20)]));}else packetListener(frame);}
 }};return{link,requests};
}
const timing={gap:0,settle:0,timeout:25,ackTimeout:20};
test('GP-50 exact GET41 wire differs from standard timestamped EOX; old decoder rejects bare EOX',()=>{
 const raw=Uint8Array.from(Buffer.from(GET41,'hex'));const message=raw.slice(2);
 assert.deepEqual(encodeGp50Ble(message),[raw]);assert.notDeepEqual(encodeBleMidi(message,20,0),[raw]);
 assert.throws(()=>new BleMidiDecoder().push(raw),/Timestamp/);
 assert.deepEqual(new BleMidiDecoder('gp50').push(raw),[message]);
});
test('GP-50 profile retains timestamped EOX even when timestamp-low is F7',()=>{
 for(let t=0;t<128;t++){const d=new BleMidiDecoder('gp50');const msg=Uint8Array.of(0xf0,1,2,0xf7);assert.deepEqual(encodeBleMidi(msg,20,t).flatMap(p=>d.push(p)),[msg]);}
});
for(const fragmented of [false,true])test(`independent GP-50 peer: six 100-byte frames, globals, modified and 21-frame names; fragmented=${fragmented}`,async()=>{
 const p=peer('none',fragmented),d=new BluetoothDiagnostics(),session=new ControlSession(p.link,timing,d.record);
 try{assert.equal((await session.identify()).firmware,'1.1.0');assert.equal((await session.names()).length,100);assert.deepEqual(p.requests,[0x41,0x10,0x45,0x40]);assert.equal(session.badPackets,0);assert(d.snapshot().entries.some(e=>e.stage==='frame'&&e.detail.startsWith('6/6')));}finally{await session.close();}
});
for(const fault of ['silent','crc','missing','wrong-selector','disconnect'])test(`independent GP-50 peer: ${fault} rejects, diagnoses and fences later writes`,async()=>{
 const p=peer(fault),d=new BluetoothDiagnostics(),s=new ControlSession(p.link,timing,d.record);
 try{await assert.rejects(s.identify(),fault==='disconnect'?/abgebrochen/:/Zeitlimit/);assert.equal(s.usable,false);await assert.rejects(s.names(),/Sitzung geschlossen/);assert.deepEqual(p.requests,[0x41]);if(fault!=='disconnect')assert(d.snapshot().entries.some(e=>e.stage==='timeout'));if(fault==='crc'||fault==='missing')assert(s.badPackets>0);}finally{await s.close();}
});
test('GATT integration: native notifications reach independent peer handshake before async writes resolve',async()=>{
 Object.defineProperty(globalThis,'isSecureContext',{value:true,configurable:true});const p=peer(),events=new Map<string,EventListener>();const trace=new BluetoothDiagnostics();
 const c={properties:{read:true,notify:true,write:false,writeWithoutResponse:true},value:new DataView(new ArrayBuffer(0)),readValue:async()=>new DataView(new ArrayBuffer(0)),startNotifications:async()=>c,stopNotifications:async()=>c,writeValueWithoutResponse:async(packet:Uint8Array)=>{await p.link.send(packet);await Promise.resolve();},addEventListener:(n:string,cb:EventListener)=>events.set(n,cb),removeEventListener:(n:string)=>events.delete(n)};
 p.link.onPacket(packet=>{c.value=new DataView(Uint8Array.from(packet).buffer);events.get('characteristicvaluechanged')?.(new Event('characteristicvaluechanged'));});
 const d={id:'test-gatt',gatt:{connected:true,connect:async()=>({getPrimaryService:async()=>({getCharacteristic:async()=>c})}),disconnect:()=>{d.gatt.connected=false;}},addEventListener:()=>{},removeEventListener:()=>{}};
 const link=await WebBluetoothLink.connect({requestDevice:async()=>d},1000,async()=>{},trace.record),s=new ControlSession(link,timing,trace.record);
 try{assert.equal((await s.identify()).firmware,'1.1.0');assert.equal((await s.names()).length,100);}finally{await s.close();}
 const log=trace.snapshot();assert(log.entries.some(e=>e.stage==='rx'&&e.detail.startsWith('212 bytes')));assert(log.entries.some(e=>e.stage==='close'));assert.equal(d.gatt.connected,false);
});
test('diagnostics remain bounded and snapshots are detached',()=>{const d=new BluetoothDiagnostics();for(let i=0;i<2300;i++)d.record('rx',String(i));const snap=d.snapshot();assert.equal(snap.entries.length,2000);assert.equal(snap.droppedEntries,300);snap.entries[0].detail='changed';assert.notEqual(d.snapshot().entries[0].detail,'changed');});
