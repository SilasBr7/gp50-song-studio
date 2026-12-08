// SPDX-License-Identifier: GPL-3.0-only
import {createHash,randomUUID} from 'node:crypto';
import {neon} from '@neondatabase/serverless';
import {ApiError,emptyLedger,validateLedger,type Ledger,type LedgerStore} from './generation-service.ts';
export type SqlQuery=(text:string,params?:unknown[])=>Promise<Record<string,unknown>[]>;
export function neonTransport(connection:string):SqlQuery{
 let url:URL;try{url=new URL(connection);}catch{throw Error('Neon-Konfiguration ungültig.');}
 if(!['postgres:','postgresql:'].includes(url.protocol)||!url.hostname.endsWith('.neon.tech')||!url.username||!url.password||url.searchParams.get('sslmode')!=='require')throw Error('Neon-Konfiguration ungültig.');
 const sql=neon(connection);
 return async(text,params=[])=>{try{return await sql.query(text,params,{fetchOptions:{signal:AbortSignal.timeout(8000),redirect:'error'}}) as Record<string,unknown>[];}catch{throw new ApiError(503,'Gemeinsamer Speicher nicht verfügbar. Keine KI-Anfrage freigegeben.');}};
}
function namespace(value:string){if(!/^[a-zA-Z0-9:_-]{1,100}$/.test(value))throw Error('Ungültiger Speicher-Namespace.');return value;}
export const SQL={
 read:'SELECT ledger FROM gp50_generation_ledger WHERE namespace=$1',
 acquire:"UPDATE gp50_generation_ledger SET lock_token=$2,locked_until=clock_timestamp()+interval '90 seconds' WHERE namespace=$1 AND (lock_token IS NULL OR locked_until<=clock_timestamp()) RETURNING namespace",
 lockedRead:'SELECT ledger FROM gp50_generation_ledger WHERE namespace=$1 AND lock_token=$2 AND locked_until>clock_timestamp()',
 write:'UPDATE gp50_generation_ledger SET ledger=$3::jsonb WHERE namespace=$1 AND lock_token=$2 AND locked_until>clock_timestamp() RETURNING namespace',
 release:'UPDATE gp50_generation_ledger SET lock_token=NULL,locked_until=NULL WHERE namespace=$1 AND lock_token=$2',
 rate:`WITH cleanup AS (DELETE FROM gp50_generation_rates WHERE namespace=$1 AND actor IN (SELECT actor FROM gp50_generation_rates WHERE namespace=$1 AND actor<>$2 AND expires_at<clock_timestamp() LIMIT 100))
 INSERT INTO gp50_generation_rates(namespace,actor,count,expires_at) VALUES($1,$2,1,clock_timestamp()+$3::double precision*interval '1 millisecond')
 ON CONFLICT(namespace,actor) DO UPDATE SET count=CASE WHEN gp50_generation_rates.expires_at<=clock_timestamp() THEN 1 ELSE gp50_generation_rates.count+1 END,expires_at=CASE WHEN gp50_generation_rates.expires_at<=clock_timestamp() THEN EXCLUDED.expires_at ELSE gp50_generation_rates.expires_at END RETURNING count`,
};
// Only explicit operator setup creates schema/journal; function startup never resets spend.
export async function initializeNeon(query:SqlQuery,prefix:string){
 namespace(prefix);
 await query('CREATE TABLE IF NOT EXISTS gp50_generation_ledger(namespace text PRIMARY KEY,ledger jsonb NOT NULL,lock_token uuid,locked_until timestamptz,CHECK(octet_length(ledger::text)<=6000000))');
 await query('CREATE TABLE IF NOT EXISTS gp50_generation_rates(namespace text NOT NULL,actor text NOT NULL,count integer NOT NULL,expires_at timestamptz NOT NULL,PRIMARY KEY(namespace,actor))');
 await query('CREATE INDEX IF NOT EXISTS gp50_generation_rates_expiry ON gp50_generation_rates(namespace,expires_at)');
 const rows=await query('INSERT INTO gp50_generation_ledger(namespace,ledger) VALUES($1,$2::jsonb) ON CONFLICT(namespace) DO NOTHING RETURNING namespace',[prefix,JSON.stringify(emptyLedger())]);
 return rows.length===1;
}
export class NeonLedger implements LedgerStore{
 private query:SqlQuery;private prefix:string;
 constructor(query:SqlQuery,prefix:string){this.query=query;this.prefix=namespace(prefix);}
 private decode(rows:Record<string,unknown>[]){if(rows.length!==1)throw new ApiError(503,'Kostenjournal fehlt oder Speichersperre abgelaufen. Betreiberprüfung erforderlich.');return validateLedger(rows[0].ledger);}
 async read(){return this.decode(await this.query(SQL.read,[this.prefix]));}
 async write(_ledger:Ledger):Promise<void>{throw Error('Neon-Schreiben benötigt eine gültige gemeinsame Sperre.');}
 async exclusive<T>(work:(locked:LedgerStore)=>Promise<T>):Promise<T>{
  const token=randomUUID();
  if((await this.query(SQL.acquire,[this.prefix,token])).length!==1)throw new ApiError(409,'Kostenjournal fehlt oder eine Generierung läuft bereits.');
  try{return await work({read:async()=>this.decode(await this.query(SQL.lockedRead,[this.prefix,token])),write:async value=>{validateLedger(value);if((await this.query(SQL.write,[this.prefix,token,JSON.stringify(value)])).length!==1)throw new ApiError(503,'Speichersperre abgelaufen. Kostenreservierung bleibt erhalten.');}});}
  finally{try{await this.query(SQL.release,[this.prefix,token]);}catch{/* Lease expires; never reset journal after uncertain outcome. */}}
 }
}
export class NeonLimiter{
 private query:SqlQuery;private prefix:string;
 constructor(query:SqlQuery,prefix:string){this.query=query;this.prefix=namespace(prefix);}
 async allow(actor:string,max:number,windowMs=60000){
  if(!Number.isInteger(max)||max<1||!Number.isInteger(windowMs)||windowMs<1||windowMs>86400000)throw Error('Ungültiges Ratenlimit.');
  const rows=await this.query(SQL.rate,[this.prefix,createHash('sha256').update(actor).digest('hex'),windowMs]);const n=Number(rows[0]?.count);
  if(rows.length!==1||!Number.isSafeInteger(n)||n<1)throw new ApiError(503,'Anfragelimit nicht prüfbar.');return n<=max;
 }
}
