// SPDX-License-Identifier: GPL-3.0-only
import {createHash} from 'node:crypto';
import {mkdir,readFile,rename,writeFile,open,unlink} from 'node:fs/promises';
import {resolve} from 'node:path';
import {parsePlanInput,validatePlanResult,type PlanResult} from '../src/core/generation.ts';
import {SONG_INDEX,songRecipe,songPlan,songKey,customSong,TONE_LICENSE} from '../src/core/tone-library.ts';
import {normalize} from '../src/core/songs.ts';
import {ENGINE_VERSION} from '../src/core/tone-engine.ts';
import {CATALOG} from '../src/core/catalog.ts';
import {OpenRouter} from './openrouter.ts';
import {PROVIDER_REQUEST_VERSION} from './schema.ts';
import {researchKey,type ResearchRecord} from './research.ts';
export class ApiError extends Error{status:number;constructor(status:number,message:string){super(message);this.status=status;}}
export type Ledger={version:1;reservedUsd:number;requests:number;cache:Record<string,PlanResult>;failures:Record<string,boolean>;research?:Record<string,ResearchRecord>;researchReservedUsd?:number};
export const emptyLedger=():Ledger=>({version:1,reservedUsd:0,requests:0,cache:{},failures:{}});
export interface LedgerStore{read():Promise<Ledger>;write(value:Ledger):Promise<void>;exclusive?<T>(work:(locked:LedgerStore)=>Promise<T>):Promise<T>}
export function validateLedger(value:unknown):Ledger{const d=value as Ledger;if(!d||d.version!==1||!Number.isFinite(d.reservedUsd)||d.reservedUsd<0||!Number.isInteger(d.requests)||d.requests<0||!d.cache||typeof d.cache!=='object'||Array.isArray(d.cache)||!d.failures||typeof d.failures!=='object'||Array.isArray(d.failures)||JSON.stringify(d).length>6_000_000)throw Error('Ungültiges Kostenjournal.');if(d.researchReservedUsd!==undefined&&(!Number.isFinite(d.researchReservedUsd)||d.researchReservedUsd<0))throw Error('Ungültiges Recherchejournal.');if(d.research!==undefined&&(!d.research||typeof d.research!=='object'||Array.isArray(d.research)))throw Error('Ungültiger Recherchecache.');return d;}
export class MemoryLedger implements LedgerStore{value=emptyLedger();async read(){return structuredClone(this.value);}async write(v:Ledger){this.value=structuredClone(v);}}
export class FileLedger implements LedgerStore{
 private directory:string;constructor(directory:string){this.directory=directory;}
 async read(){try{const d=JSON.parse(await readFile(resolve(this.directory,'generation.json'),'utf8')) as Ledger;if(d.version!==1||!Number.isFinite(d.reservedUsd)||d.reservedUsd<0||!Number.isInteger(d.requests)||d.requests<0||!d.cache||!d.failures)throw Error('Ungültiges Kostenjournal.');return d;}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return emptyLedger();throw e;}}
 async write(v:Ledger){await mkdir(this.directory,{recursive:true,mode:0o700});const path=resolve(this.directory,'generation.json');await writeFile(path+'.tmp',JSON.stringify(v),{mode:0o600});await rename(path+'.tmp',path);}
 // One persistent volume, one Node process. Never silently ignore a stale lock.
 async lock(){await mkdir(this.directory,{recursive:true,mode:0o700});const path=resolve(this.directory,'server.lock');const handle=await open(path,'wx',0o600);await handle.close();return()=>unlink(path);}
}
export type GenerationConfig={mode:'offline'|'mock'|'live';key?:string;model:string;maxRequests:number;maxSpendUsd:number;maxRequestUsd:number;maxInputPrice:number;maxOutputPrice:number;timeoutMs:number;authReady:boolean;researchEnabled?:boolean;researchBudgetUsd?:number;correctionPasses?:number};
export class GenerationService{
 private queue:Promise<unknown>=Promise.resolve();private provider:OpenRouter;
 readonly config:GenerationConfig;private store:LedgerStore;
 constructor(config:GenerationConfig,store:LedgerStore,fetcher:typeof fetch=fetch){this.config=config;this.store=store;this.provider=new OpenRouter({key:config.key??'',model:config.model,timeoutMs:config.timeoutMs,maxInputPrice:config.maxInputPrice,maxOutputPrice:config.maxOutputPrice,researchEnabled:config.researchEnabled,correctionPasses:config.correctionPasses},fetcher);}
 get enabled(){return this.config.mode==='live'&&Boolean(this.config.key)&&this.config.authReady&&this.config.maxSpendUsd>0&&this.config.maxRequests>0;}
 async providerStatus(){if(!this.enabled)throw new ApiError(503,'KI offline.');return this.provider.checkAccess();}
 async status(){const ledger=await this.store.read();return{mode:this.config.mode==='mock'?'mock':this.enabled?'live':'offline',model:this.enabled?this.config.model:null,requests:ledger.requests,reservedUsd:ledger.reservedUsd,maxSpendUsd:this.config.maxSpendUsd,maxRequestUsd:this.config.maxRequestUsd,authenticated:false,engineVersion:ENGINE_VERSION,researchEnabled:!!this.config.researchEnabled,researchBudgetUsd:this.config.researchBudgetUsd??0,researchReservedUsd:ledger.researchReservedUsd??0};}
 plan(value:unknown):Promise<PlanResult>{const input=parsePlanInput(value);const execute=async(store:LedgerStore=this.store)=>{
  // Known references are freshly synthesized before consulting any historical AI cache.
  const known=SONG_INDEX.find(s=>normalize(s.title)===normalize(input.title)&&normalize(s.artist)===normalize(input.artist));
  if(known){const {draft,report}=songPlan(known,input.variant);draft.songId=songKey(input.title,input.artist);report.draftSignature=JSON.stringify(draft);return{draft,cacheHit:false,provenance:{engine:report,kind:known.origin==='curated'?'curated':'dataset',sourceUrls:report.intent.references.map(r=>r.url),license:known.tones.length?'CC BY 4.0':undefined,uncertainty:TONE_LICENSE.changes+' Kein Klang- oder Hardwaretest.'}} as PlanResult;}
  const key=createHash('sha256').update(JSON.stringify([normalize(input.title),normalize(input.artist),input.variant,CATALOG.revision,this.config.mode,ENGINE_VERSION,Boolean(this.config.researchEnabled)])).digest('hex');const ledger=await store.read();
  if(ledger.cache[key])return{...validatePlanResult(ledger.cache[key],input),cacheHit:true};
  if(this.config.mode==='mock'){const result:PlanResult={draft:songRecipe(customSong(input.title,input.artist),input.variant),cacheHit:false,provenance:{kind:'mock',sourceUrls:[],uncertainty:'Offline-Demo: allgemeines Testrezept, kein KI-Aufruf und keine Songrecherche.',usage:{inputTokens:0,outputTokens:0,costUsd:0,reservedUsd:0}}};ledger.cache[key]=result;await store.write(ledger);return result;}
  if(!this.enabled)throw new ApiError(503,'KI offline. Bibliothek oder Offline-Demo verwenden.');
  // Retain historic reservations/markers, but allow one attempt with the fixed
  // wire protocol. Successful cached presets keep their existing identity.
  const failureKey=key+':'+PROVIDER_REQUEST_VERSION;
  if(ledger.failures[failureKey])throw new ApiError(409,'Voriger Versuch nicht freigegeben. Keine erneute kostenpflichtige Anfrage für diesen Song/Part.');
  if(ledger.requests>=this.config.maxRequests)throw new ApiError(429,'Gesamtes Anfragelimit erreicht.');
  const rkey=researchKey(input),quote=await this.provider.quote(input,ledger.research?.[rkey]);
  if(quote.searchReservedUsd>0&&(ledger.researchReservedUsd??0)+quote.searchReservedUsd>(this.config.researchBudgetUsd??0))throw new ApiError(429,'Recherchebudget fehlt oder erreicht; keine kostenpflichtige Suche.');
  if(quote.reservedUsd>this.config.maxRequestUsd||ledger.reservedUsd+quote.reservedUsd>this.config.maxSpendUsd)throw new ApiError(429,'Kostenlimit erreicht; kein Modellaufruf.');
  // Persist the full worst-case reservation BEFORE any paid call; retain on every error.
  ledger.researchReservedUsd=(ledger.researchReservedUsd??0)+quote.searchReservedUsd;ledger.reservedUsd+=quote.reservedUsd;ledger.requests++;ledger.failures[failureKey]=true;await store.write(ledger);
  const generated=await this.provider.generate(input,quote,async record=>{if(record.status==='retrieved'){ledger.research??={};ledger.research[rkey]=record;await store.write(ledger);}});
  const result:PlanResult={draft:generated.draft,cacheHit:false,provenance:{kind:'ai',engine:generated.report,model:quote.model.id,sourceUrls:generated.report.intent.references.map(r=>r.url),uncertainty:(generated.report.research==='retrieved'?'KI mit abgerufenen Recherchetreffern; musikalische Schlussfolgerungen bleiben Annäherungen.':'KI ohne belegte Recherche: '+generated.report.research+'.')+' Hardware und Klang ungeprüft.',usage:{inputTokens:generated.inputTokens,outputTokens:generated.outputTokens,costUsd:generated.costUsd,reservedUsd:quote.reservedUsd}}};
  validatePlanResult(result,input);ledger.cache[key]=result;delete ledger.failures[failureKey];await store.write(ledger);return result;
 };if(this.store.exclusive)return this.store.exclusive(execute);const result=this.queue.then(()=>execute());this.queue=result.catch(()=>{});return result;}
}
export function generationConfig(env:NodeJS.ProcessEnv):GenerationConfig{
 const number=(key:string,defaultValue:number,min:number,max:number)=>{const n=Number(env[key]??defaultValue);if(!Number.isFinite(n)||n<min||n>max)throw Error('Ungültige Serverkonfiguration: '+key);return n;};
 const mode=env.GENERATION_MODE??'offline';if(!['offline','mock','live'].includes(mode))throw Error('Ungültiger KI-Modus.');
 const model=env.OPENROUTER_MODEL??'google/gemini-2.5-flash-lite';if(!/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._:-]+$/.test(model))throw Error('Ungültiges Modell.');
 const researchBudgetUsd=number('RESEARCH_MAX_USD',0,0,100);
 return{researchEnabled:env.RESEARCH_MODE==='exa'&&researchBudgetUsd>0,researchBudgetUsd,correctionPasses:Math.floor(number('GENERATION_CORRECTION_PASSES',1,0,1)),mode:mode as GenerationConfig['mode'],key:mode==='live'?env.OPENROUTER_API_KEY:undefined,model,maxRequests:Math.floor(number('GENERATION_MAX_REQUESTS',0,0,10000)),maxSpendUsd:number('GENERATION_MAX_USD',0,0,100),maxRequestUsd:number('GENERATION_MAX_REQUEST_USD',0.02,0,0.1),maxInputPrice:number('OPENROUTER_MAX_INPUT_PER_MILLION',1,0,10),maxOutputPrice:number('OPENROUTER_MAX_OUTPUT_PER_MILLION',5,0,30),timeoutMs:15000,authReady:(env.GENERATION_PASSWORD?.length??0)>=16&&(env.SESSION_SECRET?.length??0)>=32&&env.GENERATION_PASSWORD!==env.OPENROUTER_API_KEY&&env.SESSION_SECRET!==env.OPENROUTER_API_KEY&&env.SESSION_SECRET!==env.GENERATION_PASSWORD&&!/sk-or-/i.test(env.GENERATION_PASSWORD??'')};
}

