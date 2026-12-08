// SPDX-License-Identifier: GPL-3.0-only
import {readFile,writeFile,mkdir} from 'node:fs/promises';import {createHash} from 'node:crypto';import {pathToFileURL} from 'node:url';
import {CATALOG,type Catalog} from '../src/core/catalog.ts';import {compile,decodeStrict,validateDraft,type Draft} from '../src/core/preset.ts';
import {ENGINE_VERSION,synthesize,sonicRecipe,comparePresets,portfolioDiagnostics} from '../src/core/tone-engine.ts';
import {comparisonCases} from './v3-cases.ts';import {BENCHMARK_CASES,benchmarkPlan} from './benchmark.ts';
const hash=(data:string|Uint8Array)=>createHash('sha256').update(data).digest('hex');
export async function acceptance(){
 const baseline=JSON.parse(await readFile('tests/fixtures/v3-frozen-v2-baseline.json','utf8')) as {sourceCommit:string;catalog:Catalog;rows:{id:string;draft:Draft;hash:string;bytes:string}[];originalGroups:{chain:string;songs:string[]}[]};
 const plans=comparisonCases().map(c=>({...c,...synthesize(c.intent,c.song.id)}));
 const rows=plans.map(p=>{const old=baseline.rows.find(b=>b.id===p.id)!;if(!old)throw Error('Frozen baseline missing: '+p.id);
  const bytes=compile(p.draft),decoded=decodeStrict(bytes,CATALOG,p.draft),roundtrip=JSON.stringify(decoded)===JSON.stringify(validateDraft(p.draft));
  return{id:p.id,origin:p.origin,variantKind:p.report.intent.variantKind,intent:p.report.intent,matches:p.report.matches,chain:sonicRecipe(p.draft).chain,parameters:p.draft.blocks.filter(b=>b.enabled).map(b=>({block:b.block,key:b.modelKey,parameters:CATALOG.models.find(m=>m.key===b.modelKey)!.params.map((param,slot)=>({slot,label:param.label,value:b.params[slot]})).filter(p=>p.label!=='Reserviert')})),quality:p.report.quality,unsupported:p.report.unsupported,draft:p.draft,sha256:hash(bytes),sonicHash:hash(JSON.stringify(sonicRecipe(p.draft))),presetBase64:Buffer.from(bytes).toString('base64'),bytes:bytes.length,roundtrip,before:{hash:old.hash,sonicHash:hash(JSON.stringify(sonicRecipe(old.draft,baseline.catalog))),chain:sonicRecipe(old.draft,baseline.catalog).chain},difference:comparePresets(old.draft,p.draft,baseline.catalog,CATALOG)};
 });
 const nearPairs=[];const silentOppositions=[];
 for(let a=0;a<plans.length;a++)for(let b=a+1;b<plans.length;b++){
  const x=plans[a],y=plans[b],distance=comparePresets(x.draft,y.draft);if(!distance.nearIdentical)continue;
  const ta=x.report.intent.guitarTone,tb=y.report.intent.guitarTone;
  const opposed=(ta.gainCharacter==='clean')!==(tb.gainCharacter==='clean')||(ta.gainCharacter==='fuzz')!==(tb.gainCharacter==='fuzz')||ta.delay.enabled!==tb.delay.enabled;
  const bounded=x.report.unsupported.length>0||y.report.unsupported.length>0;
  const pair={a:x.id,b:y.id,opposed,explicitLimit:bounded,distance};nearPairs.push(pair);if(opposed&&!bounded)silentOppositions.push(pair);
 }
 const originalPlans=BENCHMARK_CASES.map(benchmarkPlan);
 const originalGroupAudit=baseline.originalGroups.map(g=>{const after=g.songs.map(label=>{const p=originalPlans.find(p=>p.report.intent.artist+' / '+p.report.intent.song+' / '+p.draft.variant===label);if(!p)throw Error('Original group case missing: '+label);return{label,chain:sonicRecipe(p.draft).chain.map(b=>b.block+':'+b.fxid),limits:p.report.unsupported};});return{before:g,after,newChains:new Set(after.map(p=>p.chain.join('|'))).size,disposition:after.some(p=>p.limits.length)?'Expanded algorithms; remaining specific approximations explicitly reported':'Expanded algorithms; no V2 fixture collapse'};});
 const summary={engine:ENGINE_VERSION,baselineCommit:baseline.sourceCommit,songs:new Set(rows.map(r=>r.intent.artist+'|'+r.intent.song)).size,cases:rows.length,datasetCases:rows.filter(r=>r.origin==='licensed-dataset').length,hypothesisCases:rows.filter(r=>r.origin==='authored-hypothesis').length,referenceParts:rows.filter(r=>r.variantKind==='song-reference').length,alternatives:rows.filter(r=>r.variantKind==='alternative').length,roundtrips:rows.filter(r=>r.roundtrip).length,exportableModels:CATALOG.models.filter(m=>m.canEnable).length,uniqueSonicRecipes:new Set(rows.map(r=>r.sonicHash)).size,beforeUniqueSonicRecipes:new Set(rows.map(r=>r.before.sonicHash)).size,unchangedSonicRecipes:rows.filter(r=>r.sonicHash===r.before.sonicHash).length,originalSuspiciousGroups:originalGroupAudit.length,currentOriginalBenchmarkGroups:portfolioDiagnostics(originalPlans).length,nearPairs:nearPairs.length,silentOppositions:silentOppositions.length,hardwareTests:0,listeningTests:0,liveAiCalls:0,liveAiCostUsd:0};
 const gate=rows.every(r=>r.roundtrip&&r.bytes===552)&&silentOppositions.length===0&&originalGroupAudit.length===6&&summary.songs>=30&&rows.length>=60;
 return{summary,gate,scope:'Software semantics and published mapping only. Reference uncertainty is retained. No measured sound similarity or hardware approval.',rows,nearPairs,silentOppositions,originalGroupAudit};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const report=await acceptance();await mkdir('evidence',{recursive:true});await writeFile('evidence/preset-engine-v3-acceptance.json',JSON.stringify(report)+'\n');await writeFile('evidence/preset-engine-v3-summary.json',JSON.stringify({summary:report.summary,gate:report.gate,scope:report.scope,originalGroupAudit:report.originalGroupAudit},null,2)+'\n');console.log('V3_ACCEPTANCE',JSON.stringify(report.summary));if(!report.gate)throw Error('V3 semantic gate failed; no production acceptance.');}
