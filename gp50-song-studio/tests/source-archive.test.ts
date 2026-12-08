// SPDX-License-Identifier: GPL-3.0-only
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,rm,symlink,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {createSourceArchive} from '../scripts/source-archive.mjs';

function command(cmd:string,args:string[],cwd:string){
 const result=spawnSync(cmd,args,{cwd,encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
}
function headers(archive:Buffer){
 const tar=gunzipSync(archive);const result:{name:string;header:Buffer}[]=[];
 for(let offset=0;offset<tar.length;){
  const header=tar.subarray(offset,offset+512);if(header.every(b=>b===0))break;
  const field=(start:number,end:number)=>header.subarray(start,end).toString('utf8').replace(/\0.*$/s,'');
  const prefix=field(345,500),name=(prefix?prefix+'/':'')+field(0,100);
  result.push({name,header});
  const size=parseInt(field(124,136).trim(),8);offset+=512+Math.ceil(size/512)*512;
 }
 return result;
}
test('source archive excludes untracked files, normalizes headers, and rebuilds without git',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'source-archive-'));
 try{
  const repo=join(dir,'repo'),unpacked=join(dir,'unpacked');await mkdir(repo);await mkdir(unpacked);
  command('git',['init','-q'],repo);
  await mkdir(join(repo,'src'));await mkdir(join(repo,'tests'));
  await writeFile(join(repo,'package.json'),'{}\n');await writeFile(join(repo,'src','app.ts'),'export {};\n');
  await writeFile(join(repo,'tests','public-release.test.ts'),'// reviewed uncommitted release file\n');
  command('git',['add','package.json','src/app.ts'],repo);
  await writeFile(join(repo,'src','private-token.txt'),'untracked secret');
  await writeFile(join(repo,'src','._app.ts'),'apple metadata');
  const first=join(dir,'first.tar.gz');await createSourceArchive(repo,first);
  const archive=await readFile(first),entries=headers(archive),names=entries.map(e=>e.name);
  assert.deepEqual(names,['package.json','src/app.ts','tests/public-release.test.ts','.source-manifest.json']);
  for(const {header} of entries){
   assert.equal(header[156],48);assert.equal(header.subarray(157,257).every(b=>b===0),true);
   assert.equal(parseInt(header.subarray(108,116).toString(),8),0);
   assert.equal(parseInt(header.subarray(116,124).toString(),8),0);
   assert.equal(header.subarray(265,329).every(b=>b===0),true);
   assert.equal(header.subarray(257,263).toString(),'ustar\0');
  }
  command('tar',['-xzf',first,'-C',unpacked],dir);
  const second=join(dir,'second.tar.gz');await createSourceArchive(unpacked,second);
  assert.deepEqual(await readFile(second),archive);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('source archive rejects links and manifest traversal',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'source-archive-'));
 try{
  await mkdir(join(dir,'src'));await writeFile(join(dir,'package.json'),'{}');
  await symlink('../package.json',join(dir,'src','linked'));
  const output=join(dir,'out.tar.gz');
  await writeFile(join(dir,'.source-manifest.json'),JSON.stringify({version:1,files:['package.json','src/linked']}));
  await assert.rejects(createSourceArchive(dir,output),/Non-regular/);
  await writeFile(join(dir,'.source-manifest.json'),JSON.stringify({version:1,files:['package.json','src/../../secret']}));
  await assert.rejects(createSourceArchive(dir,output),/Unsafe/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
