// SPDX-License-Identifier: GPL-3.0-only
import {normalize} from './songs.ts';
import {sha256} from './preset.ts';
import type {SavedPreset} from './library.ts';
export type CloudRecord={id:string;revision:number;mutationId:string;preset:SavedPreset|null};
export type PresetMutation={id:string;baseRevision:number;mutationId:string;preset:SavedPreset|null};
export type MutationResult={record:CloudRecord;conflict:boolean};
export const PRESET_BODY_LIMIT=512_000;
export const CLOUD_PAGE_SIZE=5;
export const validCloudId=(id:unknown):id is string=>typeof id==='string'&&/^[a-f0-9]{64}$/.test(id);
export const presetKey=(p:SavedPreset)=>JSON.stringify([normalize(p.title),normalize(p.artist),p.draft.variant,p.hash,...(p.edition?.trim()?[p.edition.normalize('NFKC').trim().toLowerCase()]:[])]);
export const presetId=(p:SavedPreset)=>sha256(new TextEncoder().encode(presetKey(p)));
