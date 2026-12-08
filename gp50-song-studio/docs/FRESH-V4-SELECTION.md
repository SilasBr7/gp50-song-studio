# Fresh V4 catalog selection after the cloud reset

Date: 2026-10-30. Investigated baseline: `25b3401f1323e792d50cec50995ef3b9a92ce7f8`.
This is a selection/cache correction, not a new tonal algorithm. Engine stays
`tone-engine-4.0.0`; the deployment's Git SHA identifies the corrected application.
Retaining the engine key also avoids invalidating paid unknown-song caches.

## What the reset did and why Numb looked unchanged

The production Neon connector confirmed the two original reset records are tombstones
(revision 2, preset NULL, 2026-10-30 14:04 UTC). Later active rows exist and changed
while this investigation ran; the app/user is active. No database writes, deletions,
schema changes, new snapshots or resets were performed in this fix.

The five distinct layers are:

| Layer | Contents | Effect of resetting Neon presets |
| --- | --- | --- |
| Built-in song catalog | 1,163 identities/search entries and 1,240 licensed guitar references in `guitar-tones.json` | None; all songs remain |
| Static/curated recipes | Historical `recipe()` had special Numb/Mayonaise gain/amp/fuzz defaults, separate from actual reference records | None; this duplicate logic is now removed |
| Dynamic V4 | `intentFromSources → synthesize → validate/compile`: derives current models, controls, routing and report per requested role | Recomputes locally, deterministically, without a paid AI call |
| Neon cloud | Saved user preset JSON/bytes/catalog/provenance, revisions and tombstones; separate AI budget/cache/rate tables | Only saved rows are affected; no effect on frontend sources |
| IndexedDB | Local saved sounds and offline outbox (`library-cloud-v1`), original migration backup (`library`), separate hardware journals/backups | Synchronization applies tombstones, but a genuine offline edit may survive as a separate sound |

Before this change the actual fresh path already used `songPlan`, not the hardcoded
`recipe()` helper. Numb Rhythmus's source gain is 8/10; V4 calculates Mess DualM Gain
80, Presence 60, Level 48, Bass 60, Mid 45, Treble 65; Gate 28; Mess 4x12; EQ
+2/-2/-1/0/+2; Room Mix 2/Decay 25. This exactly reproduces the reported screenshot
without reading a saved preset. Same sources and engine can legitimately give the
same bytes; fresh calculation does not imply random changes or improved sound.
Numb Clean and Lead remain explicitly labelled alternatives because only a riff
reference is present. A fresh V4 run does not perform fresh web research/audio analysis.

Real issues found: catalog navigation preferred a matching saved preset of any engine
age; the UI did not provide the named direct fresh action consistently; a separate
compatibility recipe helper retained different hardcoded values; the server consulted
the AI ledger cache before checking for a known catalog reference and labelled newly
synthesized catalog results `cacheHit:true`.

## Resulting behavior

- Every known song selection and every Clean/Rhythmus/Lead click (including the active
  part) runs fresh V4 using current licensed sources. Initial Numb and Startprofil use
  the same path. Draft and provenance come from one synthesis, rather than two runs.
- **Neu aus Songreferenz · V4 · $0** directly recalculates even from an opened saved
  original, without any storage/cache lookup or network model request.
- **Meine Sounds → Laden** deliberately preserves saved originals byte-for-byte.
  Fresh catalog selection detaches the editor from the original ID. Saving/editing
  fresh results cannot silently overwrite a different original. Existing deduplication
  may reuse an exactly identical song/part/byte version.
- Custom songs retain saved AI/manual results; an unknown title cannot honestly be
  analyzed without sources or the separate existing AI flow.
- `recipe()` now consumes the same validated sources as `songPlan`; Numb/Mayonaise
  special parameter assignments are gone. `SONGS` still supplies priority/metadata.
  Reviewed source annotations remain; these are not stored GP-50 presets.
- Known server requests calculate before consulting historical cache, report
  `cacheHit:false`, and do not write the budget ledger or call a provider. Unknown-song
  paid cache/failure/budget protections and identifiers are unchanged.
- No destructive browser migration/clear, cloud reset, hardware write, dependency,
  environment variable, secret, tariff or hardware-safety change.

## Validation and safeguards

Before source changes: typecheck, lint, all **401 tests**, full build/benchmarks,
Chromium desktop and mobile WebKit song/download/strict-decode journeys, PostgreSQL
cloud/offline/independent-device tests, and both GATT-emulator suites passed locally.
The checkout started clean; work uses a separate fix branch based on the exact SHA.

After correction: **411 tests**, including all **3,489** catalog song/part selections,
source-perturbation tests for each Numb role, compatibility-helper equivalence, stale
current-key server cache bypass, unchanged ledger and saved/hardware sentinel tests.
Browser regression seeds three old Numb presets at volume 13, loads the originals,
uses fresh selection and actual `.prst` downloads, and verifies the originals still
load at volume 13 with migration backup/hardware sentinel retained and zero `/api/plan`
requests. Tests run in desktop Chromium and mobile WebKit. CI also runs these journeys
against the exact deployed production SHA. GATT tests are emulators, not hardware.

No physical GP-50, Bluefy/iPhone or listening acceptance is claimed. No authenticated
write test against production Neon was performed; isolated PostgreSQL/browser tests
cover writes. Read-only live Neon checks confirmed the reset and subsequent activity.

Rollback: redeploy the previous exact production commit. No database rollback or
browser-data deletion is required. Production acceptance is the exact SHA gate,
matching API/frontend/capability versions, and fresh production browser regressions;
see the merged PR and its main CI run for deployment evidence.
