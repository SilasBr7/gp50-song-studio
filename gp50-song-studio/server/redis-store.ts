// SPDX-License-Identifier: GPL-3.0-only
import {createHash,randomUUID} from 'node:crypto';
import {ApiError,validateLedger,type Ledger,type LedgerStore} from './generation-service.ts';
import {readJson} from './openrouter.ts';
export type RedisCommand=(args:(string|number)[])=>Promise<unknown>;
export const READ_LOCKED="if redis.call('GET',KEYS[1]) ~= ARGV[1] then return redis.error_reply('LEASE_LOST') end return redis.call('GET',KEYS[2])";
export const WRITE_LOCKED="if redis.call('GET',KEYS[1]) ~= ARGV[1] then return 0 end redis.call('SET',KEYS[2],ARGV[2]) return 1";
export const RELEASE_LOCK="if redis.call('GET',KEYS[1]) == ARGV[1] then return redis.call('DEL',KEYS[1]) end return 0";
export const RATE_LIMIT="local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('PEXPIRE',KEYS[1],ARGV[1]) end return n";
export function redisTransport(url:string,token:string,fetcher:typeof fetch=fetch):RedisCommand{
 const endpoint=new URL(url);if(endpoint.protocol!=='https:'||!endpoint.hostname.endsWith('.upstash.io')||endpoint.username||endpoint.password||endpoint.search||endpoint.pathname!=='/'||!token)throw Error('Redis-Konfiguration ungültig.');
 return async args=>{try{const response=await fetcher(endpoint,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(args),signal:AbortSignal.timeout(5000)});const data=await readJson(response,8_000_000) as {result?:unknown;error?:unknown};if(!data||data.error||!Object.hasOwn(data,'result'))throw Error();return data.result;}catch{throw new ApiError(503,'Gemeinsamer Speicher nicht verfügbar. Keine KI-Anfrage freigegeben.');}};
}
export class RedisLedger implements LedgerStore{
 private command:RedisCommand;readonly prefix:string;
 constructor(command:RedisCommand,namespace:string){if(!/^[a-zA-Z0-9:_-]{1,100}$/.test(namespace))throw Error('Ungültiger Speicher-Namespace.');this.command=command;this.prefix=namespace;}
 private decode(raw:unknown){if(typeof raw!=='string')throw new ApiError(503,'Kostenjournal fehlt. Betreiberprüfung erforderlich; kein automatisches Zurücksetzen.');return validateLedger(JSON.parse(raw));}
 async read(){return this.decode(await this.command(['GET',this.prefix+':ledger']));}
 async write(_ledger:Ledger):Promise<void>{throw Error('Redis-Schreiben benötigt eine gültige gemeinsame Sperre.');}
 async exclusive<T>(work:(locked:LedgerStore)=>Promise<T>):Promise<T>{
  const token=randomUUID(),lock=this.prefix+':lock',state=this.prefix+':ledger';
  // Bounded lease, no waiting/retry. Fencing prevents late writers after expiry.
  if(await this.command(['SET',lock,token,'NX','PX',90000])!=='OK')throw new ApiError(409,'Eine Generierung läuft bereits. Gespeicherte Parts bleiben verfügbar.');
  try{return await work({read:async()=>this.decode(await this.command(['EVAL',READ_LOCKED,2,lock,state,token])),write:async value=>{validateLedger(value);if(await this.command(['EVAL',WRITE_LOCKED,2,lock,state,token,JSON.stringify(value)])!==1)throw new ApiError(503,'Speichersperre abgelaufen. Kostenreservierung bleibt erhalten.');}});}
  finally{try{await this.command(['EVAL',RELEASE_LOCK,1,lock,token]);}catch{/* Lease expires; never reset the ledger on cleanup failure. */}}
 }
}
export class RedisLimiter{
 private command:RedisCommand;private prefix:string;
 constructor(command:RedisCommand,prefix:string){this.command=command;this.prefix=prefix;}
 async allow(actor:string,max:number,windowMs=60000){const key=this.prefix+':rate:'+createHash('sha256').update(actor).digest('hex');const n=await this.command(['EVAL',RATE_LIMIT,1,key,windowMs]);if(!Number.isInteger(n)||Number(n)<1)throw new ApiError(503,'Anfragelimit nicht prüfbar.');return Number(n)<=max;}
}
