// SPDX-License-Identifier: GPL-3.0-only
import {PUBLISHED_BINDINGS} from './published-profile.ts';
import {CATALOG,type Block,type Param} from './catalog.ts';
export const INVENTORY_VERSION='gp50-v110-published-4';
export const MODEL_SOURCES={product:'https://www.valeton.net/product/gp-50/',manual:'https://www.valeton.net/wpfd_file/gp-50_online-manual_en_firmware-v1-1-0-pdf/',overview:'https://tonelify.com/gear/valeton-gp-50'};
export type ReferenceModel={key:string;block:Block;officialName:string;modelFamily:string;basedOn:string;toneCharacteristics:string[];recommendedApplications:string[];verifiedFxId:number|null;parameters:Param[];firmwareCompatibility:string;evidence:string[];availability:'reference-only'|'requires-file'|'published-map'};
const groups:[Block,string,string][]=[
 ['AMP','clean','Tweedy|Fender Tweed Deluxe;Bellman 59N|Fender Bassman Normal;Dark Twin|Fender Twin Reverb;Foxy 30N|VOX AC30 Normal;J-120 CL|Roland Jazz Chorus;Match CL|Matchless Chieftain;L-Star CL|Mesa Lone Star Clean'],
 ['AMP','crunch','UK 45|Marshall JTM45;UK 50JP|Marshall JMP50;UK 800|Marshall JCM800;Bellman 59B|Fender Bassman Bright;Foxy 30TB|VOX AC30 Top Boost;SUPDual OD|Supro Dual Tone;Solo100 OD|Soldano SLO100 Overdrive;Z38 OD|Dr Z Maz38;Bad-KT OD|Bad Cat Hot Cat'],
 ['AMP','high-gain','Juice R100|Orange Rockerverb100;Dizz VH|Diezel VH4 CH3;Dizz VH+|Diezel VH4 CH4;Eagle 120|ENGL Savage120;EV 51|Peavey5150;Solo100 LD|Soldano SLO100;Mess DualV|Mesa Dual Rectifier Vintage;Mess DualM|Mesa Dual Rectifier Modern;Power LD|ENGL PowerballII;Flagman+|Brown Eye boutique HBE channel;Bog RedV|Bogner Ecstasy Red'],
 ['AMP','bass','Classic Bass|Ampeg SVT;Foxy Bass|VOX AC100;Mess Bass|Mesa Bass400'],['AMP','acoustic','AC Pre1|Acoustic preamp;AC Pre2|Acoustic preamp'],
 ['CAB','small','TWD CP 1x8;Dark VIT 1x12;Foxy 1x12;L-Star 1x12;Dark CS 2x12;Dark Twin 2x12;SUP Star 2x12;J-120 2x12;Foxy 2x12;UK GRN 2x12'],
 ['CAB','large','UK GRN 4x12;Bog 4x12;Dizz 4x12;EV 4x12;Solo 4x12;Mess 4x12;Eagle 4x12;Juice 4x12'],['CAB','bass','Bellman 2x12;AMPG 4x10'],['CAB','acoustic','AC'],
 ['NR','gate','Gate|ISP Decimator'],['PRE','compressor','COMP|Ross Compressor;COMP4|Keeley C4'],['PRE','boost','Boost|Xotic EP Booster;Micro Boost|MXR M133;B-Boost|Xotic BB Preamp'],['PRE','wah','Toucher|Envelope filter;Crier|Auto wah;C-Wah|Dunlop CryBaby'],['PRE','pitch','OCTA|Polyphonic octave;Pitch|Polyphonic pitch;Detune|Detune'],['PRE','acoustic','AC Sim'],
 ['DST','overdrive','Green OD|Tube Screamer TS808;Yellow OD;Super OD'],['DST','distortion','SM Dist;Plustortion|MXR Distortion+;La Charger|MI Audio Crunch Box;Darktale|ProCo RAT'],['DST','fuzz','Sora Fuzz|Fuzz Face;Red Haze|Fuzz Face'],['DST','bass','Bass OD'],
 ['EQ','guitar-eq','Guitar EQ 1;Guitar EQ 2;Mess EQ'],['EQ','bass','Bass EQ 1;Bass EQ 2'],
 ['MOD','chorus','A-Chorus|Arion SCH1;B-Chorus'],['MOD','flanger','Jet;N-Jet'],['MOD','phaser','O-Phase|MXR Phase90'],['MOD','vibe','M-Vibe|Voodoo Lab Micro Vibe'],['MOD','rotary','V-Roto'],['MOD','vibrato','Vibrato'],['MOD','tremolo','O-Trem|Demeter Tremulator;Sine Trem;Bias Trem'],
 ['DLY','digital','Pure;Ping Pong'],['DLY','analog','Analog;Slapback;Sweet Echo'],['DLY','tape','Tape;Tube'],['DLY','special-delay','Rev Echo;Ring Echo;Sweep Echo'],
 ['RVB','ambient','Air;N-Star;Deepsea;Sweet Space'],['RVB','room','Room'],['RVB','hall','Hall;Church'],['RVB','plate','Plate L;Plate'],['RVB','spring','Spring'],
 ['NS','pedal-capture','14 DST;Force OCD;Revolt DST;SweetDrive;FlagmanDST'],
 ['NS','clean-capture','Foxy 30;Twin RVB;Match 30;MessStar S;MessJP CH1;Rock2 CL;Lany LH20;SUPDual;BJ3 CL;UK BB CL'],
 ['NS','drive-capture','BJ3 OD;UK BB OD;UK 410 OD;Rock2 OD;HW100;Juice CR N'],
 ['NS','high-gain-capture','Foxy 30JMI;Bog DST;CV XV;MessJP CH2;MessJP CH3;UK 800;UK SLP;UK410 DST1;UK410 DST2;UK 900;UK 2000;UK DSL;Dizz VH;Mess TriV;Mess TriM;Mess 2C+;Eagle Iron;H&K BLK200;JuiceCRMAX'],
 ['NS','bass-acoustic-capture','AGL DB BS;AMPG 6 BS;EB Faf BS;HACK BS;PV BS;MATT BS;H&K BS;Juice ODBS;AC SIM;Piezo SIM']
];
const traits=(family:string):string[]=>({clean:['dynamic response','headroom varies by amp'],crunch:['edge of breakup','mid emphasis'],'high-gain':['compression','sustain','high preamp gain'],large:['4x12','band rhythm'],small:['combo cabinet'],fuzz:['nonlinear fuzz texture'],chorus:['pitch modulation'],flanger:['comb filtering'],tape:['coloured repeats']}[family]??[family]);
export const REFERENCE_MODELS:ReferenceModel[]=groups.flatMap(([block,family,items])=>items.split(';').map(item=>{const [officialName,basedOn='Manufacturer model; see manual']=item.split('|');const mapped=CATALOG.models.find(m=>m.block===block&&m.title===officialName&&m.canEnable);return{key:block.toLowerCase()+'-'+officialName.toLowerCase().replace(/\+/g,'-plus').replace(/[^a-z0-9]+/g,'-'),block,officialName,modelFamily:family,basedOn,toneCharacteristics:traits(family),recommendedApplications:[family],verifiedFxId:mapped?.fxid??null,parameters:mapped?.params??[],firmwareCompatibility:'V1.1.0 documented; firmware/device test pending',evidence:Object.values(MODEL_SOURCES),availability:block==='NS'?'requires-file':mapped?'published-map':'reference-only'};}));
// Fixtures prove binary IDs, not their correspondence to official display names.
export const EXECUTABLE_MODELS=CATALOG.models.map(m=>({key:m.key,block:m.block,legacyLabel:m.title,verifiedFxId:m.fxid,parameters:m.params,canEnable:m.canEnable,officialNameVerified:PUBLISHED_BINDINGS.models.some(r=>r.block===m.block&&r.fxid===m.fxid),hardwareVerified:false,evidence:PUBLISHED_BINDINGS.models.some(r=>r.block===m.block&&r.fxid===m.fxid)?[PUBLISHED_BINDINGS.source,'tests/published-profile.test.ts']:['tests/fixtures/gp50-blank.prst','tests/fixtures/gp50-US-Lead.prst'],availability:m.canEnable?'fixture-profile':'disabled'}));
export const referenceFor=(name:string,block:Block)=>REFERENCE_MODELS.find(m=>m.block===block&&m.officialName===name);
