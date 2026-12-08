// SPDX-License-Identifier: GPL-3.0-only
// Real Chromium + mobile WebKit UI journeys. Neither is a physical iPhone test.
import assert from 'node:assert/strict';import {mkdir,readFile,writeFile} from 'node:fs/promises';import {resolve} from 'node:path';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_MODULE_PATH??'playwright');
const {CATALOG}=await import('../src/core/catalog.ts');const {compile,decodeStrict}=await import('../src/core/preset.ts');
const {SONG_INDEX,songPlan}=await import('../src/core/tone-library.ts');const {ENGINE_VERSION}=await import('../src/core/tone-engine.ts');
const {savePreset}=await import('../src/core/library.ts');const {MemoryStore}=await import('../src/core/storage.ts');
const {createApp}=await import('../server/app.ts');const {GenerationService,MemoryLedger,generationConfig}=await import('../server/generation-service.ts');
const nav=(page)=>page.getByRole('navigation',{name:page.viewportSize().width<=760?'Mobile Hauptnavigation':'Hauptnavigation',exact:true});
const create=async page=>{await nav(page).getByRole('button',{name:'Erstellen',exact:true}).click();};
const collection=async page=>{await nav(page).getByRole('button',{name:'Sammlung',exact:true}).click();};
const loadSound=async(page,title,short)=>{await collection(page);if(await page.locator('.song-detail.is-active').count())await page.getByRole('button',{name:'Zur Sammlung',exact:true}).click();await page.locator('.song-row').filter({hasText:title}).getByRole('button').first().click();const rows=page.locator('.variant-row');await (short?rows.filter({hasText:short}):rows.first()).getByRole('button',{name:'Bearbeiten',exact:true}).click();};
const origin=process.env.GP50_BROWSER_URL??'http://127.0.0.1:4173';let server;
if(!process.env.GP50_BROWSER_URL){server=createApp({root:resolve('dist'),origin,service:new GenerationService(generationConfig({}),new MemoryLedger())});await new Promise(r=>server.listen(4173,'127.0.0.1',r));}
await mkdir('evidence/browser-v3',{recursive:true});const results=[];
try{for(const [name,engine,viewport]of [['chromium-desktop',chromium,{width:1440,height:1000}],['webkit-iphone-viewport',webkit,{width:390,height:844}]]){
 const browser=await engine.launch({headless:true});
 try{const context=await browser.newContext({viewport,acceptDownloads:true,...(name.startsWith('webkit')?{isMobile:true,hasTouch:true,deviceScaleFactor:3}:{})});context.setDefaultTimeout(15000);context.setDefaultNavigationTimeout(20000);const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin);await create(page);await page.locator('.signal-chain .fx-block').first().waitFor();assert((await page.locator('.studio-footer').textContent()).includes(ENGINE_VERSION));
  const cases=[];
  for(const title of ['Iris','Numb','Mayonaise']){
   await page.getByRole('searchbox',{name:'Song oder Künstler suchen'}).fill(title);await page.locator('.song-result').filter({hasText:title}).first().click();
   const song=SONG_INDEX.find(s=>s.title===title),expected=songPlan(song,'rhythm');const expectedNames=expected.draft.order.map(i=>expected.draft.blocks[i]).filter(b=>b.enabled).map(b=>CATALOG.models.find(m=>m.key===b.modelKey).title);
   const chain=await page.locator('.signal-chain .fx-block strong').allTextContents();assert.deepEqual(chain,expectedNames);
   for(const role of ['Clean','Lead','Rhythmus']){await page.getByRole('group',{name:'Soundvariante'}).getByRole('button',{name:new RegExp('^'+role)}).click();assert((await page.getByRole('heading',{name:new RegExp(title+' / '+role)}).innerText()).includes(role));}
   // Export actual UI bytes, decode and compare the audible fields with the expected engine result.
   if(await page.locator('.fallback-toggle').getAttribute('aria-expanded')!=='true')await page.locator('.fallback-toggle').click();const event=page.waitForEvent('download');await page.getByRole('button',{name:/\.prst herunterladen/}).click();const download=await event,path=await download.path();const bytes=new Uint8Array(await readFile(path));const decoded=decodeStrict(bytes);assert.deepEqual(compile(decoded),compile(expected.draft));
   await page.getByRole('button',{name:'Sound merken',exact:true}).click();await page.getByText('Sound in deiner lokalen Sammlung gespeichert.',{exact:true}).waitFor();
   cases.push({title,chain,bytes:bytes.length,roundtrip:true});
  }
  // Current-engine comparison is explicit and keeps the saved version.
  await page.getByRole('button',{name:'Mit aktueller Engine vergleichen · $0',exact:true}).click();await page.getByRole('region',{name:'Alte und neue Version vergleichen'}).waitFor();await page.getByRole('button',{name:'Bisherigen Sound behalten',exact:true}).click();
  await page.reload();await collection(page);await page.locator('.song-row').first().waitFor();assert.equal(await page.locator('.song-row').count(),3);await loadSound(page,'Iris');
  await page.getByRole('button',{name:'Mit aktueller Engine vergleichen · $0',exact:true}).click();await page.getByRole('button',{name:'Neue Version verwenden',exact:true}).click();
  // V4 touch order and switch editor: validate the bytes actually downloaded from the page.
  await page.locator('.capability-editor > summary').click();
  await page.getByRole('button',{name:'MOD nach vorne',exact:true}).click();
  await page.getByRole('combobox',{name:'RVB Fußschalter',exact:true}).selectOption('fs1');
  assert.equal(await page.locator('.chain-editor .fixed-core').count(),1);
  assert((await page.locator('.chain-editor .fixed-core').innerText()).includes('DST → NS → AMP → CAB → EQ'));
  if(await page.locator('.fallback-toggle').getAttribute('aria-expanded')!=='true')await page.locator('.fallback-toggle').click();
  const editedDownload=page.waitForEvent('download');await page.getByRole('button',{name:/\.prst herunterladen/}).click();
  const edited=decodeStrict(new Uint8Array(await readFile(await (await editedDownload).path())));
  assert(edited.order.indexOf(6)<edited.order.indexOf(2));assert(edited.footswitches.fs1.includes(8));assert(!edited.footswitches.fs2.includes(8));
  await page.locator('.capability-inventory > summary').click();await page.getByLabel('Modelle filtern',{exact:true}).fill('Yellow OD');
  assert((await page.locator('.capability-inventory').innerText()).includes('Yellow OD · gesperrt'));
  await page.locator('.capability-editor > summary').click();
  // Explicit custom-song demo never masquerades as a researched/song-reference preset.
  await page.getByRole('button',{name:'+ Song hinzufügen',exact:true}).click();await page.getByLabel('Songtitel',{exact:true}).fill('V3 Browser Unknown');await page.getByLabel('Interpret',{exact:true}).fill('QA Fixture');await page.getByRole('button',{name:'Song anlegen',exact:true}).click();await page.locator('.sound-evidence > summary').click();await page.locator('.provenance-note').getByText(/Noch kein Songpreset/).waitFor();
  await page.getByRole('button',{name:'Offline-Demo · $0',exact:true}).click();await page.locator('.provenance-note').getByText('OFFLINE-DEMO · keine KI · klanglich ungetestet',{exact:true}).waitFor();
  // Production never starts a simulator or enables writes without a real connection.
  assert(await page.getByRole('button',{name:'Auf GP-50 übertragen',exact:true}).isDisabled());
  assert.equal(await page.getByText('Simulator aktiv',{exact:true}).count(),0);
  assert((await page.locator('.connect-button').innerText()).includes('GP-50 verbinden'));
  await page.screenshot({path:'evidence/browser-v3/'+name+'.png',fullPage:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'horizontal overflow');assert.deepEqual(errors,[]);
  // A second fresh context cannot inherit saved presets or earlier service-worker storage.
  const fresh=await browser.newContext({viewport});fresh.setDefaultTimeout(15000);const clean=await fresh.newPage();await clean.goto(origin);await collection(clean);assert.equal(await clean.locator('.song-row').count(),0);await fresh.close();
  // Stale browser presets (including all Numb parts) must never win catalog navigation.
  // The explicit My Sounds route still loads the original, and fresh selection never writes it.
  const stale=await browser.newContext({viewport,acceptDownloads:true});stale.setDefaultTimeout(15000);
  const oldPage=await stale.newPage();let planRequests=0;oldPage.on('request',r=>{if(new URL(r.url()).pathname==='/api/plan')planRequests++;});
  const numb=SONG_INDEX.find(s=>s.id==='numb'),oldPresets=[];
  for(const role of ['clean','rhythm','lead']){const draft=structuredClone(songPlan(numb,role).draft);draft.volume=13;oldPresets.push(await savePreset(new MemoryStore(),draft,numb.title,numb.artist));}
  await oldPage.goto(origin);await create(oldPage);await oldPage.locator('.signal-chain .fx-block').first().waitFor();await oldPage.locator('.cloud-account [role=status]').filter({hasText:'Lokal gespeichert · für Cloud-Sync anmelden.'}).waitFor({state:'attached'});
  await oldPage.evaluate(presets=>new Promise((resolve,reject)=>{const r=indexedDB.open('setlist-gp50-v1',1);r.onsuccess=()=>{const db=r.result,t=db.transaction('data','readwrite'),s=t.objectStore('data');s.put(presets,'library');s.delete('library-cloud-v1');s.put({bytes:[9,8,7],hash:'hardware-backup-sentinel'},'fresh-selection-hardware-backup');t.oncomplete=()=>{db.close();resolve();};t.onerror=reject;};r.onerror=reject;}),oldPresets);
  await oldPage.reload();await create(oldPage);await oldPage.locator('.signal-chain .fx-block').first().waitFor();
  const oldNav=()=>oldPage.getByRole('navigation',{name:name.startsWith('webkit')?'Mobile Hauptnavigation':'Hauptnavigation',exact:true});
  await collection(oldPage);
  await oldPage.locator('.song-row').first().waitFor();assert.equal(await oldPage.locator('.song-row').count(),1);
  for(const [role,label]of [['clean','Clean'],['rhythm','Rhythmus'],['lead','Lead']]){
   await loadSound(oldPage,'Numb',role==='clean'?'Numb Cln':role==='rhythm'?'Numb Rhy':'Numb Ld');
   assert.equal(await oldPage.getByRole('slider',{name:'Presetpegel',exact:true}).inputValue(),'13');
   // Clicking the already active role also recomputes a loaded original.
   await oldPage.getByRole('group',{name:'Soundvariante'}).getByRole('button',{name:new RegExp('^'+label)}).click();
   assert.notEqual(await oldPage.getByRole('slider',{name:'Presetpegel',exact:true}).inputValue(),'13');
   await collection(oldPage);
   await loadSound(oldPage,'Numb',role==='clean'?'Numb Cln':role==='rhythm'?'Numb Rhy':'Numb Ld');
   // Explicit fresh action works even while a stored original is open.
   await oldPage.getByRole('button',{name:'Neu aus Songreferenz · V4 · $0',exact:true}).click();
   assert.equal(await oldPage.getByRole('slider',{name:'Presetpegel',exact:true}).inputValue(),String(songPlan(numb,role).draft.volume));
   // Re-select and change roles: every navigation is fresh, even with matching saved parts.
   await oldPage.getByRole('searchbox',{name:'Song oder Künstler suchen'}).fill('Numb Linkin Park');await oldPage.locator('.song-result').first().click();
   await oldPage.getByRole('group',{name:'Soundvariante'}).getByRole('button',{name:new RegExp('^'+label)}).click();
   assert.notEqual(await oldPage.getByRole('slider',{name:'Presetpegel',exact:true}).inputValue(),'13');
   if(await oldPage.locator('.fallback-toggle').getAttribute('aria-expanded')!=='true')await oldPage.locator('.fallback-toggle').click();
   const event=oldPage.waitForEvent('download');await oldPage.getByRole('button',{name:/\.prst herunterladen/}).click();
   assert.deepEqual(new Uint8Array(await readFile(await (await event).path())),compile(songPlan(numb,role).draft));
   if(role==='rhythm'){assert.equal(await oldPage.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await oldPage.screenshot({path:'evidence/browser-v3/'+name+'-fresh-numb.png',fullPage:true});}
   await collection(oldPage);
  }
  const retained=await oldPage.evaluate(()=>new Promise(resolve=>{const r=indexedDB.open('setlist-gp50-v1',1);r.onsuccess=()=>{const db=r.result,s=db.transaction('data').objectStore('data'),a=s.get('library'),b=s.get('fresh-selection-hardware-backup');b.onsuccess=()=>{db.close();resolve({presets:a.result,backup:b.result});};};}));
  assert.deepEqual(retained,{presets:oldPresets,backup:{bytes:[9,8,7],hash:'hardware-backup-sentinel'}});
  // Cloud-managed copies, not only the legacy backup, retain the original parameters.
  for(const short of ['Numb Cln','Numb Rhy','Numb Ld']){await loadSound(oldPage,'Numb',short);assert.equal(await oldPage.getByRole('slider',{name:'Presetpegel',exact:true}).inputValue(),'13');await collection(oldPage);}
  assert.equal(planRequests,0,'Local V4 must not call a paid planning endpoint');await stale.close();
  results.push({name,passed:true,cases,journeys:['stale Numb Clean/Rhythm/Lead bypassed; actual bytes verified; originals/hardware backup retained; no plan request','fresh context','song/role switch','actual download/strict decode','save/reload/load','explicit regeneration comparison','V4 touch order and switch masks/download','quarantined inventory','custom song/demo provenance','production disconnected/write locked','fresh storage after reload'],viewport,physicalIphone:false,hardware:false,errors});await context.close();
 }catch(e){results.push({name,passed:false,error:String(e),physicalIphone:false});throw e;}finally{await browser.close();}
}}finally{if(server)await new Promise(r=>server.close(r));await writeFile('evidence/browser-v3/results.json',JSON.stringify({origin,engine:ENGINE_VERSION,results,physicalIphoneTested:false},null,2)+'\n');console.log('BROWSER_V3',JSON.stringify(results));}

