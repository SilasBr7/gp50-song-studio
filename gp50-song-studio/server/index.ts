// SPDX-License-Identifier: GPL-3.0-only
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';
import {createApp} from './app.ts';
import {neonTransport} from './neon-store.ts';
import {NeonPresetStore} from './preset-store.ts';
import {FileLedger,GenerationService,generationConfig} from './generation-service.ts';
const host=process.env.HOST??'127.0.0.1',port=Number(process.env.PORT??5180),origin=process.env.APP_ORIGIN??`http://${host}:${port}`;
const config=generationConfig(process.env),dataDir=resolve(process.env.GENERATION_DATA_DIR??'.runtime'),staticRoot=fileURLToPath(new URL('../dist/',import.meta.url));
if(dataDir===resolve(staticRoot)||dataDir.startsWith(resolve(staticRoot)+sep))throw Error('Kostenjournal darf nicht unter dist liegen.');
const ledger=new FileLedger(dataDir);
const release=await ledger.lock();const service=new GenerationService(config,ledger);
await ledger.read(); // Fail closed on a damaged persistent budget journal.
const server=createApp({root:fileURLToPath(new URL('../dist/',import.meta.url)),origin,service,password:process.env.GENERATION_PASSWORD,sessionSecret:process.env.SESSION_SECRET,presets:process.env.DATABASE_URL?new NeonPresetStore(neonTransport(process.env.DATABASE_URL),(process.env.GENERATION_NAMESPACE??'gp50:production:v1')+':shared-library'):undefined});
server.listen(port,host,()=>console.log(`Setlist: ${origin} · KI ${service.enabled?'geschützt / live':config.mode==='mock'?'Demo (0 Kosten)':'offline (0 Aufrufe)'}`));
let closing=false;async function close(){if(closing)return;closing=true;server.close(async()=>{await release();process.exit(0);});server.closeIdleConnections();}
process.on('SIGINT',()=>void close());process.on('SIGTERM',()=>void close());
