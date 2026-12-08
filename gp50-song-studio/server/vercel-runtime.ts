// SPDX-License-Identifier: GPL-3.0-only
import {GenerationService,generationConfig,MemoryLedger} from './generation-service.ts';
import {RedisLedger,RedisLimiter,redisTransport} from './redis-store.ts';
import {NeonLedger,NeonLimiter,neonTransport,type SqlQuery} from './neon-store.ts';
import {createApi} from './http-api.ts';
import {NeonPresetStore} from './preset-store.ts';
export function createVercelApi(env:NodeJS.ProcessEnv,fetcher:typeof fetch=fetch,testing?:{sql:SqlQuery}){
 const config=generationConfig(env),production=env.VERCEL_ENV==='production';
 const url=env.KV_REST_API_URL??env.UPSTASH_REDIS_REST_URL,token=env.KV_REST_API_TOKEN??env.UPSTASH_REDIS_REST_TOKEN;
 const storage=env.GENERATION_STORAGE??(env.DATABASE_URL?'neon':'redis');
 if(!['neon','redis'].includes(storage))throw Error('Ungültiger KI-Speicher.');
 const storageReady=production&&(storage==='neon'?Boolean(env.DATABASE_URL):Boolean(url&&token));
 // Preview deployments cannot use production spend, cache or login secrets.
 if(!production||!storageReady){config.mode='offline';config.key=undefined;config.maxRequests=0;config.maxSpendUsd=0;}
 const command=storageReady&&storage==='redis'?redisTransport(url!,token!,fetcher):undefined;
 const sql=storageReady&&storage==='neon'?(testing?.sql??neonTransport(env.DATABASE_URL!)):undefined;
 const namespace=env.GENERATION_NAMESPACE??'gp50:production:v1';
 const service=new GenerationService(config,sql?new NeonLedger(sql,namespace):command?new RedisLedger(command,namespace):new MemoryLedger(),fetcher);
 const origins=[...(env.APP_ORIGIN?[env.APP_ORIGIN]:[]),...(env.VERCEL_URL?['https://'+env.VERCEL_URL]:[]),...(production&&env.VERCEL_PROJECT_PRODUCTION_URL?['https://'+env.VERCEL_PROJECT_PRODUCTION_URL]:[])];
 const api=createApi({origins,service,password:production?env.GENERATION_PASSWORD:undefined,sessionSecret:production?env.SESSION_SECRET:undefined,limiter:sql?new NeonLimiter(sql,namespace):command?new RedisLimiter(command,namespace):undefined,storageReady,presets:sql?new NeonPresetStore(sql,namespace+':shared-library'):undefined});
 return (request:Request)=>api(request,env.VERCEL==='1'?(request.headers.get('x-vercel-forwarded-for')??'unknown'):'unknown');
}
