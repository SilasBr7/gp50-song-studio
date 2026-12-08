// SPDX-License-Identifier: GPL-3.0-only
import {applyReviewedEvidence} from './reviewed-evidence.ts';
import {BLOCKS,CATALOG,modelFor,type Catalog,type Block} from './catalog.ts';
import {initialDraft,validateDraft,compile,type Draft,type Variant} from './preset.ts';
import {INVENTORY_VERSION,referenceFor,type ReferenceModel} from './reference-catalog.ts';
import {bindingFor,rankModels} from './model-matcher.ts';
import {resolveEffectConflicts,planSignalPath,gainStaging} from './capabilities.ts';
export const ENGINE_VERSION='tone-engine-4.0.0',ANALYSIS_VERSION='tone-intent-4';
export type AmpFamily='fender'|'vox'|'marshall'|'mesa'|'5150'|'orange'|'diezel'|'jazz'|'boutique'|'unknown';
export type EffectFamily='compressor'|'boost'|'overdrive'|'distortion'|'fuzz'|'wah'|'octave'|'pitch'|'detune'|'chorus'|'flanger'|'phaser'|'vibe'|'rotary'|'vibrato'|'tremolo';
export type ToneReference={url:string;origin:'dataset'|'research';context:'recording'|'live'|'unspecified'};
export type ToneIntent={version:1;song:string;artist:string;section:string;role:Variant;variantKind:'song-reference'|'alternative';genre:string;era:string;originalGear:string[];pickup:string;guitarTone:{gainCharacter:'clean'|'crunch'|'distortion'|'fuzz';gain:number;ampFamily:AmpFamily;cabinetCharacter:'combo'|'4x12';eqProfile:{bass:number;mid:number;treble:number;presence:number};compression:'low'|'medium'|'high';sustain:'low'|'medium'|'high';dynamics:'open'|'compressed';effects:EffectFamily[];delay:{enabled:boolean;style:'digital'|'analog'|'tape';bpm:number|null;subdivision:'quarter'|'dotted-eighth';timeMs:number|null;mix:number;feedback:number};reverb:{style:'dry'|'room'|'hall'|'plate'|'spring'|'ambient';mix:number;decay:number}};references:ToneReference[];uncertainties:string[]};
export type ToneSource={song:string;artist:string;genre:string;era:string;tone_type:string;part:string;amp_settings:Record<string,number>;original_gear:{amp:string;guitar:string;notes:string};effects:string[];pickup:string;confidence:number|string;sources:string[];url:string};
export const EFFECT_RULES:[EffectFamily,RegExp][]=[['compressor',/compress|\bcomp\b/i],['boost',/\bboost\b|micro.?amp|ep.?booster/i],['overdrive',/tube.?screamer|ts.?808|ts.?9|overdrive|\bod\b/i],['distortion',/\brat\b|distortion|ds.?1|ds.?2|dist\b/i],['fuzz',/fuzz|big.?muff|red.?haze/i],['wah',/wah|cry.?baby|envelope.?filter/i],['octave',/octav|octa\b/i],['pitch',/pitch|whammy|harmoniz/i],['detune',/detun/i],['chorus',/\bchorus\b|small.?clone|ce.?[12]/i],['flanger',/flang|electric.?mistress/i],['phaser',/phas|phase.?90/i],['vibe',/uni.?vibe|micro.?vibe/i],['rotary',/rotary|rotating speaker|leslie|roto/i],['vibrato',/vibrato/i],['tremolo',/tremolo|tremulator/i]];
export const matchEffects=(terms:string[])=>EFFECT_RULES.filter(([,re])=>terms.some(t=>re.test(t))).map(([family])=>family);
const clamp=(n:number,min=0,max=10)=>Math.min(max,Math.max(min,n));
export function publicSource(url:string){try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.hostname.includes('.')&&!/^(?:\d+\.|\[)|(?:^|\.)(?:localhost|local|internal|test|invalid)$/.test(u.hostname)&&url.length<=2000;}catch{return false;}}
export function ampFamily(text:string):AmpFamily{const patterns=[['mesa',/mesa|rectif|mark.?ii|mark.?iv|mark.?v|boogie/i],['5150',/5150|6505/i],['diezel',/diezel|vh.?4/i],['orange',/orange|rockerverb/i],['vox',/vox|ac.?30/i],['marshall',/marshall|jcm|jtm|jmp/i],['jazz',/jazz.?chorus|jc.?120|roland/i],['fender',/fender|twin|bassman|tweed|deluxe/i],['boutique',/matchless|bad.?cat|soldano|bogner|hiwatt|two.?rock|dumble/i]] as [AmpFamily,RegExp][];return patterns.map(([family,re])=>({family,index:text.search(re)})).filter(p=>p.index>=0).sort((a,b)=>a.index-b.index)[0]?.family??'unknown';}
export function intentFromSources(song:string,artist:string,role:Variant,tones:ToneSource[]=[]):ToneIntent{
 const candidates=tones.filter(t=>role==='lead'?/solo|lead/i.test(t.part):role==='clean'?t.tone_type==='clean':!/solo|lead/i.test(t.part));
 const source=candidates[0]??tones[0],alternative=!candidates.length,gear=source?.original_gear;
 // A requested lead is a role, not evidence of distortion. Preserve the source
 // character when creating an explicitly labelled alternative from a clean riff.
 const clean=role==='clean'||source?.tone_type==='clean',gain=clean?Math.min(source?.amp_settings.gain??2.2,3.8):source?.amp_settings.gain??(role==='lead'?6:5);
 const effects=matchEffects(source?.effects??[]).filter(e=>(!clean||!['distortion','fuzz','overdrive'].includes(e))&&!(gain<=5.5&&/no pedals|straight into|not a high.gain/i.test((gear?.notes??'')+' '+(gear?.amp??''))&&['distortion','overdrive','boost'].includes(e)));
 if(gear){for(const sentence of gear.notes.split(/[.!?;]/)){if(/\bno\b|\bnot\b|without|later|touring/i.test(sentence)||!/big.?muff|fuzz.?face|fuzz.?factory|cry.?baby|small.?clone|phase.?90|electric.?mistress|tube.?screamer|micro.?amp|ep.?booster/i.test(sentence))continue;for(const e of matchEffects([sentence]))if(!effects.includes(e)&&(!clean||!['distortion','fuzz','overdrive'].includes(e)))effects.push(e);}}
 if(effects.includes('fuzz')){const n=effects.indexOf('distortion');if(n>=0)effects.splice(n,1);}
 if(!clean&&gear&&/big.?muff|fuzz.?face/i.test(gear.notes)){if(!effects.includes('fuzz'))effects.push('fuzz');const generic=effects.indexOf('distortion');if(generic>=0)effects.splice(generic,1);}
 if(/chorus.{0,50}preamp mode/i.test(gear?.notes??'')){const n=effects.indexOf('chorus');if(n>=0)effects.splice(n,1);}
 const delayText=(source?.effects??[]).join(' '),notes=gear?.notes??'',delayOn=/delay|echo/i.test(delayText);
 const timing=delayText+' '+notes,tempo=timing.match(/(?:bpm|tempo)\s*[:=~]?\s*(\d{2,3})|\b(\d{2,3})\s*bpm/i),bpm=tempo?Number(tempo[1]??tempo[2]):null;
 const times=[...timing.matchAll(/(\d{2,4})(?:\s*[-–]\s*(\d{2,4}))?\s*ms\b/gi)].map(m=>({value:m[2]?(Number(m[1])+Number(m[2]))/2:Number(m[1]),range:!!m[2]}));
 const dotted=/dotted.?eighth|dotted.?8|punktiert/i.test(timing),ms=times.length?(dotted?times.reduce((a,b)=>a.value>b.value?a:b):times[0]):null,family=ampFamily(gear?.amp??''),eq=source?.amp_settings??{};
 const references=source?[source.url,...source.sources].filter(publicSource).slice(0,15).map(url=>({url,origin:'dataset' as const,context:'unspecified' as const})):[];
 return applyReviewedEvidence({version:1,song,artist,section:source&&!alternative?source.part:role+' variation',role,variantKind:alternative?'alternative':'song-reference',genre:source?.genre??'',era:source?.era??'',originalGear:gear?[gear.amp,gear.guitar,gear.notes]:[],pickup:source?.pickup??'',guitarTone:{gainCharacter:effects.includes('fuzz')?'fuzz':clean?'clean':gain>5.5?'distortion':'crunch',gain,ampFamily:family,cabinetCharacter:/4\s*[x×]\s*12/i.test((gear?.amp??'')+' '+notes)||!clean&&(gain>6||['mesa','5150','diezel','marshall'].includes(family))?'4x12':'combo',eqProfile:{bass:eq.bass??5,mid:role==='lead'?Math.max(6,eq.mid??5):eq.mid??5,treble:eq.treble??5,presence:eq.presence??5},compression:clean?'low':gain>6?'high':'medium',sustain:role==='lead'?'high':'medium',dynamics:clean?'open':'compressed',effects,delay:{enabled:delayOn,style:/tape|echoplex|space.?echo/i.test(delayText)?'tape':/analog|carbon.?copy|memory.?man/i.test(delayText)?'analog':'digital',bpm:bpm&&bpm>=40&&bpm<=260?bpm:null,subdivision:dotted?'dotted-eighth':'quarter',timeMs:ms?clamp(Math.round(ms.value),1,1000):null,mix:delayOn?(dotted?30:19):0,feedback:dotted?38:24},reverb:{style:(eq.reverb??0)===0||/no (?:amp )?reverb|no evidence of [^.]*reverb/i.test(notes)?'dry':/ambient|shoegaze/i.test(source?.genre??'')?'ambient':/spring/i.test(delayText)?'spring':/plate/i.test(delayText)?'plate':/hall|church/i.test(delayText)?'hall':clean?'hall':'room',mix:/no (?:amp )?reverb|no evidence of [^.]*reverb/i.test(notes)?0:clamp((eq.reverb??0)*(clean?4:2),0,30),decay:clean?55:25}},references,uncertainties:[...(alternative?['Diese Rolle ist nicht durch einen passenden Datensatz-Part belegt; musikalische Alternative.']:[]),...(source?['Datensatzquellen nicht inhaltlich nachgeprüft; Confidence '+source.confidence+' ist keine eigene Verifikation.']:['Keine Songreferenz vorhanden.']),...(delayOn&&ms?.range?['Delayzeit aus einem genannten Bereich gemittelt; keine belegte exakte Studioeinstellung.']:[]),...(delayOn&&!ms&&!bpm?['Delaytempo/-zeit nicht belegt; konservativer Startwert.']:[])]});
}
const FAMILIES:AmpFamily[]=['fender','vox','marshall','mesa','5150','orange','diezel','jazz','boutique','unknown'];
export function validateIntent(value:unknown):ToneIntent{
 const exact=(v:unknown,keys:string[])=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===[...keys].sort().join('|'),i=value as ToneIntent;
 if(!exact(i,['version','song','artist','section','role','variantKind','genre','era','originalGear','pickup','guitarTone','references','uncertainties'])||i.version!==1||!['clean','rhythm','lead'].includes(i.role)||!['song-reference','alternative'].includes(i.variantKind)||new TextEncoder().encode(JSON.stringify(i)).length>24000)throw Error('ToneIntent: ungültige Form.');
 for(const s of [i.song,i.artist,i.section,i.genre,i.era,i.pickup])if(typeof s!=='string'||s.length>500)throw Error('ToneIntent: Textgrenze.');
 for(const arr of [i.originalGear,i.uncertainties])if(!Array.isArray(arr)||arr.length>20||arr.some(s=>typeof s!=='string'||s.length>2500))throw Error('ToneIntent: Textliste.');
 const t=i.guitarTone;if(!exact(t,['gainCharacter','gain','ampFamily','cabinetCharacter','eqProfile','compression','sustain','dynamics','effects','delay','reverb'])||!FAMILIES.includes(t.ampFamily)||!['clean','crunch','distortion','fuzz'].includes(t.gainCharacter)||!['combo','4x12'].includes(t.cabinetCharacter)||!['low','medium','high'].includes(t.compression)||!['low','medium','high'].includes(t.sustain)||!['open','compressed'].includes(t.dynamics))throw Error('ToneIntent: Klangziel.');
 if(![t.gain,...Object.values(t.eqProfile??{})].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=10)||!exact(t.eqProfile,['bass','mid','treble','presence']))throw Error('ToneIntent: Gain/EQ.');
 if(!Array.isArray(t.effects)||t.effects.length>20||t.effects.some(e=>!EFFECT_RULES.some(([f])=>f===e)))throw Error('ToneIntent: Effektfamilie.');
 if(t.gainCharacter==='fuzz'&&!t.effects.includes('fuzz')||t.gainCharacter==='clean'&&t.effects.some(e=>['fuzz','distortion','overdrive'].includes(e)))throw Error('ToneIntent: Gain-Charakter und Pedale widersprechen sich.');
 const d=t.delay,r=t.reverb;if(!exact(d,['enabled','style','bpm','subdivision','timeMs','mix','feedback'])||!exact(r,['style','mix','decay'])||typeof d.enabled!=='boolean'||!['digital','analog','tape'].includes(d.style)||!['quarter','dotted-eighth'].includes(d.subdivision)||!(d.bpm===null||Number.isInteger(d.bpm)&&d.bpm>=40&&d.bpm<=260)||!(d.timeMs===null||Number.isFinite(d.timeMs)&&d.timeMs>=1&&d.timeMs<=1000)||![d.mix,d.feedback].every(v=>Number.isFinite(v)&&v>=0&&v<=60)||!['dry','room','hall','plate','spring','ambient'].includes(r.style)||!Number.isFinite(r.mix)||r.mix<0||r.mix>40||!Number.isFinite(r.decay)||r.decay<0||r.decay>100)throw Error('ToneIntent: Delay/Hall.');
 if(!Array.isArray(i.references)||i.references.length>20||i.references.some(r=>!exact(r,['url','origin','context'])||!publicSource(r.url)||!['research','dataset'].includes(r.origin)||!['recording','live','unspecified'].includes(r.context)))throw Error('ToneIntent: Quellen.');
 return structuredClone(i);
}
export type ModelMatch={block:Block;desired:string;selected:string|null;exact:boolean;reason:string};
export type QualityReport={formatValidated:boolean;fixtureProfileValidated:boolean;musicallyPlausible:boolean;sourceBased:boolean;hardwareTested:false;listeningTested:false;issues:string[]};
export type EngineReport={version:string;analysisVersion:string;inventoryVersion:string;draftSignature:string;intent:ToneIntent;matches:ModelMatch[];unsupported:string[];rationale:string[];quality:QualityReport;research:'dataset'|'retrieved'|'disabled'|'failed'|'model-knowledge'};
export function desiredModels(i:ToneIntent):ReferenceModel[]{
 const t=i.guitarTone,amps:Record<AmpFamily,string>={fender:t.gainCharacter==='clean'?'Dark Twin':'Tweedy',vox:t.gainCharacter==='clean'?'Foxy 30N':'Foxy 30TB',marshall:t.gain<5?'UK 45':'UK 800',mesa:t.gainCharacter==='clean'?'L-Star CL':t.gain>7?'Mess DualM':'Mess DualV','5150':'EV 51',orange:'Juice R100',diezel:'Dizz VH',jazz:'J-120 CL',boutique:t.gain>6?'Bog RedV':'Match CL',unknown:rankModels(i,'AMP')[0]?.model.officialName??'Dark Twin'};
 const gear=i.originalGear[0]??'';
 if(t.ampFamily==='fender'&&/bassman/i.test(gear))amps.fender='Bellman 59N';
 if(t.ampFamily==='marshall'&&/plexi|super.?lead|jmp/i.test(gear))amps.marshall='UK 50JP';
 if(t.ampFamily==='marshall'&&/jtm.?45/i.test(gear))amps.marshall='UK 45';
 if(t.ampFamily==='boutique'&&/soldano|slo.?100/i.test(gear))amps.boutique=t.gain>6?'Solo100 LD':'Solo100 OD';
 if(t.ampFamily==='mesa'&&/rectif|dual/i.test(gear)&&/vintage/i.test(gear))amps.mesa='Mess DualV';
 if(t.ampFamily==='diezel'&&/ch.?4|channel.?4/i.test(gear))amps.diezel='Dizz VH+';
 // Specific original equipment wins over a broad/unknown family, including newly bound models.
 let amp=amps[t.ampFamily];
 const specific:[RegExp,string][]=[[/engl.{0,20}savage|savage.?120/i,'Eagle 120'],[/powerball/i,'Power LD'],[/friedman|brown.?eye|\bhbe\b/i,'Flagman+'],[/supro.{0,20}dual/i,'SUPDual OD'],[/dr\.?\s*z|maz.?38/i,'Z38 OD'],[/bad.?cat|hot.?cat/i,'Bad-KT OD'],[/laney.{0,30}(?:supergroup|klipp)/i,'UK 50JP'],[/acoustic preamp|\bac pre1\b/i,'AC Pre1'],[/\bac pre2\b/i,'AC Pre2']];
 amp=specific.find(([re])=>re.test(gear))?.[1]??amp;
 const cab=/^AC Pre/.test(amp)?'AC':t.cabinetCharacter==='4x12'?(/Eagle|Power LD/.test(amp)?'Eagle 4x12':/^Solo100/.test(amp)?'Solo 4x12':amp==='Bog RedV'?'Bog 4x12':({mesa:'Mess 4x12',orange:'Juice 4x12',diezel:'Dizz 4x12','5150':'EV 4x12'} as Partial<Record<AmpFamily,string>>)[t.ampFamily]??'UK GRN 4x12'):t.ampFamily==='vox'?'Foxy 2x12':t.ampFamily==='jazz'?'J-120 2x12':amp==='SUPDual OD'?'SUP Star 2x12':amp==='L-Star CL'?'L-Star 1x12':'Dark Twin 2x12';
 const fx:Record<EffectFamily,[Block,string]>={compressor:['PRE','COMP'],boost:['PRE','Micro Boost'],overdrive:['DST','Green OD'],distortion:['DST','Darktale'],fuzz:['DST','Sora Fuzz'],wah:['PRE','C-Wah'],octave:['PRE','OCTA'],pitch:['PRE','Pitch'],detune:['PRE','Detune'],chorus:['MOD','A-Chorus'],flanger:['MOD','Jet'],phaser:['MOD','O-Phase'],vibe:['MOD','M-Vibe'],rotary:['MOD','V-Roto'],vibrato:['MOD','Vibrato'],tremolo:['MOD','Bias Trem']};
 const pedalGear=i.originalGear.join(' ');
 if(/boss.{0,12}ds.?1|\bds.?1\b/i.test(pedalGear))fx.distortion=['DST','SM Dist'];
 if(/\bsd.?1\b|super overdrive/i.test(pedalGear))fx.overdrive=['DST','Super OD'];
 if(/ep.?booster|xotic.{0,8}ep/i.test(pedalGear))fx.boost=['PRE','Boost'];
 if(/red haze|silicon.{0,20}fuzz/i.test(pedalGear))fx.fuzz=['DST','Red Haze'];
 if(/distortion\+|distortion plus/i.test(pedalGear))fx.distortion=['DST','Plustortion'];
 if(/crunch.?box/i.test(pedalGear))fx.distortion=['DST','La Charger'];
 if(/keeley|\bc4\b/i.test(pedalGear))fx.compressor=['PRE','COMP4'];
 if(/bb.?preamp/i.test(pedalGear))fx.boost=['PRE','B-Boost'];
 if(t.effects.includes('wah')&&/envelope|auto.?wah/i.test(i.originalGear.join(' ')))fx.wah=['PRE','Toucher'];
 return[referenceFor(amp,'AMP'),referenceFor(cab,'CAB'),...[...t.effects].sort((a,b)=>Number(b==='fuzz')-Number(a==='fuzz')).map(e=>referenceFor(fx[e][1],fx[e][0])),...(t.delay.enabled?[referenceFor(t.delay.style==='tape'?'Tape':t.delay.style==='analog'?'Analog':'Pure','DLY')]:[]),...(t.reverb.mix>0?[referenceFor(t.reverb.style==='hall'?'Hall':t.reverb.style==='spring'?'Spring':t.reverb.style==='ambient'?'Deepsea':t.reverb.style==='plate'?'Plate':'Room','RVB')]:[])].filter((m):m is ReferenceModel=>!!m);
}
export function synthesize(input:ToneIntent,songId:string,catalog:Catalog=CATALOG):{draft:Draft;report:EngineReport}{
 const intent=validateIntent(input),t=intent.guitarTone,d=initialDraft(songId,catalog),unsupported:string[]=[],rationale:string[]=[];
 d.variant=intent.role;d.shortName=((intent.song.normalize('NFKD').replace(/[^a-zA-Z0-9 ]/g,'').trim().slice(0,6)||'Tone')+' '+({clean:'Cln',rhythm:'Rhy',lead:'Ld'}[intent.role])).slice(0,10);d.bpm=t.delay.bpm??120;
 const effects=resolveEffectConflicts(intent);unsupported.push(...effects.omitted);
 const plannedIntent=structuredClone(intent);plannedIntent.guitarTone.effects=effects.selected;
 const wanted=desiredModels(plannedIntent),matches:ModelMatch[]=[],chosen=new Map<Block,string>();
 // Musical targets are chosen BEFORE device availability. Never use a fixture
 // template as the musical starting point or substitute RAT for an amp/fuzz.
 for(const target of wanted){
  if(chosen.has(target.block)){unsupported.push('Blockkonflikt '+target.block+': '+target.officialName+' kann nicht zusätzlich aktiv sein.');matches.push({block:target.block,desired:target.officialName,selected:null,exact:false,reason:'Nur ein Modell pro Block; zuerst genannter charakteristischer Effekt hat Vorrang.'});continue;}
  let selected=bindingFor(target.key,catalog),exact=!!selected;
  if(!selected){const fallback=rankModels(intent,target.block).find(c=>bindingFor(c.model.key,catalog));selected=fallback?bindingFor(fallback.model.key,catalog):undefined;exact=false;}
  if(selected)chosen.set(target.block,selected.key);
  matches.push({block:target.block,desired:target.officialName,selected:selected?.key??null,exact,reason:exact?'Explizite FXID und Parameterplätze im veröffentlichten Suite-Mapping; Software-Roundtrip, kein Gerätetest.':'Zielmodell nicht gebunden; unterstützte Alternative oder Auslassung ausdrücklich prüfen.'});
  if(!exact)unsupported.push(target.block+' '+target.officialName+': '+(selected?'nur Annäherung durch '+selected.title:'nicht exportierbar')+'.');
 }
 if(!chosen.has('AMP')||!chosen.has('CAB'))throw Error('Kein belegtes AMP/CAB-Paar verfügbar. Keine automatische Songfreigabe.');
 const fuzz=t.gainCharacter==='fuzz',staging=gainStaging(plannedIntent),gain=staging.ampGain;d.volume=staging.volume;
 const time=t.delay.timeMs??(t.delay.bpm?60000/t.delay.bpm*(t.delay.subdivision==='dotted-eighth'?0.75:1):380);
 const values:Record<string,number>={Gain:gain,'Gain 1':gain,'Gain 2':gain,Level:staging.level,Bass:t.eqProfile.bass*10,Mitten:t.eqProfile.mid*10,Höhen:t.eqProfile.treble*10,Presence:t.eqProfile.presence*10,Tone:t.eqProfile.treble*10,'Tone 1':t.eqProfile.treble*10,'Tone 2':t.eqProfile.treble*10,'Tone Cut':100-t.eqProfile.treble*10,Bright:t.gainCharacter==='clean'&&t.eqProfile.treble>6?1:0};
 function apply(block:Block,key:string,on:boolean,controls:Record<string,number>={}){
  const m=modelFor(catalog,key);if(!m||m.block!==block||on&&!m.canEnable)throw Error('Nicht unterstütztes Modell: '+key);
  const b=d.blocks.find(b=>b.block===block)!;b.modelKey=key;b.enabled=on;
  b.params=m.params.map(p=>Math.fround(clamp(Math.round(((controls[p.label]??p.default)-p.min)/p.step)*p.step+p.min,p.min,p.max)));
  for(const p of m.params)if(controls[p.label]!==undefined&&(controls[p.label]<p.min||controls[p.label]>p.max))unsupported.push(block+' '+p.label+': Ziel '+controls[p.label]+' auf dokumentierten Teilbereich '+p.min+'–'+p.max+' begrenzt.');
 }
 apply('AMP',chosen.get('AMP')!,true,values);apply('CAB',chosen.get('CAB')!,true,{Level:48});
 const dst=chosen.get('DST');if(dst)apply('DST',dst,true,{Gain:t.effects.includes('overdrive')?8+t.gain*1.5:t.gain*9,Fuzz:t.gain*10,Tone:t.eqProfile.treble*10,Filter:100-t.eqProfile.treble*10,Level:fuzz?42:46});
 const pre=chosen.get('PRE');if(pre)apply('PRE',pre,true,{Gain:25,Sustain:t.compression==='high'?60:t.compression==='medium'?35:20,Level:48,Mix:50,Position:50});
 apply('NR','gate',t.gainCharacter==='distortion'&&!fuzz,{Schwelle:Math.round(12+t.gain*2)});
 apply('EQ','eq',true,{Bass:(t.eqProfile.bass-5)*1.5,'Low Mid':t.cabinetCharacter==='4x12'?-2:0,Mid:(t.eqProfile.mid-5)*1.5,'High Mid':intent.role==='lead'?2:0,Treble:(t.eqProfile.treble-5)*1.5,'125Hz':(t.eqProfile.bass-5)*1.5,'400Hz':t.cabinetCharacter==='4x12'?-2:0,'800Hz':(t.eqProfile.mid-5)*1.5,'1.6kHz':intent.role==='lead'?2:0,'4kHz':(t.eqProfile.treble-5)*1.5,Level:48});
 const mod=chosen.get('MOD');if(mod)apply('MOD',mod,true,{Tiefe:t.gainCharacter==='clean'?50:35,Rate:t.effects.includes('tremolo')?3.5:t.effects.includes('flanger')?0.3:0.7,Tone:55,Level:48});
 const delay=chosen.get('DLY');if(delay)apply('DLY',delay,true,{Mix:t.delay.mix,'Zeit · ms':time,Feedback:t.delay.feedback,Sync:0,Trail:0});
 const reverb=chosen.get('RVB');if(reverb)apply('RVB',reverb,true,{Mix:t.reverb.mix,Decay:t.reverb.decay,Damp:55,Trail:0});
 if(t.ampFamily==='boutique'&&/dumble|two.?rock|hc.?30/i.test(intent.originalGear.join(' ')))unsupported.push('Originalamp nicht als exaktes GP-50-Modell vorhanden: '+modelFor(catalog,chosen.get('AMP')!)!.title+' ist eine dynamische Familienannäherung.');
 if(t.ampFamily==='mesa'&&/mark|studio preamp/i.test(intent.originalGear[0]??''))unsupported.push('Mesa-Mark-/Studio-Preamp-Ziel wird nur durch eine andere Mesa-Familie angenähert; Rectifier/Lone Star sind kein identischer Amp.');
 if(t.ampFamily==='marshall'&&/major|super bass/i.test(intent.originalGear[0]??''))unsupported.push('Marshall Major/Super Bass nicht exakt abgedeckt; britische Ampfamilie ist eine Annäherung.');
 if(/laney.{0,30}(?:supergroup|klipp)/i.test(intent.originalGear[0]??''))unsupported.push('Laney Supergroup/Klipp ist nicht nativ modelliert: UK 50JP ist eine britische Non-Master-Annäherung, kein identischer Laney.');
 if(/rangemaster|treble.?boost/i.test(intent.originalGear.join(' ')))unsupported.push('Treble Booster: Micro Boost/EP-Boost ist kein Rangemaster-Modell; Frequenzgang und Verzerrungsreaktion sind nur näherungsweise abgedeckt.');
 if(fuzz&&/fuzz.?factory/i.test(intent.originalGear.join(' ')))unsupported.push('Fuzz Factory: Sora Fuzz/Fuzz Face bildet Gate, Oszillation und variable Schaltung nicht vollständig ab.');
 if(fuzz&&/big.?muff/i.test(intent.originalGear.join(' ')))unsupported.push('Big Muff wird durch Fuzz-Face-Familie angenähert: andere Fuzz-Topologie, kein identischer Muff-Sound. SnapTone mit belegtem Capture wäre genauer.');
 if(t.delay.enabled&&/dual.?delay|short slapback[^.]{0,130}feeding/i.test(intent.originalGear.join(' ')))unsupported.push('Referenz nennt zwei Delaystufen; GP-50 hat einen DLY-Block. Die rhythmische lange Stufe wird umgesetzt, zweite Stufe fehlt.');
 if(t.effects.includes('chorus')&&/small.?clone|boss.{0,12}ce.?[12]/i.test(intent.originalGear.join(' ')))unsupported.push('Original-Chorus wird durch A-Chorus/Arion-Familie angenähert; Small Clone/CE-Schaltung ist nicht identisch.');
 if(t.effects.includes('wah'))unsupported.push('Wah: feste Position/Auto-Filter ist keine aufgezeichnete Pedalbewegung; EXP im sicheren Exportprofil gesperrt.');
 if(!intent.references.length)unsupported.push('Keine überprüfbare Songquelle: musikalische Hypothese, keine Studio-Rekonstruktion.');
 rationale.push('Ziel '+t.ampFamily+' / '+t.gainCharacter+' → '+modelFor(catalog,chosen.get('AMP')!)!.title+'; Gain aus Klangziel und Headroom abgeleitet.',dst?'Referenz nennt ein vorgeschaltetes Pedal; Amp-Gain für gestufte Verzerrung reduziert.':'Verzerrung im Zielamp; kein pauschales zusätzliches Distortion-Pedal.',t.delay.enabled?'Referenz-Delay '+Math.round(time)+' ms; '+t.delay.style+'.':'Kein belegtes Delay; DLY aus.',intent.variantKind==='alternative'?'Musikalische Alternative; kein belegter Originalpart.':'Part: '+intent.section+'.');
 const path=planSignalPath(d,plannedIntent,catalog);rationale.push(staging.rationale,...path.rationale);unsupported.push(...path.warnings);
 const draft=validateDraft(d,catalog);compile(draft,catalog);
 return{draft,report:{version:ENGINE_VERSION,analysisVersion:ANALYSIS_VERSION,inventoryVersion:INVENTORY_VERSION,draftSignature:JSON.stringify(draft),intent,matches,unsupported:[...new Set(unsupported)],rationale,quality:{formatValidated:true,fixtureProfileValidated:true,musicallyPlausible:unsupported.length===0,sourceBased:intent.references.length>0,hardwareTested:false,listeningTested:false,issues:[...new Set(unsupported),'Veröffentlichtes Suite-Mapping; Hardware, reale Parameterwirkung und Klangähnlichkeit nicht getestet.']},research:intent.references.length?'dataset':'model-knowledge'}};
}
export function evaluateQuality(intent:ToneIntent,draft:Draft,catalog:Catalog=CATALOG):QualityReport{
 validateDraft(draft,catalog);compile(draft,catalog);const expected=synthesize(intent,draft.songId,catalog),issues=[...expected.report.quality.issues];let mismatch=false;
 for(const block of ['NR','PRE','AMP','CAB','DST','EQ','MOD','DLY','RVB'] as Block[]){const a=draft.blocks.find(b=>b.block===block)!,b=expected.draft.blocks.find(b=>b.block===block)!;if(a.enabled!==b.enabled){issues.push(block+': Aktivierung weicht vom Klangziel ab.');mismatch=true;}if(a.enabled&&a.modelKey!==b.modelKey){issues.push(block+': andere Modellentscheidung; musikalisch prüfen.');mismatch=true;}}
 const dst=draft.blocks.find(b=>b.block==='DST')!;if(dst.enabled&&dst.params[0]>85){issues.push('Übermäßiges zusätzliches Gain.');mismatch=true;}
 const parameter=(block:Block,label:string)=>{const b=draft.blocks.find(b=>b.block===block)!;const index=modelFor(catalog,b.modelKey)!.params.findIndex(p=>p.label===label);return b.enabled&&index>=0?b.params[index]:undefined;};
 if(intent.guitarTone.gainCharacter==='clean'&&(parameter('AMP','Gain')??0)>50){issues.push('Klangziel verletzt: zu viel Amp-Gain für den Clean-Part.');mismatch=true;}
 if(intent.guitarTone.delay.enabled){const time=parameter('DLY','Zeit · ms'),expectedTime=expected.draft.blocks.find(b=>b.block==='DLY')!.params[1];if(time!==undefined&&Math.abs(time-expectedTime)>25&&(intent.guitarTone.delay.bpm!==null||intent.guitarTone.delay.timeMs!==null)){issues.push('Klangziel verletzt: Delayzeit weicht vom belegten Timing ab.');mismatch=true;}}
 if(intent.guitarTone.reverb.style==='dry'&&(parameter('RVB','Mix')??0)>5){issues.push('Klangziel verletzt: Hall auf ausdrücklich trockenem Part.');mismatch=true;}
 return{...expected.report.quality,musicallyPlausible:expected.report.quality.musicallyPlausible&&!mismatch,issues};
}
// Only audible controls: names, slots, provenance and inactive blocks excluded.
export function sonicRecipe(d:Draft,catalog:Catalog=CATALOG){return{volume:d.volume,chain:d.order.map(index=>d.blocks[index]).filter(b=>b.enabled).map(b=>{const m=modelFor(catalog,b.modelKey)!;return{block:b.block,fxid:m.fxid,controls:b.params.map((value,slot)=>({slot,value,param:m.params[slot]})).filter(p=>p.param.min!==p.param.max).map(({slot,value})=>({slot,value}))};})};}
export function comparePresets(a:Draft,b:Draft,catalogA:Catalog=CATALOG,catalogB:Catalog=catalogA){
 let modelChanges=0,activationChanges=0,parameterDistance=0,normalized=0,controls=0;
 for(const block of BLOCKS){const x=a.blocks.find(v=>v.block===block)!,y=b.blocks.find(v=>v.block===block)!;
  if(x.enabled!==y.enabled)activationChanges++;
  if((x.enabled||y.enabled)&&modelFor(catalogA,x.modelKey)!.fxid!==modelFor(catalogB,y.modelKey)!.fxid)modelChanges++;
  if(x.enabled&&y.enabled&&modelFor(catalogA,x.modelKey)!.fxid===modelFor(catalogB,y.modelKey)!.fxid){const mx=modelFor(catalogA,x.modelKey)!,my=modelFor(catalogB,y.modelKey)!;x.params.forEach((v,i)=>{const range=Math.max(mx.params[i].max-mx.params[i].min,my.params[i].max-my.params[i].min);if(!range)return;parameterDistance+=Math.abs(v-y.params[i]);normalized+=Math.abs(v-y.params[i])/range;controls++;});}
 }
 const orderA=sonicRecipe(a,catalogA).chain.map(b=>b.block).join('|'),orderB=sonicRecipe(b,catalogB).chain.map(b=>b.block).join('|'),orderChanged=orderA!==orderB;
 parameterDistance+=Math.abs(a.volume-b.volume);normalized+=Math.abs(a.volume-b.volume)/65;controls++;
 const normalizedParameterDistance=normalized/controls,structuralMatch=modelChanges===0&&activationChanges===0&&!orderChanged;
 return{modelChanges,activationChanges,parameterDistance,normalizedParameterDistance,orderChanged,identical:structuralMatch&&parameterDistance<0.01,nearIdentical:structuralMatch&&normalizedParameterDistance<0.025,interpretation:'Struktur und dokumentierte Parameterbereiche; kein Audio- oder Hörvergleich.'};
}
export function validateEngineReport(value:unknown):EngineReport{
 const r=value as EngineReport;if(!r||typeof r.version!=='string'||!/^tone-engine-\d+\.\d+\.\d+$/.test(r.version)||typeof r.analysisVersion!=='string'||r.analysisVersion.length>100||typeof r.inventoryVersion!=='string'||r.inventoryVersion.length>100||typeof r.draftSignature!=='string'||r.draftSignature.length>6000||!['dataset','retrieved','disabled','failed','model-knowledge'].includes(r.research)||JSON.stringify(r).length>40000)throw Error('Enginebericht ungültig.');
 validateIntent(r.intent);for(const a of [r.unsupported,r.rationale,r.quality?.issues])if(!Array.isArray(a)||a.length>50||a.some(v=>typeof v!=='string'||v.length>2500))throw Error('Enginebericht: Textgrenzen.');
 if(r.quality.hardwareTested!==false||r.quality.listeningTested!==false||['formatValidated','fixtureProfileValidated','musicallyPlausible','sourceBased'].some(k=>typeof r.quality[k as keyof QualityReport]!=='boolean')||!Array.isArray(r.matches)||r.matches.length>30||r.matches.some(m=>!['AMP','CAB','PRE','DST','NR','EQ','MOD','DLY','RVB','NS'].includes(m.block)||typeof m.desired!=='string'||m.desired.length>100||typeof m.reason!=='string'||m.reason.length>1000||typeof m.exact!=='boolean'||!(m.selected===null||typeof m.selected==='string'&&m.selected.length<100)))throw Error('Enginebericht: Validierungszustand.');return r;
}

export function portfolioDiagnostics(plans:{draft:Draft;report:EngineReport}[]){
 const groups=new Map<string,{songs:string[];targets:Set<string>}>();
 for(const p of plans){const key=p.draft.blocks.filter(b=>b.enabled).map(b=>b.block+':'+b.modelKey).join('|'),g=groups.get(key)??{songs:[],targets:new Set<string>()};g.songs.push(p.report.intent.artist+' / '+p.report.intent.song+' / '+p.draft.variant);g.targets.add(JSON.stringify([p.report.intent.guitarTone.ampFamily,p.report.intent.guitarTone.gainCharacter,p.report.intent.guitarTone.effects,p.report.intent.guitarTone.delay.enabled]));groups.set(key,g);}
 return[...groups.entries()].filter(([,g])=>g.targets.size>1).map(([chain,g])=>({chain,songs:g.songs,targetCount:g.targets.size,reason:'Gleiches Modellgerüst trotz verschiedener Klangziele: Fixture-Beschränkung oder Auswahl prüfen. Keine künstliche Vielfalt erzwingen.'}));
}

