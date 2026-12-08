import {errorMessage} from '../core/errors.ts';
// SPDX-License-Identifier: GPL-3.0-only
// Original BLE-MIDI 1.0 control-stream implementation. No third-party editor code.
// Restricted receive grammar: SysEx + full-status PC/CC + interleaved realtime.
// Unsupported running-status/audio messages are rejected, not guessed.
export const MIDI_SERVICE='03b80e5a-ede8-4b33-a751-6ce34ec4c700';
export const MIDI_CHARACTERISTIC='7772e5db-3868-4112-a1a9-f2669d106bf3';
export function encodeBleMidi(message:Uint8Array,maxPacket=20,timestamp=performance.now()):Uint8Array[]{
 if(maxPacket<5||maxPacket>512||!Number.isInteger(maxPacket))throw Error('Ungültige GATT-Paketgröße.');
 const t=Math.floor(timestamp)&0x1fff,header=0x80|(t>>7),low=0x80|(t&127);
 if(message[0]!==0xf0){if(!((message[0]&0xf0)===0xc0&&message.length===2||(message[0]&0xf0)===0xb0&&message.length===3)||message.subarray(1).some(v=>v>127))throw Error('Nicht unterstützte MIDI-Nachricht.');return[Uint8Array.from([header,low,...message])];}
 if(message.length<2||message.at(-1)!==0xf7||message.subarray(1,-1).some(v=>v>127))throw Error('Ungültiges SysEx.');
 const out:Uint8Array[]=[];let i=1;let first=true;
 while(true){const packet=first?[header,low,0xf0]:[header];first=false;
  while(i<message.length-1&&packet.length<maxPacket)packet.push(message[i++]);
  if(i===message.length-1&&packet.length+2<=maxPacket){packet.push(low,0xf7);out.push(Uint8Array.from(packet));break;}
  out.push(Uint8Array.from(packet));
 }
 return out;
}
// GP-50 BLE uses a single GATT value per Valeton SysEx frame and a bare EOX.
// Protocol observations only; independently implemented, no reference editor code.
export function encodeGp50Ble(message:Uint8Array):Uint8Array[]{
 if(message[0]!==0xf0)return encodeBleMidi(message,20,0);
 if(message.length<2||message.length>510||message.at(-1)!==0xf7||message.subarray(1,-1).some(v=>v>127))throw Error('Ungültiges GP-50-SysEx.');
 return[Uint8Array.from([0x80,0x80,...message])];
}
export type BleTrace=(stage:string,detail:string)=>void;
export class BluetoothDiagnostics{
 private entries:{ms:number;stage:string;detail:string}[]=[];private start=performance.now();private droppedEntries=0;
 record:BleTrace=(stage,detail)=>{this.entries.push({ms:Math.round(performance.now()-this.start),stage,detail:detail.slice(0,500)});if(this.entries.length>2000){this.entries.shift();this.droppedEntries++;}};
 snapshot(){return{profile:'gp50-ble-bare-eox-v1',hardwareAcceptance:'not-asserted',droppedEntries:this.droppedEntries,entries:this.entries.map(e=>({...e}))};}
}
export const packetSummary=(p:Uint8Array)=>`${p.length} bytes: ${Array.from(p.subarray(0,24),b=>b.toString(16).padStart(2,'0')).join(' ')}${p.length>24?' … '+Array.from(p.subarray(-4),b=>b.toString(16).padStart(2,'0')).join(' '):''}`;
export class BleMidiDecoder{
 private sysex:number[]=[];private started=0;
 private profile:'standard'|'gp50';
 constructor(profile:'standard'|'gp50'='standard'){this.profile=profile;}
 reset(){this.sysex=[];this.started=0;}
 push(packet:Uint8Array):Uint8Array[]{
  const output:Uint8Array[]=[];
  try{
   if(packet.length<2||packet.length>512||(packet[0]&0xc0)!==0x80)throw Error('Ungültiger BLE-MIDI-Header.');
   if(this.sysex.length&&performance.now()-this.started>5000)throw Error('SysEx-Reassembly abgelaufen.');
   let i=1;
   while(i<packet.length){
    if(this.sysex.length&&packet[i]<128){this.sysex.push(packet[i++]);if(this.sysex.length>16384)throw Error('SysEx zu groß.');continue;}
    if(this.profile==='gp50'&&this.sysex.length&&packet[i]===0xf7&&i===packet.length-1){this.sysex.push(packet[i++]);output.push(Uint8Array.from(this.sysex));this.reset();continue;}
    // Outside SysEx, or preceding EOX / an interleaved realtime status: consume timestamp.
    if(packet[i++]<128||i>=packet.length)throw Error('MIDI-Timestamp fehlt.');
    const status=packet[i++];
    if(status>=0xf8){output.push(Uint8Array.of(status));continue;}
    if(status===0xf7&&this.sysex.length){this.sysex.push(status);output.push(Uint8Array.from(this.sysex));this.reset();continue;}
    if(this.sysex.length)throw Error('Unerwarteter Status im SysEx.');
    if(status===0xf0){this.sysex=[status];this.started=performance.now();continue;}
    const length=(status&0xf0)===0xc0?1:(status&0xf0)===0xb0?2:0;
    if(!length||i+length>packet.length||packet.subarray(i,i+length).some(v=>v>=128))throw Error('Nicht unterstützter MIDI-Kontrollstrom.');
    output.push(Uint8Array.from([status,...packet.subarray(i,i+length)]));i+=length;
   }
   return output;
  }catch(e){this.reset();throw e;}
 }
}
export interface PacketLink{
 kind:'simulator'|'ble'; identity:string; send(packet:Uint8Array):Promise<void>;
 onPacket(cb:(packet:Uint8Array)=>void):()=>void;onDisconnect(cb:()=>void):()=>void;close():Promise<void>;
}
async function deadline<T>(promise:Promise<T>,ms:number,label:string):Promise<T>{let timer:ReturnType<typeof setTimeout>|undefined;try{return await Promise.race([promise,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' Zeitlimit.')),ms);})]);}finally{clearTimeout(timer);}}
// Local structural types avoid relying on browser support declarations for Web Bluetooth.
type Characteristic={properties:{read:boolean;notify:boolean;write:boolean;writeWithoutResponse:boolean};value?:DataView;readValue():Promise<DataView>;startNotifications():Promise<Characteristic>;stopNotifications():Promise<Characteristic>;writeValue?(v:Uint8Array):Promise<void>;writeValueWithResponse?(v:Uint8Array):Promise<void>;writeValueWithoutResponse?(v:Uint8Array):Promise<void>;addEventListener(n:string,cb:EventListener):void;removeEventListener(n:string,cb:EventListener):void};
type Device={id:string;name?:string;gatt?:{connected:boolean;connect():Promise<{getPrimaryService(uuid:string):Promise<{getCharacteristic(uuid:string):Promise<Characteristic>}>}>;disconnect():void};addEventListener(n:string,cb:EventListener):void;removeEventListener(n:string,cb:EventListener):void};
export type BluetoothApi={requestDevice(options:unknown):Promise<Device>};
export const bluetoothAvailable=()=>Boolean((navigator as Navigator&{bluetooth?:BluetoothApi}).bluetooth)&&isSecureContext;
export class WebBluetoothLink implements PacketLink{
 readonly kind='ble' as const;identity:string;private device:Device;private characteristic:Characteristic;private listeners=new Set<(p:Uint8Array)=>void>();private disconnects=new Set<()=>void>();private chain=Promise.resolve();private closed=false;
 private notify:EventListener;private disconnected:EventListener;
 private trace:BleTrace;
 private constructor(d:Device,c:Characteristic,trace:BleTrace){this.trace=trace;this.device=d;this.characteristic=c;this.identity=d.id;this.notify=()=>{if(c.value){const v=c.value;const p=new Uint8Array(v.buffer,v.byteOffset,v.byteLength).slice();this.trace('rx',packetSummary(p));this.listeners.forEach(f=>f(p));}};this.disconnected=()=>{this.trace('disconnect','GATT peripheral disconnect');this.closed=true;this.disconnects.forEach(f=>f());};c.addEventListener('characteristicvaluechanged',this.notify);d.addEventListener('gattserverdisconnected',this.disconnected);}
 static async connect(api=(navigator as Navigator&{bluetooth?:BluetoothApi}).bluetooth,timeoutMs=10000,beforeConnect:()=>Promise<void>=async()=>{},trace:BleTrace=()=>{}):Promise<WebBluetoothLink>{
  if(!api||!isSecureContext)throw Error('Web Bluetooth fehlt. Auf dem iPhone Bluefy über HTTPS testen; Safari unterstützt diesen Zugang nicht.');
  trace('gatt','request-device');const d=await api.requestDevice({filters:[{services:[MIDI_SERVICE]},{namePrefix:'GP-50'}],optionalServices:[MIDI_SERVICE]});
  let abandoned=false;
  try{await beforeConnect();if(!d.gatt)throw Error('GATT nicht verfügbar.');const server=await deadline(d.gatt.connect().then(server=>{if(abandoned){d.gatt?.disconnect();throw Error('Verbindungsversuch abgelaufen.');}return server;}),timeoutMs,'GATT-Verbindung'),service=await deadline(server.getPrimaryService(MIDI_SERVICE),timeoutMs,'MIDI-Service'),c=await deadline(service.getCharacteristic(MIDI_CHARACTERISTIC),timeoutMs,'MIDI-Characteristic');
   if(!c.properties.notify||!(c.properties.writeWithoutResponse||c.properties.write))throw Error('MIDI-GATT-Eigenschaften fehlen.');
   // BLE-MIDI empty read handshake when the characteristic advertises Read.
   if(c.properties.read)await deadline(c.readValue(),timeoutMs,'MIDI-GATT-Handshake');
   trace('gatt',`characteristic read=${c.properties.read} notify=${c.properties.notify} write=${c.properties.write} withoutResponse=${c.properties.writeWithoutResponse}`);const link=new WebBluetoothLink(d,c,trace);try{await deadline(c.startNotifications(),timeoutMs,'Notifications');trace('gatt','notifications-ready');return link;}catch(e){await link.close();throw e;}
  }catch(e){trace('gatt-error',errorMessage(e));abandoned=true;d.gatt?.disconnect();throw e;}
 }
 send(packet:Uint8Array):Promise<void>{const copy=packet.slice();const task=this.chain.then(async()=>{
  if(this.closed||!this.device.gatt?.connected)throw Error('Bluetooth getrennt.');
  try{this.trace('tx',packetSummary(copy));const c=this.characteristic;let write:Promise<void>;
  if(c.properties.writeWithoutResponse&&c.writeValueWithoutResponse)write=c.writeValueWithoutResponse(copy);
  else if(c.properties.write&&c.writeValueWithResponse)write=c.writeValueWithResponse(copy);
  else if(c.writeValue)write=c.writeValue(copy); // Legacy Web Bluetooth implementations, including older iOS wrappers.
  else throw Error('Asynchroner GATT-Write nicht verfügbar.');
  await deadline(write,3500,'GATT-Write');if(this.closed)throw Error('Bluetooth während Write getrennt.');}
  catch(e){this.trace('write-error',errorMessage(e));this.closed=true;this.device.gatt?.disconnect();this.disconnects.forEach(f=>f());throw e;}
 });this.chain=task.catch(()=>{});return task;}

 onPacket(cb:(p:Uint8Array)=>void){this.listeners.add(cb);return()=>{this.listeners.delete(cb);};}
 onDisconnect(cb:()=>void){this.disconnects.add(cb);return()=>{this.disconnects.delete(cb);};}
 async close(){this.trace('close','application requested stop notifications/disconnect');this.closed=true;this.disconnects.forEach(f=>f());this.characteristic.removeEventListener('characteristicvaluechanged',this.notify);this.device.removeEventListener('gattserverdisconnected',this.disconnected);await deadline(this.characteristic.stopNotifications(),1000,'Verbindung beenden').catch(()=>{});this.device.gatt?.disconnect();this.listeners.clear();this.disconnects.clear();}
}
