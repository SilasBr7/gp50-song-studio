// SPDX-License-Identifier: GPL-3.0-only
import type {SqlQuery} from './neon-store.ts';
import {ApiError} from './generation-service.ts';
import {verifySaved,type SavedPreset} from '../src/core/library.ts';
import {PRESET_BODY_LIMIT,CLOUD_PAGE_SIZE,presetId,validCloudId,type CloudRecord,type PresetMutation,type MutationResult} from '../src/core/cloud-types.ts';
import {NeonCollectionStore} from './collection-store.ts';
import type {CollectionTransport} from '../src/core/collection-cloud.ts';
export interface PresetStore{list(after:string):Promise<CloudRecord[]>;mutate(value:PresetMutation):Promise<MutationResult>;collections?:CollectionTransport}
const columns='id,revision,mutation_id,preset';
export const PRESET_SQL={
 list:`SELECT ${columns} FROM gp50_presets WHERE scope=$1 AND id>$2 ORDER BY id LIMIT ${CLOUD_PAGE_SIZE}`,
 read:`SELECT ${columns} FROM gp50_presets WHERE scope=$1 AND id=$2`,
 duplicate:`SELECT ${columns} FROM gp50_presets WHERE scope=$1 AND fingerprint=$2 AND id<>$3`,
 insert:`INSERT INTO gp50_presets(scope,id,revision,mutation_id,preset,fingerprint) VALUES($1,$2,1,$3,$4::jsonb,$5) ON CONFLICT DO NOTHING RETURNING ${columns}`,
 update:`UPDATE gp50_presets SET revision=revision+1,mutation_id=$3,preset=$4::jsonb,fingerprint=$5,updated_at=clock_timestamp() WHERE scope=$1 AND id=$2 AND revision=$6 RETURNING ${columns}`,
};
// Additive, isolated schema only. Never initialize/reset the generation ledger here.
export async function initializePresetSchema(query:SqlQuery){
 await query(`CREATE TABLE IF NOT EXISTS gp50_presets(scope text NOT NULL,id text NOT NULL,revision integer NOT NULL CHECK(revision>0),mutation_id text NOT NULL,preset jsonb,fingerprint text,updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),PRIMARY KEY(scope,id),CHECK(preset IS NULL OR octet_length(preset::text)<=${PRESET_BODY_LIMIT}))`);
 await query('CREATE UNIQUE INDEX IF NOT EXISTS gp50_presets_fingerprint ON gp50_presets(scope,fingerprint) WHERE fingerprint IS NOT NULL');
}
export async function validateMutation(value:unknown):Promise<PresetMutation>{
 const v=value as PresetMutation;
 if(!v||typeof v!=='object'||Object.keys(v).sort().join(',')!=='baseRevision,id,mutationId,preset'||!validCloudId(v.id)||!Number.isSafeInteger(v.baseRevision)||v.baseRevision<0||typeof v.mutationId!=='string'||!/^[a-f0-9-]{36}$/.test(v.mutationId))throw new ApiError(400,'Ungültige Presetänderung.');
 if(v.preset!==null){try{const p=v.preset;if(p.id!==v.id||!p.title.trim()||p.title.length>120||p.artist.length>120||(p.edition!==undefined&&(typeof p.edition!=='string'||p.edition.length>120))||typeof p.createdAt!=='string'||!Number.isFinite(Date.parse(p.createdAt))||JSON.stringify(p).length>PRESET_BODY_LIMIT)throw Error();await verifySaved(p);}catch{throw new ApiError(400,'Preset konnte nicht validiert werden.');}}
 return v;
}
function decode(row:Record<string,unknown>):CloudRecord{
 const r={id:row.id,revision:row.revision,mutationId:row.mutation_id,preset:row.preset} as CloudRecord;
 if(!validCloudId(r.id)||!Number.isSafeInteger(r.revision)||r.revision<1||typeof r.mutationId!=='string')throw new ApiError(503,'Cloud-Speicher nicht lesbar. Lokale Sicherung bleibt erhalten.');
 return r;
}
export class NeonPresetStore implements PresetStore{
 readonly collections:CollectionTransport;
 private query:SqlQuery;private scope:string;private ready?:Promise<void>;
 constructor(query:SqlQuery,scope:string){this.query=async(text,params)=>{try{return await query(text,params);}catch{throw new ApiError(503,'Cloud-Speicher nicht erreichbar. Änderungen bleiben lokal.');}};this.scope=scope;this.collections=new NeonCollectionStore(this.query,scope);}
 private async init(){try{await(this.ready??=initializePresetSchema(this.query));}catch{this.ready=undefined;throw new ApiError(503,'Cloud-Speicher nicht eingerichtet oder nicht erreichbar. Lokale Presets bleiben erhalten.');}}
 async list(after:string){await this.init();return(await this.query(PRESET_SQL.list,[this.scope,after])).map(decode);}
 async mutate(v:PresetMutation):Promise<MutationResult>{
  await this.init();
  const current=async()=>{const rows=await this.query(PRESET_SQL.read,[this.scope,v.id]);return rows[0]?decode(rows[0]):undefined;};
  const previous=await current();
  if(previous?.mutationId===v.mutationId)return{record:previous,conflict:false};
  if((previous?.revision??0)!==v.baseRevision){if(!previous)throw new ApiError(409,'Cloud-Version fehlt. Bitte erneut synchronisieren.');return{record:previous,conflict:true};}
  const fingerprint=v.preset?await presetId(v.preset):null;
  if(fingerprint){const duplicate=await this.query(PRESET_SQL.duplicate,[this.scope,fingerprint,v.id]);if(duplicate[0])return{record:decode(duplicate[0]),conflict:true};}
  const args=[this.scope,v.id,v.mutationId,v.preset?JSON.stringify(v.preset):null,fingerprint];
  let rows:Record<string,unknown>[];
  try{rows=await this.query(previous?PRESET_SQL.update:PRESET_SQL.insert,previous?[...args,v.baseRevision]:args);}catch{
   // A concurrent duplicate may win the unique index. The next retry deduplicates it.
   throw new ApiError(503,'Cloud-Speicherung nicht bestätigt. Änderung bleibt lokal vorgemerkt.');
  }
  if(rows[0])return{record:decode(rows[0]),conflict:false};
  const winner=await current();if(winner)return{record:winner,conflict:winner.mutationId!==v.mutationId};
  if(fingerprint){const duplicate=await this.query(PRESET_SQL.duplicate,[this.scope,fingerprint,v.id]);if(duplicate[0])return{record:decode(duplicate[0]),conflict:true};}
  throw new ApiError(409,'Gleichzeitige Änderung. Bitte erneut synchronisieren.');
 }
}
