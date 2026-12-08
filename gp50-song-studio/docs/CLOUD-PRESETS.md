# Cloud preset library

The existing Neon `DATABASE_URL`, server-side session cookie and access password now protect a persistent preset library. No second database, paid plan, new runtime dependency or AI call is needed. Preset Engine V3 and the generation budget ledger remain unchanged.

## Use

1. Open the existing production website and sign in under **Deine Sound-Cloud** using the existing access password (never an API key).
2. Existing IndexedDB presets migrate automatically, without deleting the original local collection. Identical song/artist/part/bytes deduplicate across browsers even when their old IDs differ.
3. Catalog navigation always recalculates known songs/parts locally with V4; saved originals are opened explicitly from **Meine Sounds → Laden**. No deletion or browser reset is required. See [Fresh V4 selection](FRESH-V4-SELECTION.md). Generated AI presets save automatically. Editing a sound saves it automatically; **Sound merken** also saves/updates the current sound. Merely browsing a reference does not add every browsed song to the library.
4. On another device, open the same website and sign in with the same password. The library loads automatically. **Jetzt synchronisieren** refreshes immediately; visible online pages also refresh on focus, reconnection and every minute.
5. **Löschen** records a durable deletion and propagates it to other devices. **Sammlung sichern** and **Sammlung importieren** still work offline.

The existing auth is a single shared-password owner login, not a multi-user account system. All holders of that password share this one library. A stable server-controlled namespace scopes ownership; random, one-hour session IDs never identify the library. Different namespaces remain isolated. Logging out keeps the local offline collection; the next cloud request requires authentication.

## Storage and migration

`gp50_presets` is separate from `gp50_generation_ledger` and `gp50_generation_rates`. Its additive table and fingerprint index are created idempotently on the first authenticated preset request. The existing generation journal is never initialized, updated or reset by this path. Preview deployments cannot reach production data or reuse production auth.

Each record stores the complete `SavedPreset` JSON: song/artist, timestamps, validated draft, block models/effects/parameters, catalog, provenance/Engine V3 report, 552 GP-50 bytes and their SHA-256. Optimistic integer revisions, mutation IDs and tombstones protect updates, retries and deletes. A unique fingerprint prevents duplicate live sounds with the same song/part/bytes. IDs and SQL scope are never taken from a client owner field. All SQL inputs are parameterized. GET is authenticated; mutations additionally require the trusted same origin, JSON and a bounded request. GP-50 compiler/byte/hash validation runs server-side. API responses are `no-store` and excluded from the service worker cache.

The original IndexedDB key `library` remains an unchanged pre-migration backup. The atomic key `library-cloud-v1` holds both current library records and the durable pending changes. IndexedDB write completion precedes any acknowledgement. Web Locks serialize read/modify/write across browser tabs where supported. No local data is cleared when the cloud fails; retry remains explicit in the status.

Repeated writes use the same mutation ID until confirmed. A lost server response is retried without a second version. Simultaneous distinct edits preserve both versions rather than overwriting either. A stale untouched browser accepts a remote deletion; a genuine offline edit concurrent with deletion survives as a separate sound. The library still limits new/imported sounds to 200; migration and conflict resolution retain excess existing data instead of truncating it. Backups allow 20 MB; individual cloud requests allow 512 KB, with five records per page to stay below serverless response limits.

## Deployment and required access

Use the existing Vercel project and root directory `gp50-song-studio`. No new environment variable is required when production already has:

- `DATABASE_URL`: existing Neon TLS connection string, with permission to create the additive table/index and select/insert/update its rows.
- `GENERATION_PASSWORD` and `SESSION_SECRET`: existing login configuration.
- Existing trusted application origin and generation namespace unchanged.

No subscription upgrade is requested. If the database role cannot create tables/indexes, run `initializePresetSchema(query)` from `server/preset-store.ts` once with an authorized Neon role, then grant normal row access to the runtime role. Do not run a generation-journal reset or change its namespace. Missing connection, permissions or expired login is visible in the sync panel, while local presets remain available.

For live acceptance, sign in on two independent browsers/devices, save a sound on A, reload A, open it on B, edit offline and reconnect, then delete it and verify the deletion on both. A live authenticated Neon check requires the production access password/session or connected operator access; a public readiness response alone does not prove a committed cloud write.

## Automated validation

`tests/cloud-library.test.ts` runs the actual SQL in PostgreSQL (PGlite, development-only), not a handwritten SQL mock. It covers CRUD, migration, independent sessions/devices, namespace isolation, reload, pagination, backup/import, stale and uncertain requests, concurrent edits/deletes, writes during an in-flight request, stale editors after a background pull, local storage failure, request validation and unchanged AI budget/no paid provider calls.

`scripts/cloud-browser-check.mjs` uses two independent browser contexts in Chromium and mobile WebKit against the real HTTP API and PostgreSQL engine. It covers legacy IndexedDB migration, login, autosave, offline/reconnect, generated preset saving through the no-cost server demo, reload and cross-context deletion. These are browser/device simulations, not physical iPhone or live Neon tests. `npm run test:browser` runs both the existing V3 journeys and this cloud journey; CI retains their evidence.

Local validation: 347 tests, typecheck, lint and production build passed. Browser downloads in the managed workspace returned invalid archives, so browser acceptance is delegated to the existing GitHub Actions runner and must be checked before merge. Production Neon/physical-device acceptance must not be claimed without the authenticated live check.
