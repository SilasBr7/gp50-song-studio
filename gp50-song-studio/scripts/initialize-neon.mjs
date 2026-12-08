// SPDX-License-Identifier: GPL-3.0-only
import {initializeNeon,neonTransport,NeonLedger} from '../server/neon-store.ts';
if(!process.argv.includes('--new-store'))throw Error('Explicit --new-store required. Never reset an existing or lost production budget.');
// Namespace is a non-secret argument: Vercel cannot pull sensitive env values for CLI tools.
const prefix=process.argv.find(a=>a.startsWith('--namespace='))?.slice('--namespace='.length);
if(!prefix)throw Error('Explicit --namespace required.');
const query=neonTransport(process.env.DATABASE_URL??'');
const created=await initializeNeon(query,prefix);
await new NeonLedger(query,prefix).read();
console.log(created?'Neues Kostenjournal initialisiert. Keine Modellanfrage.':'Vorhandenes Kostenjournal unverändert erhalten.');
