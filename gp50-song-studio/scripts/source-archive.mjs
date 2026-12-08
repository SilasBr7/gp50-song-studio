// SPDX-License-Identifier: GPL-3.0-only
import {readdir,readFile,writeFile,copyFile,lstat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gzipSync} from 'node:zlib';
import {buildInfo} from './build-info.ts';
import {CATALOG} from '../src/core/catalog.ts';

const manifestName='.source-manifest.json';
const roots=new Set(['src','api','server','vendor','scripts','tests','docs','examples','public']);
const topFiles=new Set(['package.json','package-lock.json','tsconfig.json','vite.config.ts','vercel.json','eslint.config.mjs','index.html','.nvmrc','.env.example','README.md','NOTICE.md','LICENSE']);
// These exact reviewed release additions may be included from the working tree.
// Once tracked they are deduplicated; all other untracked files stay excluded.
const reviewedWorkingTreeReleaseFiles=['tests/public-release.test.ts','tests/source-archive.test.ts','docs/DEPENDENCY-REVIEW.md','docs/PUBLIC-SECURITY-REVIEW.md'];
function validatePath(path){
 if(typeof path!=='string'||!path||path.startsWith('/')||path.includes('\\')||[...path].some(c=>c.charCodeAt(0)<32||c.charCodeAt(0)===127))throw Error('Invalid source archive path');
 const parts=path.split('/');
 if(parts.some(p=>!p||p==='.'||p==='..'||p==='.git'||p==='node_modules'||p==='dist'||p.startsWith('._')||(p.startsWith('.env')&&p!=='.env.example')))throw Error('Unsafe source archive path: '+path);
 if(!(parts.length===1?topFiles.has(path):roots.has(parts[0])))throw Error('Path outside source scope: '+path);
}
async function readRegular(root,path){
 validatePath(path);
 let current=root;
 const parts=path.split('/');
 for(let i=0;i<parts.length;i++){
  current=join(current,parts[i]);const stat=await lstat(current);
  if(stat.isSymbolicLink()||(i<parts.length-1?!stat.isDirectory():!stat.isFile()))throw Error('Non-regular source path: '+path);
 }
 const stat=await lstat(current);
 return {data:await readFile(current),mode:stat.mode&0o111?0o755:0o644};
}
function tarHeader(path,size,mode){
 const header=Buffer.alloc(512);
 const put=(value,offset,length)=>{const bytes=Buffer.from(value);if(bytes.length>length)throw Error('USTAR field too long: '+path);bytes.copy(header,offset);};
 const oct=(value,offset,length)=>{const s=value.toString(8);if(s.length>length-1)throw Error('USTAR value too large: '+path);put(s.padStart(length-1,'0')+'\0',offset,length);};
 let name=path,prefix='';
 if(Buffer.byteLength(name)>100){
  const positions=[...path.matchAll(/\//g)].map(m=>m.index).reverse();
  const split=positions.find(i=>Buffer.byteLength(path.slice(0,i))<=155&&Buffer.byteLength(path.slice(i+1))<=100);
  if(split===undefined)throw Error('Source path cannot fit USTAR: '+path);
  prefix=path.slice(0,split);name=path.slice(split+1);
 }
 put(name,0,100);oct(mode,100,8);oct(0,108,8);oct(0,116,8);oct(size,124,12);oct(0,136,12);
 header.fill(0x20,148,156);put('0',156,1);put('ustar\0',257,6);put('00',263,2);put(prefix,345,155);
 const checksum=header.reduce((sum,byte)=>sum+byte,0).toString(8).padStart(6,'0');put(checksum+'\0 ',148,8);
 return header;
}

// Exported for isolated regression tests. The manifest is generated, never read from Git.
export async function createSourceArchive(root,output){
 root=resolve(root);
 const git=spawnSync('git',['ls-files','--cached','-z','--','.'],{cwd:root,encoding:'buffer'});
 let paths;
 const tracked=git.status===0?git.stdout.toString('utf8').split('\0').filter(Boolean):[];
 if(tracked.includes('package.json')){
  paths=tracked.filter(path=>{const parts=path.split('/');return parts.length===1?topFiles.has(path):roots.has(parts[0]);});
  for(const path of reviewedWorkingTreeReleaseFiles){try{await lstat(join(root,path));if(!paths.includes(path))paths.push(path);}catch(e){if(e.code!=='ENOENT')throw e;}}
 }else{
  const manifestPath=join(root,manifestName);
  const stat=await lstat(manifestPath);if(!stat.isFile()||stat.isSymbolicLink())throw Error('Invalid source archive manifest');
  const parsed=JSON.parse(await readFile(manifestPath,'utf8'));
  if(parsed.version!==1||!Array.isArray(parsed.files))throw Error('Invalid source archive manifest');
  paths=parsed.files;
 }
 if(new Set(paths).size!==paths.length||!paths.includes('package.json'))throw Error('Invalid source archive file list');
 paths.sort();
 const chunks=[];
 for(const path of paths){const {data,mode}=await readRegular(root,path);chunks.push(tarHeader(path,data.length,mode),data,Buffer.alloc((512-data.length%512)%512));}
 const manifest=Buffer.from(JSON.stringify({version:1,files:paths},null,2)+'\n');
 chunks.push(tarHeader(manifestName,manifest.length,0o644),manifest,Buffer.alloc((512-manifest.length%512)%512),Buffer.alloc(1024));
 await writeFile(output,gzipSync(Buffer.concat(chunks)));
}

async function main(){
await copyFile('NOTICE.md','dist/NOTICE.md');await copyFile('docs/DATA-SOURCES.md','dist/DATA-SOURCES.md');await copyFile('LICENSE','dist/LICENSE');await copyFile('docs/HARDWARE-TEST.md','dist/HARDWARE-TEST.md');await writeFile('dist/catalog-example.json',JSON.stringify(CATALOG,null,2));
await copyFile('docs/PRESET-ENGINE-V3.md','dist/PRESET-ENGINE-V3.md');
await copyFile('docs/CAPABILITY-ENGINE-V4.md','dist/CAPABILITY-ENGINE-V4.md');
await writeFile('dist/version.json',JSON.stringify(buildInfo(process.env),null,2));
await createSourceArchive('.',resolve('dist/source.tar.gz'));
const files=[];async function walk(dir='dist'){for(const f of await readdir(dir,{withFileTypes:true})){if(dir==='dist'&&f.name==='sw.js')continue;if(f.isDirectory())await walk(dir+'/'+f.name);else files.push('/'+(dir+'/'+f.name).slice(5));}}await walk();
const hash=createHash('sha256');for(const f of files.sort())hash.update(await readFile('dist'+f));const version=hash.digest('hex').slice(0,16);
const sw=`// Generated, versioned offline application shell. No API, provider response or secret is cached.\nconst CACHE='setlist-${version}', ASSETS=${JSON.stringify(['/',...files])};\nself.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));\nself.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('setlist-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));\nself.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||u.pathname.startsWith('/api/'))return;if(u.pathname==='/version.json')return;if(!ASSETS.includes(u.pathname))return;if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).then(r=>{if(!r.ok)throw Error('Navigation failed');return r;}).catch(()=>caches.open(CACHE).then(c=>c.match('/'))));return;}e.respondWith(caches.open(CACHE).then(c=>c.match(u.pathname)).then(cached=>cached||fetch(e.request)));});\n`;
await writeFile('dist/sw.js',sw);console.log('Offline shell '+version+' · '+files.length+' assets · source.tar.gz included');


}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main();
