# GP-50 / VLTN Tone Studio – Repository-Audit

Stand: 28.10.2026. Geprüft: VLTN Tone Studio 0.8.1, Commit `9591679ea3c41ec56938ff5af937af6c3ba2bdef` vom 21.10.2026. [Fixierter Quellstand](https://github.com/grzmol/VLTN-Tone-Studio/tree/9591679ea3c41ec56938ff5af937af6c3ba2bdef).

## 1. Entscheidung für deinen Anwendungsfall

**Aktuell No-Go für einen Kauf, dessen Voraussetzung eine bereits zuverlässige, vollständig automatische iPhone-Song-to-Preset-Lösung ist.** Diese Gesamtlösung existiert im geprüften Projekt nicht. Song-Suche, kontrollierte KI-Presetgenerierung und ein eigener iPhone-Bluetooth-Transfer fehlen. Auch eine langfristige Hardwarezuverlässigkeit ist mit diesem Audit nicht nachgewiesen.

**Bedingtes Go als günstiges, eigenständig spielbares Pedal und Entwicklungsbasis:** wenn du den GP-50 auch mit der offiziellen App und zunächst manuell importierten Presets nutzen möchtest, eine Rückgabemöglichkeit hast und die unten genannten Abnahmetests durchführst. Für eine erste Version ist „Song suchen → validierte `.prst` erzeugen → über Valeton Suite importieren und speichern“ der vernünftigste Weg. Der Mac kann die Berechnung übernehmen; das iPhone dient als Bedienoberfläche. Das ist noch kein vollständig automatischer Transfer.

Die Stärke des Repositorys ist der vorhandene USB-/Preset-Unterbau. Die größten Hindernisse sind fehlende eigene GP-50-Hardwarebelege, unvollständige Eingabevalidierung, die iOS-Transportlücke und ungeklärte Rechte an Teilen der Daten und SnapTone-Konvertierung. **Für ein belastbares MVP zunächst eingebaute Modelle verwenden; SnapTone und Tone Match optional halten.**

### Budget und Audioanschluss

Am Audittag zeigt [Thomann 115 € inklusive MwSt. für den GP-50](https://www.thomann.de/de/valeton_gp_50.htm). Das lässt **35 € Restbudget**, vorbehaltlich Versand und tatsächlichem Warenkorb. Valeton Suite wird im [App Store kostenlos angeboten](https://apps.apple.com/us/app/valeton-suite/id6739420888). Das Budget enthält keine bezahlte Softwareentwicklung, laufenden KI-Gebühren oder zusätzlichen Lautsprecher.

| Posten | Grenze / Annahme |
|---|---|
| GP-50 | 115 € beobachteter Angebotspreis, vor Bestellung erneut prüfen |
| Audio-/USB-Kabel, Stromversorgung, Versand | zusammen höchstens 35 €; vorhandene geeignete Kabel/USB-Stromquelle zuerst nutzen |
| PA-Anschluss | kurzer unsymmetrischer Line-Weg, wenn die PA ihn akzeptiert; bei benötigter DI-Box zuerst Gesamtpreis prüfen |
| Software | lokale Bibliothek, Cache und manuelle App-Übergabe ohne Abopflicht planen |
| Entwicklung | Eigenleistung; ein beauftragtes Gesamtprojekt ist für 150 € nicht realistisch |

Der [Hersteller](https://www.valeton.net/product/gp-50/) nennt zwei unsymmetrische 6,35-mm-TS-Ausgänge, davon L/MONO für den einfachen Mono-Weg. Bluetooth überträgt hier Steuerdaten bzw. Zuspielaudio, nicht das live gespielte Gitarrensignal zur PA. Für Proben: Gitarre → GP-50 → PA/aktiver Monitor, Amp- und Cab-Simulation aktiv, Pegel in Bandlautstärke abgleichen. Der GP-50 ersetzt keine Endstufe für eine passive Box. Lange Leitungen oder Brummprobleme können eine zusätzliche DI erfordern.

Zu Hause: GP-50 L/MONO → **LINE IN L/MONO des CUBE Street EX**, bei Bedarf beide Line-Eingänge für Stereo. Dort das vollständige Amp-/Cab-Preset verwenden. Der [Roland-Hersteller beschreibt die Line-Eingänge separat vom Gitarrenkanal](https://in.roland.com/products/cube_street_ex/). So vermeiden wir eine weitere Gitarrenverstärker-Modellierung im CUBE-Signalweg. Ein eigener Ausgangs-/Pegelabgleich für PA und CUBE bleibt nötig; gleicher Presetname garantiert keinen identischen Höreindruck.

## 2. Umfang und Beweisstufen

Geklont wurde vollständig nach:

`work/VLTN-Tone-Studio`

Im Folgenden beziehen sich Repositorypfade auf diesen Ordner. Es wurden keine Quellcodeänderungen, Firmwareänderungen, Commits oder Uploads zu GitHub vorgenommen. Durch den Typecheck aktualisierte, bereits versionierte `tsbuildinfo`-Dateien wurden exakt auf den geklonten Stand zurückgesetzt. Abschließender `git diff --exit-code` und `git status --short`: sauber. Abhängigkeiten und Buildprodukte bleiben als ignorierte lokale Dateien erhalten. Zusätzliche Audit-Tests liegen außerhalb des Klons unter `work/`.

Beweisstufen:

- **Lokal bestätigt:** im Code nachvollzogen und im angegebenen Test ausgeführt.
- **Implementiert:** im Code vorhanden; keine Aussage über die echte Hardwarewirkung.
- **Extern belegt/berichtet:** Herstellerangabe oder dokumentierte Aussage eines anderen Projekts; kein eigener Hardwaretest.
- **Offen:** in dieser Umgebung nicht geprüft oder für die Erweiterung erst zu bauen.

| Funktion | Beleg | Aussagegrenze |
|---|---|---|
| GP-50 `.prst` lesen, ändern, exportieren | lokal bestätigt, drei native Fixtures und zusätzlicher Rundlauf | keine Valeton-iOS-Importprüfung |
| GP-50-Preset schreiben und zurücklesen | Implementierung + Simulation, 29/29 ACKs | kein reales Flash, kein Neustarttest |
| GP-50 USB lesen/schreiben, Program Change | Hardwarearbeit des Upstream-Projekts laut NOTICE/README | keine eigene VLTN-Abnahme auf GP-50 belegt |
| GP-50 Live-Editing, SnapTone, IR | Code + Mocktests; teilweise aus Suite statisch abgeleitet | keine pauschale Hardwarebestätigung |
| GP-50 EXP, Live-Tempo/-Reihenfolge/-Fußschalter, slotweiser Export | ausdrücklich experimentelle Fähigkeiten | Mock schaltet sie immer frei |
| Tone-Match-Analyse und Modellvorschlag ohne Pedal | lokal bestätigt, synthetisches Audio | kein Hörvergleich mit einem Song |
| Songtitel suchen und automatisch Preset erzeugen | nicht implementiert | neue Erweiterung |
| Valeton Suite iOS Patch-Import/-Export | Store-Beschreibung | selbst erzeugte GP-50-Datei auf konkretem iPhone/Firmware offen |
| Eigener iPhone-BLE-Transfer aus VLTN | nicht implementiert | separater Entwicklungs- und Hardwaretestbedarf |
| Gespeichert ohne iPhone spielen | Hersteller beschreibt Standalone-Nutzung | Persistenz unseres erzeugten/übertragenen Presets offen |

## 3. Projektstruktur und Datenfluss

`app/package.json`: Electron 43, React 19, TypeScript 7, Vite/electron-vite, Tailwind 4, Radix, Zustand; npm mit eingechecktem Lockfile. Kein gesondertes Lint-Skript. Keine Python-Laufzeit für den vorgesehenen Song-Workflow: Demucs läuft über ONNX/WASM/WebGPU.

In der folgenden Übersicht stehen verkürzte Pfade mit `renderer/src/` für `app/src/renderer/src/`, `main/` für `app/src/main/` und `state/`, `screens/`, `song/` bzw. `snaptone/` für die entsprechenden Renderer-Unterordner.

| Bereich | Konkrete Dateien | Rolle |
|---|---|---|
| Desktop-Host | `app/src/main/index.ts`, `main/ipc/*` | Fenster, Rechte, Dateisystem, Modell-/Tone-Downloads, Updates |
| Bridge | `app/src/preload/*`, `app/src/shared/host/*` | typisierte IPC-Schnittstelle |
| Web-Host | `app/src/renderer/src/host/web/*` | Browser-Dateiauswahl, Downloads, IndexedDB, Web-Fallbacks |
| Gerätezustand | `renderer/src/state/device.ts`, `state/driver/types.ts` | Zustand, Jobs, Editieren, Schreiben, Backup |
| GP-50-Treiber | `renderer/src/state/driver/gp5-driver.ts` | Adapter für GP-5/GP-50 und Simulation |
| Protokoll | `renderer/src/gp5/lib/{protocol,session,transport-webmidi}.mjs` | Frames, Kommandoabfolge, WebMIDI |
| Presets | `renderer/src/gp5/lib/prst.mjs`, `state/preset-codec.ts` | binäres Format und gemeinsames Presetmodell |
| Bibliothek | `screens/library/import.ts`, `main/ipc/files-store.ts` | Validierung und lokale Sammlungen |
| Audio/Tone Match | `song/store.ts`, `song/stems/*`, `song/tonematch/*` | Decodieren, Trennung, Analyse, Vorschlag, IR, Capture-Ranking |
| SnapTone | `snaptone/{pipeline,htkpa,convert}.ts`, `gp5/lib/snaptone.mjs` | NAM rendern, approximieren, Uploaddatei bauen |

Aktueller Presetweg:

`UI → useDevice → DeviceDriver → Gp5Session → WebMIDI → USB → Pedal`

`Pedalantwort → Frame-/CRC-Prüfung → Reassembly → .prst/State → UI`

Importweg:

`Datei → host.files → sniffPrst/checkPrst → Bibliothek → Konvertierung falls nötig → Schreibdialog/Backup → writePreset → Read-back`

Songweg:

`lokale Audiodatei → WebAudio 44,1 kHz → Demucs-Worker → Gitarrenstem → DSP-Analyse → regelbasierter Modellvorschlag → Live-Audition → eigener Speichervorgang`

Die vorhandene Suche (`app/palette/search.ts`) durchsucht Presets und Modelle, keine Songdatenbank. Das Projekt lädt keine Musik automatisch anhand eines Songtitels.

## 4. GP-50-Protokoll und Persistenz

### 4.1 Treiber und SysEx

- `shared/devices.ts`: USB-VID `0x84ef`, GP-50-PID `0x018a`; Gerätedaten, 100 Slots und Formatkennung zentral.
- `gp5/lib/session.mjs`: Modellerkennung über aktive Presetantwort `0x41`: 511 Byte beim GP-50, 466 beim GP-5. Portname allein reicht nicht.
- `gp5/lib/protocol.mjs:21,289`: maximal 19 logische Payloadbytes pro USB-Frame; CRC-8, Polynom `0x07`, Initialwert 0. Bytes werden in zwei Nibbles zerlegt und mit `F0/F7` gerahmt. Diese Geräte-Frames sind nicht automatisch vollständige BLE-MIDI-Pakete.
- `session.mjs:42`: mindestens 20 ms zwischen Nachrichten, Lese-Timeout 2.500 ms, ein Lesewiederholungsversuch, standardmäßig 200 ms Settling. Eine Promise-Warteschlange serialisiert Anfragen; Regleränderungen derselben Adresse werden zusammengefasst.
- Eingehende ungültige CRC/Längen werden verworfen. Die Implementierung warnt vor überfüllten Pedalqueues und möglichen Hängern bis zum Neustart.

### 4.2 Format

`gp5/lib/prst.mjs:27,175,260,382`:

- GP-50-Dateigröße **552 Byte**, Header `GP-50`, CRC an `0x14` über Bytes ab `0x15`.
- Name ab `0x19`, 16 Byte im Container; viele Gerätekommandos haben nur 10 Zeichen. Für neue Presets auf 10 druckbare ASCII-Zeichen begrenzen.
- Body ab `0x29`, 511 Byte, TLV-Records. Zehn Blöcke, Modell-IDs, acht Float32-Parameter je Block, Enable-Maske, Reihenfolge, Volume/BPM, EXP- und Fußschalterdaten.
- Fester Kern `DST → NS → AMP → CAB → EQ`; NR, PRE, MOD, DLY, RVB können darum herum verschoben werden. Nicht beliebige Plug-in-Ketten.
- GP-50: maximal drei zugewiesene Blöcke je Fußschalter, keine doppelte Belegung eines Blocks.
- `blankGp50Prst()` ist ein sinnvoller deterministischer Startpunkt für einen Compiler. `.prst` enthält **Referenzen auf** User-IR-/SnapTone-Slots, nicht deren Audiodaten.

### 4.3 Schreiben und Rücklesen

`protocol.mjs:452` baut aus dem Preset einen `0x11 0x45`-Schreibpayload; GP-50: 533 logische Byte, 29 Frames. `session.mjs:487` verlangt explizit `confirm`, verweigert ein anderes Gerätemodell, wartet auf ACKs und wiederholt bei Bedarf bis zu drei komplette Versuche. Anschließend wird erst ein anderer Slot, dann der Zielslot gewählt und der Body byteweise verglichen.

Das ist besser als bloßes Live-Editing: ein erneutes Anwählen soll den gespeicherten Zustand laden. **Verifiziert wird der Body, nicht der Name, und kein Strom-Aus/Ein-Zyklus.** ACKs und Read-back sind notwendige technische Kontrollen, aber kein Persistenz-/Klangnachweis.

`session.mjs:202`: einfache Live-Kommandos zählen ACKs, werfen aber bei null ACKs nicht automatisch einen Fehler. Auch ein erfolgreiches Promise kann damit keine bestätigte Hardwareänderung bedeuten. Für das MVP vollständige Presetdateien kompilieren und über einen geprüften Speicherweg schreiben.

`state/device-model.ts:24`: EXP, Live-BPM/-Order/-Footswitches, Export-Read und geräteinternes Löschen/Kopieren/Verschieben sind im GP-50-Pfad experimentell. Im Mock sind diese Fähigkeiten immer aktiv. Diese Differenz muss jede Testauswertung nennen.

## 5. SnapTone und User IR

`snaptone/pipeline.ts` rendert unterstützte NAM-A1-/A2-Modelle mit einem Testsignal. `snaptone/htkpa.ts` approximiert die Ein-/Ausgabe als 8.840-Byte-Clone. Das ist eine Konvertierung/Approximation, keine unveränderte Ausführung beliebiger NAM-Netze auf dem GP-50.

`gp5/lib/snaptone.mjs` reduziert den Clone auf 2.696 Byte (`VTSI`, CRC-16/MODBUS), begrenzt die IR auf 512 Taps und baut Kommando `0x11 0x25`, 146 Frames. User-SnapTone-Slots im Code: **50–79**, insgesamt 30 beschreibbare Slots neben 50 Factory-Einträgen. `session.mjs:527` prüft nach ACK-gesteuertem Upload den Namen/Flag im Slotverzeichnis `0x24`. Das ist **keine Verifikation des vollständigen Capture-Inhalts**.

User IR: `userir/convert.ts`, `gp5/lib/userir.mjs`, `session.mjs:542`: erster WAV-Kanal, 44,1 kHz, 24-Bit-Rundung, GP-50 **512 Samples ≈ 11,6 ms**, 20 Slots, `0x11 0x21`, 112 Frames. Gelesen wird anschließend die Tabelle `0x20`; die IR selbst ist laut Implementierung nicht rücklesbar. Ein Presetbackup sichert daher keine beliebig überschriebenen IR-/NAM-Inhalte.

`app/README.md` dokumentiert einen echten **GP-5**-IR-Upload vom 10.10.2026; das Überschreiben eines belegten IR-Slots war dort noch ungetestet. Diesen Beleg nicht auf den GP-50 übertragen. Für die GP-50-Pfade werden gemeinsame Protokolle und statische Suite-Analyse als Grundlage genannt.

Das zur originalgetreuen Konvertierung verwendete `nam_input_wav.wav` gehört Valeton und ist absichtlich nicht gebündelt. Ohne legal vorhandene Suite-Datei fehlen Vergleichstests und die vollständige SnapTone-Pipeline. Für eine zukünftige Verteilung zusätzlich die Rechtebefunde in Abschnitt 9 beachten.

## 6. Was Tone Match tatsächlich macht

### 6.1 Analyse und Vorschläge

`song/tonematch/analyse.ts`, `ltas.ts`: gegatetes Langzeitspektrum in Dritteloktaven, Pegel und Aktivitätsanteil. Klangfarben werden mit einem angenommenen typischen Gitarren-/Cabinet-Spektrum verglichen.

`gain.ts:97`: Gain-Klassifikation aus **35 % spektraler Flachheit, 35 % Hochtonenergieverhältnis und 30 % Hüllkurven-Crest**. Grenzwerte 0,4 für Crunch, 0,65 für High Gain. Das sind heuristische Distortionsindikatoren, keine Messung eines Amp-Gainreglers.

`delay.ts`: Autokorrelation des spektralen Onset-Verlaufs, Suchbereich 60–1.200 ms. Gleichmäßige Riffs können wie Echo aussehen. `reverb.ts`: Pegelabfälle an Notenenden und Abklinggeraden; Delay kann die Hallmessung verfälschen.

`proposal.ts:104,237`: feste Regeln wählen Amp/Cab nach Gainklasse und Helligkeit/Mitten. Modelle werden nach Namen im Gerätekatalog gefunden, Parameter auf dessen Bereiche begrenzt. Die Umrechnung von Spektraldifferenzen in Klangregler, Delay-Mix und Hall-Decay ist ausdrücklich angenommen. PRE und MOD werden abgeschaltet; ein gesonderter Fuzz wird nicht erkannt/gewählt. Bei sehr hohem Score kommt Green OD dazu.

`apply.ts:25`: der Vorschlag geht blockweise in Live-Edits, zunächst **ungespeichert**. `store.ts` erlaubt Analyse vor der ersten Pedalverbindung; ohne Zielgerät startet die Auswahl allerdings mit dem GP-5-Default. Unsere Erweiterung muss GP-50 explizit setzen. Bei einem Fehler mitten in der Audition gibt es keinen umfassenden automatischen Rücksetzvorgang; das Vorher-Snapshot wird vom Aufrufer erst bei vollständigem Erfolg übernommen.

### 6.2 IR und Offline-Optimierung

- `irdesign.ts:16,112`: aus Zielstem minus eigener cabloser Aufnahme entsteht eine Minimum-Phase-IR mit 1.024 Taps, maximal ±15 dB Korrektur, Schutzfiltern und Pegelnormierung. Für GP-50 werden beim Upload nur 512 Taps verwendet. Die nach Kürzung tatsächlich übertragene Antwort muss separat bewertet werden.
- `capture-match.ts:100`: eigene heruntergeladene NAM-Captures werden auf dem Gitarrenabschnitt des Testsignals verglichen; Abstand aus Gaindifferenz und LTAS-Restfehler. `100·exp(-D/3)` ist ein Rankingwert, **keine Wahrscheinlichkeit und kein Prozentsatz Klangidentität**.
- `refine-offline.ts:97`, `optimize.ts`: optional separable CMA-ES, standardmäßig 150 Auswertungen, mit Input-Drive −12 bis +24 dB und fünf EQ-Bändern bis ±12 dB. Optimiert wird ein renderbarer Capture-Pfad, nicht beliebiger DSP des echten GP-50.
- Eine IR kann spektral korrigieren, aber keine fehlende Verzerrungscharakteristik, Anschlagsdynamik, Modulation oder Studiolayer rekonstruieren.

Demucs ist tatsächlich ML-basiert. Der Standard-Presetvorschlag ist regelbasiert; die Capture-Verfeinerung ist numerische Optimierung. Weder daraus noch aus dem Produktnamen folgt eine trainierte Songtitel-zu-GP-50-KI.

### 6.3 Qualitätsgrenzen für Numb und Mayonaise

Ohne rechtmäßig bereitgestellte Audiodateien wurden die beiden Songs **nicht** analysiert und keine klingenden Presets dafür abgenommen. Als Entwicklungsziele sollten pro Song mehrere Abschnitte und gegebenenfalls mehrere Presets vorgesehen werden, statt einen ganzen Mix auf einen einzigen Sound zu mitteln.

Für „Numb“ wäre ein kompakter, durchsetzungsfähiger Rhythmussound ein sinnvolles Hörziel. Für „Mayonaise“ sind ein klarer und ein dichter verzerrter/Fuzz-orientierter Klang sinnvolle getrennte Testfälle. Das sind Zielbeschreibungen, keine Behauptungen über das Originalequipment oder exakte Studioeinstellungen. Der aktuelle Algorithmus kann insbesondere Fuzz und Modulation nicht gezielt rekonstruieren. Pickup, Gitarre, Stimmung und Spielweise müssen bei einer späteren Hörabnahme dokumentiert werden.

Stem-Artefakte, mehrere Gitarrenspuren, Bass-/Beckenreste und Mixkompression verändern das Ergebnis. Selbst ein spektral passendes Einzelpreset ist kein Ersatz für ein mehrspuriges Arrangement. Eine PA-Probe in realistischer Lautstärke bleibt erforderlich.

## 7. BLE-Webeditor und zulässige Integration

[Untersuchter Editor](https://rvalladares.com/gp5/gpscenes/bt.html); Quellsnapshot lokal `work/external/bt.html`.

| Fund im HTML | Bedeutung |
|---|---|
| Zeilen 954–955 | BLE-MIDI-Service `03b80e5a-ede8-4b33-a751-6ce34ec4c700`, Characteristic `7772e5db-3868-4112-a1a9-f2669d106bf3` |
| 2719–2747, 2853–2889 | GATT-Verbindung, Notifications, serialisierte Writes, MIDI-Header/Timestamp |
| 3959–3976 | Save-Kommando, aber Erfolgsmeldung ohne abgewarteten Read-back |
| 3985–4033 | `.prst`-Export; kein entsprechender Dateiupload-Import gefunden |
| 4175–4198, 4370–4425 | Scenes im Browserstorage; Recall als Live-Parameter, keine eigenständigen Pedal-Szenen |

Im Szenen-Code berichtet der Autor einen GP-50-Test mit 2 ms Abstand; das ist keine eigene Übertragungsfreigabe. Die Seite nennt Bluefy für iPhone. [Die Web-Bluetooth-Implementierungsübersicht](https://github.com/whatwg/bluetooth/blob/main/implementation-status.md) weist fehlenden nativen Safari-Support und mögliche Brücken aus. Eine Safari-PWA allein erfüllt den Transfer daher nicht.

**Keinen Editorcode kopieren oder rehosten:** keine Lizenz für dessen eigenen Anwendungscode im Snapshot gefunden; die MIT-Zeile betrifft Bootstrap. Zulässiger erster Weg: zur Originalseite verlinken. Für Wiederverwendung Rechteinhaberfreigabe einholen. Alternativ eigenen Adapter aus rechtmäßig gewonnenen Interoperabilitätsinformationen implementieren; kein fremdes UI, keine Assets oder Firmware übernehmen. [§ 69d Abs. 3](https://www.gesetze-im-internet.de/urhg/__69d.html) und [§ 69e UrhG](https://www.gesetze-im-internet.de/urhg/__69e.html) enthalten dafür Voraussetzungen, keine pauschale Kopiererlaubnis. Konkrete Freigaben sind offen.

## 8. Alternative: selbst erzeugte `.prst` über Valeton Suite iOS

Die [offizielle Store-Beschreibung](https://apps.apple.com/us/app/valeton-suite/id6739420888) nennt Patch-Import/-Export sowie IR-/NAM-Import. Die [GP-50-Produktseite](https://www.valeton.net/product/gp-50/) bestätigt drahtloses Editieren mit iOS/Android und Standalone-Betrieb. Das sind gute Voraussetzungen für einen Dateiaustausch ohne Integration fremden BLE-Codes.

**Nicht nachgewiesen:** dass jede lokal erzeugte, von VLTN akzeptierte 552-Byte-Datei in der aktuellen iOS-App vollständig und unverändert übernommen wird. Ein akzeptierter VLTN-Import ist kein Beweis für App-Kompatibilität. Kein öffentlich dokumentiertes Automations-/Deep-Link-/Shortcuts-API für diesen Weg wurde in den geprüften Quellen belegt.

Vorgeschlagener Abnahmepfad:

1. GP-50 und Suite-Version dokumentieren; originales Preset mit Suite exportieren und sichern.
2. Dasselbe Preset unverändert wieder importieren; danach eine kleine gültige Änderung aus unserem Compiler importieren.
3. Über die in der installierten Suite angebotene Dateiauswahl/Importfunktion aus iOS Dateien öffnen. Ob alternativ das Share-Sheet funktioniert, separat prüfen.
4. Freien Zielslot auswählen, tatsächliches Speichern bestätigen; kein bloßes Live-Auditionieren als Erfolg zählen.
5. Wenn möglich wieder exportieren und semantisch vergleichen; Name, FXIDs, Parameter, Reihenfolge und Abhängigkeiten prüfen.
6. iPhone trennen, Bluetooth abschalten, Pedal aus-/einschalten; Zielpreset mit den Fußschaltern anwählen und hören.

Das MVP kann diesen **manuellen letzten Übergabeschritt** bewusst nutzen. Es wäre unzutreffend, ihn als bereits vollautomatische iPhone-Übertragung zu verkaufen. Zunächst eingebaute Modelle/Cabs verwenden: User-IR und SnapTone müssten separat in den passenden Slots vorhanden sein.

## 9. Wartung, CI, Sicherheit und Rechte

### Wartung / Hardwarebelege

Öffentliche GitHub-Metadaten beim Audit: Repository erstellt am 07.10.2026, 27 Sterne, vier Forks; Git-Autoren überwiegend Varianten desselben Hauptautors. Das ist ein junges Projekt, kein Langzeitnachweis. [Letzter geprüfter Release-CI-Lauf](https://github.com/grzmol/VLTN-Tone-Studio/actions/runs/39635639900): `success` für den untersuchten Commit.

`.github/workflows/release.yml` prüft Typecheck, Unit- und Toolkit-Tests und baut macOS/Windows/Linux. Workflow läuft auf `main`-Push oder manuell; kein separater Pull-Request-Workflow und keine Hardware-CI im geklonten Stand gefunden. Actions sind über Versions-Tags statt unveränderliche Commit-SHAs eingebunden. CI installiert per Lockfile, aber die drei wichtigen proprietären Signalvergleiche bleiben ohne Testsignal übersprungen.

`app/README.md` und `CHANGELOG.md` unterscheiden eigene GP-5-Belege, Upstream-GP-50-Captures und statische Analyse. Der [GP-50-Upstream](https://github.com/drewmerc302/valeton-gp50#maintenance-status-no-test-hardware) berichtet, dass sein Entwickler den GP-50 im September 2026 verkauft hat; seitdem werden Änderungen dort nicht mehr selbst auf Hardware geprüft. Kein Beweis für ein defektes Produkt, aber ein relevantes Wartungsrisiko.

[Issue 22](https://github.com/grzmol/VLTN-Tone-Studio/issues/22) dokumentiert beim GP-200LT eine Simulator-/Hardwareabweichung; [Issue 35](https://github.com/grzmol/VLTN-Tone-Studio/issues/35) GP-150-Restoreprobleme. Andere Geräte: kein Beleg eines GP-50-Fehlers. Sie zeigen, weshalb Simulatorgrün nicht für alle Protokollvarianten genügt.

### Sicherheitsbefunde

| ID | Priorität | Befund / Fundstelle | Konsequenz |
|---|---|---|---|
| S1 | Hoch vor KI-Schreibfunktion | `screens/library/import.ts:19` prüft Format, CRC, Reihenfolge, aber keine vollständige Semantik | NaN, Infinity, 1.000.000, unbekannte FXID und unzulässige FS-Maske akzeptiert; Zusatztests reproduzieren das |
| S2 | Hoch für Wiederherstellung | `.prst` referenziert externe Inhalte; IR-Inhalt nicht rücklesbar | Presetbackup allein ist kein komplettes Rig-Backup |
| S3 | Hoch für verlässliche Automatik | `session.mjs:202`, `tonematch/apply.ts:25` | Live-ACK-Verlust/Teilabbruch darf nicht als vollständig angewandter Sound gelten |
| S4 | Mittel | `components/write/write-helpers.ts:20` kann vorhandenes Backup anhand gleichen Namens wählen | gleicher Name beweist keine unveränderten Parameter; für neue Automatik frisch sichern oder abbrechen |
| S5 | Mittel | Backup im Schreibdialog abwählbar; Speicher-APIs selbst erzwingen es nicht überall | Erweiterung benötigt eigenen verpflichtenden Backup-/Journal-Pfad |
| S6 | Mittel | Diagnose-Logs enthalten rohe MIDI-/Presetbytes | vor öffentlichem Teilen prüfen; keine Schlüssel/Audiodaten in neue Logs schreiben |

Positiv: `main/index.ts` setzt `contextIsolation: true`, `nodeIntegration: false`, CSP und Navigationssperren; Dateistore begrenzt Namen/Pfade/Dateigröße; OAuth nutzt PKCE und Tokenverschlüsselung mit OS-Keychain bzw. nur RAM als Fallback. Modelle werden über gepinnte Hashes geladen. Einschränkungen: Electron-Renderer-Sandbox ist `false`; generischer IPC-Handler `main/ipc/handle.ts` validiert nicht zentral jeden Sender und jeden Payload zur Laufzeit. TypeScript-Typen ersetzen keine solche Prüfung. Keine Penetrationsprüfung oder vollständige Analyse sämtlicher IPC-Endpunkte durchgeführt.

`npm audit --json`: **fünf betroffene Pakete, zwei high und drei moderate**, kein critical. Siehe `evidence/npm-audit.json` und `dependency-paths.log`.

- Electron **43.7.9**: [GHSA-jr5w-w6x2-84p9](https://github.com/advisories/GHSA-jr5w-w6x2-84p9), Fix laut Advisory ab 43.8.1. Electron steht in devDependencies, bildet aber die ausgelieferte Desktop-Laufzeit.
- undici **6.29.0 / 7.30.0 / 8.11.2**: mehrere Advisories; in Build-/Download-/Testabhängigkeiten. Betroffene Funktion und Auslieferungspfad im Einzelfall prüfen, nicht jede Meldung gleich als Pedal-Exploit werten.
- fast-uri **3.1.8**: moderate, über electron-builder/ajv.
- vitest und @vitest/mocker **4.1.11**: moderate, Entwicklungs-/Browser-Mockpfad.

Keine automatische Reparatur ausgeführt. Nach Updates erneut MIDI/Chromium prüfen: das Repository dokumentiert eine SysEx-Regression in Chromium 152 und blockiert diese Version. Für langfristigen Betrieb getestete Versionen archivieren, Sicherheitsupdates aber nicht dauerhaft ausschließen.

### Lizenz- und Herkunftsbefunde

1. `LICENSE` und `app/package.json`: **GPL-3.0-only**. Eigene verteilte Ableitungen müssen diese Bedingungen erfüllen; das Repository ist keine pauschale Freigabe für eine geschlossene App. MIT-/Apache-Herkunft und Attributionen in `gp5/NOTICE.md` erhalten. Ein möglicher App-Store-Vertrieb verlangt gesonderte Lizenzprüfung.
2. **Konkreter Widerspruch:** `gp5/NOTICE.md` erklärt, der generierte Katalog `gp5/lib/catalog-data.mjs` stamme aus Suite-Daten und solle nicht öffentlich weiterverteilt werden. Er liegt trotzdem im öffentlichen Repository. Die GPL-Angabe löst diese Herkunftsfrage nicht. Vor eigener Veröffentlichung: Berechtigung nachweisen, Daten entfernen oder einen zulässigen Katalogimport/neu erhobenen Katalog bauen.
3. **SnapTone zusätzlich offen:** `snaptone/htkpa.ts:2–23` nennt einen treuen Port der proprietären Suite-Library und „Constant tables copied verbatim from the mac dylib“. Die Aussage „nur Protokollfakten“ reicht dafür nicht. Ob einzelne numerische Tabellen schutzfähig sind und welche Nutzungsrechte bestehen, wurde nicht rechtsverbindlich geklärt. Bis zur Klärung keine Distribution dieses Konverters als unbedenklich einstufen; für das MVP ausschließen.
4. Valetons `nam_input_wav.wav` wird nicht mitgeliefert. Es wurde nicht beschafft, kopiert oder durch Umgehung eines Schutzes extrahiert. Eigene Lizenz-/Nutzungsrechte sind Voraussetzung einer späteren Nutzung.
5. NAM- und IR-Downloads haben jeweils eigene Rechte. TONE3000-Verfügbarkeit ist keine generelle Erlaubnis zur Weitergabe. Musik nicht aus Streamingdiensten extrahieren oder als Bibliotheksasset verteilen; eigene/lizenzierte Audioquellen verwenden.

Ergänzend wurden die Lizenzangaben aller **566 auf diesem Mac installierten Pakete** inventarisiert (`evidence/dependency-licenses.json`): überwiegend MIT/ISC/BSD/Apache; 17 OFL-1.1-Schriftpakete, zwei MPL-2.0-Pakete und ein CC-BY-4.0-Paket erfordern insbesondere Beachtung ihrer jeweiligen Weitergabe-/Attributionsbedingungen. `neural-amp-modeler-wasm@2.0.1` deklariert ISC; ONNX Runtime, React und Electron deklarieren MIT. Paketmetadaten sind keine Prüfung sämtlicher eingebetteter Assets, Binärbestandteile und Notices; die oben genannten Vendordatenbefunde bleiben dadurch ungelöst. Nicht installierte optionale Plattformpakete sind nicht im Inventar.

Das ist eine technische Rechteprüfung mit offenen Freigabepunkten, keine Feststellung, dass jede Reverse-Engineering-Nutzung unzulässig wäre. Für den empfohlenen Integrationsweg ist keine Kopie des BLE-Webeditors und zunächst kein proprietärer SnapTone-Port erforderlich.

## 10. Durchgeführte Tests ohne Hardware

Umgebung der Testläufe: macOS, Node **26.4.0**, npm **11.17.0**. `npm ci --ignore-scripts` erfolgreich: 566 Pakete hinzugefügt. Installationsskripte absichtlich nicht ausgeführt; der native Electron-Binärdownload gehört damit nicht zur geprüften Installation. Vite-Build und Tests laufen mit den installierten Paketen.

| Test | Ergebnis | Nachweis |
|---|---|---|
| `npm run typecheck` | Exit 0 | `evidence/typecheck.log` |
| `npm test` | 67 Dateien, **599 bestanden, 3 übersprungen** | `evidence/unit-tests.log` |
| `npm run test:toolkit` | **Exit 1**, drei Verzeichnisse als Module nicht gefunden | `evidence/toolkit-tests.log` |
| explizite `node --test …/*.test.mjs` | **159 bestanden, 0 übersprungen** | `evidence/toolkit-explicit-tests.log` |
| `npm run build` | Exit 0 | `evidence/build.log` |
| acht zusätzliche Audit-Tests | **8 bestanden**; mehrere bestätigen bewusst Schutzlücken | `evidence/audit-extra-tests.log`, `audit-extra-results.json` |
| `npm audit --json` | Exit 1 wegen fünf betroffener Pakete | `evidence/npm-audit.json` |
| Webserver / GP-50-Simulation | gestartet und interaktiv geprüft | `evidence/UI_TESTS.md` |

Der unveränderte Toolkit-Scriptaufruf nutzt Verzeichnisse als Testargumente. Auf der hier verwendeten Node-Version werden sie als fehlende Module behandelt. Ersatz ohne Quellcodeänderung:

```sh
# Im Ordner work/VLTN-Tone-Studio/app
node --test src/renderer/src/gp5/tests/*.test.mjs src/renderer/src/gp200/tests/*.test.mjs src/renderer/src/gp150/tests/*.test.mjs
node node_modules/vitest/vitest.mjs run --config ../../audit-vitest.config.mjs
```

Der öffentliche Release-Lauf ist erfolgreich; daraus folgt nicht, dass dieser lokale Scriptfehler erfunden oder jede Node-26-Unterversion identisch ist. Für unseren Fork explizite Globs und eine dokumentierte Runtime verwenden.

### Zusatztests im Detail

- Native GP-50-Fixtures `gp50-blank.prst`, `gp50-US-Lead.prst`, `gp50-76-VoxUltNAM.prst`: Produktionsvalidierung akzeptiert; No-op-Export bytegleich.
- Leere, nullgefüllte, verkürzte, verlängerte, CRC-beschädigte, TLV-beschädigte und bei korrekter CRC falsch angeordnete Dateien: abgewiesen.
- CRC-korrekte Dateien mit NaN/Infinity/1.000.000 im AMP-Parameter: **akzeptiert**. Unbekanntes Ampmodell `0xdeadbeef` und Maske mit zehn FS-Blöcken: **akzeptiert**. Das sind Findings, keine Erfolgskriterien für die spätere Lösung.
- Einzelne Headeränderungen: Magic-Veränderungen abgewiesen, Mutation von Byte 19 akzeptiert. CRC schützt nur den vorgesehenen Bereich, keine Authentizität. Unbekannte Header-Version künftig ablehnen.
- Neue Datei `AuditSong`, 552 Byte, Gain 63: auf Disk geschrieben, eingelesen, Produktionsvalidator aufgerufen, in Mock-Slot 60 geschrieben und exportiert: 29 ACKs, ein Versuch, `verified: true`, identische Bytes, keine Mock-Pacingverletzung.
- Vier Sekunden deterministisches synthetisches Pluck-Audio ohne Gerät: Analyse + GP-50-Vorschlag mit auflösbaren Modellen und endlichen Parametern innerhalb der Kataloggrenzen. Keine Aussage über Klangqualität.
- Zwei Sekunden Stille: Analyse liefert Aktivitätsanteil 0, erzeugt aber trotzdem einen Vorschlag mit Confidence ca. 0,063. Künftige Automatik muss bei unbrauchbarem Signal abbrechen.

Die zusätzlichen Tests liegen in `work/audit-extra.test.ts`, Konfiguration `work/audit-vitest.config.mjs`. Die ersten Läufe des Audit-Harness benötigten Korrekturen an dessen Node/jsdom-Umgebung und Ausgabepfaden; finaler Stand besteht. Der geprüfte Produktcode wurde dafür nicht geändert.

### Simulation im Browser

`npm run web -- --host 127.0.0.1`, `http://127.0.0.1:5790/?mock=gp50`. Der In-App-Browser ließ sich nicht anbinden; deshalb Prüfung in einem neuen Safari-Tab. Safari wurde nur für Mock-/Dateifunktionen verwendet, **nicht** als Beleg für WebMIDI/BLE-Unterstützung.

Bestätigt: Anzeige „GP-50: Simulated“, 100 Slots/55 benutzt/45 leer, Live-Schalteränderung als ungespeichert, Speicherdialog mit Backup, 29-Frame-Schreibvorgang, danach „No unsaved changes“, ursprüngliches Preset in „Replaced presets“. Die erzeugte Datei `AuditSong` wurde über den tatsächlichen Browser-Dateiimport geladen und mit AMP Gain 63 angezeigt. Tone-Match-Tab ohne Song verlangt korrekt einen Gitarrenstem. Mehr unter `evidence/UI_TESTS.md`.

### Explizit übersprungen / nicht nachgewiesen

1. Drei vom Projekt übersprungene Pipeline-Tests in `snaptone/pipeline.test.ts:84,99,112`: A1-Clone-Vergleich, A2-Container-Vergleich, eingebettete Cab-IR. Grund: `nam_input_wav.wav` fehlt.
2. Alle echten GP-50-USB-/BLE-Schreib-, Stromausfall-, Neustart-, Dauertest- und Audiotests: keine Hardware vorhanden.
3. Offizielle iOS-App, eigene Datei → Bluetooth → GP-50 → Neustart: kein iPhone-/Pedal-Testzugriff.
4. Demucs-Modellinferenz in der echten Browser-/GPU-Laufzeit: keine 285–782-MB-Modelle geladen; vorhandene Unit-Tests prüfen DSP/Worker mit Testdaten bzw. Mocks. Kein End-to-End-Stem-Split als Erfolg ausgegeben.
5. Numb/Mayonaise-Audioanalyse, Hörvergleich und Proberaumtest: keine Audiodateien/Pedal/PA bereitgestellt.
6. TONE3000-Live-Login, Kontotarif, Downloads, Capture-Ranking mit Valeton-Testsignal und vollständige SnapTone-Konvertierung: keine Zugangsdaten/Testsignal; nur Code- und vorhandene Tests geprüft.
7. Native Electron-App starten, signieren, installieren, Auto-Update, `npm run dist`, WASM-Kernel neu bauen: nicht ausgeführt; eingecheckte WASM-Dateien wurden durch relevante Tests/Build benutzt.
8. Separates Linting: kein Lint-Befehl konfiguriert. Keine vollständige Fuzzing-, Penetrations-, Lizenz- oder Leistungszertifizierung.
9. Das heruntergeladene aktuelle Herstellerhandbuch ließ sich mit Poppler nicht zuverlässig parsen (Stream-/XRef-Fehler). Darauf wurden keine technischen Kompatibilitätszusagen gestützt; Produktseite, App-Store-Angaben und Repositorybelege werden getrennt ausgewiesen.

## 11. Kaufkriterien und Grenzen der Machbarkeit

### Was wir ohne Hardware freigeben können

Songdatenmodell, Suche, validierten JSON-Entwurf, binären Compiler, Dateivalidierung, Backupmanifest, Offline-DSP und Fehlersimulation. Die vorhandenen Tests reduzieren Entwicklungsrisiko erheblich. Wir können damit **keinen** Klang, Flash-Persistenz, Bluetooth-Timing oder App-Import verbindlich freigeben.

### Go-Kriterien für einen begrenzten Pedalkauf

Alle folgenden Punkte müssen gelten:

- Vollständiger Warenkorb einschließlich nötiger Kabel/Stromversorgung/PA-Anpassung bleibt bei höchstens 150 €.
- Du akzeptierst den GP-50 auch ohne die noch zu entwickelnde Automatik als nutzbares Gerät.
- Gerät kann für den Test geliehen, vorgeführt oder innerhalb einer geeigneten Rückgabefrist geprüft werden.
- Offizielle Suite importiert ein unverändertes und ein minimal verändertes GP-50-Testpreset fehlerfrei; anschließend drei repräsentative eigene Presets testen.
- Jedes dieser Presets bleibt nach **zehn Aus-/Einschaltzyklen** und ohne iPhone korrekt anwählbar und hörbar; keine fehlenden IR-/NAM-Abhängigkeiten.
- 20 aufeinanderfolgende offizielle Bluetooth-Import-/Speicherzyklen ohne unerkannte Falschschreibung; bei Fehlern klare Erkennung und Wiederherstellbarkeit. Das ist eine erste Abnahme, keine statistische Langzeitgarantie.
- Mindestens eine komplette Probe von etwa zwei Stunden über die tatsächlich verwendete PA/Monitorbox: keine Hänger, störenden Pegelsprünge oder für dich unbrauchbaren Umschaltpausen. Zusätzlich CUBE-Line-In testen.
- Sicherung und Rückimport eines absichtlich ersetzten Testslots gelingen. Keine Firmwareänderung als stillschweigende Voraussetzung.

### No-Go-Kriterien

**Nicht kaufen bzw. innerhalb der vereinbarten Frist zurückgeben**, wenn eines dieser Kriterien zutrifft:

- Die vollständig automatische iPhone-Lösung muss sofort verfügbar sein; sie ist es hier nicht.
- Eine Datei wird importiert, aber nach Neustart fehlen Modelle/Parameter oder es ist erneut das iPhone nötig.
- Der offizielle Dateiaustausch scheitert und der Plan hängt deshalb ausschließlich an ungeprüftem eigenem BLE-Code.
- Der gewünschte Grundsound lässt sich bei Probenlautstärke nicht ausreichend einstellen, selbst nach manuellem Abgleich.
- Nötiges Zubehör sprengt 150 € oder unzuverlässige Versorgung/PA-Anbindung bleibt ungelöst.
- Der Entwicklungsplan setzt ungeklärtes Kopieren fremden Codes/Vendordaten voraus.

**Endurteil:** brauchbarer technischer Ausgangspunkt für einen eng begrenzten Prototyp; kein belastbarer Beweis einer langfristig zuverlässigen Gesamtlösung. Der risikoärmste Ausbau ist eine eigenständige Song-/Preset-Schicht mit striktem Compiler und offizieller iOS-Dateiübergabe. Direkten BLE-Transfer und SnapTone erst nach gesonderter Freigabe hinzufügen.

Weiter: [Architektur](ARCHITECTURE.md), [Umsetzungsplan](IMPLEMENTATION_PLAN.md).
