// SPDX-License-Identifier: GPL-3.0-only
import {normalize,SONGS} from './songs.ts';
import {intentFromSources,synthesize} from './tone-engine.ts';
import {type Draft,type Variant} from './preset.ts';
import {TONES,type Tone} from './tone-sources.ts';
export {TONE_LICENSE,TONES,parseToneDataset,safeSource,type Tone} from './tone-sources.ts';
export type SongEntry={id:string;title:string;artist:string;year:string;tag:string;initials:string;tone:string;description:string;origin:'curated'|'dataset'|'custom';tones:Tone[]};
export const songKey=(title:string,artist:string)=>{const key=normalize(title)+'|'+normalize(artist);let hash=2166136261;for(const c of key)hash=Math.imul(hash^c.charCodeAt(0),16777619);return 'song:'+key.slice(0,135)+':'+(hash>>>0).toString(16);};
const curated:SongEntry[]=SONGS.map(s=>({...s,origin:'curated',tones:TONES.filter(t=>normalize(t.song)===normalize(s.title)&&normalize(t.artist)===normalize(s.artist))}));
const groups=new Map<string,SongEntry>();
for(const t of TONES){const id=songKey(t.song,t.artist);if(curated.some(s=>normalize(s.title)===normalize(t.song)&&normalize(s.artist)===normalize(t.artist)))continue;
 const s=groups.get(id)??{id,title:t.song,artist:t.artist,year:t.era,tag:t.genre,initials:t.artist.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase(),tone:t.tone_type==='clean'?'wide':'tight',description:'Bibliotheksreferenz in den kleinen GP-50-Katalog übersetzt. Kein Originalpreset und kein Hörvergleich.',origin:'dataset',tones:[]};s.tones.push(t);groups.set(id,s);
}
export const SONG_INDEX:SongEntry[]=[...curated,...groups.values()];
export const customSong=(title:string,artist:string):SongEntry=>({id:songKey(title,artist),title:title.trim(),artist:artist.trim(),year:'',tag:'Eigener Song',initials:'+',tone:'wide',description:'Eigener Ausgangspunkt; keine Recherche oder Audioanalyse.',origin:'custom',tones:[]});
function distance(a:string,b:string){let prev=Array.from({length:b.length+1},(_,i)=>i);for(let i=0;i<a.length;i++){const row=[i+1];for(let j=0;j<b.length;j++)row.push(Math.min(row[j]+1,prev[j+1]+1,prev[j]+Number(a[i]!==b[j])));prev=row;}return prev[b.length];}
export function searchIndex(query:string,extra:SongEntry[]=[],limit=20):SongEntry[]{
 const words=normalize(query).slice(0,160).split(' ').filter(Boolean),all=[...new Map([...extra,...SONG_INDEX].map(s=>[s.id,s])).values()];
 return all.map((s,i)=>{const text=normalize(s.title+' '+s.artist),tokens=text.split(' ');let score=0;for(const w of words){if(text.includes(w))continue;const best=w.length>=4?Math.min(...tokens.map(t=>Math.abs(w.length-t.length)>Math.max(1,Math.floor(w.length/5))?100:distance(w,t))):100;if(best>Math.max(1,Math.floor(w.length/5)))return{s,score:Infinity,i};score+=best*10;}return{s,score:score+(s.origin==='curated'?0:1),i};}).filter(r=>Number.isFinite(r.score)).sort((a,b)=>a.score-b.score||a.i-b.i).slice(0,limit).map(r=>r.s);
}
export function songPlan(song:SongEntry,variant:Variant){return synthesize(intentFromSources(song.title,song.artist,variant,song.tones),song.id);}
export function songRecipe(song:SongEntry,variant:Variant):Draft{return songPlan(song,variant).draft;}
