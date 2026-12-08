# Beitragen

Danke für Beiträge zu dieser Alpha. Bitte Änderungen auf einen klaren Zweck beschränken, vorhandene Arbeit anderer respektieren und Annahmen sowie Grenzen im Beitrag nennen. Echte BLE- und Hardware-Schreibvorgänge sind experimentell; automatisierte Tests ersetzen keine Geräteabnahme.

## Einrichtung und Prüfungen

Node 24 und npm installieren. Vom Repository-Root:

```sh
cd gp50-song-studio
npm ci
npm run build
npm start
```

Die App ist standardmäßig unter <http://127.0.0.1:5180> erreichbar. Für die Entwicklung steht `npm run dev` bereit. Vor einem Beitrag je nach Änderung die relevanten Prüfungen ausführen:

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

Für UI- oder Browseränderungen zusätzlich die Playwright-Browser installieren und die Browserprüfungen ausführen:

```sh
npx playwright install chromium webkit
npm run test:browser
```

Der Build führt auch Lint, Typecheck und weitere Projektprüfungen aus. Fehlende Voraussetzungen und nicht ausgeführte Prüfungen im Beitrag angeben; keine Ergebnisse erfinden.

## Zugangsdaten und Daten

Keine Secrets, Session-Cookies, privaten Daten, Gerätekennungen oder Produktions-Exporte in Code, Logs, Screenshots oder Beiträge aufnehmen. `.env.example` beschreibt die Variablennamen ohne Zugangsdaten. Lokale Tests mit isolierten Daten und Mocks durchführen; keine Produktionsdatenbank, Produktionszugänge, bezahlten Provideraufrufe oder Deployment-Aktionen für Beiträge verwenden. Sicherheitsprobleme über die [Sicherheitsrichtlinie](SECURITY.md) melden; keine ausnutzbaren Details öffentlich posten.

## Hardware und Protokoll

Protokolländerungen benötigen nachvollziehbare Quellen, Gerätekombination, Firmware und reproduzierbare Prüfschritte. Automatisierte Fixtures, Simulator und tatsächliche Hardwareergebnisse klar trennen; keine proprietären Firmware-Dateien, unberechtigt erfassten Inhalte oder personenbezogenen Kennungen beitragen. Nichts als getestet oder freigegeben bezeichnen, was nicht tatsächlich geprüft wurde.

Vor einem autorisierten Hardwareversuch den [Hardwaretestplan](gp50-song-studio/docs/HARDWARE-TEST.md) verwenden: externe Originalbackups, bewusst ausgewählte Slots und unabhängiges Restore vorbereiten. Ergebnisse einschließlich Fehlschlägen, Abbrüchen und offenen Punkten mit Versionen und geeigneten, bereinigten Artefaktnachweisen dokumentieren. Unbekannte Firmware oder ein nicht nachgewiesenes Profil nicht durch eine spontane Codeänderung freischalten. Keine Stromunterbrechung während eines Flash-Schreibvorgangs erzwingen.
