// SPDX-License-Identifier: GPL-3.0-only
// Handwritten, deliberately small interoperability profile. No Suite database is bundled.
// IDs/reserved defaults come from MIT blank/US Lead fixtures; editable defaults are our own (NOTICE.md).
import {publishedProfile} from './published-profile.ts';
import {V3_PUBLISHED_IDS} from './compatible-profiles.ts';
export const BLOCKS = ['NR','PRE','DST','AMP','CAB','EQ','MOD','DLY','RVB','NS'] as const;
export type Block = typeof BLOCKS[number];
export type Param = {label:string; min:number; max:number; step:number; default:number};
export type Model = {key:string; block:Block; fxid:number; title:string; params:Param[]; canEnable:boolean};
export type Catalog = {revision:string; target:'gp50'; source:string; models:Model[]};
const p=(label:string, value:number, min=0, max=100, step=1):Param=>({label,min,max,step,default:value});
const fixed=(value=0)=>p('Reserviert',value,value,value);
const eight=(params:Param[])=>[...params,...Array.from({length:8-params.length},()=>fixed())];
const m=(key:string,block:Block,fxid:number,title:string,params:Param[],canEnable=true):Model=>({key,block,fxid,title,params:eight(params),canEnable});
export const LEGACY_CATALOG:Catalog={revision:'fixture-profile-1',target:'gp50',source:'MIT fixtures: gp50-blank.prst + gp50-US-Lead.prst; handwritten conservative subset',models:[
 m('gate','NR',0x1b,'Noise Gate',[p('Schwelle',20,0,60)]),
 m('pre-off','PRE',0,'PRE · aus',[fixed(20),fixed(50)],false),
 m('green-drive','DST',0x03000000,'Green Drive',[p('Gain',40,0,90),p('Tone',70),p('Level',50,0,65)]),
 m('black-tail','DST',0x0300002b,'Black Tail',[p('Gain',70,0,90),p('Filter',40),p('Level',50,0,65)]),
 m('tweed','AMP',0x07000001,'Tweed Lux',[p('Gain',30,0,85),p('Tone',50),p('Level',50,0,65)]),
 m('twin','AMP',0x07000004,'Black Twin',[p('Gain',50,0,85),p('Level',50,0,65),p('Bass',50),p('Mitten',40),p('Höhen',60),p('Bright',1,0,1)]),
 m('small-cab','CAB',0x0a000001,'TWD 1×8',[p('Level',50,0,65)]),
 m('double-cab','CAB',0x0a000012,'Double 2×12',[p('Level',50,0,65)]),
 m('eq','EQ',0x01000035,'Guitar EQ',[p('Bass',0,-12,12),p('Low Mid',0,-12,12),p('Mid',0,-12,12),p('High Mid',0,-12,12),p('Treble',0,-12,12),p('Level',50,0,65)]),
 m('chorus','MOD',0x04000000,'Chorus',[p('Tiefe',50,0,70),p('Rate',0.5,0.1,5,0.1),p('Mix',50,0,60),fixed(),fixed()]),
 m('delay','DLY',0x0b000000,'Digital Delay',[p('Mix',20,0,40),p('Zeit · ms',500,1,1000),p('Feedback',30,0,60),fixed(),fixed(),fixed()]),
 m('studio','RVB',0x0c00000b,'Studio',[p('Mix',30,0,40),fixed(),p('Decay',50),fixed(),p('Damp',50),fixed(),p('Trail',0,0,1)]),
 m('hall','RVB',0x0c000001,'Hall',[p('Mix',20,0,40),fixed(50),p('Decay',50),p('Trail',0,0,1),fixed(50)]),
 m('ns-off','NS',0x0f000000,'SnapTone · aus',[fixed(50),fixed(50),fixed(50),fixed(50),fixed(50)],false)
]};
export const CATALOG:Catalog=publishedProfile(LEGACY_CATALOG);
export const modelFor=(catalog:Catalog,key:string)=>catalog.models.find(m=>m.key===key);
export const DEFAULT_KEYS=['gate','pre-off','green-drive','tweed','small-cab','eq','chorus','delay','studio','ns-off'];
export function checkCatalog(input:unknown):Catalog {
 const c=input as Catalog;
 const exact=(o:unknown,keys:string[])=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===[...keys].sort().join('|');
 if(!exact(c,['revision','target','source','models']))throw Error('Katalog: unbekannte Felder.');
 if(!c || c.target!=='gp50' || typeof c.revision!=='string'|| !/^[a-zA-Z0-9_-]{1,60}$/.test(c.revision)||typeof c.source!=='string'||c.source.length<8||c.source.length>500||!Array.isArray(c.models)||c.models.length<10||c.models.length>128)throw Error('Katalog: Version, Herkunft oder Modelle ungültig.');
 const keys=new Set<string>(), ids=new Set<string>();
 const category:Record<Block,number[]>= {NR:[0],PRE:[0,1,5],DST:[3],AMP:[7,8],CAB:[10],EQ:[1],MOD:[4],DLY:[11],RVB:[12],NS:[15]};
 for(const m of c.models){
  if(!exact(m,['key','block','fxid','title','params','canEnable'])||!m||typeof m.key!=='string'||!/^[a-z0-9-]{1,60}$/.test(m.key)||keys.has(m.key)||!BLOCKS.includes(m.block)||!Number.isInteger(m.fxid)||m.fxid<0||m.fxid>0xffffffff||!category[m.block].includes(m.fxid>>>24)||typeof m.title!=='string'||m.title.length<1||m.title.length>60||typeof m.canEnable!=='boolean'||!Array.isArray(m.params)||m.params.length!==8)throw Error('Katalog: ungültiges oder doppeltes Modell.');
  if((m.block==='NS'&&m.canEnable)||(m.block==='CAB'&&(m.fxid&0xffffff)>60))throw Error('Externe SnapTone-/IR-Abhängigkeiten sind im sicheren Profil gesperrt.');
  const id=m.block+':'+m.fxid;if(ids.has(id))throw Error('Katalog: doppelte Modell-ID.'); ids.add(id); keys.add(m.key);
  for(const p of m.params) if(!exact(p,['label','min','max','step','default'])||!p||typeof p.label!=='string'||p.label.length>80||![p.min,p.max,p.step,p.default].every(Number.isFinite)||p.min< -100||p.max>2000||p.min>p.max||p.step<=0||p.step>1000||p.default<p.min||p.default>p.max||Math.abs((p.default-p.min)/p.step-Math.round((p.default-p.min)/p.step))>1e-4)throw Error('Katalog: ungültiger Parameterbereich.');
 }
 for(const b of BLOCKS)if(!c.models.some(m=>m.block===b))throw Error('Katalog: Block fehlt.');
 return structuredClone(c);
}

// Hardware compatibility includes the actual model IDs and parameter bindings, not an editable revision label.
export function isHardwareCatalog(c:Catalog):boolean{
 const expectedModels=c.revision==='gp50-published-map-3'?CATALOG.models.filter(m=>m.block==='NS'||V3_PUBLISHED_IDS.includes(m.fxid)):c.revision===CATALOG.revision?CATALOG.models:[];
 return expectedModels.length>0&&c.target===CATALOG.target&&c.models.length===expectedModels.length&&expectedModels.every(expected=>{
  const found=modelFor(c,expected.key);return found?.block===expected.block&&found.fxid===expected.fxid&&found.canEnable===expected.canEnable&&found.params.length===expected.params.length&&expected.params.every((p,i)=>{const v=found.params[i];return v.min===p.min&&v.max===p.max&&v.step===p.step&&v.default===p.default;});
 });
}

