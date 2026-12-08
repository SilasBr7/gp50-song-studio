# GP-50-Abnahme — vollständige Hardwarematrix offen

## Nutzerbeobachtung vom 8. Dezember 2026

Am 8. Dezember 2026 berichtete der Nutzer eine erfolgreiche Verbindung zwischen GP-50 und iPhone in Bluefy. Beim Schließen von Bluefy bricht die Verbindung ab. **Bluefy muss während der gesamten Übertragung geöffnet und im Vordergrund bleiben.** Firmware-, iOS-, Bluefy- und App-Versionen wurden nicht erfasst; Schreiben, Wiederherstellung, Neustart und Klang wurden damit nicht nachgewiesen. Dies ist ein Nutzerbericht und kein unabhängig dokumentierter Testlauf. Die folgende formale Matrix bleibt vollständig offen.

Datum / Tester: ______   GP-50-Serienkennung: ______   Firmware: ______
iPhone-Modell/iOS: ______   Bluefy-Version: ______   Suite-Version: ______
App-/Compiler-/Katalogversion: ______   Git-Commit: ______
Gitarre/Pickups/Stimmung/Eingangspegel: ______
Ausgang/PA/Monitor/CUBE/Kabel/Stromversorgung: ______
Artefaktnamen + SHA-256: ______

Alle folgenden Felder sind **offen**. Bei der früheren Softwareprüfung war kein GP-50 verfügbar. Keine absichtliche Stromunterbrechung mitten im Flash-Schreiben. Nur bewusst ausgewählte, vorab extern gesicherte Testslots im Bereich 00–99; vorab vollständigen offiziellen Export sichern. Tatsächliche Slotnummerierung und Belegung vergleichen. Keine Firmwareänderung, Factory-Resets, IR-/NAM-Uploads oder unbekannten Befehle als Nebenschritt.

## Reproduzierbare Versuchsmatrix — alle Ergebnisse OFFEN

Pro Kombination eine eigene Zeile und für jeden Slot einen eigenen Durchlauf dokumentieren. `1.1.0` ist die derzeitige softwareseitige Schreibgrenze, kein Nachweis der Kompatibilität. Weitere Firmware nur nach gesondert belegter Profilprüfung testen; unbekannte Kombinationen bleiben gesperrt. Keine Gerätekennungen oder privaten Inhalte veröffentlichen.

| Lauf | GP-50 / Firmware | iPhone / iOS | Bluefy | App-Commit / Katalog | Slot (Anzeige / Adresse) | Backup | Write / ACK | Readback | Neustart | Restore / Neustart | Disconnect / Recovery | Ergebnis |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Grenzslot 00 | OFFEN | OFFEN | OFFEN | OFFEN | 00 / OFFEN | OFFEN | OFFEN | OFFEN | OFFEN | OFFEN | OFFEN | OFFEN |
| Grenzslot 01 | OFFEN | OFFEN | OFFEN | OFFEN | 01 / OFFEN | OFFEN | OFFEN | OFFEN | OFFEN | OFFEN | OFFEN | OFFEN |
| Übergang 54 | OFFEN | OFFEN | OFFEN | OFFEN | 54 / OFFEN | OFFEN | OFFEN | OFFEN | OFFEN | OFFEN | OFFEN | OFFEN |
| Übergang 55 | OFFEN | OFFEN | OFFEN | OFFEN | 55 / OFFEN | OFFEN | OFFEN | OFFEN | OFFEN | OFFEN | OFFEN | OFFEN |
| Grenzslot 99 | OFFEN | OFFEN | OFFEN | OFFEN | 99 / OFFEN | OFFEN | OFFEN | OFFEN | OFFEN | OFFEN | OFFEN | OFFEN |

Für jeden Lauf Zeit, Tester-Kürzel, App-/Firmware-/Browser-Versionen, Slotbelegung und bereinigte Artefaktnamen samt SHA-256 ergänzen. Zuerst offiziellen vollständigen Export und frischen Slotinhalt extern sichern und Lesbarkeit prüfen. Ziel bewusst bestätigen, einmal schreiben, ACKs und vollständigen Namen/Body nach Slotwechsel lesen und mit dem Ziel vergleichen. Gerät normal neu starten und erneut lesen; Original aus Backup wiederherstellen, erneut lesen und nach normalem Neustart kontrollieren. Für Disconnect den Zeitpunkt und den letzten bestätigten Schritt protokollieren, frisch verbinden und den tatsächlichen Slotzustand vor einer Entscheidung lesen. Keine Stromunterbrechung während des Flash-Schreibens erzwingen. Jeden Schritt als bestanden, fehlgeschlagen oder offen samt Beobachtung dokumentieren; ein einzelner erfolgreicher Schritt ersetzt keinen vollständigen Lauf.

## Normaler Bedienablauf 31.10.2026 — Hardwareabnahme weiterhin OFFEN

Produktionsoberfläche startet getrennt und ohne Simulator. Global „GP-50 verbinden“; Firmware/Slotnamen lesen, Song oder Setlist wählen, Zielplan mit aktuellen Inhalten bestätigen. Kein separater Hardwaretest-Schalter. Slotindizes 00–99 sind nullbasiert und vor Ort mit der Geräteanzeige abzugleichen. Details: [BLUEFY-PRODUCTION.md](BLUEFY-PRODUCTION.md).

- [ ] Cancel im Bestätigungsdialog erzeugt keinen Write; zwischenzeitlich geänderter Slotinhalt sperrt den Write.
- [ ] Unbekannte Firmware sowie verändertes Katalogprofil sperren auch Restore.
- [ ] Reconnect stellt neue GATT-Objekte her; alte Verbindung vorher geschlossen; alte Zielbestätigung ungültig.
- [ ] Appwechsel im Leerlauf und während ACK/Readback beendet Verbindung. Nach Browserneustart bleibt ein offener Vorgang gesperrt.
- [ ] Simulatorjournal wird niemals als Hardwarebackup importiert oder als Geräteerfolg dargestellt.

## A — Software vor der Hardware

- [ ] Mac: `npm ci`, Typecheck, Tests, Build grün, Testemulator (nur Entwicklung) nachvollzogen.
- [ ] iPhone: HTTPS-Seite in Bluefy, zusätzlich Safari-Fallback, 390-px-Bedienung, Songsuche/Varianten/Export/Sammlung prüfen.
- [ ] Seite einmal komplett online laden, „Offline bereit“ abwarten, Netz trennen, bekannten Sound laden, Konfigurator/Dateifallback testen. Kein Simulator in der Produktoberfläche.
- [ ] Sammlung + Schreibjournal auf Mac zusätzlich sichern und in frischen Browserdaten importieren.
- [ ] In Bluefy separat prüfen, ob Websitecache, Dateiteilen und IndexedDB zuverlässig verfügbar sind.

## B — offizieller Dateiweg als unabhängiger Kontrollversuch

- [ ] GP-50 mit Suite verbinden, vorhandenen Testslot exportieren, Datum/Hash notieren.
- [ ] Unveränderten offiziellen Export importieren und speichern; erneut anwählen.
- [ ] Einfache Compilerdatei importieren; Name, Modell-IDs/-namen, alle aktiven Parameter, AMP/CAB, EXP aus und Fußschalter am Gerät/Suite vergleichen.
- [ ] Drei repräsentative eigene Dateien (Numb Rhythmus, Mayonaise Clean, Mayonaise Rhythmus oder Lead) importieren und **in Suite speichern**.
- [ ] Erneuten Suite-Export semantisch mit dem Compiler vergleichen; etwaige Normalisierungen dokumentieren. Website-Download ist keine Speicherbestätigung.
- [ ] Jedes repräsentative Preset nach zehn normalen Aus-/Einschaltzyklen und ohne iPhone wieder anwählen und hörbar spielen.
- [ ] 20 offizielle drahtlose Import-/Speicherzyklen ohne unbemerkte Falschschreibung.
- [ ] Original aus Sicherung wiederherstellen und erneut nach Neustart prüfen.

## C — direkter eigener Bluefy-BLE-Spike

- [ ] Andere Suite-/MIDI-Verbindungen beenden. Geräteadresse/Browseridentität, GATT-Service/Characteristic und gemeldete Firmware protokollieren.
- [ ] Verbindung, Read-Handshake und Notifications nachweisen. GP-50 durch 511-Byte-Body identifizieren; GP-5/fremde Geräte müssen Schreibsperre ergeben.
- [ ] Nur mit dokumentiertem Firmware-/Profilstand schreiben; unbekannte Kombination nicht durch spontane Anpassung freigeben.
- [ ] GATT-Nutzlastgrenze, Event-Packet-/Timestamp-/SysEx-EOX-Verhalten, tatsächliche ACK-Payload und Reihenfolge beobachten. Keine erfundene ACK-Frame-ID voraussetzen.
- [ ] Start mit konservativem 30-ms-Abstand/350-ms-Settling; echte stabile Mindestabstände messen, nicht aus Dritt-Editorberichten übernehmen.
- [ ] Frische Sicherung vollständig lesen/exportieren. Einmal Vollpreset schreiben, alle 29 ACKs + Namen + Body nach Slotwechsel vergleichen.
- [ ] iPhone trennen, Bluetooth aus, Pedal normal neu starten, Sound allein spielen. Zehn Neustarts pro repräsentativem Preset.
- [ ] 50 vollständige Write-/Readback-Zyklen, keine unbemerkten Falschschreibungen.
- [ ] 20 Reconnects; Appwechsel, Display-Lock, Bluetooth aus/an, Entfernung und iOS-Unterbrechungen prüfen. Fehler müssen `state_unknown` ergeben, keine falschen grünen Bestätigungen.
- [ ] Timeout: keine blinden Frame-Retries; neue Sitzung erkennt unverändertes Original oder gespeichertes Ziel. Kontrollierter zweiter Gesamtversuch nur im ersten Fall.
- [ ] Restore nach Abbruch und zwischenzeitlicher Bedienung testen: geänderter Slot muss Restore zunächst sperren, bis erneut gelesen wurde.
- [ ] Journal-/Backupfehler, privates Browsen, Speicherknappheit, Browserneustart und nach iOS-Cachebereinigung prüfen. Offline-Wiederherstellung aus eigenem Dateibackup.

## D — Klang und Probe

- [ ] Kein Versprechen von Original-Studio-Klang: je Song Clean/Rhythmus/Lead mit eigener Gitarre hören; Unterschiede durch Pickups, Stimmung, Spielweise dokumentieren.
- [ ] Mayonaise-Verzerrung als dichte Drive-Annäherung bewerten; Startkatalog hat keinen dedizierten Fuzz. Falls nötig, rechtmäßig erhobenen Modellkatalog nach separater Prüfung erweitern.
- [ ] PA/aktiver Monitor am geeigneten Line-Eingang, GP-50 L/MONO per Kabel, AMP/CAB an; leise beginnen und Gain-Staging in Bandlautstärke prüfen.
- [ ] CUBE Street EX **LINE IN L/MONO**, getrennten Pegelabgleich vornehmen. Keine passive Box direkt an GP-50.
- [ ] Mono-Kompatibilität, Nebengeräusche, Umschaltpausen, fehlende Abhängigkeiten, Pegelsprünge prüfen.
- [ ] Etwa zwei Stunden echte Bandprobe mit normaler Stromversorgung und Fußschalterwechseln, ohne benötigtes iPhone/Mac/Internet im Audiosignalweg.
- [ ] Tatsächlicher Gesamtpreis zusätzlich benötigter Hardware inkl. Kabel/ggf. DI ≤150 €. Preise neu prüfen; Softwareentwicklung und optionale KI-Gebühren sind kein Hardwareposten.

## Entscheidung

Freigabe gilt nur für die **protokollierte** Kombination aus Gerät/Firmware/iOS/Bluefy/Compiler/Katalog und nur nach erfolgreichen Kontrollen. Viele erfolgreiche Zyklen sind eine Mindestabnahme, keine Garantie dauerhafter Zuverlässigkeit.

No-Go für direkte Funkfreigabe bei unerkannten Fehlwrites, fehlendem Restore, Abhängigkeit vom iPhone nach Neustart, instabilen Appwechseln oder ungeklärter Modellsemantik. Dann unabhängigen offiziellen Dateiweg benutzen, wenn er selbst bestanden hat. Das ursprüngliche Ziel „ein Ort/ein Klick“ bleibt bis zu erfolgreicher realer Funkabnahme offen.

Ergebnisse/Fehler mit Reproduktionsschritten und Hashes ergänzen: ______


## Capability Engine V4 additions — OPEN

The following physical acceptance checks remain unperformed: Suite identity/parameter exports for each newly mapped native model (including acoustic category 0x08 and AC CAB level at slot 1); selected representative pre/post modulation/delay/reverb routes; FS masks and Pedal Mode; gain/headroom and output matching for Numb, Mayonaise, Iris, Paradise City and Iron Man; controlled transfer, power-cycle retention and restore on firmware 1.1.0 with iPhone/Bluefy. Resolve B-Boost/Yellow OD conflicts independently before enabling. Verify installed files/content hashes and backup/restore semantics before unlocking SnapTone or User IR. EXP requires calibration, global controller type and independent target/parameter field evidence. Automated 720-order/codec/GATT tests certify none of these physical results.

## Vollständiger Slotbereich und Setlists — physisch OFFEN

- [ ] 00, 01, 54, 55 und 99 separat: aktuellen Originalinhalt sichern, Anzeige/Protokolladresse vergleichen, 29 ACKs und vollständiges Readback, Restore und normaler Neustart.
- [ ] Zehn Presets auf 00–09, 50–59 und 90–99; 95+10 ohne Write ablehnen. Eine Gesamtbestätigung, keine einzelnen Nachbestätigungen.
- [ ] Unterbrechung am vierten Preset: drei erfolgreiche Transfers erhalten, vierten Zustand frisch lesen, kontrolliertes Fortsetzen ohne Wiederholung erfolgreicher Slots.
- [ ] Alle ursprünglichen Backups unter Einstellungen wiederfinden und exportieren; auch 00–54 niemals als unveränderte Werksinhalte annehmen.
