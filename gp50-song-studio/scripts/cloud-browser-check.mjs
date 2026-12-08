// SPDX-License-Identifier: GPL-3.0-only
// Independent browser contexts model separate devices. No paid AI or live Neon credentials.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {PGlite} from '@electric-sql/pglite';
import {createApp} from '../server/app.ts';
import {NeonPresetStore} from '../server/preset-store.ts';
import {GenerationService,MemoryLedger,generationConfig} from '../server/generation-service.ts';
import {savePreset} from '../src/core/library.ts';
import {MemoryStore} from '../src/core/storage.ts';
import {recipe} from '../src/core/songs.ts';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE_PATH??'playwright');
const pg=new PGlite(),query=async(text,params)=>(await pg.query(text,params)).rows,password='browser-test-password',secret='s'.repeat(32),results=[];
await mkdir('evidence/browser-cloud',{recursive:true});
try{for(const [name,engine,viewport]of [['chromium-desktop',chromium,{width:1440,height:1000}],['webkit-mobile',webkit,{width:390,height:844}]]){
 const origin='http://127.0.0.1:4175',service=new GenerationService(generationConfig({GENERATION_MODE:'mock'}),new MemoryLedger()),server=createApp({root:resolve('dist'),origin,service,password,sessionSecret:secret,presets:new NeonPresetStore(query,name)});
 await new Promise(r=>server.listen(4175,'127.0.0.1',r));const browser=await engine.launch({headless:true});
 try{
  const one=await browser.newContext({viewport}),two=await browser.newContext({viewport});one.setDefaultTimeout(20000);two.setDefaultTimeout(20000);
  const a=await one.newPage(),b=await two.newPage(),errors=[];a.on('pageerror',e=>errors.push(e.message));b.on('pageerror',e=>errors.push(e.message));
  const nav=page=>page.getByRole('navigation',{name:viewport.width<600?'Mobile Hauptnavigation':'Hauptnavigation',exact:true});
  const sounds=page=>nav(page).getByRole('button',{name:'Sammlung'}).click();
  const songs=page=>nav(page).getByRole('button',{name:'Erstellen',exact:true}).click();
  const cloud=page=>page.locator('.cloud-account');
  const rows=async(page,n)=>{await page.waitForFunction(n=>document.querySelectorAll('.song-row').length===n,n);assert.equal(await page.locator('.song-row').count(),n);};
  const synced=async page=>{try{await cloud(page).getByText('Alle Sounds in der Cloud gespeichert.',{exact:true}).waitFor({state:'attached'});}catch{throw Error('Cloud sync incomplete: '+await cloud(page).innerText());}};
  const settings=page=>nav(page).getByRole('button',{name:'Einstellungen',exact:true}).click();
  const load=async(page,title)=>{await sounds(page);if(await page.locator('.song-detail.is-active').count())await page.getByRole('button',{name:'Zur Sammlung',exact:true}).click();await page.locator('.song-row').filter({hasText:title}).getByRole('button').first().click();await page.locator('.variant-row').first().getByRole('button',{name:'Bearbeiten',exact:true}).click();};
  const login=async page=>{await settings(page);await page.getByLabel('Cloud-Zugangspasswort',{exact:true}).fill(password);await page.getByRole('button',{name:'Anmelden & synchronisieren',exact:true}).click();await synced(page);};
  await a.goto(origin);await a.locator('#collection-list').waitFor();await a.locator('.cloud-account [role=status]').filter({hasText:'Lokal gespeichert · für Cloud-Sync anmelden.'}).waitFor({state:'attached'});
  // Seed the exact legacy IndexedDB format, retaining its original ID as a backup.
  const legacy={...await savePreset(new MemoryStore(),recipe('numb','rhythm'),'Numb','Linkin Park'),id:crypto.randomUUID()};
  await a.evaluate(p=>new Promise((resolve,reject)=>{const request=indexedDB.open('setlist-gp50-v1',1);request.onsuccess=()=>{const db=request.result,tx=db.transaction('data','readwrite'),s=tx.objectStore('data');s.put([p],'library');s.delete('library-cloud-v1');tx.oncomplete=()=>{db.close();resolve();};tx.onerror=reject;};request.onerror=reject;}),legacy);
  await a.reload();await login(a);await sounds(a);await rows(a,1);
  await a.reload();await a.locator('#collection-list').waitFor();await sounds(a);await rows(a,1);
  await b.goto(origin);await sounds(b);await rows(b,0);await login(b);await sounds(b);await rows(b,1);
  await load(a,'Numb');
  await one.setOffline(true);await a.getByRole('slider',{name:'Presetpegel',exact:true}).press('End');await sounds(a);if(await a.locator('.song-detail.is-active').count())await a.getByRole('button',{name:'Zur Sammlung',exact:true}).click();await a.locator('.song-row').getByText('Numb',{exact:true}).waitFor();
  // Read only the actual stored state to prove the UI edit was committed offline.
  await a.waitForFunction(()=>new Promise(resolve=>{const r=indexedDB.open('setlist-gp50-v1',1);r.onsuccess=()=>{const db=r.result,q=db.transaction('data').objectStore('data').get('library-cloud-v1');q.onsuccess=()=>{db.close();resolve(Object.values(q.result.records).some(x=>x.preset?.draft.volume===65&&x.dirty));};};}));
  await one.setOffline(false);await settings(a);await cloud(a).getByRole('button',{name:'Jetzt synchronisieren'}).click();await synced(a);await settings(b);await cloud(b).getByRole('button',{name:'Jetzt synchronisieren'}).click();await synced(b);
  await load(b,'Numb');assert.equal(await b.getByRole('slider',{name:'Presetpegel',exact:true}).inputValue(),'65');
  // The server demo follows the generated-preset save path without any paid model call.
  await songs(a);await a.getByRole('button',{name:'+ Song hinzufügen',exact:true}).click();await a.getByLabel('Songtitel',{exact:true}).fill('Cloud Browser Demo');await a.getByLabel('Interpret',{exact:true}).fill('QA Artist');await a.getByRole('button',{name:'Song anlegen',exact:true}).click();await a.getByRole('button',{name:'Demo-Preset erstellen',exact:true}).click();
  await sounds(a);await a.locator('.song-row').filter({hasText:'Cloud Browser Demo'}).waitFor();await synced(a);await load(a,'Cloud Browser Demo');await sounds(a);a.once('dialog',d=>d.accept());await a.locator('.variant-row').getByRole('button',{name:'Löschen',exact:true}).click();await a.getByRole('button',{name:'Zur Sammlung',exact:true}).click();await a.locator('.song-row').filter({hasText:'Cloud Browser Demo'}).waitFor({state:'detached'});await synced(a);
  await sounds(b);await settings(b);await cloud(b).getByRole('button',{name:'Jetzt synchronisieren'}).click();await synced(b);await sounds(b);if(await b.locator('.song-detail.is-active').count())await b.getByRole('button',{name:'Zur Sammlung',exact:true}).click();await rows(b,1);
  await load(a,'Numb');await sounds(a);a.once('dialog',d=>d.accept());await a.locator('.variant-row').getByRole('button',{name:'Löschen',exact:true}).click();await a.getByRole('button',{name:'Zur Sammlung',exact:true}).click();await a.locator('.song-row').waitFor({state:'detached'});await synced(a);await settings(b);await cloud(b).getByRole('button',{name:'Jetzt synchronisieren'}).click();await synced(b);await sounds(b);if(await b.locator('.song-detail.is-active').count())await b.getByRole('button',{name:'Zur Sammlung',exact:true}).click();await rows(b,0);await b.reload();await b.locator('#collection-list').waitFor();await sounds(b);await rows(b,0);
  assert.equal(await b.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);await b.screenshot({path:'evidence/browser-cloud/'+name+'.png',fullPage:true});
  const original=await a.evaluate(()=>new Promise(resolve=>{const r=indexedDB.open('setlist-gp50-v1',1);r.onsuccess=()=>{const db=r.result,q=db.transaction('data').objectStore('data').get('library');q.onsuccess=()=>{db.close();resolve(q.result);};};}));assert.deepEqual(original,[legacy]);
  results.push({name,passed:true,checks:['legacy IndexedDB migration','independent authenticated device','reload','offline autosave','reconnect update','generated preset autosave (server demo)','delete on both devices','legacy backup unchanged','no overflow or JS errors'],liveNeon:false,paidModelCalls:0});await one.close();await two.close();
 }catch(e){results.push({name,passed:false,error:String(e)});throw e;}finally{await browser.close();await new Promise(r=>server.close(r));}
}}finally{await pg.close();await writeFile('evidence/browser-cloud/results.json',JSON.stringify({results,liveNeon:false,physicalDevices:false},null,2)+'\n');console.log('BROWSER_CLOUD',JSON.stringify(results));}
