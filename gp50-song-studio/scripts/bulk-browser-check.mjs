// Software-only iPhone WebKit + Bluefy legacy async GATT acceptance.
import assert from 'node:assert/strict';
import {mkdir,writeFile,readFile} from 'node:fs/promises';import {resolve} from 'node:path';
import {createApp} from '../server/app.ts';import {GenerationService,MemoryLedger,generationConfig} from '../server/generation-service.ts';
import {MemoryStore} from '../src/core/storage.ts';import {savePreset} from '../src/core/library.ts';import {initialDraft,equalBytes} from '../src/core/preset.ts';
import {ENGINE_VERSION} from '../src/core/tone-engine.ts';
import {SimulatorDevice} from '../src/transports/simulator.ts';import {BleMidiDecoder} from '../src/transports/ble-midi.ts';
import {parseSysex,buildFrame,frameToSysex} from '../vendor/gp5/protocol.mjs';
const {webkit}=await import(process.env.PLAYWRIGHT_MODULE_PATH??'playwright');
const origin=process.env.GP50_BROWSER_URL??'http://127.0.0.1:4189';let server;
if(!process.env.GP50_BROWSER_URL){server=createApp({root:resolve('dist'),origin,service:new GenerationService(generationConfig({}),new MemoryLedger())});await new Promise(r=>server.listen(4189,'127.0.0.1',r));}
const results=[];await mkdir('evidence/browser-ble',{recursive:true});let browser;
try{
 browser=await webkit.launch({headless:true});
 for(const [count,start,failAt] of [[2,0,0],[5,50,0],[10,90,0],[5,0,3]]){
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});context.setDefaultTimeout(45000);
  const page=await context.newPage(),store=new MemoryStore(),sim=await SimulatorDevice.create(new MemoryStore()),errors=[],items=[];let link,replies=[],writing=0,frames=0;
  for(let i=0;i<count;i++){const d=initialDraft();d.shortName='Bulk '+i;items.push(await savePreset(store,d,'Bulk Song '+i,'QA'));}
  page.on('pageerror',e=>errors.push(e.message));
  await page.exposeFunction('__bulkOpen',async()=>{link=sim.connect();link.onPacket(p=>replies.push(p));});
  await page.exposeFunction('__bulkSend',async packet=>{
   const decoder=new BleMidiDecoder('gp50');const msgs=decoder.push(Uint8Array.from(packet)),f=msgs[0]?.[0]===0xf0?parseSysex(msgs[0]):undefined;
   if(f?.total===29){if(f.index===0)writing++;frames++;if(writing===failAt&&f.index===10)return{error:{name:'NetworkError',message:'Bluefy native bridge busy',code:19},packets:[]};}
   replies=[];await link.send(Uint8Array.from(packet));const out=new BleMidiDecoder(),parts=[],packets=[];
   for(const p of replies)for(const msg of out.push(p)){const frame=parseSysex(msg);assert(frame?.crcOk&&frame.lenOk);parts.push(...frame.payload);if(frame.index===frame.total-1){const payload=Uint8Array.from(parts);parts.length=0;const total=Math.ceil(payload.length/100);for(let index=0;index<total;index++)packets.push([0x80,0x80,...frameToSysex(buildFrame(total,index,payload.slice(index*100,(index+1)*100)))]);}}
   return{packets,delay:f?.total===29&&writing===2&&f.index===0?750:40};
  });
  await page.exposeFunction('__bulkClose',async()=>{await link?.close();});
  await page.addInitScript(()=>{
   const c=new EventTarget(),d=new EventTarget();c.properties={read:true,notify:true,write:false,writeWithoutResponse:true};c.readValue=async()=>new DataView(new ArrayBuffer(0));c.startNotifications=async()=>c;c.stopNotifications=async()=>c;const timers=new Set();
   d.id='webkit-bluefy-bulk-emulator';d.name='GP-50 Test';d.gatt={connected:false,connect:async()=>{await window.__bulkOpen();d.gatt.connected=true;return{getPrimaryService:async()=>({getCharacteristic:async()=>c})};},disconnect:()=>{if(!d.gatt.connected)return;d.gatt.connected=false;for(const t of timers)clearTimeout(t);timers.clear();void window.__bulkClose();d.dispatchEvent(new Event('gattserverdisconnected'));}};
   c.writeValue=async bytes=>{const reply=await window.__bulkSend([...bytes]);if(reply.error)throw reply.error;const timer=setTimeout(()=>{timers.delete(timer);if(d.gatt.connected)for(const packet of reply.packets){c.value=new DataView(Uint8Array.from(packet).buffer);c.dispatchEvent(new Event('characteristicvaluechanged'));}},reply.delay);timers.add(timer);};
   Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async()=>d},configurable:true});
  });
  try{
   await page.goto(origin);await page.locator('#collection-list').waitFor();await page.locator('.cloud-account [role=status]').filter({hasText:'Lokal gespeichert · für Cloud-Sync anmelden.'}).waitFor({state:'attached'});
   await page.evaluate(items=>new Promise((resolve,reject)=>{const r=indexedDB.open('setlist-gp50-v1',1);r.onsuccess=()=>{const db=r.result,t=db.transaction('data','readwrite'),s=t.objectStore('data');s.put(items,'library');s.delete('library-cloud-v1');t.oncomplete=()=>{db.close();resolve();};t.onerror=reject;};}),items);
   await page.reload();await page.locator('.song-row').first().waitFor();await page.getByRole('button',{name:'GP-50 verbinden',exact:true}).click();await page.getByText(/GP-50 verbunden · Firmware/).waitFor();
   await page.getByRole('button',{name:/Alle Presets übertragen/}).click();const dialog=page.getByRole('dialog');await dialog.getByLabel('Startslot',{exact:true}).selectOption(String(start));await dialog.getByRole('button',{name:'Ziele am GP-50 prüfen',exact:true}).click();
   const approve=dialog.getByRole('button',{name:'Gesamtplan bestätigen & übertragen',exact:true});await approve.waitFor({timeout:120000});assert.equal(sim.writes,0);await approve.click();
   if(failAt){await dialog.getByRole('alert').filter({hasText:/NetworkError.*Bluefy native bridge busy/}).waitFor({timeout:120000});assert.equal(sim.writes,failAt-1);assert.equal(writing,failAt);await dialog.getByText(`${failAt-1} von ${count} Presets übertragen`,{exact:true}).waitFor();}
   else{await dialog.getByText(`${count} von ${count} Presets übertragen`,{exact:true}).waitFor({timeout:240000});await dialog.getByRole('button',{name:'Fertig',exact:true}).waitFor();assert.equal(writing,count);assert.equal(frames,29*count);assert.equal(sim.writes,count);}
   const downloadEvent=page.waitForEvent('download');await dialog.getByRole('button',{name:'Bulk-Diagnose herunterladen',exact:true}).click();const download=await downloadEvent;const diagnostic=JSON.parse(await readFile(await download.path(),'utf8'));
   assert.equal(diagnostic.build.engine,ENGINE_VERSION);assert.equal(diagnostic.batch.entries.filter(e=>e.status==='complete').length,failAt?failAt-1:count);assert.equal(diagnostic.journals.length,failAt||count);assert(diagnostic.journals.every(j=>j.before.length===552&&j.target.length===552));
   if(failAt){assert.equal(diagnostic.latestFailure.slot,start+failAt-1);assert.equal(diagnostic.latestFailure.acked,10);assert.equal(diagnostic.latestFailure.step,'ble-write');assert(diagnostic.latestFailure.causes.some(e=>e.name==='NetworkError'&&e.code===19));assert.equal(diagnostic.batch.phase,'stopped');}else{assert.equal(diagnostic.batch.phase,'complete');for(const e of diagnostic.batch.entries)assert(equalBytes(sim.flash.get(e.slot),Uint8Array.from(e.preset.bytes)));}
   assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   const result={engine:'mobile-webkit',legacyWrite:true,count,start,failAt,passed:true,writeStarts:writing,frames,commits:sim.writes,delayedAckMs:750,physicalHardware:false,physicalBluefy:false};results.push(result);console.log('BULK_BROWSER',JSON.stringify(result));
  }catch(e){results.push({count,start,failAt,passed:false,error:String(e),physicalHardware:false});console.error('BULK_UI',await page.locator('.message,.batch-progress').allTextContents().catch(()=>[]));await page.screenshot({path:`evidence/browser-ble/bulk-${count}-${failAt}-failed.png`,fullPage:true}).catch(()=>{});throw e;}finally{await context.close();}
 }
}finally{await browser?.close();if(server)await new Promise(r=>server.close(r));await writeFile('evidence/browser-ble/bulk-results.json',JSON.stringify({physicalHardwareTested:false,results},null,2)+'\n');}
