# Aktueller Dokumentationsrahmen — Alpha

Am 8. Dezember 2026 berichtete der Nutzer eine erfolgreiche Verbindung zwischen GP-50 und iPhone in Bluefy. Beim Schließen von Bluefy bricht die Verbindung ab. **Bluefy muss während der gesamten Übertragung geöffnet und im Vordergrund bleiben.** Firmware-, iOS-, Bluefy- und App-Versionen wurden nicht erfasst; Schreiben, Wiederherstellung, Neustart und Klang wurden damit nicht nachgewiesen. Der Bericht ist kein unabhängig dokumentierter Testlauf.

Die Anwendung und ihr BLE-Schreibpfad sind experimentell. Physische GP-50-/iPhone-/Bluefy-Abnahme einschließlich Backup, Write, Readback, Neustart, Restore und Unterbrechungen ist **OFFEN**. Firmware `1.1.0` ist eine softwareseitige Schranke, keine Hardwarefreigabe. Die optionale Cloud verwendet ein gemeinsames Betreiberpasswort und eine gemeinsame Bibliothek; sie ist kein Multiuser-System. Aktueller Einstieg: [README](../README.md); Prüfplan: [HARDWARE-TEST.md](HARDWARE-TEST.md).

**Alle folgenden datierten Abschnitte sind historische Momentaufnahmen.** Ihre Testzahlen, Infrastruktur-, Deployment- und Betriebsangaben belegen weder den heutigen Zustand noch neue Testläufe. Die historischen Angaben bleiben zur Nachvollziehbarkeit erhalten.

---

# Capability Engine V4 — 2026-10-30

Engine `tone-engine-4.0.0`, catalog `gp50-published-map-4`: 112 native published identities, 110 enabled / 2 quarantined; 100 disabled file-slot addresses. Rule-based signal planning, touch order editor, footswitch masks, compact single-call AI capability context and V3 byte/catalog compatibility implemented. Existing Neon/Auth/IndexedDB/BLE safeguards retained. Full evidence and limits: [CAPABILITY-ENGINE-V4.md](CAPABILITY-ENGINE-V4.md). Physical GP-50/Bluefy/flash/reboot/audio acceptance remained **OPEN** at this historical checkpoint. Production research settings/budgets/secrets unchanged.

Local checks: 401 unit/integration tests, typecheck, lint and build passed before PR; 720 legal order groups plus full native boundaries and 72-case legacy acceptance. Browser/CIs and merge/deployment are recorded on the PR and Actions, not asserted by this source status.

---

# Bluefy-Bluetooth-Umstellung — 30.10.2026

Produktoberfläche ohne Simulator, getrennt beim Start. Echte GATT-Verbindung mit Firmware-/Slotnamenabfrage, konservativem Test-Opt-in und expliziter Zielbestätigung. Frische Originalhashprüfung, Sicherung/Journal, 29 ACKs, vollständiges Rücklesen und Recovery erhalten/verschärft. KI/V3/Neon/Auth/Budgets unverändert. [Umsetzung und Nachweise](BLUEFY-PRODUCTION.md).

**Physische GP-50-/Bluefy-Abnahme damals offen.** Zum Zeitpunkt dieses historischen Berichts war kein Hardwaregerät erreichbar; Emulator- und Browserergebnisse sind keine Flash-/Neustart-/Klangfreigabe. Unbekannte Firmware und ungeprüfte Standardwrites bleiben gesperrt.

Die folgenden Abschnitte dokumentieren historische Projektphasen.

---

# KI auf Vercel — 29.10.2026

Livebetrieb unter https://gp50-song-studio.vercel.app eingerichtet: eigene Neon-Free-Datenbank in Frankfurt, nur Production verbunden, dauerhaftes Kostenjournal, verteilte Sperren und Rate-Limits. Die vorübergehend angelegte Upstash-Ressource wurde nach ausdrücklicher Nutzerfreigabe gelöscht. Datenbankkosten im gewählten Neon-Free-Tarif: $0; bei ausgeschöpften Freikontingenten wird gesperrt. Der vorhandene Vercel-Kontotarif bleibt separat. Kein bezahltes Datenbankupgrade eingerichtet.

Neuer OpenRouter-Key ausschließlich im Hosting, Betreiberpasswort und Session-Secret gesetzt. Modell `google/gemini-2.5-flash-lite`; $1 KI-Gesamtbudget, maximal $0.02 Reservierung pro Part, 100 Aufrufe insgesamt. Kein automatischer Budgetreset. Geschützte kostenfreie Provider-Zugangsprüfung erfolgreich.

184 automatisierte Tests mit Node 24, Typecheck, Lint und Build bestanden. Echte Neon-Prüfung einschließlich getrennter Worker, abgelaufener Sperren, Cache und atomarer Raten erfolgreich. Live-Test „Two Faced“ / Linkin Park / Rhythmus: 3559 Input- und 930 Output-Tokens, gemeldete Kosten $0.0007279, 552-Byte-Export und Compiler-Roundtrip erfolgreich. Zweiter Aufruf desselben Parts aus dem Cache ohne weitere Modellgenerierung. Nachweis: [evidence/neon-live-ai.json](../evidence/neon-live-ai.json).

Ein erster Live-Test mit komplexem Schema wurde abgelehnt; nach Vereinfachung der Provider-Grammatik war der Test erfolgreich. Die harten Modell-/Parameterprüfungen sind unverändert. Die Reservierung des fehlgeschlagenen Versuchs wurde vorsorglich nicht erstattet. Beide Testversuche reservieren zusammen $0.00759671, innerhalb der freigegebenen $0.02. Der fehlgeschlagene Testpart „The Emptiness Machine“ / Rhythmus bleibt ohne manuelle Betreiberprüfung für erneute bezahlte Anfragen gesperrt; es gibt keine blinde automatische Wiederholung.

Keine Hardware-/BLE-/Klangfreigabe. Simulator und .prst-Fallback bleiben erhalten. [Betrieb und Grenzen](VERCEL.md).

Der folgende Bericht beschreibt den vorherigen Vercel-Aufbau und historische Phasen.

---

# Vercel-Erweiterung — 29.10.2026

Eigenes Vercel-Projekt mit GitHub-Anbindung und gemeinsamer Serverless-API eingerichtet. Node 24 festgelegt; 171 Tests einschließlich Cloud-Fencing-/Raten-/Preview-Isolationstests bestanden, auch unter Node 24.12.0. Loginpasswort und Session-Secret liegen als Produktions-Secrets im Hosting, keine OpenRouter-Zugangsdaten übernommen. Die frühere Sites-Veröffentlichung bleibt unverändert.

Vercel: https://gp50-song-studio.vercel.app . Ohne vollständig konfigurierte gemeinsame Datenbank und neuen OpenRouter-Key bleibt die KI offline. Die kostenpflichtige Speicherressource benötigt die gesonderte Nutzerentscheidung. Keine echte Modellanfrage, keine Hardwarefreigabe. Konkreter Betrieb und Grenzen: [VERCEL.md](VERCEL.md).

Der folgende Phase-2-Bericht beschreibt den Stand vor der Vercel-Bereitstellung.

---

# Phase 2 — 29.10.2026

Umgesetzt auf dem bestehenden PR-#1-Head `feat/song-preset-web-mvp`: 1163 Songs mit fuzzy Titel-/Interpretsuche, CC-BY-4.0-Tonebibliothek, neue Songs und getrennte Parts, editierbare gespeicherte Rezepte mit Herkunft/Usage/Kosten, geschützter serverseitiger OpenRouter-Adapter mit dauerhaftem Cache und reserviertem Budget. Standard offline; Browser-/Server-Demo vorhanden. 160 Tests, Typecheck, Lint und Build bestanden; alle 3489 Indexvarianten kompilieren. Browserprüfung Desktop 1440×1000 und mobil 390×844, neuer Song/Demo/Speichern/Wiederladen/Simulator mit 29 ACKs und echter .prst-Dateidownload geprüft.

**Keine Veröffentlichung und kein Live-Modellaufruf in dieser Phase.** Bestehende Sites-Veröffentlichung bleibt unverändert. Der statische Host unterstützt den neuen Node-Server nicht automatisch. [Betriebsanleitung und fehlende Secrets](AI-ADAPTER.md), [Daten-/Modellquellen](DATA-SOURCES.md), [konkrete Nachweise und Grenzen](PHASE2-VALIDATION.md).

Echte GP-50-/BLE-/Suite-/Klangabnahme weiterhin offen. Das neue Datenmaterial ist eine referenzierte Annäherung, kein validierter Hardware-Vollkatalog. Der folgende historische MVP-Status bleibt als Ausgangspunkt erhalten.

---

# Erledigt und offen — ehrliche Liefergrenze

Stand 28.10.2026. Dieses MVP wurde implementiert und ausgeführt, nicht nur gestaltet. Die ursprünglichen 599 Unit- und 159 Protokolltests bleiben Befunde des Audits; die neue eigene Testsuite wird separat in VALIDATION.md ausgewiesen.

| Bestandteil | Stand / Beweisgrenze |
|---|---|
| Mobile deutsche React-Oberfläche, Desktoplayout | implementiert; 390/768/1440 px Browserprüfung |
| Song-/Künstlersuche | lokale zwei Starterdatensätze, keine globale Musikdatenbank |
| Numb und Mayonaise, je Clean/Rhythmus/Lead | sechs separate neu formulierte technische Annäherungen; nicht gehört, keine Studio-/Equipmentbehauptung |
| Manueller Konfigurator ohne API | implementiert; nur erlaubte Modelle und Parameter |
| Strikte Eingabe-/Katalog-/Dateiprüfung | implementiert und negativ getestet, einschließlich NaN/Infinity/FXID/FS/EXP/TLV |
| Deterministischer Compiler + 552-Byte-Export | implementiert, CRC- und semantischer/kanonischer Roundtrip getestet |
| Kein proprietärer Komplettkatalog/SnapTone | im Lieferumfang ausgeschlossen; handgeschriebener kleiner MIT-Fixture-basierter Profilumfang |
| Lokaler berechtigter Katalogimport | implementiert; eigenes Profil wird lokal gespeichert/mit Sammlung exportiert; reales Schreiben damit gesperrt |
| Simulator am BLE-Paketpfad | implementiert, GATT-ähnlicher asynchroner Link, echte Codecbytes, 29 ACKs, Name+Body-Readback |
| Simulatorflash + Neustart | IndexedDB, neuer Emulator lädt gespeicherte Bytes; **kein echter Flash-/Audio-Beweis** |
| Pflichtbackup, Journal, Recovery, Restore | implementiert und Fehlerfälle getestet; Journal-/Originaldatei-Export und Import nach Datenverlust |
| Timeout, spätes/falsches/verlorenes ACK, Disconnect, Readback-Schaden | implementierte Fehlerinjektionen, fail-closed; höchstens ein konditionierter Gesamt-Retry |
| Echte Web-Bluetooth-GATT-Schicht | implementiert und gegen GATT-Mocks getestet; **Hardwaretest ausstehend** |
| iPhone in Bluefy | damaliger Stand: dokumentierter Kandidat; zu diesem Zeitpunkt kein eigenes iPhone-/GP-50-Funkergebnis |
| Safari direkt zu BLE | nicht unterstützt; keine PWA-Umgehungsbehauptung |
| Native iOS-Brücke | Architektur geprüft, nicht implementiert/kompiliert/signiert; keine fertige native App |
| Suite-Dateifallback und Teilen | valide Datei und ehrliche UI implementiert; tatsächlicher GP-50-/iOS-Suite-Import offen |
| Offline-Sammlung/PWA-Shell | implementiert; nach vollständigem ersten Online-Laden. Browserdaten können gelöscht werden. Bluefy-Cache separat offen |
| Neue Songs per KI | sichere providerneutrale Adapter-Schnittstelle + Mocks implementiert, Standard 0 Requests; kein Live-Key/Provider eingerichtet |
| Gespeichertes Pedal ohne iPhone/Mac/Internet | Herstellergrundfunktion; **unser echter Speicher-/Neustart-/Klangnachweis offen** |
| PA/aktive Monitore/CUBE Line In | Anschluss-/Pegelhinweise und Abnahmeplan; nicht physisch gehört |
| GitHub-Lieferung | separater Featurebranch/PR; Originalcode und Auditdateien nicht überschrieben |

## Wichtige verbleibende Grenzen

1. Direkter Funk bleibt experimentell. Reale Paketgrenzen, Pacing, ACK-Semantik, Namensnormalisierung, App-Suspend und Flash müssen mit GP-50/iPhone geprüft werden. Die erkannte Firmware 1.1.0 ist eine konservative Testgrenze, keine Hardwarefreigabe. Andere Kombinationen verlangen eine separate kontrollierte Profilerweiterung.
2. Der Startkatalog ist absichtlich klein. Klangwahl für Numb/Mayonaise ist ein plausibler Startpunkt, keine Audioanalyse. Mayonaise besitzt in diesem MVP keinen dedizierten Fuzz-Modellnachweis.
3. Der offizielle Dateipfad ist manuell; die Website kann dessen Geräteerfolg nicht beobachten. Die tatsächliche Suite-Importkette bleibt bis zum Hardwaretest unbestätigt.
4. Automatisch gespeicherte Browserkopien sind keine unvergänglichen Backups. Sammlung und Journal zusätzlich außerhalb des Browsers sichern. IR-/NAM-Inhalte sind nicht in Presetbackups enthalten.
5. Eine aktive Verbindung/ein Tab/eine App pro Pedal. Gleichzeitige Bedienung aus mehreren Tabs/Apps ist nicht als sicher koordiniert freigegeben.
6. Der optionale Node-KI-Server ist privat/Loopback und braucht vor öffentlicher kostenpflichtiger Bereitstellung Authentifizierung, HTTPS und persistente Ausgabenlimits. Ein ChatGPT-Abonnement ist kein automatisch nutzbarer API-Schlüssel.
7. Keine Audio-Preview/DSP-Simulation, keine Stems, kein Musikdownload, keine neuen User-IRs, kein NAM/SnapTone-Konverter. Dafür wurden keine leeren Produktknöpfe ausgeliefert.

Freigabeziel für Bandbetrieb ist erst erreicht, wenn der physische [Abnahmeplan](HARDWARE-TEST.md) bestanden ist. Keine Kauf-/Zuverlässigkeitsgarantie aus Simulatorergebnissen ableiten.

Der Browser-Cachetest deckte eine JSON-Objektschlüsselreihenfolge-Abhängigkeit des ursprünglichen semantischen Compilervergleichs auf. `validateDraft` und `decodeStrict` rekonstruieren nun eine feste Objektform; umgeordnete JSONB-Felder ändern keine Bytes. Zwei Regressionstests prüfen Compiler sowie Speichern/Prüfen/Import nach vollständiger Schlüsselumordnung. Werte, Modellzuordnung, Parametergrenzen, CRC und kanonische Dateirekonstruktion bleiben hart geprüft.

