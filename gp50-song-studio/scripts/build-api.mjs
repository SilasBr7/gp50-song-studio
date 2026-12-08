// SPDX-License-Identifier: GPL-3.0-only
import {build} from 'esbuild';
await build({entryPoints:['server/vercel-entry.ts'],outfile:'.server/api.mjs',bundle:true,platform:'node',target:'node24',format:'esm',minify:true,legalComments:'eof'});
console.log('Serverless API bundled for Node 24; environment secrets resolved at runtime only.');
