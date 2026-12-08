// SPDX-License-Identifier: GPL-3.0-only
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';

const sha='a'.repeat(40);
function gate(url?:string){
 const env:NodeJS.ProcessEnv={...process.env,GITHUB_SHA:sha};
 delete env.GP50_PRODUCTION_URL;
 if(url!==undefined)env.GP50_PRODUCTION_URL=url;
 return spawnSync(process.execPath,['scripts/production-gate.mjs'],{env,encoding:'utf8',timeout:3000});
}
test('production gate requires an explicit plain HTTPS origin before any network request',()=>{
 for(const url of [undefined,'http://127.0.0.1:1','https://user:pass@example.invalid','https://example.invalid/path','https://example.invalid/?secret=x','not-a-url']){
  const result=gate(url);
  assert.notEqual(result.status,0);
  assert.equal(result.error,undefined);
  assert.match(result.stderr,/GP50_PRODUCTION_URL/);
 }
});
test('deployment verifier requires an explicit safe origin and exact commit',()=>{
 for(const args of [[],['http://example.invalid',sha],['https://user:pass@example.invalid',sha],['https://example.invalid/path',sha],['https://example.invalid','invalid']]){
  const result=spawnSync(process.execPath,['scripts/verify-deployment.ts',...args],{encoding:'utf8',timeout:3000});
  assert.notEqual(result.status,0);
  assert.equal(result.error,undefined);
  assert.match(result.stderr,/origin|commit/i);
 }
});
