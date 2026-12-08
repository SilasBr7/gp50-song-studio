// SPDX-License-Identifier: GPL-3.0-only
import {CATALOG,type Catalog} from './catalog.ts';
import {type Draft,type Variant} from './preset.ts';
import {intentFromSources,synthesize} from './tone-engine.ts';
import {TONES} from './tone-sources.ts';
export const SONGS=[
 {id:'numb',title:'Numb',artist:'Linkin Park',year:'2003',tag:'Alternative / dicht & direkt',initials:'LP',tone:'tight',description:'Straffer verzerrter Rhythmus als Ausgangspunkt für den Bandmix. Clean und Lead sind eigene Annäherungen.'},
 {id:'mayonaise',title:'Mayonaise',artist:'The Smashing Pumpkins',year:'1993',tag:'Alternative / weit & texturiert',initials:'SP',tone:'wide',description:'Ein schwebender Clean-Sound und eine dichte Verzerrer-Variante. Der begrenzte Startkatalog bildet keinen speziellen Studio-Fuzz nach.'}
];
export const normalize=(s:string)=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function searchSongs(query:string){const words=normalize(query).split(' ').filter(Boolean);return SONGS.filter(s=>words.every(w=>normalize(s.title+' '+s.artist).includes(w)));}
export function recipe(songId:string,variant:Variant,catalog:Catalog=CATALOG):Draft{
 // Compatibility helper uses the same licensed sources and V4 translation as songPlan.
 // Editorial priority in SONGS supplies identity/display metadata, never GP-50 knobs.
 const song=SONGS.find(s=>s.id===songId);
 const tones=song?TONES.filter(t=>normalize(t.song)===normalize(song.title)&&normalize(t.artist)===normalize(song.artist)):[];
 return synthesize(intentFromSources(song?.title??'My Sound',song?.artist??'',variant,tones),songId,catalog).draft;
}
