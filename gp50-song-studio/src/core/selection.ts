// SPDX-License-Identifier: GPL-3.0-only
import {normalize} from './songs.ts';
import {ENGINE_VERSION} from './tone-engine.ts';
import {songPlan,type SongEntry} from './tone-library.ts';
import type {Variant} from './preset.ts';
import type {SavedPreset} from './library.ts';
import type {Provenance} from './generation.ts';

// This path is explicit: selecting a saved preset never silently regenerates it.
export function isLegacyPreset(saved:SavedPreset){return saved.provenance?.engine?.version!==ENGINE_VERSION;}
export function freshSongSelection(song:SongEntry,variant:Variant){
 const plan=songPlan(song,variant);
 const provenance:Provenance=song.origin==='custom'
  ?{kind:'manual',sourceUrls:[],uncertainty:'Noch kein Songpreset: allgemeiner Ausgangspunkt. Erst KI-Preset erstellen oder selbst anpassen; Songtitel allein wurde nicht analysiert.'}
  :{kind:song.origin==='curated'?'curated':'dataset',engine:plan.report,sourceUrls:plan.report.intent.references.map(r=>r.url),...(song.tones.length?{license:'CC BY 4.0' as const}:{}),uncertainty:song.description+' Keine Originaleinstellungen oder Hardwarefreigabe.'};
 return{draft:plan.draft,provenance};
}

export function savedSongPart(library:SavedPreset[],song:SongEntry,variant:Variant){
 return library.find(p=>normalize(p.title)===normalize(song.title)&&normalize(p.artist)===normalize(song.artist)&&p.draft.variant===variant);
}
// Catalog navigation always recomputes. Stored originals are opened explicitly in My Sounds.
// Custom songs retain their saved AI/manual result: their title alone is not a source.
export function songSelection(song:SongEntry,variant:Variant,library:SavedPreset[]){
 const saved=song.origin==='custom'?savedSongPart(library,song,variant):undefined;
 return saved?{kind:'saved' as const,saved}:{kind:'fresh' as const,...freshSongSelection(song,variant)};
}
