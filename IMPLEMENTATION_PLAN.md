# Umsetzungsplan und Entscheidungstore

Stand 28.10.2026. Grundlage: [Repository-Audit](AUDIT.md) und [Architektur](ARCHITECTURE.md). Es wurde noch keine Song-to-Preset-Erweiterung implementiert. Der Originalcode bleibt unverändert.

## 1. Empfohlene Reihenfolge

**Zuerst den offiziellen Presetweg mit einem echten GP-50 beweisen, danach die Song-/KI-Oberfläche bauen.** Ein erfolgreicher Simulator rechtfertigt kein mehrwöchiges Projekt, wenn die entscheidende iOS-Import-/Speicherkette noch offen ist.

Für einen GP-50-Kauf ausschließlich wegen sofortiger Vollautomatik gilt derzeit **No-Go**. Ein geliehenes/vorgeführtes Gerät oder ein Kauf mit geeigneter Rückgabemöglichkeit ermöglicht die erste begrenzte Hardwareabnahme. Kaufbedingungen und Budgetgrenzen stehen in Abschnitt 5 und im Audit.

Die erste Ausbaustufe nutzt nur eingebaute Modelle und Cabs. Eigener BLE-Transfer, User-IRs und SnapTone sind nicht Voraussetzung ihres Erfolgs. Die manuelle Übergabe an Valeton Suite bleibt ausdrücklich sichtbar.

## 2. Arbeitspakete mit Aufwand

Schätzung für eine erfahrene Person, **ein Personentag ≈ acht Stunden**. Hardware ist jeweils verfügbar, ein geeigneter legaler Katalogweg wird gefunden, kein Frameworkwechsel. Entwicklungszeit ist keine Zusage für Kalenderdauer oder Preis; Antworten von Rechteinhabern und externe Abhängigkeiten sind nicht zeitlich planbar.

| Paket | Inhalt / Dateien | Aufwand | Ohne Pedal sinnvoll prüfbar? | Abnahmekriterium |
|---|---|---:|---|---|
| P0 | Offizielle iOS-Import-/Speicherprobe mit kleinen GP-50-Dateien; Versionen und Ergebnis dokumentieren | 0,5–1 PT | nur Dateien vorbereiten | eigener Import + Speicher-/Neustartnachweis |
| P1 | Rechte-/Kataloggrenze: `gp5/NOTICE.md`, `catalog-data.mjs`, `snaptone/htkpa.ts`; zulässigen lokalen Katalogweg definieren | 2–4 PT | ja, Freigaben ggf. extern | keine ungeklärte Daten-/Codeweitergabe im gewählten Lieferumfang |
| P2 | `shared/song-presets/{schema,validate,compiler,catalog}.ts`; negative Tests und deterministischer `.prst`-Roundtrip | 3–5 PT | weitgehend | NaN, unbekannte IDs, illegale Ketten/FS/Slots blockiert |
| P3 | Song-/Abschnittsbibliothek, lokale Suche, Versionen/Tags und kuratierte Startrezepte | 2–3 PT | ja | eindeutige Suche, Varianten und dauerhafte Exportdateien |
| P4 | Begrenzter KI-Adapter mit strukturiertem JSON, zulässigen Modellen, Kosten-/Zeitlimit und Fallback | 2–4 PT | ja, Klang offen | keine direkten Gerätebefehle, fehlerhafte Antwort schreibt nichts |
| P5 | iPhone-taugliche React-Oberfläche, Cache, Dateiexport und ehrlicher Suite-Übergabestatus; ggf. abgesicherter Macdienst | 3–5 PT | auf echtem iPhone teilweise | Song → valide Datei; offline bekannte Sounds; keine falsche Speicherbestätigung |
| P6 | Versions-/Backupmanifest, Recovery-Anleitung, Jobzustände; vorhandenen Mac-USB-Weg bei Bedarf kontrolliert anbinden | 2–4 PT | Zustände/Mocks ja | frische Sicherung, nachvollziehbare Fehler, kein stiller Datenverlust |
| P7 | Hardware-/iPhone-Abnahme, Proberaum/CUBE, Regressionen und Betriebsdokumentation | 2–4 PT | nur Vorbereitung | Kriterien aus Abschnitten 4–5 erfüllt |

**MVP insgesamt: rund 17–30 PT**, einschließlich offizieller Dateiübergabe und erster Hardwareabnahme, ohne direkte eigene BLE-Lösung. Kleine private Versuche können schneller gehen; diese Schätzung umfasst eine wartbare Erweiterung mit den geforderten Zuverlässigkeitskontrollen. Externe Lizenzberatung, Freigabezeiten, KI-API-Gebühren und App-Vertriebskosten sind nicht eingerechnet.

Optionale Erweiterungen erst danach:

| Erweiterung | Zusätzlicher Aufwand | Abhängigkeit / Grenze |
|---|---:|---|
| Tone-Match-Anbindung mit Abschnittsauswahl, Signalprüfung und aussagekräftiger Bewertung | 4–8 PT | echte Audio-/Leistungstests auf deinem Mac; lizenzierte Quellen |
| 512-Tap-IR-Matching mit Quelle, Slotmanifest und Recovery | 3–5 PT | echte USB-Aufnahme/-Übertragung, Original-IRs für Wiederherstellung |
| Eigener BLE-Machbarkeitsspike | 2–4 PT | echter GP-50 und iPhone, geklärte Informations-/Codeherkunft |
| Robuster BLE-Presetadapter nach erfolgreichem Spike | 6–12 PT | GATT-/MIDI-Transport, Fragmentierung, ACKs, Abbruch und Read-back |
| iOS-Brücke/Verpackung und Betriebsfähigkeit | 2–4 PT | Vertriebs-/Lizenzentscheidung; keine unbelegte kostenlose Dauerverteilung annehmen |
| Zusätzliche BLE-Abnahme und Stabilisierung | 3–5 PT | mehrere Verbindungs-/Lifecycle-Zustände auf echtem iPhone |
| SnapTone-Konvertierung und Capture-Ranking als Produktfunktion | 5–10 PT nach Rechteklärung | Testsignal, Konverterherkunft, Katalog- und Capturelizenzen; Hardware-/Klangprüfung |

Direkter eigener iPhone-Transfer benötigt damit grob **13–25 PT zusätzlich**, inklusive Spike, Verpackung und Abnahme. Bei unpassender API-/Lizenzlage kann der Spike mit einem No-Go enden. Diese Zeit wird nicht automatisch in ein Kaufargument umgedeutet.

## 3. Konkrete Umsetzungsschritte

### P0: die risikoreichste Annahme zuerst

Vorbereitete Dateien: ein unverändertes natives GP-50-Preset, eine minimale ungefährliche Änderung, drei typische eingebaute Modellketten ohne externe Ressourcen. Vor dem ersten Versuch originales Gerätpreset in der offiziellen App sichern. Nur dafür reservierte User-Slots verwenden.

Testablauf:

1. iPhone-/iOS-, Suite-, GP-50-Firmwareversion und Datum erfassen. Noch kein Firmwarewechsel.
2. Offiziellen Export unverändert importieren, speichern, wieder anwählen.
3. Compilerdatei importieren, Namen, Modelle, Parameter und Routing anzeigen lassen; speichern.
4. Soweit Suite es erlaubt wieder exportieren und semantisch vergleichen. Containerunterschiede dokumentieren; keine Bytegleichheit voraussetzen, wenn die App Metadaten normalisiert.
5. iPhone abkoppeln, Bluetooth aus, zehn normale Aus-/Einschaltzyklen **nach abgeschlossenem Speichern**; Preset am Gerät anwählen und spielen.
6. Den vorher gesicherten Testslot wiederherstellen und erneut prüfen.

**Abbruch:** Importformat unklar, Speicherwirkung nicht stabil oder Grundklang unbrauchbar. In diesem Fall keine großen Oberflächenarbeiten beginnen. Gelingt nur der Mac-USB-Weg, ist das ein eingeschränkter Erfolg und erfüllt dein iPhone-Ziel noch nicht.

### P1/P2: den Schreibpfad verlässlich machen

Vorhandene Basis:

- `app/src/renderer/src/gp5/lib/prst.mjs`: Parser, `applyEdits`, `blankGp50Prst`.
- `app/src/shared/devices.ts`: Profile und Formatkennung.
- `app/src/renderer/src/screens/library/import.ts`: heutige Importprüfung, als alleiniger Schutz unzureichend.
- `app/src/renderer/src/state/preset-codec.ts`: Katalog-/Parameteradapter; Renderer-Abhängigkeiten beim Herauslösen vermeiden.

Neue reine Module implementieren, ohne aus dem LLM freie FXIDs oder Bytes zu übernehmen. Invarianten aus der Architektur an einer zentralen Stelle definieren und an allen Export-/Schreibgrenzen aufrufen. Neue Katalogrevision macht alte freigegebene Artefakte nicht ungültig; sie bleiben samt ursprünglicher Version exportierbar.

Die Zusatztests dieses Audits beobachten die derzeitige Akzeptanz kaputter Semantik. Für die neue Funktion müssen diese Fälle zu **Ablehnungstests** werden. Ein grüner Test, der heutiges Fehlverhalten bestätigt, ist kein Sicherheitstor.

### P3/P4: Song-Bibliothek und KI

Zunächst zwei Songdatensätze mit je getrennten Abschnitten/Varianten anlegen. Die Rezeptparameter nicht als Original-Studioeinstellungen ausgeben. Die KI wählt aus erlaubten Bausteinen und erklärt ihren Vorschlag; der Compiler entscheidet über technische Zulässigkeit.

Testdaten für Numb/Mayonaise dürfen Metadaten und eigene Klangbeschreibungen enthalten, aber keine ungeklärten Songdateien. Audioanalyse später mit eigenen/lizenzierten Dateien. Keine Streaming-Downloads als versteckte Voraussetzung.

Für Fehlfälle gezielt Antworten einspeisen: erfundenes Modell, falsch skalierter Wert, fehlender Block, doppelte Blöcke, riesige Antwort, Text statt JSON, Timeout, Kostenlimit, manipulierte Songmetadaten. Ergebnis jeweils: verständlicher Fehler oder klar bezeichneter kuratierter Fallback; kein Hardwarezugriff.

### P5/P6: Bedienung und Recovery

Den bestehenden Desktopeditor nicht vollständig auf ein iPhone verkleinern. Eine fokussierte Ansicht reicht: Songsuche, Abschnitt/Variante, erzeugter Vorschlag, Freigabestatus, Dateiexport bzw. später Transfer. Größere Analyse-/Diagnoseoberflächen bleiben auf dem Mac.

Die Dateiübergabe darf erst „übergeben“ melden; „auf Pedal gespeichert“ verlangt einen separaten Nachweis. Backups als Dateien exportierbar halten. Auf einem eigenen USB-/BLE-Weg Transaktionsjournal und Recovery vor der Übertragung persistieren, ursprüngliches Preset frisch sichern und nach Fehlern zunächst den Zustand prüfen.

### Später: direkter BLE-Transfer

Spike liefert einen eigenständigen Messbericht: verbundene API, Versionen, Service/Characteristic, Rahmen-/MTUverhalten, gemessene stabile Paketabstände, ACK-Verhalten und Speicherbeweis. Kein UI-Code des untersuchten Webeditors ohne Erlaubnis übernehmen.

Die aktuelle `Gp5Session`-Schnittstelle erwartet synchrones `send`. Vor Einsatz eines asynchronen GATT-Transports das Sende-/Fehlermodell ausdrücklich überarbeiten und testen. Nicht bloß `navigator.bluetooth` vor den USB-Treiber setzen.

## 4. Test- und Abnahmeplan

### Softwaretests ohne Hardware

| Gruppe | Fälle | Freigabe |
|---|---|---|
| Compiler | alle erlaubten Blöcke/Modelle, Grenzwerte, Defaults, Namenslänge, Roundtrip | deterministisch gültige GP-50-Dateien |
| Negative Dateien | leer, zu kurz/lang, falscher Header/Version, CRC/TLV kaputt | Ablehnung mit Grund |
| Semantik | NaN/Infinity, Out-of-range/Step/Enum, falscher Block, unbekannte FXID, unzulässige FS/Order, fehlende Userressourcen | keine Datei-/Schreibfreigabe |
| KI | ungültiges JSON, unbekannte Modelle, Timeout, Dienstfehler, Budgetlimit, Prompt-Injection in Metadaten | kein direkter Gerätezugriff, begrenzte Wiederholung |
| Bibliothek | Titelvarianten, gleiche Titel verschiedener Künstler, Duplikate, Migration, Export/Reimport | richtige Version wiederauffindbar |
| Persistenz | Cacheverlust, Dateisicherung, beschädigtes Manifest, Abbruch zwischen Journalphasen | ursprünglicher Stand wiederherstellbar |
| Protokollmock | verlorene/falsche/späte ACKs, Disconnect, falsches Gerät, Name-/Body-Differenz, Read-back-Timeout | kein falsches Erfolgslabel, Wiederholungen begrenzt |
| Audio | Stille, kurzer/leiser/übersteuerter Ausschnitt, Stereo, fehlender Gitarrenstem, Modellabbruch | plausibler Abbruch; keine Messqualität erfinden |
| UI | 390-px-iPhoneansicht, Desktop, Tastatur, Lade-/Fehlerzustände, offline bekannte Songs | Kernablauf bedienbar und verständlich |

Die normalen Repo-Kommandos weiterverwenden. Den Toolkit-Aufruf im zukünftigen Fork auf explizite Testdatei-Globs umstellen; Runtime pinnen. Für den Auditsnapshot steht die erfolgreiche Umgehung samt ursprünglichem Fehler in [AUDIT.md](AUDIT.md). CI um Pull-Request-Prüfungen und nachvollziehbare Skip-Auswertung erweitern. Drei fehlende SnapTone-Vergleiche nicht unsichtbar als vollständige Pipelineabnahme zählen.

### Reale Hardwaretests

Alle Tests protokollieren Gerät, Firmware, App/OS/Transport und Artefakthash. Keine absichtliche Stromunterbrechung mitten im Flash-Schreiben; zunächst Protokollfehler im Mock injizieren. Testslots und Sicherungen verwenden, keine Factory-Reset- oder Firmwarebefehle.

| Test | Mindestnachweis | Scheitern bedeutet |
|---|---|---|
| Offizieller Import | drei eigene Presets, gültige Modelle/Parameter/Routing | Dateipfad nicht freigegeben |
| Speichern / Neustart | zehn normale Neustarts je repräsentativem Preset ohne iPhone | Ziel „Pedal funktioniert allein“ nicht erfüllt |
| Wiederholter Transfer | 20 offizielle drahtlose Import-/Speicherzyklen; keine unbemerkte Falschschreibung | Importweg vor Nutzung stabilisieren |
| Wiederherstellung | bewusst ersetzten Testslot aus Sicherung zurückimportieren und prüfen | keine automatische Überschreibung zulassen |
| PA / Mono | realer Line-Eingang, alle Zielpresets bei Bandlautstärke | Pegel-/Klangziel oder Budget unpassend |
| CUBE Street EX | Line In, Klang und Pegel abgleichen | eigenes Ausgangsprofil nötig oder ungeeignet |
| Probe | etwa zwei Stunden, Fußschalterwechsel zwischen Songvarianten, Versorgung und Lautstärken | keine Probenfreigabe |
| Eigener BLE-Adapter, später | zusätzlich 50 vollständige Schreib-/Read-back-Zyklen, 20 Reconnects, Appwechsel/Sperrbildschirm | BLE bleibt experimentell |

Bei BLE-Unterbrechung darf die Oberfläche eine Operation als unbekannt/fehlgeschlagen erkennen. Ein erzwungen durchgelaufener grüner Fortschrittsbalken ist kein bestandenes Kriterium. Recovery muss auf dem realen Gerät funktionieren. Viele erfolgreiche Wiederholungen sind eine Mindestabnahme, keine Langzeitgarantie.

### Klangabnahme für deine zwei Beispiele

- Je Song mindestens zwei gewünschte Abschnitte/Varianten dokumentieren, statt vollständigen Mix und Studioproduktion als ein Presetversprechen zu behandeln.
- Mit deiner Gitarre/Pickups aufnehmen oder direkt vergleichen; Stimmung, Eingangspegel und Lautstärke notieren.
- Zuerst guter manuell eingestellter GP-50-Sound als Referenz, danach generierter Vorschlag. KI muss einen brauchbaren Startpunkt liefern und darf nicht hinter einer formal hohen Confidence verstecken, dass der Sound ungeeignet ist.
- Im Bandmix auf Durchsetzung, Nebengeräusche, Sustain, störende Höhen und Pegelsprünge hören. Stereoeffekte auch mono prüfen.
- Freigabe erfolgt durch deinen Hörentscheid. Keine numerische „Originaltreue“ ohne belastbare Mess-/Hörmethodik versprechen.

## 5. Go-/No-Go-Tore

| Tor | Go | No-Go / Folge |
|---|---|---|
| G0 Kaufmotiv | GP-50 ist auch ohne zukünftige Automatik nützlich; vollständiger Warenkorb ≤150 €; Test-/Rückgabemöglichkeit | sonst nicht aufgrund dieses Repositorys kaufen |
| G1 Hardwarepfad | Suite-Import, dauerhaftes Speichern ohne iPhone und Restore bewiesen | große Erweiterung stoppen; alternative Datei-/Geräteentscheidung erforderlich |
| G2 Rechte / Katalog | gewählter Lieferumfang hat zulässigen Katalogweg, Attributionen und klare Lizenzgrenze | keine öffentliche Verteilung ungeklärter Teile |
| G3 Compiler | strikte Validierung, negative Tests und Roundtrip grün | kein automatisiertes Schreiben |
| G4 MVP | Songsuche → Vorschlag → valide Datei → offizieller Import gelingt; manuelle Übergabe klar benannt | nicht als vollständige iPhone-Automatik freigeben |
| G5 Probenbetrieb | Neustarts, Wiederherstellung, Pegel und ganze Probe bestanden | nur Testbetrieb |
| G6 Eigener BLE-Transfer | eigener/lizenzierter Code, bestätigte Paket-/ACK-/Persistenztests und Recovery | weiterhin offizielle Dateiübergabe verwenden |

**Aktueller Stand:** G0 ist nur bedingt beurteilbar; Angebotspreis 115 € lässt rechnerisch 35 € Zubehörreserve. G1 und G5 sind mangels Gerät offen. G2 enthält konkrete offene Rechtebefunde. G3 ist im heutigen Importpfad nicht erfüllt. G4 und G6 sind noch zu entwickeln. Damit keine Freigabe der vollständigen Ziellösung.

## 6. Zuverlässigkeit nach der ersten Abnahme

Eine Person muss den Geräteadapter, die Abhängigkeiten und die Freigabematrix dauerhaft betreuen. Das junge Upstream-Projekt und seine Tests sind hilfreich, ersetzen diese Verantwortung aber nicht.

- Freigegebene Presets als unveränderliche Dateien mit Hash und Backup auf Mac plus zweiter eigener Sicherung aufbewahren.
- Updates einzeln testen; kein neuer Compiler-/Katalogstand unmittelbar vor der Probe.
- Bekannte gute App-/Compilerstände archivieren, Sicherheitsupdates kontrolliert nachziehen.
- Nach iOS-/Suite-/Firmwareänderungen erst ein Testpreset und die Standalone-Prüfung durchführen. Keine Firmwareänderung für dieses Projekt voraussetzen oder automatisieren.
- Wenn die Song-/KI-Schicht ausfällt, bleiben die gespeicherten Pedalpresets spielbar. Das ist die zentrale Betriebsanforderung.

## 7. Lieferumfang dieses Audits

Fertig: Klon, Code-/Rechteprüfung, Abhängigkeitsinstallation, Typecheck, Unit-/Protokoll-/Zusatztests, Build, interaktive GP-50-Simulation und die drei Entscheidungsdokumente. Testlogs und maschinenlesbare Zusatzbefunde liegen unter `evidence/`.

Nicht geliefert und nicht behauptet: eine implementierte Song-/KI-Erweiterung, auf GP-50 abgenommene Sounds für Numb/Mayonaise, eine getestete offizielle iOS-Importkette oder eigener funktionierender BLE-Transfer. Diese Grenzen sind die Ausgangspunkte der Tore, kein Ersatz für die dort verlangten Tests.
