# Nachweise und Wiederholung

Diese Dateien dokumentieren den tatsächlichen Lauf am 28.10.2026, nicht nur erwartete Ergebnisse. Fixierter Quellstand und SHA-256 der aufgeführten Nachweisdateien: `MANIFEST.json`. Die interaktive Browserprüfung steht in `UI_TESTS.md`.

## Testergebnisse

- `typecheck.log`: ursprünglicher Typecheck, Exit 0.
- `unit-tests.log`: 599 bestanden, drei Pipelinevergleiche ohne Valeton-Testsignal übersprungen.
- `toolkit-tests.log`: ursprünglicher npm-Aufruf fehlgeschlagen, Verzeichnisargumente werden als Module gesucht.
- `toolkit-explicit-tests.log`: dieselben Protokoll-Testdateien explizit ausgewählt, 159 bestanden.
- `build.log`: erfolgreicher Electron-/Renderer-Build, keine Paketinstallation oder native App-Abnahme.
- `audit-extra-tests.log`: acht zusätzliche Tests bestanden. Einige erwarten bewusst die gegenwärtige Akzeptanz unzulässiger Werte und sind damit Nachweise von Lücken, keine Sicherheitsfreigabe.
- `audit-extra-results.json`: konkrete akzeptierte/abgelehnte Dateien, Mock-Rundlauf und Offline-Tone-Match-Ergebnis.
- `npm-install.log`: Lockfile-Installation mit `--ignore-scripts`; native Installationsskripte nicht ausgeführt.
- `npm-audit.json`: fünf betroffene Pakete, zwei high und drei moderate. Audit-Ergebnis vom Prüfzeitpunkt, keine Exploitbestätigung.
- `dependency-paths.log`: tatsächliche Abhängigkeitspfade der betroffenen Versionen.
- `dependency-licenses.json`: deklarierte Lizenzen der 566 tatsächlich installierten Pakete; Metadateninventar, keine vollständige Rechtefreigabe eingebetteter Dateien.
- `web-server.log`: lokaler Vite-Start.

## Wiederholung

Der Klon liegt in `work/VLTN-Tone-Studio`, die originale zusätzliche Testsuite in `work/audit-extra.test.ts` und ihre Konfiguration in `work/audit-vitest.config.mjs`. Hier sind identische Kopien zur Einsicht abgelegt. Sie referenzieren den Klon relativ zu **work/** und sind nicht unmittelbar aus diesem Nachweisordner auszuführen. Bei separater Wiederherstellung diese beiden Dateien wieder nach `work/` neben den Klon legen.

Aus `work/VLTN-Tone-Studio/app`:

```sh
npm ci --ignore-scripts
npm run typecheck
npm test
npm run test:toolkit
node --test src/renderer/src/gp5/tests/*.test.mjs src/renderer/src/gp200/tests/*.test.mjs src/renderer/src/gp150/tests/*.test.mjs
npm run build
node node_modules/vitest/vitest.mjs run --config ../../audit-vitest.config.mjs
npm audit --json
```

Beim ursprünglichen Toolkit-Aufruf ist der dokumentierte Fehler auf der geprüften Node-Version zu erwarten; anschließend den expliziten Aufruf ausführen. Node 26.4.0 / npm 11.17.0 wurden für die protokollierten Testläufe verwendet. Fehlende Testsignale und Hardware bleiben auch bei einem wiederholten grünen Lauf fehlende Nachweise.

TypeScript kann eingecheckte `tsbuildinfo`-Dateien aktualisieren. Vor und nach der Wiederholung Git-Status prüfen; keine fremden Änderungen zurücksetzen. Das Audit stellte ausschließlich seine eigenen generierten Änderungen wieder her.

Keine kommerziellen Audios, proprietären Testsignale, Firmware oder fremden BLE-Editorassets werden in diesem Nachweisordner verteilt.
