# GP-50 Song Studio – Herkunft und Lizenzen

App-Version **0.4.0** gemäß `package.json`. Der eigene Anwendungscode steht unter GPL-3.0-only. Beim Web-Build liegen der Lizenztext und das Projektquellarchiv einschließlich Buildskripten neben der Anwendung unter `LICENSE` und `source.tar.gz`. Das Archiv enthält die unten aufgeführten Dritttexte. GP-50 Song Studio ist ein unabhängiges Projekt. [GPL-Lizenztext](LICENSE)

## Codec, Protokoll und Fixtures

`vendor/gp5/prst.mjs` und `vendor/gp5/protocol.mjs` stammen aus VLTN Tone Studio v0.8.1, Commit `9591679ea3c41ec56938ff5af937af6c3ba2bdef` (GPL-3.0-only). Das Original-NOTICE nennt auch Komponenten des größeren Upstream-Toolkits. Die folgenden Zuordnungen betreffen den hier verwendeten Ausschnitt. [Upstream-Revision](https://github.com/grzmol/VLTN-Tone-Studio/tree/9591679ea3c41ec56938ff5af937af6c3ba2bdef) · [Original-NOTICE](vendor/gp5/UPSTREAM-NOTICE.md)

- **drewmerc302/valeton-gp50**, © 2026 Andrew Mercurio, MIT. Presetcodec, CRC/Framing und GP-50-Protokollwissen. Das Upstream-NOTICE ordnet die drei mitgelieferten Geräte-Fixtures dieser Quelle zu. In `tests/fixtures/` liegen `gp50-blank.prst`, `gp50-US-Lead.prst` und `gp50_suite_write_slot0.json`. Der Capture enthält die Bytes des US-Lead-Presets. [MIT-Hinweis](vendor/licenses/MIT-UPSTREAM.txt)
- **fsanchezlme97-ui/gp5-editor**, © 2026 fsanchezlme97-ui, MIT. Beiträge zu Presetauswahl und Live-Edit-Protokoll. [MIT-Hinweis](vendor/licenses/MIT-UPSTREAM.txt)
- **Builty/TonexOneController**, © 2025 Greg Smith, Apache-2.0. Beiträge zu USB, Pacing und Steuerbefehlen, mit CRC-Verweis auf rvalladares.com. **helvecioneto/gp5-wc**, Apache-2.0, trug Live-Edit- und MIDI-Protokollwissen bei. [Original-NOTICE](vendor/gp5/UPSTREAM-NOTICE.md) · [Apache-Lizenztext](vendor/licenses/APACHE-2.0.txt)

Die V3-Regressionsdateien in `tests/fixtures/` und die sechs vom App-Compiler erzeugten Beispiele in `examples/` haben eine andere Herkunft als die drei Geräte-Fixtures. Die Beispieldateien und ihre Prüfsummen sind im [Beispielmanifest](examples/manifest.json) verzeichnet.

## GP-50-Modellbindungen

Die V4-Daten enthalten **112 native Modellidentitäten**. Die App erlaubt 110 davon. B-Boost und Yellow OD sind wegen widersprüchlicher Parameterangaben gesperrt. Weitere **100 Dateislot-Adressen** beschreiben 80 SnapTone- und 20 User-IR-Plätze. Die App liefert dazu keine Capture- oder IR-Dateien. Die Quelle und ihre Blob-ID stehen in beiden JSON-Dateien. [Native Bindungen](src/data/gp50-published-bindings.json) · [Dateislots](src/data/gp50-file-bindings.json) · [V4-Prüfstand](docs/CAPABILITY-ENGINE-V4.md)

Die Bindungen verwenden ausgewählte Interoperabilitätsfelder aus Andrew Mercurios veröffentlichtem Mapping, Revision `47b2b583bc9b2ba8936fe247ae29af790c6dc6a3`, Quellblob `79f6bb3433340c98b1c3f2cac414a51ff8787119`. Das Quellprojekt weist MIT aus. Sein Generator leitet die Felder aus Valeton Suites `module50_data.json` ab. Das GP5-Toolkit warnt in seinem Original-NOTICE ausdrücklich vor öffentlicher Weitergabe des daraus erzeugten Toolkit-Katalogs. Die App enthält daraus ausgewählte technische Felder in zwei eigenen JSON-Dateien. Der Herkunftshinweis zum Toolkit-Katalog bleibt erhalten. Für diese beiden App-Dateien weist die geprüfte Quelle keine separate Lizenz aus. Software-Rundläufe belegen die Kodierung. Physische Geräte- und Hörabnahme stehen aus. [Quellmapping](https://github.com/drewmerc302/valeton-gp50/blob/47b2b583bc9b2ba8936fe247ae29af790c6dc6a3/app/static/data/fxid_ring.json) · [Original-NOTICE](vendor/gp5/UPSTREAM-NOTICE.md) · [Freigabestand](docs/PUBLIC-SECURITY-REVIEW.md)

## Tone-Datensatz und Medien

© 2026 GuitarToneAdapt. Der mitgelieferte Pera-Labs-Snapshot `src/data/guitar-tones.json` enthält 1.252 Datensätze der Revision `2add50ed43d51f4443c929a52f9d279096ae252a` und steht unter CC BY 4.0. Die App gruppiert nach Song und Interpret, nimmt die zwölf Bassreferenzen aus der Gitarrensuche und übersetzt Referenzen in eigene, begrenzte GP-50-Annäherungen. Der Snapshot enthält Metadaten ohne Audiodateien. Songtitel, Künstler- und Produktnamen dienen der Zuordnung. Es besteht keine Verbindung zu den Herstellern oder eine Empfehlung durch den Datenanbieter. [GuitarToneAdapt](https://guitartoneadapt.com) · [Pera-Labs-Snapshot](https://github.com/Pera-Labs/guitar-tone-dataset/tree/2add50ed43d51f4443c929a52f9d279096ae252a) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Originalhinweis](vendor/guitartoneadapt/LICENSE) · [Bearbeitungen](docs/DATA-SOURCES.md)

Die BLE-MIDI-Schicht ist eine eigene Implementierung anhand öffentlicher Protokollinformationen. Die im Audit erwähnte BLE-Webseite von rvalladares.com diente als Interoperabilitätshinweis. Für selbst importierte Kataloge und Presets ist die Herkunft gesondert zu prüfen.

## Paketabhängigkeiten

| Paket im Lockfile | Verwendung und Hinweis |
| --- | --- |
| React und React DOM 19.3.0, Scheduler 0.28.0 | Browser. MIT, © Meta Platforms, Inc. and affiliates. [MIT-Text](vendor/licenses/REACT-MIT.txt) |
| @neondatabase/serverless 1.2.0 | Server. MIT, © 2022–2025 Neon Inc. [Projekt](https://github.com/neondatabase/serverless) · [MIT-Text](vendor/neon/LICENSE) |
| @electric-sql/pglite 0.5.13 | PostgreSQL-Integrationstests. Das Entwicklungspaket deklariert Apache-2.0 und enthält seinen Lizenztext. [Projekt](https://github.com/electric-sql/pglite) · [Apache-Lizenztext](vendor/licenses/APACHE-2.0.txt) |

Weitere Werkzeuge sind im Lockfile erfasst. Bei Weitergabe installierter Pakete oder erzeugter Bundles sind auch deren mitgelieferte Lizenz- und Copyright-Hinweise beizubehalten.
