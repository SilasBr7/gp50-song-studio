# Preset Engine V3 — evidence and release gate

Baseline: `faf033b66ebcc84bf1cfe7a6a2782d7640758603`, `tone-engine-2.0.1`. New engine: `tone-engine-3.0.0`, analysis `tone-intent-3`, catalog `gp50-published-map-3`.

## Root cause and implementation

V2 `synthesize()` selected `vintage ? tweed : twin`, automatically added RAT-like `black-tail` for distortion **including fuzz**, and usually selected `double-cab`. `VERIFIED_BINDINGS=[]` prevented the desired official inventory from changing the exported algorithms. Thus good-looking ToneIntent analysis still collapsed onto the fixture template. Unit validity did not measure musical suitability.

V3 selects musical targets first, then resolves explicit FXID/parameter bindings, then synthesizes controls for those models. Amp saturation no longer implies a distortion pedal. Requested fuzz has priority over generic distortion, modulation/PRE block conflicts are reported, and delay remains evidence-driven. Gain staging distinguishes clean headroom, amp distortion and a pedal into a lower-gain amp. Amp EQ, fuzz, filter, presence, delay time/feedback and reverb controls use the actual mapped slots. All output levels remain conservative for PA/active monitor/line input.

Original equipment strings, pickup, section, source URLs, uncertainties and alternate tuning notes survive conversion. Main-amp precedence follows the first stated amp rather than allowing an overdub to override it. Specific Bassman/Plexi references select their closer models. Negative statements and a CE-1 used as a preamp do not enable unrelated pedals/modulation. Reviewed artist interviews provide narrow corrections; the remaining dataset is not promoted to verified recording history.

Database and AI drafts pass through the same deterministic synthesis. The AI analysis describes ToneIntent; the existing second structured candidate call remains format-validated, but the output always uses canonical engine synthesis. This prevents free AI parameter choices from reintroducing the collapsed recipe. The prompt carries a compact complete inventory and explicit allowed parameter tuples. Authentication, persistent ledger, costs, search limits and failed-request reservation remain enforced. With the pinned default model pricing, the worst-length no-search request quote remains below the existing $0.02 per-request cap; no production budget/secret was changed.

## Expanded mapping and its limits

78 named models are bound from explicit public Suite-derived GP-50 records, versus 12 active fixture models before. Source repository: `drewmerc302/valeton-gp50`, commit `47b2b583bc9b2ba8936fe247ae29af790c6dc6a3`, `app/static/data/fxid_ring.json`, blob `79f6bb3433340c98b1c3f2cac414a51ff8787119`. Its extraction script names `module50_data.json` and records each parameter's `algId`; IDs are never inferred from list position. The source's deployed 100-preset JSON is explicitly `source: blank`, so it was rejected as factory/capture evidence. Two additional public binary fixtures were GP-5, not independent GP-50 model captures; neither is relabelled as GP-50 proof.

The checked factual subset contains no manufacturer descriptions or DSP/capture assets. Every included record is tested for explicit model identity, conservative range inclusion, slot boundaries, encoded FXID/floats and strict roundtrip. The existing fixture-only profile is retained for legacy data. Corrections include A-Chorus slot 2 = Tone (not Mix), slot 3 = Sync, RVB `0x0c00000b` = Air (not Studio), Spring decay in slot 1, and EV 51 presence in slot 6 (slot 5 reserved).

This is **published mapping + software encoding evidence**, not an independently captured GP-50/Suite roundtrip or hardware approval. See the per-model coverage ledger. SnapTone/User-IR dependency slots remain disabled. No NAM/IR file is assumed installed. No new FXID or parameter address was invented.

Musical gaps remain explicit: Big Muff versus Fuzz Face, Fuzz Factory gating/oscillation, Matchless HC-30 versus Chieftain, Dumble/Two-Rock, Marshall Major/Super Bass, and Mesa Mark/Studio Preamp versus Rectifier/Lone Star. Fixed wah position/auto-filter does not reproduce a performance's pedal motion; EXP remains locked. These approximations can be exported as disclosed candidates, not claimed to be the original sound.

## Reference quality

The pinned GuitarToneAdapt data has 1,252 rows; 12 bass rows are excluded, all 1,240 guitar rows remain available across 1,163 indexed songs. Existing tests compile all 3,489 song/role selections. Dataset links and confidence are provenance, not independent verification. Unmatched roles are alternatives, never claimed original parts.

First-person material actually read for narrow editorial checks:

- Rzeznik interview: https://www.guitarworld.com/features/john-rzeznik-goo-goo-dolls-tunings — B/D drone tuning and five-string instrument; does not independently validate the dataset's exact Matchless model. No advice to retune arbitrary strings without a suitable setup is encoded.
- Corgan interview: https://www.premierguitar.com/features/artist-features/the-billy-corgan-interview — Op-Amp Big Muff in the Siamese Dream recording context; no confirmation of every Mayonaise layer/player or settings.
- Bellamy interview: https://www.guitarworld.com/features/muse-matt-bellamy-the-will-of-the-people — futuristic production first explored on Supermassive Black Hole and fuzz/DI technique; choosing a fuzz target is an explicitly labelled inference, not a verified exact pedal.
- Frusciante report/interview material: https://www.guitarworld.com/features/john-frusciante-best-red-hot-chili-peppers-guitar-moments — dynamics/bridge pickup and amp-era context; conflicting exact guitar claims remain exposed.
- Edge's tech rig rundown: https://www.premierguitar.com/gear/rig-rundown-u2s-the-edge — 2018 **live** context, not exact 1987 recording settings. A dotted-eighth musical delay translation is not a claim of a dual-delay studio reconstruction.
- Angus Young interview: https://www.guitarworld.com/gw-archive/angus-young-acdc-discusses-guitar-riffs-and-brown-gibson-sgs-1991-guitar-world-interview — Marshall head/cab approach; no exact Back in Black knob claims.

Official product and V1.1.0 manual landing pages were retrieved. The linked official PDF download redirected to an inaccessible host in this environment; a direct PDF review is **not** claimed. The public protocol records provide the explicit numeric mappings. Additional commercial preset listings were found, but no unlicensed or unsupported download was used as evidence.

## Frozen comparison and automated gate

`tests/fixtures/v3-frozen-v2-baseline.json` was generated before V3 edits using the exact baseline source files (matched against GitHub blob hashes). It retains full drafts, active models, parameters, SHA-256 and base64 bytes for the same 36 songs/72 roles, plus all six original suspicious V2 groups. The requested Creed/fleabag cases missing from the dataset are four explicitly authored hypotheses, not researched studio presets. 68 cases use licensed dataset records; 41 roles have dataset part support, 31 are labelled alternatives.

`npm run benchmark:v3` writes a machine-readable report with each new ToneIntent, selected models/IDs, active control values, bytes/hash, strict roundtrip, baseline difference, near-pair diagnostics and the six-group audit. All 72 roundtrips pass. V3 no longer collapses any of the original six heterogeneous groups onto the V2 model template; remaining approximations are reported. This is an algorithm/parameter distinction, **not** measured acoustic similarity.

Similarity excludes name, song ID, role label, slot, footswitch metadata, inactive controls and unused tempo. It includes all active blocks (including NR/PRE), encoded FXIDs, audible active order, normalized editable controls and preset volume. Equal real rigs are permitted. Near-equal opposing clean/fuzz/distortion/delay targets must have an explicit limitation; a silent collision fails the gate. No random diversity is introduced.

Commands: `npm run typecheck`, `npm run lint`, `npm test`, `npm run benchmark:v3`, `npm run build`, `npm run test:browser`. The build also runs the frozen comparison and includes the baseline in the GPL source archive so checks remain reproducible.

## Stored presets and browser behavior

Old presets retain their original catalog, bytes and provenance. The engine and catalog revisions partition new server cache keys; research records use a new version. The service worker already versions assets and excludes API/version responses. The UI detects legacy engine versions and offers an explicit old/new comparison before adopting a new draft. Saving makes a separate entry; even identical bytes with different engine provenance no longer silently deduplicate into an old entry. Loading/saving legacy reports uses their own catalog.

The UI displays target versus GP-50 models, visible key controls, source/approximation limits, engine/build identity, and distinct AI-researched, database, alternative, demo and manual states. A custom title alone is explicitly an unanalysed starting point. PRE models are now editable. Small-screen comparison panels stack vertically.

## Release evidence / outstanding work

Local automated unit/integration, strict compilation, mapping/ranges, all indexed songs and comparison checks are recorded in the V3 evidence files. Playwright journeys cover fresh storage, Iris/Numb/Mayonaise, all role switches, actual downloaded bytes, save/reload/load, explicit regeneration, unknown-song demo and simulator ACK/readback. Chromium desktop and WebKit iPhone viewport must pass CI before merge. The local browser installer returned truncated downloads; no local WebKit pass is claimed.

Production baseline `/version.json` independently returned engine 2.0.1, commit faf033b and environment production. `/api/status` reported a configured $1 ledger/$0.02 per-request cap and research disabled. No generation password/session or server-held API credential was available to this execution; **no live paid model/search call** is claimed. Mock/integration coverage is separate. Recorded new charges from this execution: $0. Production secrets/budgets were left unchanged.

Merge and deployment status must be recorded from actual GitHub/production results, not this document's existence. Final production acceptance requires exact main SHA in `/version.json`, production environment, new assets and fresh production browser comparisons. Hardware, Valeton Suite import/export, firmware compatibility in practice, persistent device storage, physical iPhone Safari and listening/PA level matching remain **not tested**. Software semantic plausibility may pass with disclosed approximations; exact studio-tone and acoustic acceptance remain open.

## Final software hardening

Supported specific equipment takes priority over a generic family recipe (e.g. JTM45, Soldano, Rectifier Vintage, DS-1, SD-1, EP Booster). Existing sourced delay survives an explicitly alternative lead role; role alone never invents delay. Range parsing keeps delay ranges separate and uses an exposed midpoint rather than misreading a short-delay upper bound as the rhythmic delay. U2's cited 80–200 ms + 350–450 ms dual-delay reference now becomes a disclosed single long-stage 400 ms approximation; the absent second stage is explicit. First actual Chromium/mobile WebKit CI journeys passed at d42eeadb6af1d5225f6ad0796346a289e4914767; the final commit must pass them again. Full cases and six compact comparisons: [V3-COMPARISON.md](V3-COMPARISON.md).

The main-branch CI additionally waits for the exact main SHA on the real production domain, verifies production environment, current JS asset and server engine, then repeats the real browser/download/simulator journeys in fresh Chromium and mobile WebKit contexts on that domain. A failed production check prevents production acceptance. Physical iPhone and GP-50/audio testing are separate and remain open.
