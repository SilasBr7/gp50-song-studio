# Softwareprüfung und Nachweise

Stand 28.10.2026. Tests und Browserprüfung beziehen sich auf die neue Erweiterung `gp50-song-studio`, nicht pauschal auf Electron oder die ganze Valeton-Suite. `evidence/` enthält Ausgaben der tatsächlichen Läufe. Typecheck und Build erfolgreich; 131 eigene Tests und zusätzlich 159 unveränderte Upstream-Protokolltests erneut erfolgreich ausgeführt (jeweils 0 skips).

## Automatisiert

- TypeScript-Prüfung: erfolgreich. Der Build erzwingt sie erneut.
- Eigene Node-Tests: **131 bestanden, 0 fehlgeschlagen, 0 übersprungen** im abschließenden erweiterten Lauf.
- Compiler: alle sechs Starter, deterministische Bytes, richtige Dateigröße, Float32, alle exponierten Parametergrenzen/Modelle, CRC-Referenzvektor, exakte Übereinstimmung mit dem gepinnten Suite-Capture.
- Negative Entwürfe/Dateien: NaN/Infinity/Extremwerte, Schritte/Bool/Sync, falsches Gerät/Version/Katalog, Namen, unbekannte Felder/Modelle/Blöcke, FS-Duplikate/Masken, Routing, EXP, externe Ressourcen, Header/CRC/TLV/Padding/Hidden-Masken.
- BLE-MIDI: Payloadgrößen 5/6/20/64/185/512, Timestampgrenzen 0/127/128/8191/8192, unabhängiger SysEx-Fortsetzungs-/EOX-Vektor, Realtime-Interleave, Fehlerreset.
- GATT-Mocks: Read-/Notification-Handshake, erwartete asynchrone serialisierte Writes, Notification-Weiterleitung, Schreibfehler, Cleanup und Disconnect. Das ist **kein echter GATT-Lauf**.
- Vollständiger Bytepfad: Song → Datei → BLE-Codecs → Emulator → Pflichtbackup/Journal → 29 ACKs → Name/Body-Readback → neuer Emulator mit persistentem Flashstore.
- Fehlfälle: verlorene/falsche/späte ACKs, Disconnect, unvollständiges/abweichendes Readback, Backup-/Hashfehler, falsches Gerät, Zwischenänderung vor Restore, Parallelklicks, gesperrter Hardwaremodus/Firmware, konditionierter Retry.
- KI-/Sammlung: ungültige/zu große/nicht-JSON Antworten, Modell-/Variantengrenzen, Timeout/Requestbudget/zusätzliche Felder, Secret ausschließlich im Serverheader; offline Export/Import mit Hash-/Entwurfsprüfung; Journalimport nach Datenverlust.
- Abhängigkeitsprüfung des neuen kleinen Projekts: **0 bekannte Sicherheitsmeldungen** am Prüfdatum laut `evidence/npm-audit.json`. Keine Sicherheitszertifizierung.

## Interaktive Browserprüfung

Codex-In-App-Browser, lokale Anwendung; Desktop 1440×1000 und mobile Emulation 390×844. Keine physische iPhone-/Safari-/Bluefy-/GP-50-Abnahme.

| Aktion | Beobachtung |
|---|---|
| Numb Rhythmus wählen, Transfer anklicken | „Im Simulator gespeichert und bytegenau zurückgelesen“, 29/29 |
| „Neustart simulieren“ | frischer Emulator lädt Datei aus IndexedDB; Readback erneut bestätigt |
| Mayonaise suchen, Clean wählen | separates Rezept, Black Twin + Double 2×12 + Chorus + Studio; Annäherungshinweis sichtbar |
| Fehler „Bestätigung geht verloren“ auf Slot 56 | Timeout nach 10 ACKs, `state_unknown`, weiterer Transfer gesperrt |
| Normaler Ablauf, neu verbinden, Zustand prüfen | ursprünglicher Slotinhalt neu bestätigt, kontrollierter Retry verfügbar |
| Kontrollierter Retry | vollständiger zweiter Schreibablauf, kein blinder Einzel-Frame-Retry |

Screenshots der endgültigen Oberfläche und ergänzende Prüfungen werden im Abschlussnachweis unten ergänzt. Volle Seitenaufnahmen können feste Navigation mitten in der zusammengesetzten Aufnahme zeigen; das ist ein Screenshot-Effekt, kein über den Seiteninhalt verteilter Navigationsbalken.

## Nicht nachgewiesen

Echte BLE-MIDI-Verbindung, reale MTU/Fragmentierung/ACK-Korrelation, Flash-Schreiben, physische Neustarts, iOS-Sperrung/Appwechsel, Suite-Dateiimport/Teilen, hörbarer Klang, PA/CUBE/Bandprobe, native iOS-App, Live-KI-Provider und dauerhafter Browserspeicher unter realer iOS-Speicherbereinigung. Dafür steht [HARDWARE-TEST.md](HARDWARE-TEST.md) bereit.

## Ergänzende abschließende Prüfung

- Gebauter eigener Node-Server: HTML, Hardwareplan und Sourcearchiv HTTP 200; unkonfigurierter KI-Endpunkt HTTP 503; fremde Origin und explizit falscher Host HTTP 403; fehlende Datei HTTP 404. Kein API-Schlüssel im Clientbuild.
- Produktionsbuild im Browser vollständig geladen, aktive Offline-Shell anhand „Offline bereit“ bestätigt. Browsernetz per CDP getrennt, Seite neu geladen, Mayonaise Clean ausgewählt und vollständig übertragen: 29/29 + bytegenauer Readback. Simulierter Neustart anschließend bestanden. Netzwerk danach wiederhergestellt. Das ist Browseremulation, kein echtes iOS-Gerät.
- Sammlung: Sound merken → Sammlung anzeigen → unveränderten Sound laden im UI bestätigt.
- Tatsächlicher Browserdownload von Mayo Clean: 552 Byte, strenger Decoder akzeptiert, SHA-256 `eb8ff8db3757994ed2923c3e76a123b87aa1d0eccb9c9e5814315c23a5a3ad71`, identisch mit dem vorbereiteten Beispiel. Speichermeldung blieb korrekt beim Datei-/Suite-Übergabestatus.
- GATT-Verbindungs-Timeout und Cleanup zusätzlich getestet. Ungespeicherter Editierbuffer und globaler No-CAB-Bypass blockieren Transfers; Entwurfs-/Byteunterschiede werden am Speicher- und Bibliotheksrand zurückgewiesen.
- Abweichende Ausgangsprofile wählen bewusst den Anschlussweg; der Pegelabgleich am eigenen Monitor bleibt erforderlich.
- Kein separater Linter konfiguriert. Keine eigene native iPhone-, Klang-, Firmware- oder Hardwareabnahme durchgeführt.
