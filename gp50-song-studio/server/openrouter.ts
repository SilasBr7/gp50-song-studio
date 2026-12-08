// SPDX-License-Identifier: GPL-3.0-only
import {compile,validateDraft,type Draft} from '../src/core/preset.ts';
import {songKey} from '../src/core/tone-library.ts';
import type {PlanInput} from '../src/core/generation.ts';
import {validateIntent,synthesize,evaluateQuality,type EngineReport} from '../src/core/tone-engine.ts';
import {aiCapabilityContext} from '../src/core/capabilities.ts';
import {intentSchema,RESEARCH_INSTRUCTIONS,RESEARCH_DOMAINS,SEARCH_PRICE_USD,RESEARCH_VERSION,researchHits,validResearch,type ResearchRecord} from './research.ts';
export type ModelInfo={id:string;inputPrice:number;outputPrice:number;verifiedAt:number};
export const MODELS_URL='https://openrouter.ai/api/v1/models';
export const CHAT_URL='https://openrouter.ai/api/v1/chat/completions';
export class ProviderError extends Error{readonly status=502;readonly code:string;constructor(status:number){super(`OpenRouter hat die Anfrage abgelehnt (HTTP ${status}). ${status===400?'Anfrageformat oder JSON-Schema prüfen.':status===401||status===403?'Zugang und Modellfreigabe prüfen.':status===402?'Guthaben prüfen.':'Providerstatus prüfen.'}`);this.code='OPENROUTER_HTTP_'+status;}}
export function providerDiagnostic(body:unknown,secrets:string[]=[]){
 const e=(body as {error?:{message?:unknown;metadata?:{raw?:unknown}}})?.error;
 const redact=(value:unknown)=>{
  let s=typeof value==='string'?value:'';
  for(const secret of secrets)if(secret)s=s.split(secret).join('[REDACTED]');
  return s.replace(/Bearer\s+\S+|sk-[\w-]+/gi,'[REDACTED]').replace(/https?:\/\/[^\s"<>]+/gi,'[URL]').slice(0,2000);
 };
 // Only provider error text, never arbitrary response fields, headers or prompts.
 return{message:redact(e?.message),upstream:redact(e?.metadata?.raw)};
}
export async function readJson(response:Response,maxBytes:number,context?:{phase:string;model:string;key:string}):Promise<unknown>{
 if(!response.ok){
  if(context){
   let body:unknown;try{body=await readJson(new Response(response.body),16384);}catch{/* Diagnostics must never mask the original HTTP failure. */}
   console.warn(JSON.stringify({event:'openrouter_error',phase:context.phase,model:context.model,httpStatus:response.status,...providerDiagnostic(body,[context.key])}));
  }else await response.body?.cancel();
  throw new ProviderError(response.status);
 }
 if(!response.body||Number(response.headers.get('content-length'))>maxBytes)throw Error('Provider-Antwort abgelehnt.');
 const reader=response.body.getReader(),chunks:Uint8Array[]=[];let size=0;
 try{while(true){const r=await reader.read();if(r.done)break;size+=r.value.length;if(size>maxBytes)throw Error('Provider-Antwort zu groß.');chunks.push(r.value);}return JSON.parse(Buffer.concat(chunks).toString('utf8'));}finally{await reader.cancel();}
}
export function parseModelList(input:unknown,model:string,maxInputPrice:number,maxOutputPrice:number,now=Date.now()):ModelInfo{
 const data=(input as {data?:unknown})?.data;if(!Array.isArray(data))throw Error('Modellliste ungültig.');
 const m=data.find(m=>m?.id===model);
 if(!m||!Array.isArray(m.supported_parameters)||!['response_format','structured_outputs','max_tokens'].every(p=>m.supported_parameters.includes(p)))throw Error('Modell fehlt oder unterstützt kein Structured Output.');
 if(typeof m.pricing?.prompt!=='string'||typeof m.pricing?.completion!=='string'||!m.pricing.prompt.trim()||!m.pricing.completion.trim())throw Error('Modellpreise fehlen.');
 const inputPrice=Number(m.pricing.prompt),outputPrice=Number(m.pricing.completion);
 if(!Number.isFinite(inputPrice)||!Number.isFinite(outputPrice)||inputPrice<0||outputPrice<0||inputPrice*1e6>maxInputPrice||outputPrice*1e6>maxOutputPrice||m.pricing?.overrides?.length)throw Error('Modellpreise nicht freigegeben.');
 if(['request'].some(k=>Number(m.pricing?.[k]??0)>0))throw Error('Zusatzpreise nicht freigegeben.');
 return{id:model,inputPrice,outputPrice,verifiedAt:now};
}
export class OpenRouter{
 private info?:ModelInfo;
 private config:{key:string;model:string;timeoutMs:number;maxInputPrice:number;maxOutputPrice:number;researchEnabled?:boolean;correctionPasses?:number};private fetcher:typeof fetch;
 constructor(config:OpenRouter['config'],fetcher:typeof fetch=fetch){this.config=config;this.fetcher=fetcher;}
 async checkAccess(){
  const response=await this.fetcher('https://openrouter.ai/api/v1/key',{headers:{Authorization:'Bearer '+this.config.key},redirect:'error',signal:AbortSignal.timeout(this.config.timeoutMs)});
  const data=await readJson(response,16384) as {data?:unknown};if(!data?.data||typeof data.data!=='object')throw Error('Provider-Status ungültig.');return{ready:true};
 }
 async model():Promise<ModelInfo>{
  if(this.info&&Date.now()-this.info.verifiedAt<3600000)return this.info;
  const response=await this.fetcher(MODELS_URL,{redirect:'error',signal:AbortSignal.timeout(this.config.timeoutMs)});
  this.info=parseModelList(await readJson(response,5_000_000),this.config.model,this.config.maxInputPrice,this.config.maxOutputPrice);return this.info;
 }
 analysisRequest(input:PlanInput,cached?:ResearchRecord){
 const search=!!this.config.researchEnabled&&!validResearch(cached);
 return{model:this.config.model,messages:[{role:'system',content:RESEARCH_INSTRUCTIONS+' Device planning context (capability facts, never recording evidence): '+JSON.stringify(aiCapabilityContext())+(search?' Perform exactly one targeted search for artist/song recording guitar rig, effects and requested section. Search is required; lack of reliable evidence must be stated.':' No web search is available. Use cached excerpts if supplied; otherwise mark model knowledge unverified.')},{role:'user',content:JSON.stringify({...input,...(validResearch(cached)?{retrievedEvidence:cached.hits}:{})})}],response_format:{type:'json_schema',json_schema:{name:'tone_analysis',strict:true,schema:intentSchema(input)}},provider:{require_parameters:true,allow_fallbacks:false,data_collection:'deny',max_price:{prompt:this.config.maxInputPrice,completion:this.config.maxOutputPrice}},...(search?{tools:[{type:'openrouter:web_search',parameters:{engine:'exa',mode:'instant',max_uses:1,max_results:5,max_total_results:5,max_characters:1500,allowed_domains:RESEARCH_DOMAINS}}],max_tool_calls:1}:{}),max_tokens:2500,temperature:0.2,stream:false};
 }
 async quote(input:PlanInput,cached?:ResearchRecord){
 const model=await this.model(),analysisRequest=this.analysisRequest(input,cached),searchReservedUsd='tools' in analysisRequest?SEARCH_PRICE_USD*1.1:0;
 // Reserve the single analysis completion plus bounded provider web-search costs before payment.
 const analysisReservedUsd=((Buffer.byteLength(JSON.stringify(analysisRequest))+40000)*model.inputPrice+2500*model.outputPrice)*1.1+searchReservedUsd;
 return{model,analysisRequest,cached:validResearch(cached)?cached:undefined,searchReservedUsd,analysisReservedUsd,reservedUsd:analysisReservedUsd};
 }
 private async completion(request:unknown,model:ModelInfo,reservedUsd:number,maxTokens:number){
 const response=await this.fetcher(CHAT_URL,{method:'POST',redirect:'error',signal:AbortSignal.timeout(this.config.timeoutMs),headers:{'Content-Type':'application/json',Authorization:'Bearer '+this.config.key},body:JSON.stringify(request)});
 const phase=(request as {response_format?:{json_schema?:{name?:string}}}).response_format?.json_schema?.name??'completion';
 const data=await readJson(response,100000,{phase,model:model.id,key:this.config.key}) as {model?:string;choices?:{finish_reason?:string;message?:{content?:unknown;refusal?:unknown;annotations?:unknown}}[];usage?:{prompt_tokens?:number;completion_tokens?:number;cost?:number;server_tool_use?:{web_search_requests?:number}}};
 const choice=data.choices?.[0];if(data.model!==model.id||data.choices?.length!==1||choice?.finish_reason!=='stop'||choice.message?.refusal||typeof choice.message?.content!=='string')throw Error('KI-Ausgabe unvollständig oder abgelehnt.');
 const u=data.usage;if(!u||![u.prompt_tokens,u.completion_tokens].every(v=>typeof v==='number'&&Number.isInteger(v)&&v>=0)||u.completion_tokens!>maxTokens)throw Error('Usage fehlt oder ungültig.');
 if(u.cost!==undefined&&(!Number.isFinite(u.cost)||u.cost<0||u.cost>reservedUsd))throw Error('Kosten überschreiten die Reservierung. KI gesperrt.');
 return{body:JSON.parse(choice.message.content),annotations:choice.message.annotations,inputTokens:u.prompt_tokens!,outputTokens:u.completion_tokens!,costUsd:u.cost??null,searches:u.server_tool_use?.web_search_requests};
 }
 async generate(input:PlanInput,quote:Awaited<ReturnType<OpenRouter['quote']>>,onAnalysis?:(record:ResearchRecord)=>Promise<void>):Promise<{draft:Draft;report:EngineReport;inputTokens:number;outputTokens:number;costUsd:number|null}>{
 let phase='tone_analysis';
 try{
  const analysis=await this.completion(quote.analysisRequest,quote.model,quote.analysisReservedUsd,2500);
  phase='intent_validation';
  if(!analysis.body||Object.keys(analysis.body).join(',')!=='intent')throw Error('KI-Analyseschema ungültig.');
  // Model-authored source URLs are ignored; only provider-attested annotations may become references.
  const intent=validateIntent({...analysis.body.intent,references:[]});
  if(intent.song!==input.title||intent.artist!==input.artist||intent.role!==input.variant)throw Error('Analyse gehört zu anderem Song/Part.');
  const searched=quote.searchReservedUsd>0;
  if(searched&&analysis.searches!==undefined&&(!Number.isInteger(analysis.searches)||analysis.searches<0||analysis.searches>1))throw Error('Recherche-Nutzung außerhalb des reservierten Limits.');
  const hits=quote.cached?.hits??(searched&&analysis.searches===1?researchHits(analysis.annotations):[]);
  intent.references=hits.map(h=>({url:h.url,origin:'research',context:'unspecified'}));
  const research:ResearchRecord={version:RESEARCH_VERSION,fetchedAt:quote.cached?.fetchedAt??Date.now(),status:hits.length?'retrieved':searched?'failed':'disabled',hits,intent};
  if(!hits.length)intent.uncertainties.push(searched?'Recherche ohne nachweisbare zulässige Treffer; nur Modellwissen.':'Webrecherche deaktiviert oder ohne Budget; nur Modellwissen.');
  validateIntent(intent);
  if(onAnalysis)await onAnalysis(research);
  phase='v3_synthesis';
  const canonical=synthesize(intent,songKey(input.title,input.artist));
  phase='draft_validation';
  const draft=validateDraft(canonical.draft);
  if(draft.songId!==songKey(input.title,input.artist)||draft.variant!==input.variant||draft.output!=='pa')throw Error('Song/Variante stimmen nicht überein.');
  phase='compilation';
  compile(draft);
  phase='accounting';
  const report:EngineReport={...canonical.report,matches:canonical.report.matches.map(m=>({...m,selected:draft.blocks.find(b=>b.block===m.block&&b.enabled)?.modelKey??null})),draftSignature:JSON.stringify(draft),quality:evaluateQuality(intent,draft),research:research.status==='retrieved'?'retrieved':research.status==='failed'?'failed':'disabled'};
  const tokenCost=analysis.inputTokens*quote.model.inputPrice+analysis.outputTokens*quote.model.outputPrice;
  if(tokenCost+quote.searchReservedUsd>quote.reservedUsd||analysis.costUsd!==null&&analysis.costUsd>quote.reservedUsd)throw Error('Gesamtkosten überschreiten Reservierung.');
  return{draft,report,inputTokens:analysis.inputTokens,outputTokens:analysis.outputTokens,costUsd:analysis.costUsd};
 }catch(error){
  // Fixed phase and error class only: no provider body, user metadata, URLs or credentials.
  if(!(error instanceof ProviderError))console.warn(JSON.stringify({event:'gp50_generation_failure',phase,kind:error instanceof SyntaxError?'syntax':error instanceof TypeError?'type':'validation'}));
  throw error;
 }
 }
}

