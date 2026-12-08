import React,{useState} from 'react';
import {BLOCKS,modelFor,type Catalog} from './core/catalog.ts';
import {compile,type Draft} from './core/preset.ts';
import {chainGroups,moveModule,assignFootswitch,MODEL_CAPABILITIES,CONTROL_CAPABILITIES} from './core/capabilities.ts';

export function CapabilityEditor({draft,catalog,busy,onChange}:{draft:Draft;catalog:Catalog;busy:boolean;onChange:(d:Draft)=>void}){
 const [error,setError]=useState(''),[query,setQuery]=useState('');
 const groups=chainGroups(draft.order);
 const update=(fn:(d:Draft)=>Draft)=>{try{const next=fn(structuredClone(draft));compile(next,catalog);onChange(next);setError('');}catch(e){setError(e instanceof Error?e.message:'Änderung ungültig.');}};
 const matches=MODEL_CAPABILITIES.filter(m=>(m.name+' '+m.block+' '+m.origin).toLowerCase().includes(query.toLowerCase()));
 return <details className="capability-editor"><summary>Signalkette & Fußschalter <span>Engine V4</span></summary><div className="capability-inner">
  <p>Verschiebe die beweglichen Module mit den Pfeilen. Der feste Kern bleibt zusammen. Ausgeschaltete Module werden mitgespeichert; höchstens neun sind aktiv.</p>
  <ol className="chain-editor" aria-label="Signalkette bearbeiten">{groups.map((group,index)=>{
   const fixed=group.length>1,block=group[0],entry=draft.blocks.find(b=>b.block===block)!;
   return <li key={block} className={fixed?'fixed-core':''}><div><strong>{group.join(' → ')}</strong><small>{fixed?'Fester Kern':modelFor(catalog,entry.modelKey)?.title+' · '+(entry.enabled?'aktiv':'aus')}</small></div>{!fixed&&<div className="chain-moves"><button type="button" aria-label={block+' nach vorne'} disabled={busy||index===0} onClick={()=>update(d=>({...d,order:moveModule(d.order,block,-1)}))}>↑</button><button type="button" aria-label={block+' nach hinten'} disabled={busy||index===groups.length-1} onClick={()=>update(d=>({...d,order:moveModule(d.order,block,1)}))}>↓</button></div>}</li>;
  })}</ol>
  <fieldset className="footswitch-editor"><legend>Fußschalter im Pedal Mode</legend><p>Je Schalter höchstens drei Module. Stelle „Pedal Mode“ am GP-50 ein; die Website ändert die globale Betriebsart nicht.</p>{draft.blocks.filter(b=>b.block!=='NS'&&b.enabled).map(b=>{
   const n=BLOCKS.indexOf(b.block),value=draft.footswitches.fs1.includes(n)?'fs1':draft.footswitches.fs2.includes(n)?'fs2':'off';
   return <label key={b.block}>{b.block} · {modelFor(catalog,b.modelKey)?.title}<select disabled={busy} aria-label={b.block+' Fußschalter'} value={value} onChange={e=>update(d=>({...d,footswitches:assignFootswitch(d,b.block,e.target.value as 'off'|'fs1'|'fs2')}))}><option value="off">Ohne Schalter</option><option value="fs1">FS1 / A</option><option value="fs2">FS2 / B</option></select></label>;
  })}</fieldset>
  {error&&<p className="capability-error" role="alert">{error}</p>}
  <details className="capability-inventory"><summary>GP-50-Funktionsumfang & Prüfstatus</summary>
   <p>{MODEL_CAPABILITIES.length} native Modellbindungen · {MODEL_CAPABILITIES.filter(m=>m.softwareVerified).length} im aktuellen Softwareprofil freigegeben · 0 hardwaregeprüft. Bestehende Sounds behalten ihren gespeicherten Katalog.</p>
   <label>Modelle filtern<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Modell, Block oder Originalgerät"/></label>
   <ul>{matches.map(m=>{const safe=catalog.models.find(p=>p.block===m.block&&p.fxid===m.fxid);return <li key={m.block+':'+m.fxid}><details><summary>{m.block} · {m.name}{m.blockedReason?' · gesperrt':''}</summary><p>{m.origin||'Herstellermodell ohne benanntes Originalgerät'} · FXID 0x{m.fxid.toString(16).padStart(8,'0')}</p><p>Suite-Zuordnung dokumentiert; {m.softwareVerified?'Software-Roundtrip geprüft':'Parameterkonflikt offen'}. Hardware-/Hörtest offen. Protokollprofil 1.1.0; keine Firmware-Version am eigenen Gerät bestätigt.</p>{m.blockedReason&&<p>{m.blockedReason}</p>}<ul>{m.parameters.map(p=><li key={p.slot}>Slot {p.slot}: {p.label} · Suite {p.min}–{p.max} · Default {p.default} · Schritt {p.step}{safe?' · App '+safe.params[p.slot].min+'–'+safe.params[p.slot].max:' · im geladenen Altprofil nicht enthalten'}</li>)}</ul></details></li>;})}</ul>
   <p>SnapTone: 80 bekannte Slotadressen; AMP und CAB werden dabei deaktiviert. User-IR: 20 Slotadressen. Beide gesperrt, solange installierte Dateien und Inhalte nicht verifiziert sind.</p><p>EXP: dokumentiert, gesperrt. {CONTROL_CAPABILITIES.expression.reason}</p>
  </details>
 </div></details>;
}
