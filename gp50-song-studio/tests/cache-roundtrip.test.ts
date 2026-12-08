import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compile,decodeStrict,validateDraft,equalBytes} from '../src/core/preset.ts';
import {customSong,songRecipe} from '../src/core/tone-library.ts';
import {validatePlanResult,type PlanResult} from '../src/core/generation.ts';
import {savePreset,verifySaved,importLibrary,type SavedPreset} from '../src/core/library.ts';
import {MemoryStore} from '../src/core/storage.ts';
// JSONB does not preserve insertion order. Reordering all nested object keys
// reproduces the browser failure without changing any preset values.
const reordered=(value:unknown):unknown=>Array.isArray(value)?value.map(reordered):value!==null&&typeof value==='object'?Object.fromEntries(Object.entries(value).reverse().map(([key,v])=>[key,reordered(v)])):value;
const input={title:'Cached AI Song',artist:'Private Test',variant:'rhythm' as const};
const result:PlanResult={draft:songRecipe(customSong(input.title,input.artist),input.variant),cacheHit:true,provenance:{kind:'ai',model:'test/model',sourceUrls:[],uncertainty:'Test approximation',usage:{inputTokens:10,outputTokens:10,costUsd:0.0001,reservedUsd:0.01}}};
test('AI result after JSONB object-key reordering compiles to identical bytes and semantic draft',()=>{const cached=validatePlanResult(reordered(result),input);const bytes=compile(cached.draft);assert(equalBytes(bytes,compile(result.draft)));assert.deepEqual(decodeStrict(bytes,undefined,cached.draft),validateDraft(result.draft));const bad=structuredClone(cached);bad.draft.blocks[0].params[0]=Infinity;assert.throws(()=>compile(bad.draft));});
test('cached AI result can be saved, verified and imported after database JSON serialization',async()=>{const cached=validatePlanResult(reordered(result),input),store=new MemoryStore();const saved=await savePreset(store,cached.draft,input.title,input.artist,undefined,cached.provenance);const shuffled=reordered(saved) as SavedPreset;const checked=await verifySaved(shuffled);assert(equalBytes(checked.bytes,compile(result.draft)));const restored=await importLibrary(new MemoryStore(),JSON.stringify({version:1,presets:[shuffled]}));assert.equal(restored.length,1);assert.equal(restored[0].provenance?.kind,'ai');});
