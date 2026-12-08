// SPDX-License-Identifier: GPL-3.0-only
import {ApiError,GenerationService} from './generation-service.ts';
import {Sessions,Limiter} from './auth.ts';
import {ProviderError} from './openrouter.ts';
import {validateMutation,type PresetStore} from './preset-store.ts';
import {PRESET_BODY_LIMIT,validCloudId} from '../src/core/cloud-types.ts';
import {validateCollectionMutation} from './collection-store.ts';
export type RateLimiter={allow:(key:string,max:number,windowMs?:number)=>boolean|Promise<boolean>};
async function input(request:Request,limit=4096){if(Number(request.headers.get('content-length'))>limit)throw new ApiError(413,'Anfrage zu groß.');const reader=request.body?.getReader();if(!reader)throw new ApiError(400,'JSON erforderlich.');const chunks:Uint8Array[]=[];let size=0;try{while(true){const r=await reader.read();if(r.done)break;size+=r.value.length;if(size>limit)throw new ApiError(413,'Anfrage zu groß.');chunks.push(r.value);}return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch(e){if(e instanceof ApiError)throw e;throw new ApiError(400,'JSON ungültig.');}finally{await reader.cancel();}}
export function createApi(options:{origins:string[];service:GenerationService;password?:string;sessionSecret?:string;limiter?:RateLimiter;storageReady?:boolean;presets?:PresetStore}){
 const sessions=new Sessions(options.password??'',options.sessionSecret??''),rates=options.limiter??new Limiter();
 const origins=new Set(options.origins.map(value=>{const u=new URL(value);if(u.origin!==value||(u.protocol!=='https:'&&!(u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname))))throw Error('Ungültige API-Origin.');return value;}));
 return async(request:Request,ip:string):Promise<Response>=>{
  const headers=new Headers({'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'});
  const json=(status:number,value:unknown)=>new Response(JSON.stringify(value),{status,headers});
  try{
   const url=new URL(request.url);if(!origins.has(url.origin)||(request.headers.get('host')&&request.headers.get('host')!==url.host))throw new ApiError(403,'Host nicht erlaubt.');
   const session=sessions.verify(request.headers.get('cookie')??undefined);
   if(url.pathname==='/api/collections'){
    if(!session)throw new ApiError(401,'Für Sammlungs-Sync zuerst anmelden.');
    const collection=options.presets?.collections;if(!collection)throw new ApiError(503,'Sammlung bleibt lokal: Cloud noch nicht eingerichtet.');
    if(!await rates.allow('collections:'+session,120))throw new ApiError(429,'Zu viele Sammlungsänderungen.');
    if(request.method==='GET')return json(200,await collection.read());
    if(request.method!=='POST'||request.headers.get('origin')!==url.origin||!request.headers.get('content-type')?.startsWith('application/json'))throw new ApiError(403,'Anfrage nicht erlaubt.');
    return json(200,await collection.write(validateCollectionMutation(await input(request,600000))));
   }
   if(url.pathname==='/api/presets'){
    if(!session)throw new ApiError(401,'Für Cloud-Sync zuerst anmelden.');
    if(!options.presets)throw new ApiError(503,'Cloud-Speicher noch nicht eingerichtet. Lokale Presets bleiben erhalten.');
    if(!await rates.allow('presets:'+session,450))throw new ApiError(429,'Zu viele Synchronisierungen. Bitte eine Minute warten.');
    if(request.method==='GET'){const after=url.searchParams.get('after')??'';if(after&&!validCloudId(after))throw new ApiError(400,'Ungültige Cloud-Seite.');return json(200,{records:await options.presets.list(after)});}
    if(request.method!=='POST'||request.headers.get('origin')!==url.origin||!request.headers.get('content-type')?.startsWith('application/json'))throw new ApiError(403,'Anfrage nicht erlaubt.');
    return json(200,await options.presets.mutate(await validateMutation(await input(request,PRESET_BODY_LIMIT))));
   }
   if(url.pathname==='/api/status'&&request.method==='GET'){const status=await options.service.status();return json(200,{...status,authenticated:!!session,storageReady:options.storageReady??true,cloudReady:!!options.presets});}
   if(request.method!=='POST'||request.headers.get('origin')!==url.origin||!request.headers.get('content-type')?.startsWith('application/json'))throw new ApiError(403,'Anfrage nicht erlaubt.');
   if(Number(request.headers.get('content-length'))>4096)throw new ApiError(413,'Anfrage zu groß.');
   if(url.pathname==='/api/session'){
    if(options.storageReady===false)throw new ApiError(503,'KI-Speicher noch nicht eingerichtet.');
    if(!await rates.allow('login:'+ip,5,600000))throw new ApiError(429,'Zu viele Anmeldeversuche.');
    const body=await input(request);const token=body&&Object.keys(body).join(',')==='password'?sessions.login(body.password):undefined;
    if(!token)throw new ApiError(401,'Anmeldung nicht möglich.');
    headers.set('Set-Cookie',`gp50_session=${token}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=3600${url.protocol==='https:'?'; Secure':''}`);return json(200,{authenticated:true});
   }
   if(url.pathname==='/api/logout'){headers.set('Set-Cookie','gp50_session=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0'+(url.protocol==='https:'?'; Secure':''));return json(200,{authenticated:false});}
   if(url.pathname==='/api/provider-status'){
    if(!session)throw new ApiError(401,'Zuerst anmelden.');
    if(!await rates.allow('provider-status:'+session,3))throw new ApiError(429,'Zu viele Statusprüfungen.');
    return json(200,await options.service.providerStatus());
   }
   if(url.pathname!=='/api/plan')throw new ApiError(404,'Nicht gefunden.');
   if(options.service.config.mode==='live'&&!session)throw new ApiError(401,'Für KI-Generierung zuerst anmelden.');
   if(!await rates.allow('plan-ip:'+ip,5)||!await rates.allow('plan-user:'+(session??ip),5))throw new ApiError(429,'Zu viele Anfragen. Bitte eine Minute warten.');
   return json(200,await options.service.plan(await input(request)));
   }catch(e){
   if(!(e instanceof ApiError)&&!(e instanceof ProviderError)){
    // Do not log raw exception messages, request bodies, headers, tokens or secrets.
    console.warn(JSON.stringify({event:'gp50_api_failure',route:new URL(request.url).pathname,kind:e instanceof SyntaxError?'syntax':e instanceof TypeError?'type':'unexpected',code:'GENERATION_UNEXPECTED'}));
   }
   return json(e instanceof ApiError||e instanceof ProviderError?e.status:422,{error:e instanceof ApiError||e instanceof ProviderError?e.message:'Anfrage nicht freigegeben. Offline-Konfigurator verwenden.',...(e instanceof ProviderError?{code:e.code}:e instanceof ApiError?{}:{code:'GENERATION_UNEXPECTED'})});
  }
 };
}
