# Setlist — GP-50 Song Studio (Alpha)

Setlist ist eine experimentelle Webanwendung für Song-basierte GP-50-Presets. Sie bietet lokale Song- und Interpretensuche, bearbeitbare Sounds, Sammlung und Setlists, `.prst`-Export sowie einen optionalen Cloud- und KI-Server. Die erzeugten Sounds sind Annäherungen, keine bestätigten Originaleinstellungen. [Datenquellen und Attribution](docs/DATA-SOURCES.md).

> **Bluefy auf dem iPhone:** Am 8. Dezember 2026 berichtete der Nutzer eine erfolgreiche Verbindung zwischen GP-50 und iPhone in Bluefy. Beim Schließen von Bluefy bricht die Verbindung ab. **Bluefy muss während der gesamten Übertragung geöffnet und im Vordergrund bleiben.** Firmware-, iOS-, Bluefy- und App-Versionen wurden nicht erfasst; Schreiben, Wiederherstellung, Neustart und Klang wurden damit nicht nachgewiesen.

> **Hardwaregrenze:** Der echte BLE-Pfad ist implementiert; Schreiben, Rücklesen, Neustart, Restore und Klang sind nicht physisch abgenommen. Ein Simulator, automatisierter Test, ACK oder Download ist kein solcher Nachweis. Vor Versuchen Originale außerhalb des Browsers sichern und den [Hardwaretestplan](docs/HARDWARE-TEST.md) befolgen. Firmware `1.1.0` und das mitgelieferte Profil sind eine softwareseitige Schranke, keine Gerätefreigabe.

## Lokal starten

Node 24 und npm installieren (die Projektversion steht in [`.nvmrc`](.nvmrc)). Vom Repository-Root:

```sh
cd gp50-song-studio
npm ci
npm run build
npm start
```

<http://127.0.0.1:5180> öffnen. Der Node-Server bindet standardmäßig an `127.0.0.1`; `npm run dev` startet alternativ den Vite-Entwicklungsserver. Ohne Serverkonfiguration ist die KI standardmäßig offline. Build und Tests sind keine Aufforderung, Produktionszugänge zu verwenden.

## Umfang und Grenzen

- Presets lokal aus Songreferenzen oder manuell erstellen, bearbeiten, speichern und als `.prst` bereitstellen. Der anschließende Import und das Speichern in der Valeton Suite sowie die dauerhafte Speicherung am Gerät sind separat zu prüfen.
- Sammlung und Setlists im Browser verwalten und exportieren. Browserdaten können verloren gehen; Sammlungen und Slotbackups separat extern sichern.
- Der BLE-Workflow sieht Zielbestätigung, Sicherung, Journal, ACK-Prüfung und vollständiges Rücklesen vor. Unbekannte Firmware-/Katalogkombinationen werden gesperrt. Echte Paketgrenzen, Unterbrechungen und Recovery bleiben offen. [Details](docs/BLUEFY-PRODUCTION.md).
- Bluefy auf dem iPhone hat laut Nutzerbericht eine GP-50-Verbindung hergestellt; die vollständige Hardwareabnahme steht aus. Safari bietet den Dateiweg, aber keine zugesagte Bluetooth-Unterstützung; eine Safari-PWA ersetzt diese nicht. Für ein entferntes iPhone ist eine vertrauenswürdige HTTPS-Origin erforderlich.
- Optional kann eine serverseitig konfigurierte KI genutzt werden; ohne Secrets und ausdrückliche Konfiguration bleibt sie offline. Siehe [KI-Adapter](docs/AI-ADAPTER.md) und [Beispielkonfiguration](.env.example).
- Die optionale Neon-Cloud nutzt ein **gemeinsames Betreiberpasswort und eine gemeinsame Bibliothek**. Alle Personen mit diesem Passwort teilen den Zugriff; es gibt keine getrennten Benutzerkonten oder Multiuser-Isolation. [Cloud-Konzept](docs/CLOUD-PRESETS.md).
- Der Modellkatalog und Klang sind nicht am Gerät validiert. SnapTone-/User-IR-Inhalte und EXP bleiben eingeschränkt oder gesperrt. [Modellabdeckung](docs/GP50-MODEL-COVERAGE.md).

## Entwicklung und Nachweise

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

Für Browserprüfungen die Playwright-Browser installieren und anschließend die Tests starten:

```sh
npx playwright install chromium webkit
npm run test:browser
```
Der Build umfasst zusätzlich Lint, Typecheck, Benchmarks und Akzeptanzskripte; maßgeblich sind die [Paket-Skripte](package.json). Hinweise für Beiträge stehen in [CONTRIBUTING.md](https://github.com/SilasBr7/gp50-song-studio/blob/main/CONTRIBUTING.md).

Die aktuellen Screenshots zeigen die lokale Offline-App mit Numb: [Desktop](https://github.com/SilasBr7/gp50-song-studio/blob/main/docs/images/desktop.png) in Chromium bei 1440 × 1000 und [Mobil](https://github.com/SilasBr7/gp50-song-studio/blob/main/docs/images/mobile.png) in WebKit bei 390 × 844. Sie dokumentieren Browseransichten, keinen Hardwaretest. [Projektstatus und historische Ergebnisse](docs/STATUS.md) · [Hardwaretestplan](docs/HARDWARE-TEST.md) · [Architektur](docs/ARCHITECTURE.md).

Das Paket deklariert GPL-3.0-only; [Lizenztext](LICENSE) und [Drittanbieterhinweise](NOTICE.md). Siehe auch [Root-Lizenz](https://github.com/SilasBr7/gp50-song-studio/blob/main/LICENSE), [Root-Notice](https://github.com/SilasBr7/gp50-song-studio/blob/main/NOTICE.md), [Sicherheitsrichtlinie](https://github.com/SilasBr7/gp50-song-studio/blob/main/SECURITY.md) und [Public-Release-Hinweise](https://github.com/SilasBr7/gp50-song-studio/blob/main/docs/PUBLIC-RELEASE.md).
