// Run every independent acceptance suite even when another fails; never hide failures.
import {spawnSync} from 'node:child_process';
const failures=[];
for(const script of ['browser-check.mjs','cloud-browser-check.mjs','ble-browser-check.mjs','collection-browser-check.mjs','bulk-browser-check.mjs']){const result=spawnSync(process.execPath,['scripts/'+script],{stdio:'inherit'});if(result.status!==0)failures.push(script);}
if(failures.length)throw Error('Browser acceptance failed: '+failures.join(', '));
