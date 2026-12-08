# Datenquellen und Lizenzprüfung — 29.10.2026

## GuitarToneAdapt / Pera-Labs

Tatsächlich abgerufen: [Repository](https://github.com/Pera-Labs/guitar-tone-dataset), [JSON](https://github.com/Pera-Labs/guitar-tone-dataset/blob/2add50ed43d51f4443c929a52f9d279096ae252a/guitar-tones.json), [Lizenz](https://github.com/Pera-Labs/guitar-tone-dataset/blob/2add50ed43d51f4443c929a52f9d279096ae252a/LICENSE). Fixierter Commit: `2add50ed43d51f4443c929a52f9d279096ae252a`. Kein Laufzeit-API-Endpunkt wird vorausgesetzt. Der vollständige Snapshot liegt in `src/data/guitar-tones.json`; die Original-Lizenz in `vendor/guitartoneadapt/LICENSE`.

**Attribution:** GuitarToneAdapt (https://guitartoneadapt.com), Copyright 2026, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Änderungen: nach Song/Interpret gruppiert, Bass aus dem Gitarrenindex ausgeschlossen, Referenzen in eigene begrenzte GP-50-Rezepte übersetzt. Keine Verbindung oder Empfehlung durch den Datenanbieter. Diese Datenlizenz bleibt eigenständig neben GPL-Code bestehen.

1252 Records im Original, darunter 12 Bass-Records. 1240 Gitarrenreferenzen, zusammen mit den zwei priorisierten kuratierten Songs **1163 eindeutige Song-/Interpret-Paare** im UI. Die Werbung „1200+ songs“ wird nicht als Zahl eindeutiger Songs übernommen. Der rohe Snapshot bleibt für Nachvollziehbarkeit unverändert, inklusive Bass-Metadaten.

Tatsächliche Felder: `song`, `artist`, `genre`, `era`, `tone_type`, `part`, `amp_settings`, `original_gear`, `effects`, `pickup`, `confidence`, `sources`, `url`. Ampwerte sind 0–10, keine GP-50-Adressen. `amp_settings.reverb` fehlt in 19 Records. `confidence` ist entweder eine Zahl 0–1 oder `medium`/`high`; optionale Gear-/Genre-/Era-/Pickuptexte können leer sein. `sources` enthält teilweise gewöhnlichen Text wie „source from web.run“ statt URLs. Diese Angaben werden als unbestätigter Text dargestellt, niemals abgerufen. Nur HTTP(S)-Links ohne Zugangsdaten werden verlinkt, mit `noreferrer`. Keine automatischen Aufrufe fremder Quellen.

Der Parser prüft Struktur und endliche Zahlen und bricht bei Schemaabweichungen ab. Die vorhandenen Quellen wurden **nicht inhaltlich für 1240 Tones verifiziert**. Ein hoher Datensatz-Confidencewert ist keine eigene Verifikation; teils passen die angegebenen Quellen nur allgemein zum Thema. Die Oberfläche zeigt Herkunft und diese Unsicherheit. Der Datensatz enthält **keine Audioaufnahmen, IR-Dateien oder nativen GP-50-Presets**.

### Deterministische Annäherung

Die zwei bestehenden Songs behalten ihre Originalrezepte. Für andere Referenzen: Clean verwendet Black Twin, verzerrte Varianten Tweed Lux + Black Tail; Double Cab bleibt aktiv. Referenz-Gain und -EQ werden begrenzt in die erlaubten Parameter übersetzt, vorhandene Chorus-Angaben nur im Clean-Part verwendet. Lead erhält einen eigenen Delay-Ausgangspunkt; nicht referenzierte Clean-/Lead-Parts sind eigene Varianten, keine Behauptung über das Arrangement. Nicht verfügbare Ampmodelle, Fuzz, Phaser, Wah, Pitch, SnapTone und User-IR werden nicht erfunden. Alle 3489 Song-/Variantenrezepte bestehen Validator und Compiler-Roundtrip. Es gibt keine Aussage über eine klangliche Gleichwertigkeit der Regler oder echten Hardwarebetrieb.

## MusicBrainz: geprüft, für das MVP nicht aufgerufen

[API](https://musicbrainz.org/doc/MusicBrainz_API), [Rate-Limit](https://musicbrainz.org/doc/Web_Service), [Datenlizenz](https://musicbrainz.org/doc/About/Data_License). Öffentliche Recording-Suche `/ws/2/recording?query=...&fmt=json` liefert Metadaten, keine Gitarrentones. Relevante Antwortfelder sind `recordings[].id`, `title`, `artist-credit[].artist.{id,name}`, `first-release-date` und `disambiguation`. Core-Daten sind CC0; ergänzende Tags/Ratings unterliegen separaten NC-SA-Bedingungen. Ein künftiger Adapter darf nur erlaubte Core-Felder übernehmen und braucht aussagekräftigen User-Agent, globale Begrenzung auf höchstens 1 Anfrage/s und Cache. Es gibt heute **keine MusicBrainz-Abhängigkeit oder behauptete Live-Song-API**; freie Titel-/Interpret-Eingabe deckt unbekannte Songs ab. Das vermeidet unnötige Netz- und Lizenzabhängigkeiten.

## OpenRouter

Offizielle [Modellliste](https://openrouter.ai/api/v1/models), [Structured Outputs](https://openrouter.ai/docs/guides/features/structured-outputs), [Provider-Routing](https://openrouter.ai/docs/guides/routing/provider-selection). Dokumentierter Modell-/Preissnapshot in `OPENROUTER-MODEL.json`.

Ausgewählter günstiger MVP-Start: **`google/gemini-2.5-flash-lite`**; am Prüftag vorhanden, mit `response_format`, `structured_outputs`, `max_tokens`. Textpreis laut offizieller Liste: $0.10 / 1M Input-Token, $0.40 / 1M Output-Token. Beispiel 6000 Input + 1500 Output: **$0.0012 je Part**, drei Parts $0.0036; dies ist eine Rechenannahme, keine gemessene Klangqualität oder garantierte Rechnung. Schema, Katalog, Tokenizer und Provider ändern die reale Nutzung. Reservierung verwendet vorsichtig die gesamte UTF-8-Anfragegröße plus Puffer als Input-Obergrenze und maximal 3500 Output-Token mit 10% Reserve. Die UI unterscheidet gemeldete Providerkosten und das konservativ reservierte Budget.

Das Modell ist serverseitig konfigurierbar. Vor Kosten wird seine Verfügbarkeit, Structured-Output-Unterstützung und Textpreis gegen die Betreibergrenzen erneut geprüft (maximal 1 Stunde Metadaten-Cache). Provider muss die Parameter unterstützen, kein automatischer Fallback, keine Web-/Tool-Plugins, Redirects gesperrt, Datensammlung im Routing abgelehnt. Änderungen oberhalb der Preisgrenzen sperren den Aufruf. Weder dieser Entwicklungslauf noch Tests führten einen echten Chat-Completions-Aufruf aus. Hörqualität und tatsächliche Provider-Schema-Akzeptanz bleiben vor Produktivbetrieb zu prüfen.
