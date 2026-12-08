// SPDX-License-Identifier: GPL-3.0-only
import type {SqlQuery} from './neon-store.ts';
import {ApiError} from './generation-service.ts';
import {emptyCollections,validateCollections} from '../src/core/collections.ts';
import type {CollectionRecord,CollectionTransport} from '../src/core/collection-cloud.ts';
export function validateCollectionMutation(value:unknown):CollectionRecord{
 const v=value as CollectionRecord;
 try{if(!v||Object.keys(v).sort().join(',')!=='data,mutationId,revision'||!Number.isSafeInteger(v.revision)||v.revision<0||typeof v.mutationId!=='string'||!/^[a-f0-9-]{36}$/.test(v.mutationId))throw Error();return{...v,data:validateCollections(v.data)};}catch{throw new ApiError(400,'Sammlungsänderung ungültig.');}
}
// Isolated additive table. Existing gp50_presets rows and bytes are never updated.
export class NeonCollectionStore implements CollectionTransport{
 private query:SqlQuery;private scope:string;private ready?:Promise<unknown>;
 constructor(query:SqlQuery,scope:string){this.query=query;this.scope=scope;}
 private async init(){try{await(this.ready??=this.query(`CREATE TABLE IF NOT EXISTS gp50_collections(scope text PRIMARY KEY,revision integer NOT NULL CHECK(revision>0),mutation_id text NOT NULL,data jsonb NOT NULL,updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),CHECK(octet_length(data::text)<=600000))`));}catch{this.ready=undefined;throw new ApiError(503,'Sammlung bleibt lokal: Cloud noch nicht erreichbar.');}}
 private decode(row:Record<string,unknown>):CollectionRecord{return{revision:Number(row.revision),mutationId:String(row.mutation_id),data:validateCollections(row.data)};}
 async read(){await this.init();const rows=await this.query('SELECT revision,mutation_id,data FROM gp50_collections WHERE scope=$1',[this.scope]);return rows[0]?this.decode(rows[0]):{revision:0,mutationId:'',data:emptyCollections()};}
 async write(v:CollectionRecord){await this.init();const old=await this.read();if(old.mutationId===v.mutationId)return{record:old,conflict:false};if(old.revision!==v.revision)return{record:old,conflict:true};
  const rows=v.revision===0?await this.query('INSERT INTO gp50_collections(scope,revision,mutation_id,data) VALUES($1,1,$2,$3::jsonb) ON CONFLICT DO NOTHING RETURNING revision,mutation_id,data',[this.scope,v.mutationId,JSON.stringify(v.data)]):await this.query('UPDATE gp50_collections SET revision=revision+1,mutation_id=$2,data=$3::jsonb,updated_at=clock_timestamp() WHERE scope=$1 AND revision=$4 RETURNING revision,mutation_id,data',[this.scope,v.mutationId,JSON.stringify(v.data),v.revision]);
  if(rows[0])return{record:this.decode(rows[0]),conflict:false};const winner=await this.read();return{record:winner,conflict:winner.mutationId!==v.mutationId};
 }
}
