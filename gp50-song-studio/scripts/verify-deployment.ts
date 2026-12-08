// SPDX-License-Identifier: GPL-3.0-only
// Read-only: identity, runtime, real assets and exact expected SHA.
import {writeFile,mkdir} from 'node:fs/promises';import {createHash} from 'node:crypto';
import {ENGINE_VERSION} from '../src/core/tone-engine.ts';
import {CAPABILITY_VERSION} from '../src/core/capabilities.ts';
if(!process.argv[2])throw Error('Explicit deployment origin required.');
const origin=new URL(process.argv[2]),expectedCommit=process.argv[3],environment=process.argv[4]??'production';
if(!(origin.protocol==='https:'||(origin.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(origin.hostname)))||origin.username||origin.password||origin.pathname!=='/'||origin.search||origin.hash||!expectedCommit||!/^[a-f0-9]{40}$/.test(expectedCommit))throw Error('Public origin and exact 40-character expected commit required.');
const get=(path:string)=>{const url=new URL(path,origin);if(url.origin!==origin.origin)throw Error('Cross-origin asset rejected');return fetch(url,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});};
try{
 const response=await get('/version.json'),identity=await response.json();
 if(!response.ok||identity.engine!==ENGINE_VERSION||identity.commit!==expectedCommit||identity.environment!==environment)throw Error('Production identity mismatch: '+JSON.stringify(identity));
 const root=await get('/'),html=await root.text();if(!root.ok)throw Error('App shell failed');
 const scripts=[...html.matchAll(/(?:src|href)="([^" ]+\.js)"/g)].map(m=>m[1]);if(!scripts.length)throw Error('No built JS assets in app shell');
 const assets=[];let currentEngine=false,bluetoothUi=false,collectionUi=false;for(const path of scripts){const r=await get(path),body=await r.text();if(!r.ok)throw Error('Asset failed: '+path);currentEngine||=body.includes(ENGINE_VERSION);bluetoothUi||=body.includes('GP-50 verbinden')&&body.includes('Zielslot bestätigen');collectionUi||=body.includes('Sammlung')&&body.includes('Startslot')&&body.includes('Gesamtplan bestätigen');if(body.includes('Kontrollierten Hardwaretest aktivieren'))throw Error('Obsolete experimental UI gate is still deployed');if(body.includes('simulator-flash')||body.includes('Simulator aktiv'))throw Error('Production asset still contains simulator runtime');assets.push({path,bytes:Buffer.byteLength(body),sha256:createHash('sha256').update(body).digest('hex')});}
 if(!currentEngine||!bluetoothUi||!collectionUi)throw Error('App assets lack current engine or Bluetooth confirmation UI');
 const capabilityResponse=await get('/capabilities.json'),capabilities=await capabilityResponse.json();if(!capabilityResponse.ok||capabilities.engine!==ENGINE_VERSION||capabilities.version!==CAPABILITY_VERSION||capabilities.nativeModels?.length!==112||capabilities.nativeModels.filter((m:{hardwareTested:boolean})=>m.hardwareTested).length||capabilities.dependentSlots?.length!==100||capabilities.controls?.expression?.enabled!==false)throw Error('Capability manifest mismatch');
 const runtime=await get('/api/status'),status=await runtime.json();if(!runtime.ok||status.engineVersion!==ENGINE_VERSION)throw Error('Runtime engine mismatch');
 const protectedCollections=await get('/api/collections');if(protectedCollections.status!==401)throw Error('Collection endpoint authentication gate failed');
 const report={ok:true,checkedAt:new Date().toISOString(),url:origin.origin,expectedCommit,...identity,assets,runtimeEngine:status.engineVersion,researchEnabled:status.researchEnabled,researchBudgetUsd:status.researchBudgetUsd,maxRequestUsd:status.maxRequestUsd,capabilityVersion:CAPABILITY_VERSION,nativeBindings:112,dependentSlots:100,bluetoothUi:true,collectionUi:true,collectionAuthRequired:true,fullRangeSlotSoftwareSupport:true,simulatorRuntime:false,hardwareAcceptance:'OPEN',liveAiInvoked:false,paidCalls:0};
 await mkdir('evidence',{recursive:true});await writeFile('evidence/v3-production-verification.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}catch(e){console.error(JSON.stringify({ok:false,url:origin.origin,expectedCommit,expectedEngine:ENGINE_VERSION,error:e instanceof Error?e.message:String(e)}));process.exitCode=1;}

