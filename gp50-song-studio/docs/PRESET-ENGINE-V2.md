# Preset Engine V2 — implementation and limitations

## Result and scope

The former common chain was reproduced directly in songRecipe and the OpenRouter prompt:
distorted database tones almost always used Black Tail → Tweed Lux → Double 2×12 → Studio; lead added Delay.
Original equipment and most effect families were ignored. The example tone in the AI prompt reinforced that result.

V2 implements Song/data → ToneIntent → documented model candidates → verified fixture-profile synthesis → quality evaluation → strict compiler/decoder.
The musical selection and technical allowlist are separate. Curated, database and AI paths share ToneIntent and synthesis.
The original 552-byte codec, CRC, canonical byte roundtrip, transport, auth, storage adapters and local library formats remain.

**This does not complete full GP-50 model support or prove sonic fidelity.** Only 12 active models plus two disabled placeholders are supported by the existing binary fixture profile.
None of their old display-name aliases has an independently demonstrated correspondence to the official V1.1.0 list.
Consequently no new official model has been declared binary-compatible. In particular, Mesa/Marshall/5150 amps, genuine fuzz and verified 4×12 cabs cannot yet be exported.

## Evidence

- Manufacturer product: https://www.valeton.net/product/gp-50/
- Manufacturer V1.1.0 manual download: https://www.valeton.net/wpfd_file/gp-50_online-manual_en_firmware-v1-1-0-pdf/
- Cross-check inventory: https://tonelify.com/gear/valeton-gp-50
- Manufacturer download redirects to a diversitone PDF host which was inaccessible in this session. No binary IDs were inferred from the manual or list order.
- Existing MIT fixtures: tests/fixtures/gp50-blank.prst and gp50-US-Lead.prst; associated Suite write capture. Existing vendor notices/licenses retained.
- Additional upstream presets.json was inspected: all 100 entries were the same blank preset, providing no additional model coverage.
- GuitarToneAdapt snapshot and CC BY 4.0 attribution remain unchanged, including original bytes and hash. Its links are dataset claims, not independently verified recording evidence.
- OpenRouter official search contract: https://openrouter.ai/docs/guides/features/server-tools/web-search
- Original branch baseline: f6bd343a8e35086b313870939f651ee79fa077c9.
- PR #1 was already merged before this work. All work continues in feat/song-preset-web-mvp; no new PR/branch/merge.

## Musical behavior

ToneIntent preserves song, section, role, genre, era, gear, pickup, gain character, amp family, cabinet requirements, EQ, dynamics, sustain, effects, delay timing, reverb, source classification and uncertainty.

Effect matching covers TS808/TS9, RAT, fuzz/Big Muff/Fuzz Face, wah, octave/pitch/detune, chorus, flanger, phaser, Uni-Vibe, rotary, vibrato and tremolo.
Big Muff is explicitly not equated with Fuzz Face. Unsupported signature effects are reported, not replaced silently with chorus.
No additional drive is inferred from a no-pedals/straight-into-amp description at modest gain.
Clean/rhythm/lead availability follows dataset part/tone_type. Unreferenced roles are labeled Alternative.
A lead role alone never enables delay. Known tempo and dotted-eighth timing produce deterministic delay times. Missing timing remains uncertain.

Selection ranks original gear family, gain/headroom, cabinet size and signature effects. Bass/acoustic models are excluded from normal guitar ranking.
VERIFIED_BINDINGS is the future reviewed bridge between inventory and executable profile. It requires an exact FXID, parameter-label match and evidence.
No fabricated binding is present.

Existing fixture amps have separate bounded nonlinear gain curves. Twin exposes bass/middle/treble; Tweed exposes Tone.
The five-band fixture EQ is treated as a correction EQ, not as Mesa's five-band EQ.
Volume remains 45 by default; gain-stage levels are bounded. AMP/CAB remain enabled for PA and CUBE line input.

## AI, research and costs

1. Analysis produces a strict ToneIntent schema, not a device command.
2. Synthesis receives ToneIntent, the complete 162-entry informative inventory and the separate fixture-profile export allowlist.
3. Strict validation and compiler roundtrip run before caching/saving. One configurable deterministic correction pass can fix valid but mismatched model/activation decisions, with no extra model calls. Invalid device data fails closed.

No tonal example preset is sent. The old provider-neutral Planner also receives a structural schema.
Sources in model-written JSON are discarded. Only provider URL-citation annotations with a matching reported search count are eligible.
A provider-retrieved citation is evidence of retrieval, not verification that every equipment assertion is historically correct.
Recording/live/unspecified remain separate source contexts; automatic citations use unspecified until independently classified.

Research uses the documented openrouter:web_search server tool, pinned Exa instant mode:
max_uses=1, max_tool_calls=1, max_results=5, max_total_results=5, max_characters=1500.
Domains are restricted to guitar/interview/studio publications and GuitarToneAdapt.
HTTPS only, no credentials/ports/private literal hosts; no arbitrary source URL is fetched by the app.
Retrieved text is untrusted data. Secrets stay in the Authorization header, never in prompts.

Paid research is OFF by default. Enable only with both RESEARCH_MODE=exa and RESEARCH_MAX_USD>0.
The research reservation is part of the existing total budget. Total/request limits are preserved.
The published Exa instant tariff is $0.007/search at implementation time; reserve includes 10% margin.
Analysis and synthesis have separate worst-case allowances; combined reservation is persisted before paid calls.
All reservations and failure markers survive errors. No automatic paid retry.
Reported provider costs are summed; missing costs stay null. A prior $0.02 request cap may reject a researched request before spending.
Changing the cap is an explicit operator configuration, not an automatic budget increase.

A 30-day versioned research cache is stored inside the existing ledger and shared across song roles.
It survives a synthesis failure and service restarts. Existing ledgers without research fields remain readable.
Engine version and research mode enter the preset-cache key. User-created saved bytes are never silently regenerated.
Old presets retain their own catalog and bytes. Editing a generated draft invalidates its musical report and marks it manual.

The cheap existing google/gemini-2.5-flash-lite model remains configurable and price-checked.
**No paid A/B model benchmark was run:** no explicit model-comparison test budget was configured.
V2 makes no claim that this model is musically superior. A two-model paid comparison and real provider search/schema smoke test remain required before claiming measured improvement from research.

## Before/after examples

Numbers below are device-profile start values, not measured audio equivalence.
Cabinet legacy identities remain unverified. Every export still passes the strict fixture-profile compiler. All unverified official target identities are reported as unsupported, including clean/crunch targets; broad resemblance never upgrades an identity mismatch to verified musical quality.

| Song/part | Before | V2 target and actual export | Important difference / limit |
|---|---|---|---|
| Numb rhythm | Black Tail Gain 68 → Tweed Gain 42 → Double 2×12 → Studio Mix 8 | Target Mess DualM/Mess 4×12. Export Twin Gain ~25, Bass 48/Mid 47/Treble 57 + RAT Gain ~72/Filter 45, fixture cab, EQ, reverb Mix 2 | Dataset Mesa gear drives intent; controlled high-gain approximation disclosed. No verified Rectifier or 4×12 implementation. |
| Mayonaise rhythm | RAT Gain 82 → Tweed Gain 50; generic cab and reverb | Target UK 800 + Sora Fuzz approximation to requested fuzz family + UK GRN 4×12. Export Tweed Gain ~54/Tone 54, RAT Gain ~70/Filter 42; reverb Mix 4 | Fuzz is recognized, genuine Big Muff/Fuzz is explicitly unsupported. Original gear and EQ affect the result. |
| Mayonaise clean | Twin Gain 23 + automatic chorus + Studio Mix 24 | Twin Gain ~33; clean, no invented chorus/delay; Hall Mix 8 | Dataset contains only distorted riff. Clean is clearly Alternative, not claimed as a sourced original intro. |
| Creed My Own Prison rhythm/lead | Same Tweed/RAT/cab; lead adds 380-ms delay | Song absent from pinned dataset. Runtime requires researched AI or remains an unreferenced Alternative. Offline benchmark separately tests supplied Mesa rhythm vs lower-gain/flanger lead hypotheses | No false claim that offline song lookup knows the recording. Flanger, high-gain amp and 4×12 remain unsupported. Lead delay is not automatic. |

Creed hypotheses in the benchmark are deliberately labeled authored-test-hypothesis and are not added as researched song presets.
They exercise a different role/gain/modulation intent; their studio authenticity is not established.
Dataset sources for Numb/Mayonaise remain attached to their intents, including GuitarToneAdapt URLs and original source links.

## Verification and benchmark

Initial local integration: 184 tests passed, with all 3,489 indexed song/variant recipes strictly compiled and decoded.
The local environment became unavailable during final work; the implementation was preserved via GitHub and subsequent checks run in GitHub Actions on Node 24.
The first remote V2 commit passed typecheck, all existing tests and build. The subsequent Node 24 CI passed 227 tests, lint, typecheck, build and the 20-song/26-part benchmark (26/26 roundtrips). A final UI-consistency/portfolio diagnostic refinement adds another test; its CI run is the final authority. See evidence/preset-engine-v2-benchmark-summary.json for actual recorded results, with its source commit and CI URL.

Run:
- npm run typecheck
- npm run lint
- npm test
- npm run benchmark
- npm run build

The reproducible suite contains 20 songs / 26 parts spanning the 12 requested examples plus blues, country, classic rock, shoegaze, funk, ambient/post-rock, punk and alternative.
It checks source lineage, intended amp/effect families, missing-model reporting, deterministic generation and compiler/decoder roundtrips.
The benchmark does not reward arbitrary model inequality. comparePresets is a structural diagnostic, not an audio similarity percentage.
Sparse or questionable dataset claims are exposed rather than upgraded to verified historical facts.
No live paid calls, hardware writes, playback, perceptual audio score or hardware compatibility claim are part of the software benchmark.

Additional tests cover missing/forged sources, domain restrictions, search limits, cache/restart/cross-role reuse, failures after reservation, missing research budgets, invalid ToneIntent, unchanged old presets and report invalidation after manual edits.
Browser screenshot/responsive verification could not be repeated after the local environment disconnected.
The shared Request/Response HTTP API is integration-tested without a listening socket; simulator/ACK/recovery tests remain intact.

## Still required

Independent GP-50 captures that identify official model names and parameter slots/ranges, followed by reviewed bindings and hardware/ear tests.
Until then the full inventory is knowledge, not an expanded executable sound palette.
A real OpenRouter search/schema integration test and a budgeted identical-case model A/B comparison.
Research coverage for Creed and verification of exact recording-vs-live gear claims.
A second listening session on PA/active monitors to tune gain/EQ/cab approximations and confirm level consistency.

## V3 continuation

V2 is retained as historical evidence. The fixture collapse and expanded published mappings are addressed in [PRESET-ENGINE-V3.md](PRESET-ENGINE-V3.md). V2 benchmark metadata remains frozen in tests/fixtures/v3-frozen-v2-baseline.json; do not read current software checks as past hardware tests.
