// SPDX-License-Identifier: GPL-3.0-only
import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {NeonPresetStore,validateMutation} from '../server/preset-store.ts';
import {createApi} from '../server/http-api.ts';
import {Sessions} from '../server/auth.ts';
import {GenerationService,MemoryLedger,generationConfig} from '../server/generation-service.ts';
import {CloudLibrary,HttpCloudTransport,type SyncStatus} from '../src/core/cloud-library.ts';
import {MemoryStore} from '../src/core/storage.ts';
import {savePreset,deletePreset,importLibrary,verifySaved,type SavedPreset} from '../src/core/library.ts';
import {recipe} from '../src/core/songs.ts';
import {PRESET_BODY_LIMIT,type CloudRecord} from '../src/core/cloud-types.ts';
import {initializeNeon,NeonLedger,type SqlQuery} from '../server/neon-store.ts';
import {createVercelApi} from '../server/vercel-runtime.ts';
const pg=new PGlite(),query:SqlQuery=async(text,params)=>(await pg.query<Record<string,unknown>>(text,params)).rows;
after(async()=>{await pg.close();});
const origin='https://test.example',password='p'.repeat(16),secret='s'.repeat(32);
const sessions=new Sessions(password,secret);
const makeApi=(scope:string)=>createApi({origins:[origin],service:new GenerationService(generationConfig({}),new MemoryLedger()),password,sessionSecret:secret,presets:new NeonPresetStore(query,scope)});
function device(scope:string,local=new MemoryStore()){
 const api=makeApi(scope),token=sessions.login(password)!,status:SyncStatus[]=[];
 let online=false,loseResponse=false,posts=0;
 const fetcher:typeof fetch=async(path,init)=>{
  if(!online)throw Error('offline');
  const headers=new Headers(init?.headers);headers.set('cookie','gp50_session='+token);if(init?.method==='POST')headers.set('origin',origin);
  const r=await api(new Request(new URL(String(path),origin),{...init,headers}),'ip');
  if(init?.method==='POST'){posts++;if(loseResponse){loseResponse=false;throw Error('response lost after commit');}}return r;
 };
 const cloud=new HttpCloudTransport(fetcher),store=new CloudLibrary(local,cloud,()=>{},s=>status.push(s));
 return{local,store,cloud,status,token,online:()=>{online=true;},offline:()=>{online=false;},lose:()=>{loseResponse=true;},posts:()=>posts};
}
const list=(d:{store:CloudLibrary})=>d.store.get<SavedPreset[]>('library').then(l=>l??[]);
const base=()=>savePreset(new MemoryStore(),recipe('numb','rhythm'),'Numb','Linkin Park');
test('PostgreSQL CRUD: legacy migration, reload, independent login/device, dedup and untouched backup',async()=>{
 const p={...await base(),id:crypto.randomUUID()},aLocal=new MemoryStore();await aLocal.set('library',[p]);
 const a=device('migration',aLocal);await a.store.initialize();assert.deepEqual(await aLocal.get('library'),[p]);
 a.online();await a.store.sync();assert.equal(a.status.at(-1)?.phase,'synced');
 const bLocal=new MemoryStore();await bLocal.set('library',[{...p,id:crypto.randomUUID(),createdAt:new Date().toISOString()}]);
 const b=device('migration',bLocal);assert.notEqual(a.token,b.token);b.online();await b.store.sync();assert.equal((await list(b)).length,1);
 const fresh=device('migration');fresh.online();await fresh.store.sync();assert.equal((await list(fresh)).length,1);assert.deepEqual((await list(fresh))[0].bytes,p.bytes);await verifySaved((await list(fresh))[0]);
 const reloaded=new CloudLibrary(aLocal,a.cloud);assert.deepEqual(await reloaded.get('library'),await list(a));
 const changed=structuredClone((await list(a))[0]);changed.draft.volume=39;
 await savePreset(a.store,changed.draft,changed.title,changed.artist,changed.catalog,changed.provenance,changed.id);await a.store.sync();await b.store.sync();
 assert.equal((await list(b))[0].draft.volume,39);assert.equal((await list(b)).length,1);
 await deletePreset(b.store,changed.id);await b.store.sync();await a.store.sync();assert.equal((await list(a)).length,0);
 const stale=device('migration',bLocal);stale.online();await stale.store.sync();assert.equal((await list(stale)).length,0);
 assert.deepEqual(await aLocal.get('library'),[p]);
});
test('offline outbox survives reload and uncertain committed response retries once without duplicates',async()=>{
 const a=device('retry');await a.store.initialize();const p=await savePreset(a.store,recipe('mayonaise','clean'),'Mayonaise','SP');await a.store.sync();
 assert.equal((await list(a)).length,1);assert.equal(a.posts(),0);
 const reload=new CloudLibrary(a.local,a.cloud);a.online();a.lose();await reload.sync();assert.equal((await reload.get<SavedPreset[]>('library'))?.length,1);
 await reload.sync();assert.equal(a.posts(),2);const server=await new NeonPresetStore(query,'retry').list('');assert.equal(server.length,1);assert.equal(server[0].revision,1);assert.equal(server[0].preset?.hash,p.hash);
});
test('two offline edits preserve both versions; an unmodified stale device cannot resurrect a delete',async()=>{
 const a=device('conflict'),b=device('conflict');a.online();await savePreset(a.store,recipe('numb','lead'),'Numb','LP');await a.store.sync();b.online();await b.store.sync();
 const p=(await list(a))[0];a.offline();b.offline();
 await savePreset(a.store,{...p.draft,volume:31},p.title,p.artist,p.catalog,p.provenance,p.id);
 await savePreset(b.store,{...p.draft,volume:42},p.title,p.artist,p.catalog,p.provenance,p.id);await a.store.sync();await b.store.sync();
 a.online();await a.store.sync();b.online();await b.store.sync();await a.store.sync();
 assert.deepEqual((await list(a)).map(p=>p.draft.volume).sort(),[31,42]);assert.equal((await list(b)).length,2);
 const stale=device('conflict');stale.online();await stale.store.sync();stale.offline();
 for(const p of await list(a))await deletePreset(a.store,p.id);await a.store.sync();stale.online();await stale.store.sync();assert.equal((await list(stale)).length,0);
});
test('a real offline edit survives a remote delete as a separate version',async()=>{
 const a=device('delete-edit'),b=device('delete-edit');a.online();await savePreset(a.store,recipe('numb','clean'),'Numb','LP');await a.store.sync();b.online();await b.store.sync();b.offline();
 const p=(await list(a))[0];await deletePreset(a.store,p.id);await a.store.sync();await savePreset(b.store,{...p.draft,volume:33},p.title,p.artist,p.catalog,p.provenance,p.id);await b.store.sync();b.online();await b.store.sync();await a.store.sync();
 assert.equal((await list(a)).length,1);assert.equal((await list(a))[0].draft.volume,33);assert.notEqual((await list(a))[0].id,p.id);
});
test('editing to an existing identical sound deduplicates and removes the superseded remote row',async()=>{
 const a=device('dedup-update');a.online();const first=await savePreset(a.store,recipe('numb','clean'),'Numb','LP');const second=await savePreset(a.store,{...first.draft,volume:38},'Numb','LP');await a.store.sync();
 await savePreset(a.store,first.draft,'Numb','LP',first.catalog,first.provenance,second.id);await a.store.sync();assert.equal((await list(a)).length,1);
 const fresh=device('dedup-update');fresh.online();await fresh.store.sync();assert.equal((await list(fresh)).length,1);
});
test('pagination and import dedup preserve all presets and different songs sharing identical bytes',async()=>{
 const a=device('pages');for(let i=0;i<12;i++)await savePreset(a.store,recipe('numb','rhythm'),'Song '+i,'Artist');await a.store.sync();a.online();await a.store.sync();
 const b=device('pages');b.online();await b.store.sync();assert.equal((await list(b)).length,12);const backup=JSON.stringify({version:1,presets:await list(b)});await importLibrary(b.store,backup);await b.store.sync();assert.equal((await list(b)).length,12);
});
test('schema is additive and production runtime shares presets without touching budget or paid providers',async()=>{
 const namespace='budget-proof';await initializeNeon(query,namespace);await query("UPDATE gp50_generation_ledger SET ledger=jsonb_set(jsonb_set(ledger,'{requests}','2'),'{reservedUsd}','0.123') WHERE namespace=$1",[namespace]);
 const before=await new NeonLedger(query,namespace).read();let paid=0;
 const handler=createVercelApi({VERCEL_ENV:'production',VERCEL_URL:'test.example',DATABASE_URL:'injected-test-sql',GENERATION_PASSWORD:password,SESSION_SECRET:secret,GENERATION_NAMESPACE:namespace},async()=>{paid++;throw Error('paid network forbidden');},{sql:query});
 const p=await base(),cookie='gp50_session='+sessions.login(password);
 const r=await handler(new Request(origin+'/api/presets',{method:'POST',headers:{origin,'content-type':'application/json',cookie},body:JSON.stringify({id:p.id,baseRevision:0,mutationId:crypto.randomUUID(),preset:p})}));assert.equal(r.status,200);assert.equal(paid,0);assert.deepEqual(await new NeonLedger(query,namespace).read(),before);
 const second=await handler(new Request(origin+'/api/presets',{headers:{cookie:'gp50_session='+sessions.login(password)}}));assert.equal((await second.json()).records.length,1);
 const isolated=device('unrelated-scope');isolated.online();await isolated.store.sync();assert.equal((await list(isolated)).length,0);
});
test('CRUD is authenticated, same-origin, bounded, strictly validated, no-store and safely fails closed',async()=>{
 let calls=0;const api=createApi({origins:[origin],service:new GenerationService(generationConfig({}),new MemoryLedger()),password,sessionSecret:secret,presets:{list:async()=>{calls++;return[];},mutate:async()=>{calls++;throw Error('never');}}});
 const req=(path:string,init:RequestInit={})=>api(new Request(origin+path,init),'ip'),cookie='gp50_session='+sessions.login(password),headers={cookie,origin,'content-type':'application/json'};
 assert.equal((await req('/api/presets')).status,401);assert.equal(calls,0);
 for(const origin of ['', 'https://evil.example'])assert.equal((await req('/api/presets',{method:'POST',headers:{...headers,origin},body:'{}'})).status,403);
 assert.equal((await req('/api/presets?after=invalid',{headers:{cookie}})).status,400);
 assert.equal((await req('/api/presets',{method:'POST',headers,body:'x'.repeat(PRESET_BODY_LIMIT+1)})).status,413);
 const p=await base(),m={id:p.id,baseRevision:0,mutationId:crypto.randomUUID(),preset:p};p.bytes[300]^=1;
 assert.equal((await req('/api/presets',{method:'POST',headers,body:JSON.stringify(m)})).status,400);assert.equal(calls,0);
 await assert.rejects(validateMutation({...m,owner:'attacker'}));
 const response=await req('/api/presets',{headers:{cookie}});assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');assert.equal(response.headers.get('access-control-allow-origin'),null);
 const broken=new NeonPresetStore(async()=>{throw Error('secret connection');},'broken');await assert.rejects(broken.list(''),e=>!String(e).includes('secret connection'));
});
test('local write failure never loses a saved library or acknowledges a cloud write',async()=>{
 const a=device('local-failure');await a.store.initialize();const p=await savePreset(a.store,recipe('numb','rhythm'),'Numb','LP');await a.store.sync();a.local.failWrites=true;
 await assert.rejects(savePreset(a.store,{...p.draft,volume:22},p.title,p.artist,p.catalog,p.provenance,p.id));assert.equal((await list(a))[0].hash,p.hash);assert.equal(a.posts(),0);
});
test('an edit made while a cloud request is in flight remains in the outbox and wins the next revision',async()=>{
 const source=new MemoryStore(),server=new NeonPresetStore(query,'inflight');let release:()=>void=()=>{},started:()=>void=()=>{};
 const waiting=new Promise<void>(r=>{release=r;}),begun=new Promise<void>(r=>{started=r;});let first=true;
 const store=new CloudLibrary(source,{list:after=>server.list(after),mutate:async value=>{if(first){first=false;started();await waiting;}return server.mutate(value);}});
 const p=await savePreset(store,recipe('numb','rhythm'),'Numb','LP');await begun;
 await savePreset(store,{...p.draft,volume:26},p.title,p.artist,p.catalog,p.provenance,p.id);release();await store.sync();
 const records=await server.list('');assert.equal(records.length,1);assert.equal(records[0].revision,2);assert.equal(records[0].preset?.draft.volume,26);
});

test('an editor loaded before a background pull cannot overwrite the newer local/cloud version',async()=>{
 const a=device('stale-editor'),b=device('stale-editor');a.online();const original=await savePreset(a.store,recipe('numb','rhythm'),'Numb','LP');await a.store.sync();b.online();await b.store.sync();
 await savePreset(b.store,{...original.draft,volume:29},original.title,original.artist,original.catalog,original.provenance,original.id);await b.store.sync();await a.store.sync();
 await savePreset(a.store,{...original.draft,volume:41},original.title,original.artist,original.catalog,original.provenance,original.id,original.hash);await a.store.sync();await b.store.sync();
 assert.deepEqual((await list(b)).map(p=>p.draft.volume).sort(),[29,41]);
});

test('deduplication never discards a different pending edit of the duplicate target',async()=>{
 const a=device('dirty-dedup');a.online();const first=await savePreset(a.store,recipe('numb','clean'),'Numb','LP');const second=await savePreset(a.store,{...first.draft,volume:38},'Numb','LP');await a.store.sync();a.offline();
 // Queue the duplicate-producing edit before an independent change of its target.
 await savePreset(a.store,first.draft,'Numb','LP',first.catalog,first.provenance,second.id);
 await savePreset(a.store,{...first.draft,volume:24},'Numb','LP',first.catalog,first.provenance,first.id);await a.store.sync();a.online();await a.store.sync();
 const fresh=device('dirty-dedup');fresh.online();await fresh.store.sync();assert((await list(fresh)).some(p=>p.draft.volume===24));assert((await list(fresh)).some(p=>p.hash===first.hash));
});

test('sign-in refresh waits for an older unauthenticated request and retries with the new session',async()=>{
 let release:()=>void=()=>{},began:()=>void=()=>{},authenticated=false,calls=0;const gate=new Promise<void>(r=>{release=r;}),started=new Promise<void>(r=>{began=r;}),statuses:SyncStatus[]=[];
 const store=new CloudLibrary(new MemoryStore(),new HttpCloudTransport(async()=>{const signedIn=authenticated;calls++;if(calls===1){began();await gate;}return Response.json(signedIn?{records:[]}:{error:'Sign in'},{status:signedIn?200:401});}),()=>{},s=>statuses.push(s));
 const first=store.sync();await started;authenticated=true;const refresh=store.refresh();release();await Promise.all([first,refresh]);assert.equal(calls,2);assert.equal(statuses.at(-1)?.phase,'synced');
});

test('HTTP transport binds native browser fetch to the global receiver',async()=>{
 const transport=new HttpCloudTransport((async function(this:unknown){assert.equal(this,globalThis);return Response.json({records:[]});}) as typeof fetch);assert.deepEqual(await transport.list(''),[]);
});
