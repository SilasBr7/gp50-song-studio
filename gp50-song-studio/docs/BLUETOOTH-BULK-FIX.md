# Bluetooth bulk transfer: timing, native errors and durable recovery

Baseline: production main `49cdc81376634d1ab4fbe4e05adf8bb77fe1a73d` (31 October 2026).
Target: GP-50 firmware 1.1.0, iPhone with Bluefy. **No physical GP-50 or Bluefy was available for this change.**

## Findings and evidence boundary

Bulk already called the same `TransferService` and `ControlSession.writePreset` as a single transfer. Slot addressing and the 29-frame encoder were shared; they are unchanged. There was no evidence that another bulk wire format was needed.

Two defects were reproduced in software:

* The ACK deadline was only **600 ms**, versus **3500 ms** for other device requests. The old synchronous emulator fixtures returned notifications inside the native write and did not cover independently delayed device replies. A new legacy-GATT test completes preset one, delays the first ACK of preset two by **750 ms**, and reproduces the old cutoff. The same traffic succeeds with the corrected deadline. **This demonstrates a failure mechanism, not proof that Silas's particular hardware failure had this cause.** That determination needs the new device diagnostic.
* Transfer and application catches used `error instanceof Error` and otherwise displayed `Unbekannter Fehler`. Native/cross-realm WebKit bridge rejections can be objects or DOMExceptions without inheriting from that Error. New tests throw `{name:'NetworkError', message:'Bluefy native write rejected', code:19}` in the second transfer and verify that the exact cause, slot and ACK count reach both UI and exported diagnostics.

Additional observed failure path: initial/final batch persistence and setup ran outside the stop handler. Storage failure could reject the entire run without returning a controlled stopped batch. The stop handler now covers setup and persistence, preserves each independently verified slot journal and records a persistence error. Explicit recovery consults fresh device state before offering another confirmed attempt.

## Changes

* ACK wait is now 3500 ms. Existing 30 ms packet spacing and 350 ms settling remain. No automatic retry, command bytes, frame count, ACK predicate or readback check changed.
* Every transfer error carries slot, step, confirmed frame count and underlying cause. A timeout still poisons the session, so a late ACK cannot authorize further writes.
* Bulk failures retain completed slot numbers, operation, stage, native error name/message/code, cause chain, connection state, timings and packet counters. Preparation reports which slot is being read.
* `Bulk-Diagnose herunterladen` is available directly in the bulk dialog after success or failure. The JSON contains the batch snapshot, individual slot journals with original/target bytes, latest error, build commit, browser user agent and timestamped BLE trace. The trace retains 2000 events and reports dropped events. A memory snapshot remains exportable if local storage itself fails; unavailable journal reads are explicitly listed.
* Recovery and finish reject stale batch snapshots. Recovery never replays verified completed slots. Original backups, overwritten-content hashes, one summary confirmation, unknown-state handling and the two-attempt limit remain.
* Preset Engine V4, preset contents, cloud/Neon operations, collections and setlists were not changed.

## Automated checks

`npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.

`tests/bluefy-bulk.test.ts` tests 2, 5 and 10 presets over `WebBluetoothLink` using only legacy `writeValue`, independent native-promise and notification timing, bare-EOX/100-byte response framing, a 750 ms second-preset ACK, raw native write errors, missing ACKs and late responses. It asserts exactly one native write in flight, 29 frames per completed preset, original backups, full readback and no replay. Existing tests cover interruption after three presets, commit followed by lost readback, explicit reconnect/recovery, destination changes, all slot boundaries and restoration. New storage-failure tests cover controlled stop and recovery after one durable completed slot.

`scripts/bulk-browser-check.mjs` adds an iPhone-sized mobile WebKit UI test for 2, 5 and 10 presets, starts 00/50/90, and a native failure in preset three of five. It checks actual dialog selection/approval, asynchronous GATT, 750 ms delayed ACK, exact write counts, stop status, exported diagnostic and backups. It runs in the existing browser CI command. Emulator results are labelled as software, never physical hardware results.

## Next hardware check

1. Reload the production page and confirm the build commit in Settings. Leave Bluefy in the foreground and the display on; close Valeton Suite.
2. Select two known working presets. Start at a pair of slots whose current contents may be replaced; inspect and confirm the summary once.
3. Verify both names and sounds on the GP-50, then power-cycle and verify them again. Repeat with five, then ten presets. Low slots, including 00, and a run ending at 99 need physical confirmation too.
4. If anything fails, **do not repeatedly start another write**. Download `Bulk-Diagnose herunterladen` immediately. The report identifies `slot`, `step`, `acked`, native `error`/`causes`, completed slots and the source commit. Reconnect and use the existing state-check/recovery flow before deciding whether to resume or restore.
5. Test a deliberate disconnect mid-batch on disposable slots: prior completed slots must stay complete, the active slot must require inspection, and no later slot may have been written. Restore its original backup and verify after a power-cycle.

The exact original hardware cause, audio result, on-device power-cycle persistence and real BLE reliability remain open until these tests are performed.
