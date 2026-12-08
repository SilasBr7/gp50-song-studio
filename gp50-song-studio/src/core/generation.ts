import {validateEngineReport,type EngineReport} from './tone-engine.ts';
// SPDX-License-Identifier: GPL-3.0-only
import {CATALOG,type Catalog} from './catalog.ts';
import {songKey} from './tone-library.ts';
import {validateDraft,type Draft,type Variant} from './preset.ts';
export type PlanInput={title:string;artist:string;variant:Variant};
export type Provenance={kind:'curated'|'dataset'|'manual'|'mock'|'ai';sourceUrls:string[];uncertainty:string;model?:string;usage?:{inputTokens:number;outputTokens:number;costUsd:number|null;reservedUsd:number};license?:'CC BY 4.0';engine?:EngineReport};
export type PlanResult={draft:Draft;provenance:Provenance;cacheHit:boolean};
export function parsePlanInput(input:unknown):PlanInput{
 if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).sort().join(',')!=='artist,title,variant')throw Error('Song und Interpret erforderlich.');
 const r=input as PlanInput;
 for(const s of [r.title,r.artist])if(typeof s!=='string'||!s.trim()||s.length>120||Array.from(s).some(c=>c.charCodeAt(0)<32||c.charCodeAt(0)===127)||/sk-or-|bearer\s|api[_ -]?key\s*[:=]/i.test(s))throw Error('Song-/Interpretenfeld ungültig. Keine Zugangsdaten eingeben.');
 if(!['clean','rhythm','lead'].includes(r.variant))throw Error('Variante ungültig.');
 return{title:r.title.trim(),artist:r.artist.trim(),variant:r.variant};
}
export function validatePlanResult(value:unknown,input?:PlanInput,catalog:Catalog=CATALOG):PlanResult{
 const r=value as PlanResult;if(!r||typeof r.cacheHit!=='boolean'||!r.provenance||!['curated','dataset','manual','mock','ai'].includes(r.provenance.kind)||typeof r.provenance.uncertainty!=='string'||r.provenance.uncertainty.length>2000||!Array.isArray(r.provenance.sourceUrls)||r.provenance.sourceUrls.some(s=>typeof s!=='string'||s.length>2000))throw Error('Ungültige Herkunft.');
 if(Object.keys(r.provenance).some(k=>!['kind','sourceUrls','uncertainty','model','usage','license','engine'].includes(k))||r.provenance.sourceUrls.length>30||(r.provenance.model!==undefined&&(typeof r.provenance.model!=='string'||r.provenance.model.length>150))||(r.provenance.license!==undefined&&r.provenance.license!=='CC BY 4.0'))throw Error('Ungültige Quellen-/Modellangabe.');
 if(r.provenance.engine)validateEngineReport(r.provenance.engine);
 const draft=validateDraft(r.draft,catalog);
 if(r.provenance.engine&&r.provenance.engine.draftSignature!==JSON.stringify(draft))throw Error('Enginebericht gehört nicht zum Entwurf.');
 if(input&&(draft.songId!==songKey(input.title,input.artist)||draft.variant!==input.variant||draft.output!=='pa'))throw Error('KI-Rezept gehört nicht zum angefragten Song.');
 const u=r.provenance.usage;if(u&&(!Number.isInteger(u.inputTokens)||u.inputTokens<0||!Number.isInteger(u.outputTokens)||u.outputTokens<0||(u.costUsd!==null&&(!Number.isFinite(u.costUsd)||u.costUsd<0))||!Number.isFinite(u.reservedUsd)||u.reservedUsd<0))throw Error('Ungültige Kostenangabe.');
 return{...r,draft};
}

export function provenanceForDraft(p:Provenance,d:Draft,catalog:Catalog=CATALOG):Provenance{return p.engine&&p.engine.draftSignature!==JSON.stringify(validateDraft(d,catalog))?{...p,kind:'manual',engine:undefined,uncertainty:'Eigene Anpassung; frühere Klangbegründung gilt nicht unverändert. Klang und Hardware ungeprüft.'}:p;}
