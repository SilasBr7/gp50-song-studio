# GP-50 Song Studio — Alpha

Dieses Repository enthält **Setlist**, eine experimentelle Webanwendung zum Erstellen und Verwalten von Song-Presets für das Valeton GP-50, sowie ein älteres Audit von VLTN Tone Studio. Die App liegt in [gp50-song-studio](gp50-song-studio/README.md).

Am 8. Dezember 2026 berichtete der Nutzer eine erfolgreiche Verbindung zwischen GP-50 und iPhone in Bluefy. Beim Schließen von Bluefy bricht die Verbindung ab. **Bluefy muss während der gesamten Übertragung geöffnet und im Vordergrund bleiben.** Firmware-, iOS-, Bluefy- und App-Versionen wurden nicht erfasst; Schreiben, Wiederherstellung, Neustart und Klang wurden damit nicht nachgewiesen.

**Hardware-Schreiben bleibt experimentell und ist nicht physisch abgenommen.** Ein erfolgreicher Softwaretest, ein ACK oder ein Dateidownload belegt weder dauerhaft gespeicherte Presets noch Klang oder Wiederherstellbarkeit. Vor jedem Hardwareversuch externe Backups anlegen und den [offenen Hardwaretestplan](gp50-song-studio/docs/HARDWARE-TEST.md) beachten.

Die optionale Cloud verwendet ein gemeinsames Betreiberpasswort für eine gemeinsame Bibliothek. Sie bietet keine getrennten Benutzerkonten oder Multiuser-Isolation.

## Vorschau

![Setlist auf dem Desktop](docs/images/desktop.png)

[Mobile Ansicht](docs/images/mobile.png) · Lokale Offline-App mit Numb: Chromium bei 1440 × 1000 und WebKit bei 390 × 844. Die Bilder dokumentieren Browseransichten, keinen Hardwaretest.

## Lokal starten

Node 24 (siehe [`.nvmrc`](gp50-song-studio/.nvmrc)) und npm vorausgesetzt:

```sh
cd gp50-song-studio
npm ci
npm run build
npm start
```

Danach <http://127.0.0.1:5180> öffnen. Der Standardbetrieb benötigt keine KI-Zugangsdaten. Weitere Funktionen, Voraussetzungen und Grenzen stehen im [App-README](gp50-song-studio/README.md).

## Dokumentation

- [Beitragen](CONTRIBUTING.md) · [Änderungen](CHANGELOG.md) · [Projektstatus und historische Berichte](gp50-song-studio/docs/STATUS.md)
- [Lizenz](LICENSE) · [Drittanbieterhinweise](NOTICE.md) · [Sicherheit melden](SECURITY.md) · [Hinweise zur öffentlichen Bereitstellung](docs/PUBLIC-RELEASE.md)
- [Historisches Audit](AUDIT.md) · [Architekturvorschlag](ARCHITECTURE.md) · [Audit-Nachweise vom 28.10.2026](evidence/README.md)

Die App enthält außerdem den [Lizenztext](gp50-song-studio/LICENSE) und eigene [Drittanbieterhinweise](gp50-song-studio/NOTICE.md).
