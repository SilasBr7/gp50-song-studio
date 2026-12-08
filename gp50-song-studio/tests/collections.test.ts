import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {emptyCollections,groupSongs,songIdentity,validateCollections,moveFolder,removeFolder,addSongs,reorder,mergeCollections} from '../src/core/collections.ts';
import {CollectionCloud,type CollectionRecord,type CollectionTransport} from '../src/core/collection-cloud.ts';
import {NeonCollectionStore,validateCollectionMutation} from '../server/collection-store.ts';
import {NeonPresetStore} from '../server/preset-store.ts';
import {createApi} from '../server/http-api.ts';
import {Sessions} from '../server/auth.ts';
import {GenerationService,MemoryLedger,generationConfig} from '../server/generation-service.ts';
import {MemoryStore} from '../src/core/storage.ts';
import {savePreset} from '../src/core/library.ts';
import {presetKey} from '../src/core/cloud-types.ts';
import {initialDraft} from '../src/core/preset.ts';
const pg=new PGlite(),query=async(text:string,params?:unknown[])=>(await pg.query<Record<string,unknown>>(text,params)).rows;
after(()=>pg.close());
test('Stairway and Nothing Else Matters cloud variants group without changing any saved data; editions remain separate',async()=>{
 const store=new MemoryStore();for(const title of ['Stairway to Heaven','Nothing Else Matters'])for(const variant of ['clean','rhythm','lead'] as const){const d=initialDraft();d.variant=variant;await savePreset(store,d,title,title.startsWith('Stairway')?'Led Zeppelin':'Metallica');}
 const originals=await store.get<any[]>('library'),before=JSON.stringify(originals);const grouped=groupSongs(originals!);assert.equal(grouped.length,2);assert(grouped.every(g=>g.presets.length===3));assert.equal(JSON.stringify(originals),before);
 assert.equal(songIdentity('  NOTHING Else Matters ','METALLICA'),songIdentity('Nothing Else Matters','Metallica'));
 assert.notEqual(songIdentity('Nothing Else Matters (Live)','Metallica'),songIdentity('Nothing Else Matters','Metallica'));
 assert.notEqual(songIdentity('A','B','Studio 1991'),songIdentity('A','B','Live'));
 const p=originals![0];assert.notEqual(presetKey(p),presetKey({...p,edition:'Live'}));
});
test('nested folders, cycle rejection, multiple references, reorder and safe folder delete',async()=>{
 let d=emptyCollections();d.folders=[{id:'root',name:'Jugendkirche',parentId:null,items:[]},{id:'child',name:'JuGo',parentId:'root',items:[]},{id:'leaf',name:'November',parentId:'child',items:[]}];validateCollections(d);
 assert.throws(()=>moveFolder(d,'root','leaf'),/Kreis/);assert.throws(()=>moveFolder(d,'child','child'),/Kreis/);
 const p=await savePreset(new MemoryStore(),initialDraft(),'Song','Artist'),group=groupSongs([p]);d=addSongs(d,'child',group);d=addSongs(d,'leaf',group);d=addSongs(d,'leaf',group);assert.equal(d.folders[2].items.length,1);assert.equal(d.folders[1].items[0].presetIds[0],p.id);
 d=removeFolder(d,'child');assert.equal(d.folders.find(f=>f.id==='leaf')!.parentId,'root');assert.equal(d.folders.find(f=>f.id==='leaf')!.items[0].presetIds[0],p.id);assert.deepEqual(reorder([1,2,3],0,2),[2,3,1]);
 const copy=structuredClone(d);copy.folders[0].name='Alternative';const merged=mergeCollections(d,copy);assert.equal(merged.folders.length,4);const importedRoot=merged.folders.find(f=>f.name==='Alternative (Import)')!;assert(merged.folders.some(f=>f.id!=='leaf'&&f.parentId===importedRoot.id));validateCollections(merged);
});
test('Neon CAS, durable offline reload and simultaneous metadata conflict preserve both snapshots',async()=>{
 const remote=new NeonCollectionStore(query,'collections-cas'),aStore=new MemoryStore(),bStore=new MemoryStore();let online=false;
 const transport:CollectionTransport={read:()=>{if(!online)throw Error('offline');return remote.read();},write:v=>{if(!online)throw Error('offline');return remote.write(v);}};
 const a=new CollectionCloud(aStore,transport),b=new CollectionCloud(bStore,transport);
 await a.edit(d=>({...d,folders:[{id:'a',name:'Jugendkirche',parentId:null,items:[]}]}));assert((await a.load()).dirty);online=true;await a.sync();await b.sync();assert.equal((await b.load()).data.folders[0].name,'Jugendkirche');
 online=false;await a.edit(d=>({...d,folders:d.folders.map(f=>({...f,name:'A offline'}))}));await b.edit(d=>({...d,folders:d.folders.map(f=>({...f,name:'B offline'}))}));online=true;await a.sync();await b.sync();const conflict=await b.load();assert.equal(conflict.data.folders[0].name,'B offline');assert.equal(conflict.conflict!.data.folders[0].name,'A offline');
 await assert.rejects(b.edit(d=>d),/gleichzeitige/);const reloaded=new CollectionCloud(bStore,transport);assert((await reloaded.load()).conflict);await reloaded.resolve('local');assert.equal((await remote.read()).data.folders[0].name,'B offline');assert.equal((await bStore.get<unknown[]>('collection-conflict-backups'))!.length,1);
 const record:CollectionRecord={revision:(await remote.read()).revision,mutationId:crypto.randomUUID(),data:emptyCollections()};const first=await remote.write(record),retry=await remote.write(record);assert.equal(first.record.revision,retry.record.revision);assert.equal(retry.conflict,false);
});
test('collection API retains password authentication, same-origin checks, validation and size bounds',async()=>{
 const origin='https://collections.test',password='test-password-123',secret='s'.repeat(32),sessions=new Sessions(password,secret),token=sessions.login(password)!;
 const api=createApi({origins:[origin],service:new GenerationService(generationConfig({}),new MemoryLedger()),password,sessionSecret:secret,presets:new NeonPresetStore(query,'api-collections')});
 const req=(method:string,body?:unknown,cookie=true,source=origin)=>api(new Request(origin+'/api/collections',{method,headers:{...(cookie?{cookie:'gp50_session='+token}:{}),origin:source,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})}),'127.0.0.1');
 assert.equal((await req('GET',undefined,false)).status,401);assert.equal((await req('GET')).status,200);
 const value={revision:0,mutationId:crypto.randomUUID(),data:emptyCollections()};assert.equal((await req('POST',value,true,'https://evil.test')).status,403);assert.equal((await req('POST',value)).status,200);assert.equal((await req('POST',{...value,data:{}})).status,400);assert.equal((await req('POST',{pad:'x'.repeat(600001)})).status,413);
 assert.throws(()=>validateCollectionMutation({...value,revision:-1}));
});
