// SPDX-License-Identifier: GPL-3.0-only
import {ENGINE_VERSION,ANALYSIS_VERSION} from '../src/core/tone-engine.ts';
import {INVENTORY_VERSION} from '../src/core/reference-catalog.ts';
export function buildInfo(env:Record<string,string|undefined>){
 const sha=env.VERCEL_GIT_COMMIT_SHA??env.GITHUB_SHA;
 return{engine:ENGINE_VERSION,analysis:ANALYSIS_VERSION,inventory:INVENTORY_VERSION,commit:sha&&/^[a-f0-9]{40}$/.test(sha)?sha:null,environment:['production','preview'].includes(env.VERCEL_ENV??'')?env.VERCEL_ENV:'local'};
}
