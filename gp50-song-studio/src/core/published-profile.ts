// SPDX-License-Identifier: GPL-3.0-only
// Published Suite interoperability facts; not physical device verification.
import data from '../data/gp50-published-bindings.json' with {type:'json'};
import type {Catalog,Model,Param,Block} from './catalog.ts';
export const PUBLISHED_BINDINGS=data;
// The older manual describes controls absent from the pinned Suite map.
// Keep these identities visible, but require a real Suite export before enabling.
export const QUARANTINED_MODELS:Record<string,string>={
 'B-Boost':'Manual V1.0.5: Gain/Tone/VOL; Suite map: Gain/VOL/Bass/Treble. Parameter correspondence unresolved.',
 'Yellow OD':'Manual V1.0.5 lists Tone; pinned Suite map has only Gain/VOL. Parameter correspondence unresolved.'
};
export const referenceKey=(block:string,name:string)=>block.toLowerCase()+'-'+name.toLowerCase().replace(/\+/g,'-plus').replace(/[^a-z0-9]+/g,'-');
const labels:Record<string,string>={VOL:'Level',Volume:'Level',Middle:'Mitten',Treble:'Höhen',THRE:'Schwelle',Depth:'Tiefe',Time:'Zeit · ms','F.Back':'Feedback',PRES:'Presence'};
export function publishedProfile(legacy:Catalog):Catalog{
 const models=structuredClone(legacy.models);
 for(const record of data.models){
  const old=models.find(m=>m.block===record.block&&m.fxid===record.fxid);
  const params:Param[]=Array.from({length:8},(_,slot)=>{const p=record.parameters.find(p=>p.slot===slot);
   if(!p){const value=old?.params[slot]?.min===old?.params[slot]?.max?old?.params[slot]?.default??0:0;return{label:'Reserviert',min:value,max:value,step:1,default:value};}
   const label=labels[p.label]??p.label,max=Math.min(p.max,label==='Level'?65:label==='Mix'?40:label==='Feedback'?60:label==='Gain'||label==='Fuzz'?85:label==='Schwelle'?60:label==='Zeit · ms'?1000:2000);
   return{label,min:p.min,max,step:p.step,default:Math.min(max,Math.max(p.min,p.default))};
  });
  const model:Model={key:old?.key??referenceKey(record.block,record.name),block:record.block as Block,fxid:record.fxid,title:record.name,params,canEnable:!QUARANTINED_MODELS[record.name]};
  if(old)Object.assign(old,model);else models.push(model);
 }
 return{revision:'gp50-published-map-4',target:'gp50',source:'Published GP-50 Suite map '+data.sourceBlob+'; software encoding checked, hardware NOT tested',models};
}
