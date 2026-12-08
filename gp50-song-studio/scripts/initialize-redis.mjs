// SPDX-License-Identifier: GPL-3.0-only
// Explicit operator action for a NEW database only. Runtime never creates/reset budgets.
import {emptyLedger} from '../server/generation-service.ts';
import {redisTransport} from '../server/redis-store.ts';
if(!process.argv.includes('--new-store'))throw Error('Explicit --new-store required. Never reset a lost production budget.');
const command=redisTransport(process.env.KV_REST_API_URL??process.env.UPSTASH_REDIS_REST_URL??'',process.env.KV_REST_API_TOKEN??process.env.UPSTASH_REDIS_REST_TOKEN??'');
const prefix=process.env.GENERATION_NAMESPACE??'gp50:production:v1';
if(!/^[a-zA-Z0-9:_-]{1,100}$/.test(prefix))throw Error('Invalid namespace');
const result=await command(['SET',prefix+':ledger',JSON.stringify(emptyLedger()),'NX']);
console.log(result==='OK'?'Neues Kostenjournal initialisiert. Keine Modellanfrage.':'Vorhandenes Kostenjournal unverändert erhalten.');
