// SPDX-License-Identifier: GPL-3.0-only
// Browser/GATT contract integration with an explicitly emulated peripheral. Never hardware evidence.
import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createApp} from '../server/app.ts';
import {GenerationService,MemoryLedger,generationConfig} from '../server/generation-service.ts';
import {MemoryStore} from '../src/core/storage.ts';
import {BleMidiDecoder} from '../src/transports/ble-midi.ts';
import {parseSysex,buildFrame,frameToSysex} from '../vendor/gp5/protocol.mjs';
import {savePreset} from '../src/core/library.ts';
import {initialDraft} from '../src/core/preset.ts';
import {SimulatorDevice} from '../src/transports/simulator.ts';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE_PATH??'playwright');
const origin=process.env.GP50_BROWSER_URL??'http://127.0.0.1:4177';let server;
if(!process.env.GP50_BROWSER_URL){server=createApp({root:resolve('dist'),origin,service:new GenerationService(generationConfig({}),new MemoryLedger())});await new Promise(r=>server.listen(4177,'127.0.0.1',r));}
const results=[];await mkdir('evidence/browser-ble',{recursive:true});
try{for(const [name,engine,legacy]of [['chromium-gatt',chromium,false],['webkit-iphone-legacy-gatt',webkit,true]]){
 const browser=await engine.launch({headless:true});let testPage;
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});context.setDefaultTimeout(30000);
  const page=await context.newPage(),errors=[],memory=new MemoryStore();let sim=await SimulatorDevice.create(memory),link,replies=[],connected=false,activated=false,silent=false,maxRx=0;
  testPage=page;page.on('pageerror',e=>errors.push(e.message));
  await page.exposeFunction('__openBle',async active=>{activated=active;link=sim.connect();connected=true;link.onPacket(p=>replies.push([...p]));link.onDisconnect(()=>{connected=false;});});
  await page.exposeFunction('__sendBle',async packet=>{replies=[];try{await link.send(Uint8Array.from(packet));
   // Peripheral wire variant observed in the working editor: 100-byte Valeton
   // payloads, single GATT notification with bare EOX, NOT our standard encoder.
   const decoder=new BleMidiDecoder(),parts=[];let payloads=[];
   for(const packet of replies)for(const msg of decoder.push(Uint8Array.from(packet))){const frame=parseSysex(msg);assert(frame?.crcOk&&frame.lenOk);parts.push(...frame.payload);if(frame.index===frame.total-1){payloads.push(Uint8Array.from(parts));parts.length=0;}}
   const raw=[];for(const payload of payloads){const total=Math.ceil(payload.length/100);for(let index=0;index<total;index++){const p=[0x80,0x80,...frameToSysex(buildFrame(total,index,payload.slice(index*100,(index+1)*100)))];maxRx=Math.max(maxRx,p.length);raw.push(p);}}
   return{packets:silent?[]:raw,connected};}catch(e){return{packets:replies,connected,error:e.message};}});
  await page.exposeFunction('__closeBle',async()=>{connected=false;await link?.close();});
  await page.addInitScript(({legacy})=>{
   const c=new EventTarget();c.properties={read:true,notify:true,write:!legacy,writeWithoutResponse:true};
   c.readValue=async()=>new DataView(new ArrayBuffer(0));
   c.startNotifications=async()=>c;c.stopNotifications=async()=>c;
   const d=new EventTarget();d.id='emulated-browser-gp50';d.name='GP-50 Test Peripheral';
   d.gatt={connected:false,connect:async()=>{await window.__openBle(navigator.userActivation?.isActive??true);d.gatt.connected=true;return{getPrimaryService:async()=>({getCharacteristic:async()=>c})};},disconnect:()=>{if(!d.gatt.connected)return;d.gatt.connected=false;void window.__closeBle();d.dispatchEvent(new Event('gattserverdisconnected'));}};
   const send=async bytes=>{const reply=await window.__sendBle([...bytes]);for(const packet of reply.packets){c.value=new DataView(Uint8Array.from(packet).buffer);c.dispatchEvent(new Event('characteristicvaluechanged'));}if(!reply.connected){d.gatt.disconnect();}if(reply.error)throw Error(reply.error);};
   if(legacy)c.writeValue=send;else{c.writeValueWithoutResponse=send;c.writeValueWithResponse=send;}
   Object.defineProperty(navigator,'bluetooth',{configurable:true,value:{requestDevice:async()=>d}});
  },{legacy});
  const nav=()=>page.getByRole('navigation',{name:'Mobile Hauptnavigation',exact:true});
  const connect=async()=>{await page.getByRole('button',{name:/^(GP-50 verbinden|Verbunden)$/}).click();await page.getByText(/GP-50 verbunden · Firmware/).waitFor();};
  const optIn=async()=>{await nav().getByRole('button',{name:'Erstellen',exact:true}).click();};
  await page.goto(origin);await nav().getByRole('button',{name:'Erstellen',exact:true}).click();const transfer=()=>page.getByRole('button',{name:'Auf GP-50 übertragen',exact:true});await transfer().waitFor();assert(await transfer().isDisabled());
  silent=true;await page.getByRole('button',{name:'GP-50 verbinden',exact:true}).click();await page.getByRole('alert').filter({hasText:/Zeitlimit/}).waitFor();assert(await transfer().isDisabled());assert.equal(sim.writes,0);
  await nav().getByRole('button',{name:'Einstellungen'}).click();const diagnosticDownload=page.waitForEvent('download');await page.getByRole('button',{name:'Bluetooth-Diagnose herunterladen'}).click();const downloaded=await diagnosticDownload;const diagnostic=JSON.parse(await readFile(await downloaded.path(),'utf8'));assert(diagnostic.entries.some(e=>e.stage==='timeout'&&e.detail.includes('3500')));assert(diagnostic.entries.some(e=>e.stage==='close'));
  silent=false;await nav().getByRole('button',{name:'Erstellen',exact:true}).click();
  await connect();assert.equal(maxRx,212);assert(activated,'requestDevice chain retains user activation');assert(await transfer().isEnabled(),'production path keeps fresh-target approval without test toggle');
  await nav().getByRole('button',{name:'Einstellungen',exact:true}).click();await page.getByRole('button',{name:'Bluetooth trennen',exact:true}).click();await optIn();assert(await transfer().isDisabled());await connect();
  assert.equal(await page.locator('#target-slot option').count(),100);assert(!(await page.locator('#target-slot').innerText()).includes('noch nicht gelesen'));
  await optIn();await page.locator('#target-slot').selectOption('0');await transfer().click();const dialog=page.getByRole('dialog');await dialog.waitFor();assert.equal(sim.writes,0,'preview never writes');await dialog.getByRole('button',{name:'Abbrechen',exact:true}).click();await dialog.waitFor({state:'hidden'});assert.equal(sim.writes,0);
  await transfer().click();await dialog.getByRole('button',{name:'Slot 00 gesichert überschreiben',exact:true}).click();await page.getByText(/Rücklesen bestätigt · Neustart offen/).first().waitFor();assert.equal(sim.writes,1);
  assert(await memory.get('simulator-flash'),'emulated persistent commit exists');
  await page.reload();await optIn();assert(await transfer().isDisabled());sim=await SimulatorDevice.create(memory);await connect();await nav().getByRole('button',{name:'Einstellungen',exact:true}).click();await page.getByRole('button',{name:'Zustand prüfen',exact:true}).click();await page.getByText('Zielpreset nach neuer Verbindung vollständig zurückgelesen.',{exact:true}).waitFor();assert.equal(sim.writes,0,'recovery only reads cold emulated state');
  // Unknown firmware can connect/read, but cannot opt into writes.
  sim.firmware='1.2.0';await connect();await nav().getByRole('button',{name:'Einstellungen'}).click();await optIn();assert(await transfer().isDisabled());assert.equal(sim.writes,0);
  // Missing ACK quarantines session and leaves a durable recovery journal.
  sim.firmware='1.1.0';await connect();await optIn();await page.locator('#target-slot').selectOption('56');sim.fault='lost-ack';await transfer().click();await dialog.getByRole('button',{name:'Slot 56 gesichert überschreiben',exact:true}).click();await page.getByRole('alert').filter({hasText:/Neu verbinden/}).waitFor();assert(await transfer().isDisabled());await page.locator('.storage-status').filter({hasText:'Zustand unbekannt'}).waitFor();assert.equal(sim.writes,0);
  sim.fault='none';await connect();await nav().getByRole('button',{name:'Einstellungen',exact:true}).click();await page.getByRole('button',{name:'Zustand prüfen',exact:true}).click();await page.getByText('Ursprünglicher Inhalt jetzt zurückgelesen. Neuer Schreibversuch möglich.',{exact:true}).waitFor();
  // Lifecycle interruption during an in-flight write must retain state_unknown.
  await optIn();await page.locator('#target-slot').selectOption('57');await transfer().click();await dialog.getByRole('button',{name:'Slot 57 gesichert überschreiben',exact:true}).click();await page.locator('.transfer-progress').getByText(/Bestätigung [1-9]/).waitFor();await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await page.locator('.storage-status').filter({hasText:'Zustand unbekannt'}).waitFor();assert(await transfer().isDisabled());assert.equal(sim.writes,0);
  await connect();await nav().getByRole('button',{name:'Einstellungen',exact:true}).click();await page.getByRole('button',{name:'Zustand prüfen',exact:true}).click();await page.getByText('Ursprünglicher Inhalt jetzt zurückgelesen. Neuer Schreibversuch möglich.',{exact:true}).waitFor();
  // iOS lifecycle interruption closes even an idle GATT session, invalidating consent.
  await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));await page.getByRole('alert').filter({hasText:/Appwechsel/}).waitFor();await optIn();assert(await transfer().isDisabled());
  // Productive batch UI: one approval drives two sequential real-framing emulator writes.
  const batchPresets=[];for(let i=0;i<2;i++){const d=initialDraft();d.shortName='Batch '+i;batchPresets.push(await savePreset(new MemoryStore(),d,'Batch Song '+i,'QA'));}
  await page.evaluate(presets=>new Promise(resolve=>{const r=indexedDB.open('setlist-gp50-v1',1);r.onsuccess=()=>{const db=r.result,t=db.transaction('data','readwrite'),s=t.objectStore('data');s.put(presets,'library');s.delete('library-cloud-v1');t.oncomplete=()=>{db.close();resolve();};};}),batchPresets);
  await page.reload();await page.locator('.song-row').first().waitFor();await connect();await page.getByRole('button',{name:/Alle Presets übertragen/}).click();const batchDialog=page.getByRole('dialog',{name:'Übertragung vorbereiten',exact:true});await batchDialog.getByLabel('Startslot',{exact:true}).selectOption('99');assert(await batchDialog.getByRole('button',{name:'Ziele am GP-50 prüfen',exact:true}).isDisabled());await batchDialog.getByLabel('Startslot',{exact:true}).selectOption('0');await batchDialog.getByRole('button',{name:'Ziele am GP-50 prüfen',exact:true}).click();
  const liveBatch=page.getByRole('dialog');await liveBatch.getByRole('button',{name:'Gesamtplan bestätigen & übertragen',exact:true}).waitFor({timeout:60000});const beforeBulk=sim.writes;await liveBatch.getByRole('button',{name:'Gesamtplan bestätigen & übertragen',exact:true}).click();await liveBatch.getByText('2 von 2 Presets übertragen',{exact:true}).waitFor({timeout:90000});await liveBatch.getByRole('button',{name:'Fertig',exact:true}).click();assert.equal(sim.writes,beforeBulk+2);
  await page.getByRole('button',{name:/Alle Presets übertragen/}).click();await page.getByRole('dialog').getByLabel('Startslot',{exact:true}).waitFor();await page.getByRole('dialog').getByRole('button',{name:'Dialog schließen',exact:true}).click();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);await page.screenshot({path:'evidence/browser-ble/'+name+'.png',fullPage:true});
  results.push({name,passed:true,legacyWrite:legacy,physicalHardware:false,physicalBluefy:false,checks:['disconnected default','GP-50 bare EOX/212-byte notification handshake','3500ms timeout and diagnosis download','user gesture','read real-protocol slot names','normal productive mode without experiment toggle','explicit disconnect and reconnect','cancel without write','confirmed backup/29 ACK/readback','cold emulator recovery','unknown firmware locked','missing ACK quarantined','in-flight write pagehide/recovery','idle pagehide disconnect','mobile overflow','one-summary bulk approval, sequential two-slot batch, overflow rejection and second batch']});await context.close();
 }catch(e){if(testPage){console.log('BLE_FAILURE_UI',await testPage.locator('.message, .connection, .transfer-progress, .storage-status').allTextContents().catch(()=>[]));await testPage.screenshot({path:'evidence/browser-ble/'+name+'-failed.png',fullPage:true}).catch(()=>{});}results.push({name,passed:false,error:String(e),physicalHardware:false});throw e;}finally{await browser.close();}
}}finally{if(server)await new Promise(r=>server.close(r));await writeFile('evidence/browser-ble/results.json',JSON.stringify({origin,results,physicalHardwareTested:false,bluefyHardwareAcceptance:'OPEN'},null,2)+'\n');console.log('BROWSER_BLE',JSON.stringify(results));}
