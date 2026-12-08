# Bluefy Bluetooth rollout — 2026-10-31

Hardware acceptance: **OPEN**. On December 8, 2026, the user reported a successful real GP-50 connection using Bluefy on an iPhone. Closing Bluefy disconnected it. **Keep Bluefy open and in the foreground throughout every transfer.** Firmware, iOS, Bluefy and app versions were not recorded; this report is not an independent test and does not establish device write, restore, reboot or audio results. No physical GP-50 or iPhone/Bluefy was reachable from the implementation environment. Automated browser/GATT tests use a clearly identified peripheral emulator and cannot certify radio timing, GP-50 BLE advertisements, firmware behavior, flash persistence or audio.

## User flow

1. Open the existing HTTPS site in Bluefy, enable GP-50 Bluetooth (hold EXIT/BT), close Suite/other device connections.
2. Select/create/load a song sound. Cloud-authenticated Neon presets and IndexedDB continue through the existing pipeline, unchanged.
3. Tap **GP-50 verbinden** with the global connection button. The app subscribes to the MIDI GATT characteristic, identifies the 511-byte GP-50 body, reads firmware/globals/modified status and all 100 slot names. Backups preserve the original raw 16 name bytes as well as the body; display-name trimming never changes the backup. A failed handshake never exposes an active session.
4. Keep a separate official backup. The redundant experimental switch has been removed; normal transfers retain all identity, firmware, artifact, original-hash, backup and readback checks. Firmware other than `1.1.0` and altered catalogs remain locked; `1.1.0` is a protocol test profile, not a hardware approval.
5. Select any slot (zero-based protocol indices 00–99), tap transfer, inspect its freshly read name and approve the named destination. Reading selects the preset on the pedal; unsaved pedal edits prevent selection. No empty-slot assumption is made.
6. The original is read again and compared with the approved hash, persisted with a transaction journal, checked for device-side slot changes, then written once. All 29 protocol ACKs and a full name/body readback after changing slots are required. Success explicitly leaves reboot/listening acceptance open.
7. On interruption, reconnect and **Zustand prüfen**. Unknown state blocks new writes. Restore rechecks identity/firmware/current bytes, persists the displaced content and verifies the restored original. No automatic frame retries or automatic reconnects.

Simulator code exists only as a development/test dependency, with no import in the production app entrypoint. Existing simulator journals are archived locally on initialization, never presented as device transfers. Hardware journal import rejects simulation records before modifying storage. `.prst` export/share remains available without Bluetooth.

## Transport decisions

- Existing vendored protocol implementation and fixtures retained, including proprietary framing/CRC and 29-frame writes; no third-party editor implementation copied.
- Standard MIDI GATT UUIDs, empty read handshake where Read is advertised, notification subscription, the GP-50 bare-EOX/complete-frame BLE profile and existing 30-ms pacing/350-ms settling retained (see BLUEFY-CONNECTION-FIX.md).
- Awaited and serialized GATT writes, modern methods preferred; `writeValue` supported only when modern methods are absent. No retry/fallback after an attempted write fails. Close/timeouts fence queued sends. The old session closes before reconnecting GATT; late connection completion is disconnected.
- ACKs have no proven frame correlation ID. Timeouts poison the session; no blind ACK retries. Default 600-ms ACK timeout remains a **hardware test parameter**, not measured Bluefy performance.
- Browser visibility/pagehide closes the session even when idle, clears identity and target approval, and leaves any in-progress journal for recovery. This cannot guarantee delivery of lifecycle events when iOS terminates a process; the durable journal is the recovery mechanism.
- Web Locks coordinate transfers when supported. UI/session guards always serialize local operations. Other applications and physical controls remain external actors: close competing clients and avoid pedal operation during a transfer.

## Verification and boundaries

Commands: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run test:browser`.

`ble-browser-check.mjs` runs the production bundle in Chromium and mobile WebKit with an injected, explicit GATT peripheral emulator. It checks modern/legacy async writes, consent, cancellation, 29 ACKs/readback, cold-emulator recovery, unknown firmware, lost ACK quarantine and lifecycle closure. Existing song/export and separate authenticated PostgreSQL cloud-browser journeys remain required. Evidence: `evidence/browser-ble/results.json`, CI artifacts and existing production commit gate.

Local final candidate: **357 tests pass; typecheck, lint and build pass** (Node 24.22.1). V3 acceptance remains 72/72 byte roundtrips, with no paid calls or hardware/listening tests. Historical CI/browser results and the production SHA are recorded in the private original repository’s [PR #3](https://github.com/SilasBr7/gp50-tone-studio-audit/pull/3) and its linked Actions runs. Browser binaries could not initially be installed locally (download returned invalid archives); GitHub Actions must complete the browser suite before merge. Do not reinterpret this environment failure as a passing browser test.

Required physical acceptance remains **every applicable item in [HARDWARE-TEST.md](HARDWARE-TEST.md)**, especially actual GATT/notification vectors, unknown firmware/GP-5 rejection, original backup/restore, iOS interruption, 50 write/readback cycles, 20 reconnects, normal power cycles and standalone playing. No live production Neon write or paid AI request is implied by the automated tests.

## Primary references checked

- Bluefy connection guide: https://bluefy.app/guide.html — HTTPS, user-triggered device chooser, BLE/GATT scope.
- Web Bluetooth specification: https://webbluetoothcg.github.io/web-bluetooth/ — asynchronous characteristic methods, deprecated `writeValue`, invalidation of GATT objects on disconnect.
- Microsoft BLE MIDI transport conformance notes: https://microsoft.github.io/MIDI/kb/ble-midi-transport-architecture/ — UUIDs, empty read handshake and SysEx continuation/EOX timestamps.
- Existing pinned protocol attribution: [vendor/gp5/UPSTREAM-NOTICE.md](../vendor/gp5/UPSTREAM-NOTICE.md), `protocol.mjs`, MIT fixtures; upstream https://github.com/drewmerc302/valeton-gp50 .

## Ordered bulk transfer

Collection and song variants feed a start-slot planner with actual destination reads, one summary approval and sequential existing TransferService calls. All 100 addresses use the same captured WRITE target field. Full details, data migration and rollback: [SETLISTS-ACCEPTANCE.md](SETLISTS-ACCEPTANCE.md). All emulator results remain distinct from physical hardware acceptance.
