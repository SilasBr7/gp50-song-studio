// SPDX-License-Identifier: GPL-3.0-only
import {createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
const equal=(a:string,b:string)=>timingSafeEqual(createHash('sha256').update(a).digest(),createHash('sha256').update(b).digest());
export class Sessions{
 private password:string;private secret:string;
 constructor(password:string,secret:string){this.password=password;this.secret=secret;}
 get ready(){return this.password.length>=16&&this.secret.length>=32;}
 login(value:unknown,now=Date.now()){if(!this.ready||typeof value!=='string'||value.length>256||!equal(value,this.password))return undefined;const body=Buffer.from(JSON.stringify({expires:now+3600000,id:randomBytes(16).toString('hex')})).toString('base64url');return body+'.'+this.sign(body);}
 private sign(value:string){return createHmac('sha256',this.secret).update(value).digest('base64url');}
 verify(cookie:string|undefined,now=Date.now()):string|undefined{if(!this.ready||!cookie)return;try{const token=cookie.split(';').map(v=>v.trim()).find(v=>v.startsWith('gp50_session='))?.slice(13);if(!token||token.length>500)return;const [body,sig,...extra]=token.split('.');if(extra.length||!sig||!equal(sig,this.sign(body)))return;const data=JSON.parse(Buffer.from(body,'base64url').toString());if(!Number.isFinite(data.expires)||data.expires<=now||data.expires>now+3600000||typeof data.id!=='string')return;return data.id;}catch{return;}}
}
export class Limiter{
 private entries=new Map<string,{count:number;since:number}>();
 allow(key:string,max:number,windowMs=60000,now=Date.now()){
  for(const [k,v]of this.entries)if(now-v.since>=windowMs)this.entries.delete(k);
  let entry=this.entries.get(key);if(!entry){if(this.entries.size>=2000)return false;entry={count:0,since:now};this.entries.set(key,entry);}return++entry.count<=max;
 }
}
