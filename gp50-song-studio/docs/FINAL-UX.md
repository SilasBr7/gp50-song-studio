# Collection-first GP-50 Studio

Design contract recorded before implementation, 2026-10-31.

## Research and decisions
- Fender Tone separates the saved preset list and ordered setlists; selecting a sound should take one clear action. https://support.fender.com/hc/en-us/articles/42656737723291-What-is-a-Setlist and https://support.fender.com/hc/en-us/articles/42656709208219-How-do-I-select-presets-in-the-Tone-app
- BOSS Tone Studio keeps Librarian/Live Sets, deeper Editor and System settings distinct. Adopt that separation with three tabs, without copying assets or layout. https://articles.boss.info/getting-started-boss-tone-studio-and-katana/
- Quad Cortex Directory provides favorites, recent items, multiselect and folders containing references without duplicate files. Adopt reference membership and explicit selection; deleting a folder never deletes global sounds. https://neuraldsp.com/manual/quad-cortex (Directory, Setlists & Folders)
- Apple recommends recognizable buttons, press feedback and 44x44 pt hit regions. Use >=44 CSS px controls, visible focus, safe-area bottom padding, reduced-motion handling and labeled native dialogs. https://developer.apple.com/design/human-interface-guidelines/buttons and https://developer.apple.com/design/tips/

## Interaction contract
Collection is the initial tab. Own sounds precede the separately accessible 1,163-song reference catalog. One song row, title/artist/count, expands to ordered variants. Search matches preset names too. Explicit edition metadata keeps different recordings separate; case/Unicode/whitespace normalization does not erase edition suffixes.

Create retains existing generation/editor capabilities. Advanced controls and evidence progressively disclose. Settings holds account, synchronization, theme, diagnostics, import/export and all historical backups. A compact connection button is global.

Each tab stays mounted in its own scroll surface; switching visibility never replaces its DOM or editor draft. Collection list and song detail also retain independent surfaces. Opening a new detail starts at zero, browser Back restores the retained list/filter state.

Graphite surfaces, warm white text, copper accent, thin borders, 12px radii, system typography. Compact rows and clear actions; no decorative metrics or pedal illustration. Dark default, light and system themes. Mobile bottom navigation; desktop rail uses the same three destinations.

## Data and transfer contract
Group SavedPreset references without rewriting bytes, IDs, hashes or revision history. Collection metadata is one additive CAS-versioned document with an IndexedDB outbox; concurrent documents stop synchronization and preserve both versions for explicit resolution. All hierarchy edits validate cycles.

Plan 00–99 inclusively with zero-based protocol addresses and no wrap. Read every actual destination before one batch confirmation. At execution revalidate identity, firmware, original hashes and artifacts. Existing transfer service handles one slot at a time, with durable original journals, all ACKs and complete readback. Batch journal references each transaction; uncertain writes stop the batch. Resume requires fresh readback and never rewrites completed slots.

Independent Suite write capture for slot 00 exists at tests/fixtures/gp50_suite_write_slot0.json. Encoder uses the same address field across 0–99. This supports software/protocol acceptance, not a claim of physical writes or powercycle acceptance on all slots.
