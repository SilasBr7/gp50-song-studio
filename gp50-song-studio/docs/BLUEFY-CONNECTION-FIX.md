# GP-50 Bluefy connection correction

Date: 2026-10-30. Target: GP-50 firmware 1.1.0. Physical acceptance remains OPEN.

## Reproducible code defect and evidence boundary

The original transport implements standard BLE-MIDI SysEx: timestamp before F0,
continuation packets at 20 bytes, and timestamp before F7. The working editor at
https://rvalladares.com/gp5/gpeditor/ (observed 2026-10-30) instead writes one GATT
value containing `80 80 F0 <Valeton nibbles> F7`, with bare F7. Its receive parser
expects the same bare terminator and 100-byte Valeton payload chunks (212-byte
notifications; six frames for the GP-50 current-patch response and 21 for names).
The GET 0x41 payload is unchanged: `12 41`.

Our independently computed GET 0x41 GATT value is:
`80 80 F0 00 09 00 01 00 00 00 02 01 02 04 01 F7`.
The old writer inserted another timestamp immediately before F7. The old decoder
unconditionally consumed a timestamp before F7, so the bare device-style ending
raised `MIDI-Timestamp fehlt` and silently increased badPackets. No response could
satisfy the pending query. The existing 3500 ms timeout then poisoned the session;
the application deliberately stopped notifications and disconnected. This is
consistent with the supplied successful-API Bluefy logs around four seconds.

This proves an incompatibility in the code and reproduces the failure mechanism
against an independent synthetic protocol peer. It does not prove the exact bytes
emitted by Silas's physical pedal: the supplied API logs contain no raw RX capture.
Nor does it prove whether the first old request was rejected before a reply was
sent, or a reply arrived and was discarded. The new diagnosis records this distinction
(RX/TX counts, raw prefixes, decode errors, matched replies, timeout, close reason).

No third-party implementation was copied. The public editor was used solely to
observe wire format and lengths. Its inline application code has no explicit reuse
license identified; the embedded Bootstrap MIT notice is not treated as an
application-code license. Existing vendored GPL-compatible protocol helpers remain.

## Change

- Real BLE sessions use the GP-50 framing profile: a complete Valeton frame per
  GATT write and bare EOX. Existing 19-byte *Valeton payload* packetization and all
  29 ACKs remain; no blind write retry or timeout increase. Normal maximum outgoing
  value is 52 bytes. The native GATT stack must support that value size, as the
  reference editor also requires values beyond 20 bytes. A native rejection closes
  the session; there is no unsafe alternative write retry or guessed MTU fallback.
- GP-50 receive profile accepts bare EOX only at a GATT-value boundary while
  retaining standard timestamped EOX, continuations and realtime handling. Standard
  BLE-MIDI decoder defaults and its spec-vector tests remain unchanged. A timestamp
  whose low byte itself equals F7 must not be mistaken for EOX.
- CRC, length, order and maximum frame checks remain. Malformed BLE/Valeton frames
  invalidate partial reassembly. The first connect still only reads current patch,
  globals, modified flag and all names. It does not select or write a slot.
- Bounded in-memory diagnosis (last 200 events, first 24 and final 4 raw bytes per packet),
  build commit, relative timing, GATT capabilities, queries, frame progress, matched replies,
  invalid frames, RX/TX counts and application versus peripheral close reasons.
  Export under **Gerät & Sicherung → Bluetooth-Diagnose herunterladen** survives
  disconnect until reload or the next connection attempt. No automatic upload.
  Raw prefixes may contain a few preset-name bytes. No credentials/cloud state.
- Engine V4, cloud sync/auth, catalog checks, experimental opt-in, firmware guard,
  exact original-slot approval, persistent backup/journal, ACK and readback checks
  are retained.

## Automated checks

`tests/gp50-ble.test.ts` uses an independently written CRC/frame peer with no
production encoder/packetizer. Exact request vector, 100-byte peripheral chunks,
212-byte notifications, raw EOX, BLE continuation, standard timestamp-low F7,
globals/modified/names, notifications before write resolution, corrupt CRC, missing
frames, wrong selector, no reply, disconnect and bounded diagnostic export are
covered. Existing codec/transfer/GATT/fault tests remain.

Browser/GATT tests in Chromium and mobile WebKit reframe emulator responses into
100-byte payloads and bare EOX; they exercise timeout diagnosis download, reconnect,
backup/29 ACK/readback, unknown firmware lock, missing ACK quarantine and pagehide
recovery. These are emulator tests, not physical Bluefy or GP-50 tests. CI additionally
runs the exact production SHA/assets/API/capability gate and repeats production
browser/GATT tests after merge. See the PR and Actions for final results.

## Final physical Bluefy test

1. Close/disconnect Valeton Suite and the reference editor. Open
   https://gp50-song-studio.vercel.app/ in Bluefy. Reload; use “Version laden” if
   offered. Check the published commit against the merged PR.
2. Keep the app in front and screen awake. Enable GP-50 Bluetooth, press
   **GP-50 verbinden**, and select the pedal. The newer collection UI has no experimental switch. Do not start a transfer in this read-only phase. Expect firmware 1.1.0 and all 100 populated slot names, without a four-second
   disconnect. Wait at least 30 seconds, then disconnect and reconnect three times.
   This phase sends only GET queries and does not change presets.
3. If any step fails, export the Bluetooth diagnosis immediately before another
   connection or reload. Include the Bluefy API log and the displayed error. RX=0
   differs from decode/frame errors or a matched response followed by a state guard.
4. Only after read/connect passes: externally save a spare user preset in Suite.
   Follow `HARDWARE-TEST.md`: choose that externally backed-up slot in 00–99, confirm the actual
   original, transfer, require all 29 ACKs and byte-exact readback; test restore and
   normal power-cycle persistence. Never treat the software results as hardware
   acceptance or a passed listening test.
