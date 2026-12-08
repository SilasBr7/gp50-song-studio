import { test, expect, afterAll } from './VLTN-Tone-Studio/app/node_modules/vitest/dist/index.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { checkPrst } from '@/screens/library/import';
import { applyEdits, blankGp50Prst, parsePrst, listRecords, refixCrc } from '@/gp5/lib/prst.mjs';
import { MockGp5 } from '@/gp5/lib/mock-device.mjs';
import { nativeGp50Bank } from '@/gp5/lib/mock-bank.mjs';
import { Gp5Session } from '@/gp5/lib/session.mjs';
import { analyseGuitar } from '@/song/tonematch/analyse';
import { proposePreset } from '@/song/tonematch/proposal';
import { plucks } from '@/song/tonematch/test-signals';
import { modelsFor } from '@/state/preset-codec';
const findings: Record<string, unknown> = {};
const work = resolve(process.cwd(), '../..');
const base = blankGp50Prst('Audit');
afterAll(() => writeFileSync(resolve(work, 'audit-extra-results.json'), JSON.stringify(findings, null, 2)));

test('native GP-50 fixtures pass production import validation and no-op export byte equality', () => {
  const names = ['gp50-blank.prst', 'gp50-US-Lead.prst', 'gp50-76-VoxUltNAM.prst'];
  findings.fixtures = names.map(name => {
    const b = new Uint8Array(readFileSync(new URL('./VLTN-Tone-Studio/app/src/renderer/src/gp5/fixtures/' + name, import.meta.url)));
    expect(checkPrst(b).ok).toBe(true); expect(applyEdits(b)).toEqual(b);
    return { name, bytes: b.length, validation: checkPrst(b) };
  });
});

test('random, empty, truncated, appended, CRC-damaged and invalid chain are rejected', () => {
  const crc = base.slice(); crc[300] ^= 1;
  const chain = base.slice(); const rec = listRecords(chain).find(r => r.tag === 2)!; chain[rec.offset + 12] = 9; refixCrc(chain);
  const tlv = base.slice(); tlv[43] = 255; tlv[44] = 255; refixCrc(tlv);
  const variants = { empty: new Uint8Array(), zero552: new Uint8Array(552), truncated: base.slice(0,551), appended: new Uint8Array([...base,0]), crc, chain, tlv };
  findings.rejections = Object.fromEntries(Object.entries(variants).map(([name,b]) => { const result = checkPrst(b); expect(result.ok).toBe(false); return [name,result]; }));
});

test('audit observation: CRC-valid NaN, Infinity and out-of-range parameters pass production checkPrst', () => {
  findings.semanticParams = [NaN, Infinity, 1000000].map(value => {
    const b = applyEdits(base, { blocks: { AMP: { params: { 0: value } } } });
    const result = checkPrst(b); expect(result.ok).toBe(true);
    return { value: String(value), result, parsedValue: String(parsePrst(b).blocks[3].params[0]) };
  });
});

test('audit observation: CRC-valid unknown model and invalid footswitch masks pass import', () => {
  const unknown = applyEdits(base, { blocks: { AMP: { fxid: 0xdeadbeef } } });
  const fs = base.slice(); const rec = listRecords(fs).find(r => r.tag === 3)!; new DataView(fs.buffer).setUint32(rec.offset,1023,true); refixCrc(fs);
  findings.semanticOther = { unknown: checkPrst(unknown), invalidFootswitches: checkPrst(fs) };
  expect(checkPrst(unknown).ok).toBe(true); expect(checkPrst(fs).ok).toBe(true);
});

test('audit observation: mutations to bytes outside CRC coverage', () => {
  findings.headerMutations = [0,5,19].map(offset => { const b=base.slice();b[offset]^=1; return { offset, result:checkPrst(b) }; });
  expect((findings.headerMutations as any[])[0].result.ok).toBe(false);
});

test('GP-50 simulation: file export/import/write with byte-exact saved body and explicit verify', async () => {
  const dev = new MockGp5({ presets: nativeGp50Bank([base]) });
  const s = new Gp5Session(dev.transport(), { timing: { settleMs:5, editSettleMs:1, postSelectMs:5, interMessageMs:20 } });
  try {
    expect(await s.identify()).toBe('gp50');
    const b=applyEdits(base,{name:'AuditSong',blocks:{AMP:{enabled:true,params:{0:63}}}});
    const file=resolve(work,'audit-generated-gp50.prst');writeFileSync(file,b);
    const loaded = new Uint8Array(readFileSync(file)); expect(checkPrst(loaded).ok).toBe(true);
    const write=await s.writePreset(60,loaded,{confirm:true});expect(write.verified).toBe(true);
    const exported=await s.exportPreset(60);expect(exported).toEqual(loaded);
    expect(dev.violations).toEqual([]);
    findings.mockRoundtrip={write,bytes:exported.length,validation:checkPrst(exported),violations:dev.violations};
  } finally { await s.close(); }
});

test('Tone Match analysis and GP-50 proposal work without any pedal; models and ranges resolve', () => {
  const rate=44100;const x=plucks({seconds:4,sampleRate:rate,seed:73,gap:0.35,decay:0.15});
  const a=analyseGuitar(x,rate);const p=proposePreset(a,'gp50');
  expect(p.device).toBe('gp50');expect(p.blocks.length).toBe(10);
  for(const b of p.blocks){if(b.fxid===null)continue;const m=modelsFor('gp50',b.index).find(m=>m.fxid===b.fxid)!;expect(m).toBeDefined();for(const v of m.params){const value=b.params![v.index];expect(Number.isFinite(value)).toBe(true);expect(value).toBeGreaterThanOrEqual(v.min);expect(value).toBeLessThanOrEqual(v.max);}}
  findings.offlineToneMatch={duration:a.durationS,gain:a.gain,summary:p.summary,confidence:p.confidence,blocks:p.blocks.map(b=>({code:b.code,enabled:b.enabled,title:b.title}))};
});

test('audit observation: silent input still yields a preset proposal', () => {
  const a=analyseGuitar(new Float32Array(44100*2),44100);const p=proposePreset(a,'gp50');
  findings.silentAnalysis={activeShare:a.level.activeShare,confidence:p.confidence,summary:p.summary};
  expect(a.level.activeShare).toBe(0);expect(p.blocks.length).toBe(10);
});
