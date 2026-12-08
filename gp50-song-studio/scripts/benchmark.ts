// SPDX-License-Identifier: GPL-3.0-only
// Offline musical expectations, not audio similarity or verified recording history.
import {pathToFileURL} from 'node:url';
import {writeFile,mkdir} from 'node:fs/promises';
import {SONG_INDEX,customSong,songPlan} from '../src/core/tone-library.ts';
import {normalize} from '../src/core/songs.ts';
import {intentFromSources,synthesize,comparePresets,portfolioDiagnostics,type AmpFamily,type EffectFamily} from '../src/core/tone-engine.ts';
import {compile,decodeStrict,validateDraft} from '../src/core/preset.ts';
export type BenchmarkCase={song:string;artist:string;role:'clean'|'rhythm'|'lead';family:AmpFamily;effect?:EffectFamily;hypothesis?:boolean};
export const BENCHMARK_CASES:BenchmarkCase[]=[
 {song:'My Own Prison',artist:'Creed',role:'rhythm',family:'mesa',hypothesis:true},
 {song:'My Own Prison',artist:'Creed',role:'lead',family:'fender',effect:'flanger',hypothesis:true},
 {song:'Numb',artist:'Linkin Park',role:'rhythm',family:'mesa'},
 {song:'Mayonaise',artist:'The Smashing Pumpkins',role:'rhythm',family:'marshall',effect:'fuzz'},
 {song:'Mayonaise',artist:'The Smashing Pumpkins',role:'clean',family:'marshall'},
 {song:'Master of Puppets',artist:'Metallica',role:'rhythm',family:'mesa'},
 {song:'Master of Puppets',artist:'Metallica',role:'lead',family:'marshall'},
 {song:'Come As You Are',artist:'Nirvana',role:'rhythm',family:'fender',effect:'chorus'},
 {song:'Smells Like Teen Spirit',artist:'Nirvana',role:'clean',family:'mesa',effect:'chorus'},
 {song:'Smells Like Teen Spirit',artist:'Nirvana',role:'rhythm',family:'mesa',effect:'distortion'},
 {song:'Where the Streets Have No Name',artist:'U2',role:'rhythm',family:'vox'},
 {song:'Comfortably Numb',artist:'Pink Floyd',role:'lead',family:'boutique',effect:'fuzz'},
 {song:"Sweet Child O' Mine",artist:"Guns N' Roses",role:'rhythm',family:'marshall'},
 {song:"Sweet Child O' Mine",artist:"Guns N' Roses",role:'lead',family:'marshall',effect:'wah'},
 {song:'Under the Bridge',artist:'Red Hot Chili Peppers',role:'clean',family:'marshall',effect:'compressor'},
 {song:'My Own Summer (Shove It)',artist:'Deftones',role:'rhythm',family:'mesa'},
 {song:'Creep',artist:'Radiohead',role:'clean',family:'mesa'},
 {song:'Creep',artist:'Radiohead',role:'rhythm',family:'mesa',effect:'distortion'},
 {song:'Pride and Joy',artist:'Stevie Ray Vaughan & Double Trouble',role:'rhythm',family:'fender'},
 {song:'Folsom Prison Blues',artist:'Johnny Cash',role:'rhythm',family:'fender'},
 {song:'Back in Black',artist:'AC/DC',role:'rhythm',family:'marshall'},
 {song:'Only Shallow',artist:'My Bloody Valentine',role:'rhythm',family:'fender',effect:'tremolo'},
 {song:'Le Freak',artist:'Chic',role:'rhythm',family:'fender'},
 {song:'Blitzkrieg Bop',artist:'Ramones',role:'rhythm',family:'marshall'},
 {song:'Your Hand in Mine',artist:'Explosions in the Sky',role:'rhythm',family:'fender'},
 {song:'Plug In Baby',artist:'Muse',role:'rhythm',family:'vox',effect:'fuzz'}
];
export function benchmarkPlan(test:BenchmarkCase){
 if(test.hypothesis){const i=intentFromSources(test.song,test.artist,test.role);i.guitarTone.ampFamily=test.family;i.guitarTone.gain=test.role==='lead'?3.2:7;i.guitarTone.gainCharacter=test.role==='lead'?'crunch':'distortion';i.guitarTone.effects=test.effect?[test.effect]:[];i.guitarTone.cabinetCharacter=test.role==='lead'?'combo':'4x12';i.uncertainties.push('Explizite Testhypothese aus Entwicklungsauftrag; keine belegte Studio-Rekonstruktion und kein Datenbanktreffer.');return synthesize(i,customSong(test.song,test.artist).id);}
 const song=SONG_INDEX.find(s=>normalize(s.title)===normalize(test.song)&&normalize(s.artist)===normalize(test.artist));
 if(!song)throw Error('Benchmarkquelle fehlt: '+test.song+' / '+test.artist);
 return songPlan(song,test.role);
}
export function runBenchmarks(){return BENCHMARK_CASES.map(test=>{
 const {draft,report}=benchmarkPlan(test),bytes=compile(draft),roundtrip=JSON.stringify(decodeStrict(bytes,undefined,draft))===JSON.stringify(validateDraft(draft));
 return{...test,origin:test.hypothesis?'authored-test-hypothesis':'licensed-dataset',intent:report.intent,desired:report.matches,chain:draft.blocks.filter(b=>b.enabled).map(b=>({block:b.block,key:b.modelKey,params:b.params})),quality:report.quality,unsupported:report.unsupported,roundtrip,bytes:bytes.length,hardwareTested:false,listeningTested:false};
});}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const rows=runBenchmarks(),similarityWarnings=portfolioDiagnostics(BENCHMARK_CASES.map(benchmarkPlan));await mkdir('evidence',{recursive:true});await writeFile('evidence/preset-engine-v3-legacy-matrix.json',JSON.stringify({version:1,kind:'offline-semantic-benchmark',rows,similarityWarnings},null,2)+'\n');
 for(const row of rows)console.log(JSON.stringify({song:row.song,role:row.role,origin:row.origin,target:row.desired.map(d=>d.desired),chain:row.chain.map(b=>b.key),roundtrip:row.roundtrip,unsupported:row.unsupported}));
 console.log('BENCHMARK_SUMMARY',JSON.stringify({songs:new Set(rows.map(r=>r.artist+'|'+r.song)).size,parts:rows.length,roundtrips:rows.filter(r=>r.roundtrip).length,hardwareTests:0,listeningTests:0,paidCalls:0,suspiciousModelGroups:similarityWarnings.length}));
}
