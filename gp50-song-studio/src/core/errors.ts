// SPDX-License-Identifier: GPL-3.0-only
// Native WebKit/Bluefy bridge rejections need not inherit from this realm's Error.
export function errorDetails(value:unknown):{name:string;message:string;code?:string|number}{
 if(value&&typeof value==='object'){
  const e=value as {name?:unknown;message?:unknown;code?:unknown};
  return{name:typeof e.name==='string'?e.name:'NativeError',message:typeof e.message==='string'&&e.message?e.message:'Native Operation ohne Fehlermeldung',...(typeof e.code==='number'||typeof e.code==='string'?{code:e.code}:{})};
 }
 return{name:typeof value,message:typeof value==='string'&&value?value:String(value)};
}
export function errorMessage(value:unknown){const e=errorDetails(value);return(e.name&&e.name!=='Error'?e.name+': ':'')+e.message+(e.code!==undefined?' (Code '+e.code+')':'');}
