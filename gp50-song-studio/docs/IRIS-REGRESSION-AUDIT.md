# Produktions- und Anforderungsprüfung vom 29.10.2026

**Abnahme nicht vollständig erfüllt.** Die produktive Website lieferte bei der Prüfung noch die alte Engine. Zusätzlich bleibt die offizielle Gerätepalette ohne unabhängig verifizierte FXID-/Parameterbindungen nicht exportierbar. Grüne Formatprüfungen sind kein Beleg für musikalische Qualität.

## Reproduzierter Fehler

Auf `https://gp50-song-studio.vercel.app/` im Browser nach Iris gesucht, Goo Goo Dolls ausgewählt und Lead aktiviert. Ohne gespeicherte Sounds und ohne KI-Aufruf erschien dieselbe Kette wie im Nutzerscreenshot: Gate → Black Tail → Tweed Lux → Double 2×12 → Digital Delay → Studio. Das direkt vom Server geladene Asset `index-BUanZnVl.js` enthielt keine V2-Engine. Das öffentlich ausgelieferte GPL-Quellarchiv bestätigte den alten Generator. Damit ist ein reiner iPhone-Cachefehler als alleinige Ursache ausgeschlossen.

Vercels dokumentierter Produktionsbranch ist `main`; der Entwicklungsauftrag gilt ausdrücklich `feat/song-preset-web-mvp`. Ein erfolgreicher Vercel-Commitcheck des Arbeitsbranches belegt nur dessen Deployment, nicht die Produktionsdomain. Kein Merge oder Wechsel des Arbeitsbranches vorgenommen. Der Produktionswechsel benötigt Zugriff auf das bestehende Vercel-Projekt, der in dieser Sitzung an der Anmeldung blockiert war.

## Iris vorher / korrigierte Engine 2.0.1

| Rolle | Öffentlich ausgelieferte alte Engine | Engine 2.0.1 | Herkunft |
|---|---|---|---|
| Clean | Twin, Double-Cab, Studio | Twin, Double-Cab, EQ, Hall | Clean-Riff im Datensatz |
| Rhythmus | Gate, Black Tail, Tweed, Double-Cab, Studio | Twin, Double-Cab, EQ, Hall | Derselbe Clean-Riff, kein verzerrter Rhythmus erfunden |
| Lead | Gate, Black Tail, Tweed, Double-Cab, Delay, Studio | Twin, Double-Cab, EQ, Hall, Mittenanpassung | Explizite Alternative; kein Lead im Datensatz belegt |

Fixture-Ersatzamp Gain 29, Cabinet Level 48, Hall Mix 12 / Decay 55. Kein belegtes Delay, deshalb aus. Originalziel laut Datensatz Matchless HC-30; Match CL ist dokumentiert, dessen technische Bindung aber unbekannt. Der verfügbare Twin ist ausdrücklich ein grober Ersatz. Akustikgitarre und besondere Stimmung B D D D D D lassen sich nicht allein durch dieses Preset reproduzieren. Datensatzquellen sind Angaben des Datensatzes und wurden für diesen Regressionstest nicht historisch verifiziert. Ein gleiches Modellgerüst für Clean/Rhythmus/alternative Melodie ist hier begründet.

Vollständige Parameter und Herkunft: `evidence/iris-regression-2026-10-29.json`.

## Zusätzliche Korrekturen

- Eine unbelegte Lead-Rolle verwandelt einen cleanen Datenbank-Riff nicht mehr in Crunch. Delay-Timing wird auch aus dem Effektfeld gelesen.
- Ältere gespeicherte Sounds werden sichtbar als Altbestand geladen. „Neu aus Songreferenz · $0“ erstellt einen neuen aktuellen Entwurf; gespeicherte Originale bleiben erhalten. Fehlende alte Engineberichte werden nicht durch einen neuen Bericht ersetzt.
- Unbekannte Songs beginnen ausdrücklich als unanalysierter Ausgangspunkt. Die Songauswahl selbst behauptet keinen KI-Aufruf.
- App zeigt Engine-Version und Build-Commit. `version.json` und `npm run verify:deployment -- URL COMMIT` ermöglichen eine Prüfung der tatsächlich ausgelieferten Version. Serverstatus meldet Engine und Recherchekonfiguration ohne Secrets.
- Navigationszugriffe versuchen künftig das Netz vor dem Offline-Cache; API und Versionsdatei bleiben aus dem Service-Worker-Cache ausgeschlossen. Bei einem Workerwechsel gibt es einen Hinweis zum Speichern und Neuladen statt automatischem Verlust eines Entwurfs.
- Clientdeadline auf 65 Sekunden angehoben, einzelne Providerdeadline auf 15 Sekunden begrenzt, damit zwei KI-Phasen nicht schon nach 25 Sekunden vom Client abgebrochen werden. Kostenlimits bleiben unverändert.
- Qualitätsprüfung erkennt zusätzlich zu Modell-/Aktivierungsfehlern überhöhten Clean-Gain, Abweichungen von belegtem Delay-Timing und Hall auf explizit trockenem Klangziel. Der begrenzte Korrekturdurchlauf berücksichtigt diese Fehler; Bericht zeigt die tatsächlich gewählten Modelle.

## Abgleich mit dem Entwicklungsauftrag

| Bereich | Ergebnis / verbleibende Grenze |
|---|---|
| Gemeinsames ToneIntent, Datenbankauswertung und Synthese | Implementiert; Iris inklusive Originalgear und tatsächlichem Part geprüft |
| Vollständiges informatives Inventar | 112 normale Modelle + 50 SnapTone-Einträge; technische Freigabe separat |
| Breite sicher exportierbare Modellpalette | Offen: nur 12 aktive Legacy-Fixture-Modelle, keine neuen IDs erfunden |
| Charakteristische Fuzz-/Wah-/Flanger-/Kompressorsounds | Erkannt und als technische Lücke gemeldet; vielfach nicht exportierbar |
| Zweiphasige KI mit Recherche, Quellenkontrolle und Cache | Implementiert und mit Mocks getestet; kostenpflichtiger Livebetrieb nicht nachgewiesen |
| Recherche vor jedem unbekannten Song | Nur bei explizit konfiguriertem positivem Recherchebudget. Standard aus; daher keine vollständige Erfüllung im Standardbetrieb |
| Qualität und Vielfalt | Regeln und Diagnose vorhanden; Benchmark meldet weiterhin 6 verdächtige Modellgruppen. Klangqualität nicht abgenommen |
| Korrektur / Budget / Auth / Speicherung | Bestehende Grenzen erhalten; zusätzliche Parameterprüfung und versionierte Entwürfe |
| Modellvergleich mit zwei Modellen | Offen: kein ausdrücklich konfiguriertes Testbudget |
| UI und Altbestand | Version, Grenzen, Quellen, Alternativen und explizite Neugenerierung; Altbestand erhalten |
| Export / Simulation / Roundtrip | Automatische Tests und Benchmark; Hardware/BLE/Hörtest bleiben offen |
| Produktionsdomain mit aktuellem Branch | Noch offen bis Vercel-Produktionsdeployment aus dem Arbeitsbranch; kein Merge erforderlich |

## Verifikation

237 Unit-/Integrationstests bestanden, darunter 9 neue Iris-/Auswahl-/Timing-/Versions-/Qualitätsregressionen. Typecheck, Lint und Produktionsbuild erfolgreich. Bestehende vollständige Songbibliothek weiterhin geprüft; 20-Song-/26-Part-Benchmark mit 26 Roundtrips, 0 bezahlten Aufrufen und 0 Hardware-/Hörtests. Logs: `evidence/iris-tests.log`, `evidence/iris-build.log`. Keine erfolgreiche Browserprüfung der korrigierten lokalen UI behauptet: der Cloud-Browser kann den lokalen Entwicklungsserver nicht erreichen; die alte öffentliche UI wurde hingegen direkt reproduziert.

Nach Veröffentlichung: Produktionsdomain und `version.json` gegen den veröffentlichten Commit prüfen, Seite neu laden, Iris wählen, unbelegten Lead als Alternative und fehlende DST/DLY-Blöcke prüfen. Bei gespeichertem Altbestand ausdrücklich neu aus Songreferenz erstellen. Ein Preview ohne Produktionsspeicher hat absichtlich keine Live-KI-Freigabe.

## V3 follow-up

See [PRESET-ENGINE-V3.md](PRESET-ENGINE-V3.md). Iris now selects the published Match CL algorithm and retains clean dynamics, no RAT and no invented delay. HC-30 vs Chieftain and the five-/six-string dataset conflict remain explicit. The six V2 model collapses are compared in the frozen V3 acceptance report. Old saved sounds are preserved and compared on explicit request. Production identity is checked against exact main SHA, environment, app assets and runtime.
