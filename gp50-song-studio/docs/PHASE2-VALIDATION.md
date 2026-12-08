# Phase 2 — Prüfbericht vom 29.10.2026

## Ausgangspunkt und Umfang

PR #1 offen/draft, Head `feat/song-preset-web-mvp`, Ausgangscommit `4a5d87a02f0e4fbb729a0e16a78937f075acec13`. README, Audit, Architektur-/Hardwareplan, konservativer Katalog, Compiler, Provider-Mock, IndexedDB-Sammlung, BLE-/Simulator-/Transferregressionen und statische `.openai/hosting.json` vor Umsetzung geprüft. Bestehende Frameworks: React 19.3, TypeScript 7.0.2, Vite 7.3.7, native Node-TS-Laufzeit; kein Frameworkwechsel. Aktuelle Framework-/OpenRouter-/Datensatzdokumentation zusätzlich konsultiert. Bestehende Auditdokumente im Repositoryroot und die unveränderten Vendorcodecs wurden nicht verändert.

Alle Codeänderungen liegen unter `gp50-song-studio/`; ursprüngliche zwei kuratierte Rezeptfamilien, konservative Hardwaregrenzen, Suite-Export, Simulator und Recovery bleiben erhalten. Der alte generische Provider wird nicht mehr vom Laufzeitserver aufgerufen; seine Regressionstests bleiben bestehen.

## Automatisiert

- `npm run typecheck`: bestanden, strikt inklusive Server und Tests.
- `npm run lint`: bestanden. Neu ergänzter ESLint-Syntax-/Kontrollflusscheck mit Babelparser, Typesicherheit separat durch TypeScript. `typescript-eslint` ließ sich wegen Peer-Grenze `<6.1.0` nicht mit dem vorhandenen TS 7 kombinieren; keine erzwungene Installation/kein TS-Downgrade. Regeln, die Babel nicht typgerecht unterstützt, sind bewusst dem Typecheck überlassen; Catch-Ursachen dürfen bei redigierten öffentlichen Fehlermeldungen weggelassen werden.
- `npm test`: **160 bestanden, 0 fehlgeschlagen, 0 übersprungen**. HTTP-Integration auf lokalem Testport; alle Providerzugriffe sind Mocks.
- Jede der **1163 × 3 = 3489** Varianten passiert harten Validator und vollständigen Compiler-/Decoder-Roundtrip. Fuzzy Titel/Interpret, Akzente, kuratierte Priorität und Song-Identität geprüft.
- Parser auf tatsächliche gemischte Confidencewerte, fehlende optionale Texte/Reverbwerte, unveränderten Snapshot-SHA-256, Lizenznotice, NaN/Infinity, Übergrenzen und gefährliche Links geprüft. 12 Bass-Records werden aus dem Gitarrenindex ausgeschlossen.
- OpenRouter-Mock prüft echte Request-/Responsehülle, striktes JSON-Schema, Katalog/Grenzen, ausschließlich serverseitigen Authorization-Header, feste URLs, Redirectsperre und fehlende Tools/Webplugins. Default-Modellsnapshot wird tatsächlich vom Preis-/Modellparser akzeptiert.
- Ungültiges JSON, übergroße Antworten, unbekannte Modellkeys, zusätzliche Gerätebefehle, NaN/Infinity/null, Parameter-/Fixwertüberschreitungen, falscher Song/Part, aktiviertes SnapTone, fehlende Usage und abgeschnittene Antworten werden zurückgewiesen. Prompt Injection bleibt Metadatum ohne Werkzeuge/Transportzugang.
- Limits vor Kosten, unverfallende Reservierung bei Fehlern, negative Idempotenz nach Fehlversuch, zusammengefasste parallele gleiche Requests, Cache nach Prozess-/Modellwechsel, Dateijournal und exklusive Sperre geprüft. Beschädigter Store verweigert Betrieb.
- Login, signierte/ablaufende Sessions, Manipulation, gleiche Origin, fehlender Login, Login-/Generierungsraten und Bodygrenze als HTTP-Integration geprüft. Status enthält keinen Providerschlüssel. Offene Fehlkonfiguration/Key allein aktiviert keine KI.
- Sammlung bleibt rückwärtskompatibel, inklusive Hash/Katalog/Bytes. Herkunft wird erhalten und geprüft. Gleiche Songs/Parts/Bytes werden dedupliziert; unterschiedliche Songs mit gleichen Bytes bleiben beim Import erhalten. Generierte Rezepte und manuelle Änderungen bleiben wiederverwendbar.
- `npm run build`: erfolgreich, inklusive vollständigem GPL-Quellarchiv, Datensatzlizenz, Quellenbericht und versionierter Offline-Shell.
- Dependencyinstallation nach Linterergänzung: 196 Pakete, Audit 0 Meldungen. Kein automatischer Reparatur-/Major-Upgrade-Lauf.

Logs: `evidence/phase2-{tests,typecheck,lint,build}.log`. Bestehende historische Testnachweise wurden nicht überschrieben. Die früher dokumentierten 159 separaten Upstreamtests wurden in dieser Phase nicht erneut ausgeführt; die beiden Vendorcodecs sind unverändert. Die bestehenden eigenen Compiler-/BLE-/GATT-/Recoverytests sind im aktuellen 160-Test-Lauf enthalten.

## Interaktiv im Browser

Mit dem tatsächlich gebauten Node-Server im **Offline-Modus** auf Loopback:

1. `metalica master puppets` findet Metallicas Master of Puppets; Auswahl lädt validierte Rhythmusannäherung mit zwei Quellenreferenzen.
2. Neuen Titel `Silver Neon Rehearsal`, Interpret `Studio Test` angelegt. UI zeigt Offline-Konfigurator und gesperrte echte KI-Aktion.
3. „Offline-Demo · $0“ erzeugt ein ausdrücklich allgemeines Testrezept, zeigt 0 Token/$0, speichert es automatisch und erhöht die bestehende Sammlung von 1 auf 2. Vorhandener Sammlungseintrag blieb erhalten.
4. Neuer Part über bestehenden **Simulator** auf Slot 55 übertragen: **29/29 ACKs, vollständiges bytegenaues Rücklesen**, keine echte Hardwareverbindung.
5. Seite neu geladen, neuer Song bleibt in der Sammlung/Suche. Auswahl zeigt „Gespeicherten Part geladen · kein KI-Aufruf“ und unveränderte Demo-Herkunft; Offline-Laden bleibt aktiviert.
6. Suite-Fallback geöffnet, `.prst herunterladen` ausgelöst. Tatsächlich heruntergeladene `Silver Rhy.prst` separat mit `decodeStrict` gelesen: **552 Byte, GP-50, Name Silver Rhy, gültig**. Das ist kein bestätigter Suite-Import oder Pedalspeicherstatus.
7. **1440×1000** Desktop und **390×844** mobil visuell geprüft. Dokumentbreite jeweils exakt 1440 bzw. 390; kein horizontaler Überlauf. Varianten, Hinweise und feste mobile Navigation/Simulatoraktion sichtbar und bedienbar. Nach Test Viewportoverride zurückgesetzt.

Screenshots: `evidence/phase2-desktop.png`, `evidence/phase2-mobile.png`. Der Desktop zeigt den gefilterten gespeicherten Testsong und den Simulator, mobil ist die Demo-/Kostenkennzeichnung erkennbar. Testdaten wurden nur lokal in der Browser-Sammlung/Simulation erstellt. Die Browserbereitschaft zeigt die Offline-Shell; ein erneuter vollständiger Flugmodus-Test wurde in dieser Phase nicht behauptet.

## Verbleibende Grenzen

- **Kein Live-OpenRouter-Call.** Provider-Schemaakzeptanz, reale Latenz/Usage und Hörqualität müssen nach sicherer Betreiberkonfiguration gezielt geprüft werden. Modellverfügbarkeit/Preise wurden ausschließlich über die öffentliche offizielle Liste verifiziert.
- **Kein Deployment.** Die bestehende Sites-Veröffentlichung bleibt auf Version 1. Das aktuelle Sites-Manifest ist statisch und führt den neuen Node-Server nicht aus. Der Quellstand ist für einen separaten, geschützten Nodebetrieb vorbereitet; Secrets/Hosting/Persistenz/TLS sind Betreiberaufgaben, beschrieben in AI-ADAPTER.md.
- Ein Prozess / persistentes Volume; kein Cluster-/ephemerer Serverlessbetrieb. Dateiersetzung und Sperre ersetzen keine verteilte Transaktionsdatenbank. Nach hartem Absturz verlangt die verbliebene Lock-Datei eine bewusste Betreiberprüfung; Kostenjournal niemals dabei löschen.
- Das komplette Offline-Dataset erhöht den JavaScript-Build auf rund **1.33 MB / 306 kB gzip**; Vite weist deshalb auf einen Chunk >500 kB hin. Kein Buildfehler. Eine spätere Aufteilung/Komprimierung darf die Offline-Suche und Lizenzinformationen nicht entfernen. Kein formaler Lighthouse-/Performanceaudit durchgeführt.
- 1240 Quellenreferenzen sind nicht individuell inhaltlich überprüft. Daten-Confidencewerte sind fremde Angaben, GP-50-Mapping eigene begrenzte Heuristik. Keine Musikdateien, Audioanalyse oder Studioequipment-Garantie.
- Kein echter GP-50 verfügbar: BLE-Kompatibilität, echte Writes, Suite-Import, Neustartpersistenz und Klang bleiben offen. Hardware-Schreibsperren/Experimentkennzeichnung unverändert. Pflichtplan: HARDWARE-TEST.md.
