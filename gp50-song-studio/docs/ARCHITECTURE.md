# Architekturentscheidung und technische Quellen

28.10.2026, Setlist 0.1.0. Verbindliche Ausgangsbasis: vollständiger Nutzer-Audit `../AUDIT.md`, `../ARCHITECTURE.md`, `../IMPLEMENTATION_PLAN.md` und `../evidence/`; neue Nutzeranforderung priorisiert **sofortigen Software-/Simulatorbau und direkten iPhone-Funk** gegenüber der ursprünglichen Empfehlung, Hardware zuerst zu testen. Der Audit selbst wird nicht umgeschrieben.

## Entscheidung

Eigenständige kleine React-/TypeScript-/Vite-Anwendung im eigenen Branch, mit zwei unveränderten reinen GP5-Codecmodulen aus VLTN v0.8.1 `9591679ea3c41ec56938ff5af937af6c3ba2bdef`. Gleiche Frameworkfamilie wie die bestehende Codebasis, aber ohne die Desktop-/Renderer-Stores, Electron, fremde Gerätefamilien und ungeklärte Suite-/SnapTone-Daten. Keine Änderung am Originalprojekt, keine Firmwarebefehle.

Der erste praktische iPhone-BLE-Kandidat ist **eigene Web-Bluetooth-GATT-Implementierung in Bluefy**. Safari bleibt vollständig für Simulator, Sammlung, Konfigurator und Dateiweg nutzbar. Ein nativer iOS-Wrapper ist ein späterer alternativer Pakettransport, kein fertig behauptetes Produkt. Er würde WKWebView plus CoreBluetooth oder CoreMIDI, feste Origin-/Frameprüfung, eingeschränkte Nachrichtenverträge, Discovery/Notifications, asynchrone Antworten und App-Lifecycle benötigen. Signierung, Installation, GPL/App-Store-Vertrieb und konkrete Hardwarekompatibilität sind offen. Deshalb kein scheinbar fertiger Swift-Stub.

## Datenfluss

```text
Song-/Künstlersuche + Clean/Rhythmus/Lead
  → eigenes kuratiertes Rezept ODER Offline-Konfigurator ODER optionaler Serveradapter
  → deklarativer Entwurf (keine freien FXIDs, kein MIDI, keine Bytes vom LLM)
  → Geräteprofil-/Katalogvalidator
  → deterministischer .prst-Compiler
  → exakter semantischer + kanonischer Byte-Roundtrip, CRC-8, SHA-256
  → frische Sicherung + Journal im Browser
  → ControlSession (asynchron, nur eine Anfrage gleichzeitig)
  → Valeton-Nibble-Frames → eigenständige BLE-MIDI-Timestamp-/MTU-Schicht
  → SimulatorPacketLink ODER WebBluetoothLink
  → 29 geprüfte ACKs → Slotwechsel → Name + 511-Byte-Body neu lesen
  → gespeicherter Zustand als SIMULIERT oder HARDWARE-UNGEPRÜFT gekennzeichnet
```

Datei-Fallback verwendet dieselben validierten Bytes, meldet aber keinen Geräteerfolg. Bibliothek speichert die **fertigen** Bytes samt Hash, Entwurf und zugehörigem Profil. Freigegebene Dateien werden beim Laden nicht still neu generiert. Kein Gitarrenaudio/Studio-Klang/DSP wird simuliert.

## Gerätesemantik

- 552-Byte-Container, GP-50-Header einschließlich Version und reservierter Bytes, 511-Byte-Body, 10 Blöcke × 8 Float32-Parameter.
- Striktes Objektschema, endliche Zahlen, Min/Max/Schritt/Bool-/Syncgrenzen, bekannte Modell-Block-Zuordnung. Unbekannte Felder/Modelle werden abgelehnt, nicht geclamped.
- Vollständige Kanonisierung und anschließender Bytevergleich erkennen auch CRC-gültige unbekannte TLVs, unbenutzte Maskenbits, zusätzliche FS-Bits, Padding und EXP-Änderungen.
- Fixer Kern DST → NS → AMP → CAB → EQ; höchstens 3 verschiedene Blöcke pro Fußschalter, keine Doppelbelegung. NS/EXP und externe IR-Abhängigkeiten im MVP gesperrt.
- Startprofil ist klein, handgeschrieben und auf IDs aus MIT-Fixtures begrenzt. Sichere **Teilbereiche** sind keine vollständige Herstellerfreigabe. Eigene rechtmäßige Katalogdateien können lokal importiert werden. Hardware-Writes mit importierten Profilen bleiben gesperrt.
- Zwei Variantenfamilien basieren auf Green Drive/Black Tail, Tweed Lux/Black Twin, zwei Cabs und einfachen Zeit-/Modulationseffekten. Mayonaise-Verzerrung ist ausdrücklich kein bewiesener dedizierter Studio-Fuzz.

## Protokollkorrektur gegenüber Auditprosa

Im Auditabschnitt 4.3 steht `0x11 0x45` für den Vollpreset-Write. Im gepinnten `protocol.mjs` **und im MIT-Suite-Capture** steht `0x11 0x4F`. `0x45` ist dort eine Modified-Abfrage. Diese Erweiterung übernimmt `0x4F` aus dem Code und beweist die exakte 29-Frame-Übereinstimmung mit `gp50_suite_write_slot0.json` in einem Test. Die ursprüngliche Auditdokumentation bleibt unverändert.

Der bekannte ACK-Capture ist logisch `14 08 00`. Er enthält keine nachgewiesene Frame-ID. Es wäre falsch, eine solche Korrelation zu erfinden. Während genau ein Frame aussteht, wird nur dieses ACK-Muster akzeptiert. Fehlende/falsche/späte ACKs vergiften die Sitzung; es gibt **keine** blinden Frame-Retries. Ein Gesamt-Retry wird erst nach frischer Verbindung, Identifikation und Rücklesen eines unveränderten Originals zugelassen, maximal zwei Gesamtversuche. Ein bereits gespeichertes Ziel wird erkannt und nicht noch einmal beschrieben.

## BLE-Grenze

Das Standard-MIDI-Service/Characteristic-Paar wird verwendet. Der Adapter führt GATT-Connect, optionalen Read-Handshake, Notification-Subscription und serialisierte **erwartete** asynchrone Writes aus. BLE-MIDI ist eine eigene Schicht, keine unveränderte Übernahme von USB-Frames: 13-Bit-Timestamps, Header pro GATT-Paket, SysEx-Fortsetzung ohne zusätzlichen Anfangstimestamp, Timestamp vor EOX, Realtime-Interleave und gebundene Reassembly. Standard-Paketnutzlast konservativ 20 Byte, da Web Bluetooth keine portable MTU-Steuerung bietet. Größere Paketgrößen werden in den Codecs getestet, nicht als ermittelte GP-50-MTU ausgegeben.

Empfangsgrammatik ist absichtlich auf vollständige SysEx-Kontrollnachrichten, PC/CC mit explizitem Status und Realtime beschränkt. Kein allgemeiner Performance-MIDI-/Running-Status-Parser. Protokollfehler/CRC/unerwartete Reihenfolge werden verworfen, Reassembly hat Grenzen und Anfragen laufen in Timeouts. Ein GATT-Write-Zeitlimit ist getrennt vom ACK-Zeitlimit. ACK-Warten wird vor dem Write registriert, sein Timeout erst nach abgeschlossenem Write gestartet.

Reale Timing-Startwerte (30 ms zwischen GATT-Paketen, 350 ms Settling, 600 ms ACK-/3500 ms Read-Timeout) sind konservative **unabgenommene** Werte. Simulator nutzt beschleunigte Zeiten. Appwechsel während eines realen Transfers beendet die Sitzung konservativ; echte Sperrbildschirm-/Suspendsemantik muss auf iOS geprüft werden. Keine Firmware-/Reset-/IR-/NAM-/Live-Edit-Endpunkte sind Teil des Transferdienstes.

## Speicher, Recovery, Offline

IndexedDB-Transaktionen speichern Simulatorflash, Sammlung und Journal. Ein frisches Backup plus Journal müssen vor dem ersten Geräte-Write persistiert sein. Bei Write-/Readback-/Abschlussjournalfehler lautet der Zustand `state_unknown`, nie pauschal „Slot unverändert“. Ein offener Vorgang blockiert weitere Transfers. Recovery verlangt gleiche Geräteidentität/Firmware/Transport und frisches Lesen. Restore prüft ursprünglichen Backuphash sowie, dass seit der letzten Beobachtung kein neuer Slotinhalt aufgetaucht ist; auch der direkt vor Restore gelesene Zustand wird gesichert. Restore wird erneut byteweise geprüft.

Die Backupdatei darf ein rechtmäßig vorhandenes ursprüngliches Preset mit unbekannten Modellen enthalten; sie ist eine exakte Wiederherstellung, kein LLM-Entwurf. Deshalb verwendet dieser Pfad Envelope-/CRC-/Hashprüfung und feste Identität/Slotbindung statt fremde Modelle in den Generatorkatalog aufzunehmen. Presetbackups enthalten keine externen IR-/NAM-Audiodaten. Journal und Original-.prst sind exportierbar; Journalimport nach Cacheverlust erzwingt eine neue Beobachtung. Dateien/Hashes sind Integritätschecks, keine digitale Signatur oder Authentizitätsgarantie.

Die versionierte Service-Worker-Shell cached nur statische eigene Assets; `/api/` wird nie gecached. UI zeigt „Offline bereit“ erst nach aktivem Controller. Kein automatischer Download von Modellen/Audio. Eine aktive Sitzung pro Pedal/Origin ist Betriebsbedingung; mehrere gleichzeitige Tabs/andere Pedal-Apps sind nicht als sicher koordiniert freigegeben. Browserdaten sind kein Ersatz für ein externes Backup.

## Quellen, geprüft am 28.10.2026

- Hersteller, 55 Factory + 45 User, Standalone, BLE/Audio, Anschlüsse: https://www.valeton.net/product/gp-50/
- Offizielle Suite, Patch-Import/Export (keine Garantie für unsere Datei): https://apps.apple.com/us/app/valeton-suite/id6739420888
- Web-Bluetooth-Implementierungsstatus, Safari-Lücke: https://github.com/whatwg/bluetooth/blob/main/implementation-status.md
- Bluefy unterstützt Webseiten-GATT, HTTPS/Chooser-Anleitung; GP-50-Zuverlässigkeit wird daraus **nicht** gefolgert: https://bluefy.app/guide.html
- BLE-MIDI 1.0/UUID-/Timestamp-/SysEx-Architektur als Primärimplementierung: https://microsoft.github.io/MIDI/kb/ble-midi-transport-architecture/ und https://docs.espressif.com/projects/esp-iot-solution/en/latest/bluetooth/ble_midi.html
- Native Alternative: https://developer.apple.com/documentation/webkit/wkscriptmessagehandler und https://developer.apple.com/documentation/corebluetooth
- React 19.3: https://react.dev/learn ; Vite Build/Deployment: https://vite.dev/guide/static-deploy.html
- Dritt-Webeditor nur als Interoperabilitätshinweis: https://rvalladares.com/gp5/gpscenes/bt.html

Keiner dieser externen Belege ersetzt eigene GP-50-/iPhone-/Neustart-/Klangtests. Vollständiger physischer Plan: [HARDWARE-TEST.md](HARDWARE-TEST.md).

Vor einer Slotwahl verlangt die Sitzung außerdem ein eindeutig unverändertes Editierbuffer-Flag (`0x45`) und bestätigten global ausgeschalteten No-CAB-Bypass. Ungespeicherte Änderungen, unbekannte Flags oder fehlende Globalwerte sperren den Pfad; die Anwendung ändert globale Geräteeinstellungen nicht stillschweigend.


## Phase 2 — 29.10.2026

Die reine Geräte-/Compiler-/BLE-/Simulatorschicht bleibt erhalten. Neue Module: `tone-library.ts` validiert den fest versionierten CC-BY-Snapshot, gruppiert Gitarrenreferenzen und erstellt den fuzzy Suchindex. `generation.ts` definiert den begrenzten Request-/Herkunftsvertrag. `SongBrowser.tsx` ergänzt Suche, neues Songformular, Part-/Serverstatus und getrennte Offline-/KI-Aktionen. `SavedPreset` bleibt rückwärtskompatibel und erhält optional Herkunft/Usage; Sammlungseinträge werden beim Laden weiterhin anhand von Bytehash, Katalog und Compiler überprüft.

`server/app.ts` schützt feste gleiche Origin/Host und Betreiber-Sessions. `generation-service.ts` serialisiert den idempotenten Planpfad, persistiert worst-case Kostenreserve/Fehlmarker vor Kosten und fertige validierte Ergebnisse danach. `openrouter.ts` fragt ausschließlich offizielle OpenRouter-URLs an, prüft verfügbare Modelle und Preisgrenzen und verwendet `response_format=json_schema`. `schema.ts` und der existierende unabhängige harte Validator verhindern unbekannte Hardwarefähigkeiten. Kein KI-Modul hat Zugriff auf Transportinstanzen oder Journale.

Statische Veröffentlichung und Node-Server sind zwei explizite Laufzeitoptionen. Diese Phase verändert `.openai/hosting.json` nicht und baut keinen vorgetäuschten Backend-Endpunkt auf dem statischen Host. Für Node gelten ein persistentes Volume und ein Prozess; Cluster-/Workerbetrieb ist erst nach implementiertem gemeinsamen Transaktionsspeicher möglich. Details: [AI-ADAPTER.md](AI-ADAPTER.md).
