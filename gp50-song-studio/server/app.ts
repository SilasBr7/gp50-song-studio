// SPDX-License-Identifier: GPL-3.0-only
import {createServer,type IncomingMessage} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {ApiError,GenerationService} from './generation-service.ts';
import {createApi} from './http-api.ts';
import type {PresetStore} from './preset-store.ts';
import {PRESET_BODY_LIMIT} from '../src/core/cloud-types.ts';
const mime:Record<string,string>={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json','.gz':'application/gzip','.md':'text/plain; charset=utf-8'};
async function body(req:IncomingMessage,limit:number){let size=0;const chunks:Buffer[]=[];for await(const chunk of req){size+=chunk.length;if(size>limit)throw new ApiError(413,'Anfrage zu groß.');chunks.push(chunk);}try{return Buffer.concat(chunks);}catch{throw new ApiError(400,'JSON ungültig.');}}
export function createApp(options:{root:string;origin:string;service:GenerationService;password?:string;sessionSecret?:string;presets?:PresetStore}){
 const origin=new URL(options.origin),root=resolve(options.root),api=createApi({origins:[options.origin],service:options.service,password:options.password,sessionSecret:options.sessionSecret,presets:options.presets});
 if(origin.origin!==options.origin||(!['https:'].includes(origin.protocol)&&!(origin.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(origin.hostname))))throw Error('APP_ORIGIN benötigt HTTPS oder Loopback.');
 const server=createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'");
  const json=(status:number,value:unknown)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
  try{
   if(req.headers.host!==origin.host)throw new ApiError(403,'Host nicht erlaubt.');
   const url=new URL(req.url??'/',origin);const ip=req.socket.remoteAddress??'unknown';
   if(url.pathname.startsWith('/api/')){
    const headers=new Headers();for(const [key,value]of Object.entries(req.headers))if(value!==undefined)headers.set(key,Array.isArray(value)?value.join(','):value);
    const payload=req.method==='GET'||req.method==='HEAD'?undefined:await body(req,url.pathname==='/api/collections'?600000:url.pathname==='/api/presets'?PRESET_BODY_LIMIT:4096);
    const request=new Request(url,{method:req.method,headers,body:payload?Uint8Array.from(payload):undefined});
    const response=await api(request,ip);res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
   }
   if(req.method!=='GET'&&req.method!=='HEAD')throw new ApiError(405,'Methode nicht erlaubt.');
   const file=resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
   if(!file.startsWith(root+sep))throw new ApiError(403,'Pfad nicht erlaubt.');
   if(!(await stat(file)).isFile())throw new ApiError(404,'Nicht gefunden.');
   res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream','Cache-Control':'no-cache'});res.end(req.method==='HEAD'?undefined:await readFile(file));
  }catch(e){if(res.headersSent){res.end();return;}json(e instanceof ApiError?e.status:(e as NodeJS.ErrnoException).code==='ENOENT'?404:422,{error:e instanceof ApiError?e.message:'Anfrage nicht freigegeben. Offline-Konfigurator verwenden.'});}
 });
 server.requestTimeout=20000;server.headersTimeout=10000;server.setTimeout(25000,socket=>socket.destroy());return server;
}
