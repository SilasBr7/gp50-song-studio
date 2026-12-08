// SPDX-License-Identifier: GPL-3.0-only
import {PUBLISHED_BINDINGS,referenceKey} from './published-profile.ts';
import {REFERENCE_MODELS,type ReferenceModel} from './reference-catalog.ts';
import {CATALOG,modelFor,type Catalog,type Block} from './catalog.ts';
import type {ToneIntent} from './tone-engine.ts';
export type VerifiedBinding={referenceKey:string;profileKey:string;verifiedFxId:number;parameterLabels:string[];evidence:string[]};
// Explicit FXID + algId records; publication-backed software bindings only.
export const VERIFIED_BINDINGS:VerifiedBinding[]=PUBLISHED_BINDINGS.models.map(r=>{const m=CATALOG.models.find(m=>m.block===r.block&&m.fxid===r.fxid)!;return{referenceKey:referenceKey(r.block,r.name),profileKey:m.key,verifiedFxId:r.fxid,parameterLabels:m.params.map(p=>p.label),evidence:[PUBLISHED_BINDINGS.source,'source blob '+PUBLISHED_BINDINGS.sourceBlob,'tests/published-profile.test.ts; hardware/listening pending']};});
export function bindingFor(key:string,catalog:Catalog){
 const b=VERIFIED_BINDINGS.find(b=>b.referenceKey===key),m=b?modelFor(catalog,b.profileKey):undefined,expected=b?modelFor(CATALOG,b.profileKey):undefined;
 return b&&m?.canEnable&&expected&&m.block===expected.block&&m.fxid===b.verifiedFxId&&b.evidence.length>0&&m.params.length===8&&m.params.every((p,i)=>['label','min','max','step','default'].every(k=>p[k as keyof typeof p]===expected.params[i][k as keyof typeof p]))?m:undefined;
}
export function rankModels(intent:ToneIntent,block:Block):{model:ReferenceModel;score:number;reasons:string[]}[]{
 const t=intent.guitarTone;
 const words:Record<string,RegExp>={fender:/fender/i,vox:/vox/i,marshall:/marshall/i,mesa:/mesa/i,'5150':/peavey/i,orange:/orange/i,diezel:/diezel/i,jazz:/jazz|roland/i,boutique:/matchless|bogner|soldano|bad cat/i};
 return REFERENCE_MODELS.filter(m=>m.block===block&&!/bass|acoustic|capture/.test(m.modelFamily)).map(model=>{let score=0;const reasons:string[]=[];
 if(words[t.ampFamily]?.test(model.basedOn)){score+=6;reasons.push('Originalgear-Familie');}
 if(block==='AMP'&&(t.gainCharacter==='clean'?model.modelFamily==='clean':t.gain>6?model.modelFamily==='high-gain':model.modelFamily==='crunch')){score+=4;reasons.push('Gain-/Dynamikbereich');}
 if(block==='CAB'&&(t.cabinetCharacter==='4x12'?model.modelFamily==='large':model.modelFamily==='small')){score+=5;reasons.push('Cabinet-Größe');}
 if(t.effects.includes(model.modelFamily as ToneIntent['guitarTone']['effects'][number])){score+=5;reasons.push('Charakteristische Effektfamilie');}
 return{model,score,reasons};}).sort((a,b)=>b.score-a.score||a.model.key.localeCompare(b.model.key));
}
