# Öffentliche Alpha vorbereiten

Diese Checkliste trennt die Veröffentlichung des Quellcodes von einer Freigabe für echte Hardware oder einen öffentlichen Mehrbenutzerbetrieb. Das genehmigte Ziel `SilasBr7/gp50-song-studio` wird zunächst privat angelegt; frische CI und der anschließende Wechsel zur öffentlichen Alpha stehen noch aus. Es wird kein Release-Tag oder Deployment durch diese Vorbereitung ausgelöst.

## Umfang

Setlist / GP-50 Song Studio wird als experimentelle Alpha beschrieben. Lokale Sammlung, Songreferenzen, Konfigurator und Dateiexport benötigen keine Produktionszugänge. Am 8. Dezember 2026 meldete der Nutzer eine erfolgreiche GP-50-Verbindung mit iPhone/Bluefy; beim Schließen von Bluefy bricht sie ab. Bluefy muss während der gesamten Übertragung geöffnet und im Vordergrund bleiben. Versionen wurden nicht erfasst. BLE-Schreiben, Flash, Neustart, Restore und Klang sind weiterhin **nicht abgenommen**. Der [Hardwaretestplan](../gp50-song-studio/docs/HARDWARE-TEST.md) enthält die ausstehende Matrix.

Die optionale Cloud ist eine gemeinsame Betreiberbibliothek hinter einem gemeinsamen Passwort. Ein öffentlicher Quellcodezugang verlangt keine Freigabe dieses Passworts. Für getrennte öffentliche Benutzerkonten wäre eine eigene Authentifizierungs- und Datenisolierungslösung erforderlich.

## Technische Nachweise

Prüfstand: 7. Dezember 2026, Arbeitsstand auf Basis von `5165f27d103cd292062a7e06fd602299031b3ca1`. Die Änderungen sind noch nicht veröffentlicht. Historische Nachweise sind keine Ergebnisse dieses Vorbereitungspasses.

| Prüfung | Stand |
| --- | --- |
| Frische Installation unter Node 24.12.0 | BESTANDEN; zusätzlich Offline-Installation aus dem entpackten Quellarchiv |
| Typecheck, Lint, Tests, Produktionsbuild | BESTANDEN; 454 Tests, keine Fehler |
| Aktuelles npm-Sicherheitsaudit | BESTANDEN; vier Toolchain-Befunde behoben, installierter Baum einschließlich Entwicklungsabhängigkeiten: 0 bekannte Schwachstellen. [Dependency-Review](../gp50-song-studio/docs/DEPENDENCY-REVIEW.md) |
| Chromium- und mobile WebKit-Abläufe | BESTANDEN; Song/Export, Cloud, BLE-Emulator, Sammlung bei 375/390/430 px sowie Tablet/Desktop, Batch mit 2/5/10 Presets und kontrolliertem Abbruch beim dritten Preset. Ausschließlich lokale Testdienste, keine Hardware |
| Quellcodearchiv: Inhalte, Metadaten, Wiederaufbau | BESTANDEN; 158 Quelldateien + Manifest, identische Dateibytes, neutrale USTAR-Header, Installation und vollständiger Build ohne `.git`; beliebige unversionierte Dateien und Links ausgeschlossen |
| Secret-Prüfung von Dateien und erreichbarer Git-Historie | BESTANDEN; Gitleaks 8.28.0/8.30.1 mit eng begrenzten Modellschlüssel-Ausnahmen: 0 Meldungen, Positivkontrollen erkannt. [Sicherheitsbericht](../gp50-song-studio/docs/PUBLIC-SECURITY-REVIEW.md) |
| Reale GP-50-/iPhone-/Bluefy-Abnahme | OFFEN; Nutzerbericht einer erfolgreichen Verbindung vom 8. Dezember, kein unabhängig dokumentierter Matrixlauf oder Nachweis für Schreiben, Restore, Neustart und Klang |

Die aktuelle [Desktopansicht](images/desktop.png) und [Mobilansicht](images/mobile.png) stammen aus lokalen Browsern mit öffentlichen Songmetadaten und ohne Produktionszugänge. Maschinenlesbarer Prüfnachweis: [PUBLIC-VALIDATION.json](PUBLIC-VALIDATION.json). Der [mechanische QA-Bericht](PUBLIC-QA.md) und der [Remote-Review](REMOTE-REVIEW.md) halten Umfang und Grenzen fest. Im privaten ursprünglichen Repository wurden 11 Pull Requests mit den zurückgegebenen Diskussionen geprüft sowie 60 Workflow-Läufe und 48 Artefakte inventarisiert. Ältere Logs und Artefakte bleiben dort privat und benötigen für das neue Repository keine öffentliche Freigabe.

## Freigabe am GitHub-Repository

Vor dem Wechsel zu öffentlich müssen Betreiber die folgenden Punkte abschließen. Zugangsdaten, private Cookies und Rohdaten gehören nicht in die Nachweise.

- [ ] Den finalen unabhängigen Kandidaten mit genau einem bereinigten Initialcommit, Noreply-Autor und -Committer sowie seinen Dateien und Archiven prüfen. Die alte Historie, PRs, Logs und 48 Artefakte bleiben im privaten Original; ihre öffentliche Freigabe ist nicht erforderlich.
- [ ] Das genehmigte neue Repository zunächst privat anlegen und ausschließlich den geprüften Kandidaten übertragen.
- [ ] Etwaig gefundene echte Zugangsdaten widerrufen/rotieren; bloßes Löschen aus dem aktuellen Dateistand genügt nicht.
- [ ] Privates Melden von Sicherheitslücken aktivieren und den Weg aus [SECURITY.md](../SECURITY.md) prüfen.
- [ ] Branchschutz/Rulesets und erforderliche CI-Prüfungen prüfen; automatische Änderungen beim Sichtbarkeitswechsel berücksichtigen.
- [ ] Eine neue CI-Ausführung für den tatsächlich zur Veröffentlichung bestimmten Commit abwarten. Die alte erfolgreiche Main-Ausführung ersetzt diesen Nachweis nicht.
- [x] Lizenzübersicht, Drittanbietertexte und Datenattribution anhand von [NOTICE.md](../NOTICE.md) prüfen; festgeschriebene Originalquellen wurden abgeglichen.
- [ ] Ersten Release ausdrücklich als Alpha kennzeichnen und die offene Hardwarematrix in die Release-Notizen aufnehmen.
- [ ] Nach erfolgreicher frischer CI und den übrigen Prüfungen das neue Repository wie vom Nutzer genehmigt auf öffentlich stellen; das ursprüngliche Repository bleibt privat.

Die Veröffentlichung und die frische CI am neuen Ziel sind noch nicht bestätigt. Die historische Repository-Historie bleibt unverändert. Für die spätere Veröffentlichung gelten die [Folgen eines Sichtbarkeitswechsels bei GitHub](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility).

## Betrieb eines eigenen Forks

Eigene Deployment- und Datenbankzugänge verwenden. KI bleibt zunächst deaktiviert, Vorschauen bleiben von Produktionsdaten getrennt, und jede Installation verwendet ihren eigenen Namespace. Der optionale Produktionscheck muss ausdrücklich mit einer eigenen URL aktiviert werden. Einrichtung: [VERCEL.md](../gp50-song-studio/docs/VERCEL.md), [`.env.example`](../gp50-song-studio/.env.example).

Beitragsregeln, Prüfkommandos und der Umgang mit Hardwareänderungen stehen in [CONTRIBUTING.md](../CONTRIBUTING.md). Der [Changelog](../CHANGELOG.md) beschreibt den noch unveröffentlichten Alpha-Stand.
