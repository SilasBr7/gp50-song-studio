# V3 — six concrete baseline comparisons

Same songs and rhythm roles. These are encoded algorithm/control differences, not heard or measured tone differences. Baseline commit `faf033b66ebcc84bf1cfe7a6a2782d7640758603`. New current engine `tone-engine-3.0.0`.

| Song | V2 active models / key controls | V3 active models / key controls | Remaining limits |
| --- | --- | --- | --- |
| Iris | Black Twin (Gain 29) → Double 2×12 () → Guitar EQ () → Hall (Mix 12) | Match CL (Gain 30) → Dark Twin 2x12 () → Guitar EQ 1 () → Hall (Mix 12) | Originalamp nicht als exaktes GP-50-Modell vorhanden: Match CL ist eine dynamische Familienannäherung. |
| Numb | Noise Gate () → Black Tail (Gain 72) → Black Twin (Gain 25) → Double 2×12 () → Guitar EQ () → Studio (Mix 2) | Gate () → Mess DualM (Gain 80) → Mess 4x12 () → Guitar EQ 1 () → Room (Mix 2) | Database provenance remains unverified; hardware/listening pending. |
| Mayonaise | Noise Gate () → Black Tail (Gain 70) → Tweed Lux (Gain 54) → Double 2×12 () → Guitar EQ () → Studio (Mix 4) | Sora Fuzz (Fuzz 75) → UK 800 (Gain 36) → UK GRN 4x12 () → Guitar EQ 1 () → Room (Mix 4) | Big Muff wird durch Fuzz-Face-Familie angenähert: andere Fuzz-Topologie, kein identischer Muff-Sound. SnapTone mit belegtem Capture wäre genauer. |
| Supermassive Black Hole | Noise Gate () → Black Tail (Gain 64) → Black Twin (Gain 22) → Double 2×12 () → Guitar EQ () → Studio (Mix 4) | Sora Fuzz (Fuzz 60) → UK 800 (Gain 33) → UK GRN 4x12 () → Guitar EQ 1 () → Room (Mix 4) | Database provenance remains unverified; hardware/listening pending. |
| Where the Streets Have No Name | Black Twin (Gain 26) → Double 2×12 () → Guitar EQ () → Digital Delay (Mix 30, Zeit · ms 200) → Hall (Mix 12) | Foxy 30N (Gain 25) → Foxy 2x12 () → Guitar EQ 1 () → Pure (Mix 30, Zeit · ms 400) → Hall (Mix 12) | One DLY block: long stage 400 ms is the midpoint of the cited range; second delay stage unavailable. |
| Back in Black | Black Twin (Gain 39) → Double 2×12 () → Guitar EQ () → Studio (Mix 2) | UK 50JP (Gain 1 50, Gain 2 50) → UK GRN 4x12 () → Guitar EQ 1 () → Room (Mix 2) | Database provenance remains unverified; hardware/listening pending. |

All cases, IDs, eight-slot values, preset base64 bytes, hashes, roundtrips and normalized comparison results: `evidence/preset-engine-v3-acceptance.json`. Similar names/roles are excluded from sonic comparison. All six old collapsed model groups are individually retained and audited in `evidence/preset-engine-v3-summary.json`.
