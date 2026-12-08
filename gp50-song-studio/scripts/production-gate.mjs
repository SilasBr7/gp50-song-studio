// SPDX-License-Identifier: GPL-3.0-only
import {spawnSync} from 'node:child_process';
const rawUrl=process.env.GP50_PRODUCTION_URL;
if(!rawUrl)throw Error('GP50_PRODUCTION_URL is required');
let origin;try{origin=new URL(rawUrl);}catch{throw Error('GP50_PRODUCTION_URL must be an HTTPS origin');}
if(origin.protocol!=='https:'||origin.username||origin.password||origin.pathname!=='/'||origin.search||origin.hash)throw Error('GP50_PRODUCTION_URL must be a trusted HTTPS origin without credentials, path, query or fragment');
const productionUrl=origin.origin;
const commit=process.env.GITHUB_SHA;if(!commit||!/^[a-f0-9]{40}$/.test(commit))throw Error('Exact main SHA required');
let verified=false;
for(let attempt=0;attempt<24;attempt++){
 const r=spawnSync(process.execPath,['scripts/verify-deployment.ts',productionUrl,commit],{encoding:'utf8'});
 if(r.status===0){process.stdout.write(r.stdout);verified=true;break;}
 if(attempt===23){process.stderr.write(r.stderr);break;}
 await new Promise(r=>setTimeout(r,10000));
}
if(!verified)throw Error('Production did not reach the exact main commit; acceptance failed');
for(const script of ['scripts/browser-check.mjs','scripts/ble-browser-check.mjs']){
 const browser=spawnSync(process.execPath,[script],{stdio:'inherit',env:{...process.env,GP50_BROWSER_URL:productionUrl}});
 if(browser.status!==0)throw Error('Fresh production browser acceptance failed: '+script);
}
