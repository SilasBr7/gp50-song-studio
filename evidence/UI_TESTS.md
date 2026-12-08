# Interaktive Prüfung der GP-50-Simulation

Datum: 28.10.2026. VLTN 0.8.1, Commit `9591679ea3c41ec56938ff5af937af6c3ba2bdef`.

Server: `npm run web -- --host 127.0.0.1`, Seite `http://127.0.0.1:5790/?mock=gp50`.

Der erste Versuch im Codex-In-App-Browser scheiterte am Anbinden der Browseransicht. Danach wurde die Seite in einem neuen Safari-Tab tatsächlich geöffnet und über Accessibility-Zustände sowie einen Screenshot geprüft. Safari diente ausschließlich zur Mock-/Dateifunktionsprüfung. Kein WebMIDI-, Web-Bluetooth- oder iPhone-Nachweis.

| Schritt | Sichtbar bestätigtes Ergebnis |
|---|---|
| Simulation laden | „GP-50: Simulated“, Slot 00 `VoxUltNAM`; Rig vollständig angezeigt |
| „Turn NS off“ | SnapTone aus, ein ungespeicherter Unterschied angezeigt |
| Speichern öffnen | „Overwrite VoxUltNAM in slot 00?“, Backup vorausgewählt; Hinweis auf anschließendes Rücklesen |
| Schreiben bestätigen | „Backed up slot 00“, 29-Frame-Schreibfortschritt; danach Rig mit „No unsaved changes“ und NS aus |
| Library erneut anzeigen | 100 Slots, 55 benutzt/45 leer; „Replaced presets“ mit einem Eintrag, ursprüngliche Kette einschließlich NS sichtbar |
| Song / Tone match ohne Song | „Tone match needs the guitar stem“ und Anweisung, zuerst einen Song zu splitten |
| Eigene Datei importieren | `work/audit-generated-gp50.prst` über den tatsächlichen Browser-Dateidialog gewählt; „Imported AuditSong“ |
| Importierten Inhalt anzeigen | Gerätekennung GP-50; AMP Tweed Lux an, Gain 63; Volume 50, Tempo 120; Export- und Write-Aktionen vorhanden |

Zusätzlich automatisiert: Dateierzeugung, Einlesen, Produktionsvalidator, Mock-Schreiben auf Slot 60 und Export mit identischen 552 Byte, 29/29 ACKs, einem Versuch und keinen Mock-Pacingverletzungen. Siehe `audit-extra-results.json`.

Keine behauptete Prüfung von echtem Flash, Strom-Aus/Ein, Echtzeit-Gitarrenaudio, PA, CUBE, Bluetooth oder Valeton Suite iOS. Keine komplette 100-Slot-Backup-/Restoreaktion manuell im Browser ausgeführt; entsprechende Softwarepfade sind über vorhandene Tests und Codeanalyse geprüft.

Der Screenshot zeigte auch die Browserumgebung des Nutzers. Er wird aus Datenschutzgründen nicht als Datei mitgeliefert; die Prüfschritte und relevanten Zustände sind hier ohne fremde Tabinhalte festgehalten.
