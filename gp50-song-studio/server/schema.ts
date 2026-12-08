// SPDX-License-Identifier: GPL-3.0-only
import {CATALOG} from '../src/core/catalog.ts';
import {songKey} from '../src/core/tone-library.ts';
import type {PlanInput} from '../src/core/generation.ts';
export const PROVIDER_REQUEST_VERSION='gp50-tone-intent-4';
const object=<T extends Record<string,unknown>>(properties:T)=>({type:'object',additionalProperties:false,required:Object.keys(properties),properties});
const integer={type:'integer'};
function array<T>(items:T){return{type:'array',items};}
export function draftSchema(input:PlanInput){
 // Google rejects the former bounded nested arrays/catalog enum with
 // INVALID_ARGUMENT: "too many states for serving". The wire schema specifies
 // JSON shape only; validateDraft/compile enforce ALL lengths, catalog IDs,
 // model/block associations, numeric ranges, reserved slots and routing.
 // Keep those rules in the catalog prompt without compiling them into a grammar.
 return object({draft:object({schemaVersion:{type:'integer',enum:[1]},target:{type:'string',enum:['gp50']},catalogRevision:{type:'string',enum:[CATALOG.revision]},songId:{type:'string',enum:[songKey(input.title,input.artist)]},shortName:{type:'string'},variant:{type:'string',enum:[input.variant]},output:{type:'string',enum:['pa']},volume:integer,bpm:integer,order:array(integer),footswitches:object({fs1:array(integer),fs2:array(integer)}),blocks:array(object({block:{type:'string'},modelKey:{type:'string'},enabled:{type:'boolean'},params:array({type:'number'})}))})});
}
