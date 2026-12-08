# Vercel und Self-Hosting

## Public Alpha: eigener Betrieb und Fork-CI

Dieses Kapitel beschreibt einen **eigenen Owner-Cloud-Betrieb**. Die unten dokumentierte Installation ist ein historisches Beispiel, keine Vorgabe für Forks. Jeder Betreiber verwendet eigene Hosting-Projekte, Domains, Secrets und eine eigene Datenbank. `GENERATION_NAMESPACE` muss pro Installation und Umgebung eindeutig sein, beispielsweise `my-fork:production:v1`; nach kostenpflichtigem Betrieb nicht wechseln. Niemals den Store, Namespace oder Zugangsdaten des ursprünglichen Betreibers übernehmen.

1. Node 24 gemäß `.nvmrc` installieren. Im Verzeichnis `gp50-song-studio` `npm ci` und `npm run build` ausführen. `.env.example` beschreibt die Variablen; diese im Hosting oder lokal als Umgebungsvariablen setzen, nicht ins Repository einchecken. Geheimnisse gehören ausschließlich auf den Server, niemals in `VITE_*`.
2. Für Vercel ein eigenes Projekt mit Root Directory `gp50-song-studio` anlegen. Production benötigt für die Cloud-Sammlung eine eigene Neon-Datenbank und einen eigenen stabilen Namespace. Neon-Zugang per serverseitigem `DATABASE_URL`; für geschützte Betreiberfunktionen eigene unabhängige `GENERATION_PASSWORD` (mindestens 16 Zeichen) und `SESSION_SECRET` (mindestens 32 Zeichen) als Secrets setzen. Datenbankzugang und Sessions nicht mit anderen Installationen teilen.
3. Preview bleibt offline: keine Produktions-Secrets oder Produktionsdatenbank an Preview binden. `GENERATION_MODE=offline`, `GENERATION_MAX_REQUESTS=0`, `GENERATION_MAX_USD=0`, `RESEARCH_MODE=disabled` und `RESEARCH_MAX_USD=0` belassen. KI ist nur nach gesonderter Konfiguration und bewusster Budgetfreigabe aktiv.
4. Falls Live-Generierung später ausdrücklich gewünscht ist, eine **neue** eigene Neon-Datenbank mit eigenem Namespace initialisieren: `node scripts/initialize-neon.mjs --new-store --namespace=my-fork:production:v1`, wobei `DATABASE_URL` ausschließlich sicher in der Serverumgebung bereitgestellt wird. Ein bestehendes oder verlorenes Kostenjournal nicht zurücksetzen; vor Wiederherstellung Kosten und Reservierungen rekonstruieren. Erst danach die benötigten Secrets, Speicherwahl und positiven Limits bewusst setzen.

Alternativ startet `npm start` den eigenständigen Node-Server nach dem Build; er nutzt ein persistentes lokales Journal und genau einen Prozess, während eine konfigurierte eigene Neon-Datenbank für die Cloud-Sammlung verwendet wird. `APP_ORIGIN` muss zur tatsächlichen HTTPS-Origin passen (lokal ist Loopback-HTTP zulässig). Das statische Vite-Preview allein stellt keine API bereit.

Die GitHub-CI prüft Software und Browser auch in Fork-PRs ohne Deployment-Secrets. `npm audit` und ein auf Version und SHA-256 gepinnter Gitleaks-CLI-Scan laufen standardmäßig; der Scan umfasst den eingecheckten Snapshot und die Historie aller im CI-Checkout abgerufenen Git-Refs (`--all`); nicht abgerufene oder gelöschte Refs sind nicht erfasst. Bei Findings ist die Ausgabe zu prüfen und ein echtes Secret unverzüglich zu rotieren. Die bestehenden Evidenz-Artefaktpfade bleiben erhalten.

Der Produktionscheck ist optional und nur bei Push auf `main` aktiv: Unter **Settings → Secrets and variables → Actions → Variables** `GP50_PRODUCTION_GATE` auf `true` und `GP50_PRODUCTION_URL` auf die vertrauenswürdige eigene HTTPS-Origin setzen, z. B. `https://studio.example.com`. Keine Zugangsdaten, Pfade, Query oder Fragmente in der URL. Der Check wartet auf exakt `GITHUB_SHA` und führt anschließend Browserprüfungen gegen diese Origin aus. Ohne Opt-in erfolgen keine Produktionsanfragen. Lokal ist der Check explizit mit `GP50_PRODUCTION_URL=https://studio.example.com GITHUB_SHA=<40-stelliger-commit> node scripts/production-gate.mjs` nutzbar; `npm run verify:deployment -- https://studio.example.com <40-stelliger-commit> [production]` prüft nur das Deployment. Die Verifikation schreibt weiterhin `evidence/v3-production-verification.json`. Nur eigene oder ausdrücklich autorisierte Ziele verwenden.

Für vertrauliche Schwachstellenmeldungen im eigenen GitHub-Repository **Private vulnerability reporting** aktivieren. Dann ist der private Meldeweg im Security-Tab verfügbar; ohne Aktivierung können Meldende öffentlich nur nach einem privaten Kontakt fragen, ohne Schwachstellendetails zu veröffentlichen. Siehe [GitHub-Dokumentation](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/configure-for-a-repository).

# Historischer Betriebsbericht — 29.10.2026

**Historische Dokumentation der damaligen eigenen Infrastruktur:** Die folgenden Projekt-, Domain-, Namespace- und Budgetangaben beschreiben ausschließlich den damaligen Betrieb. Forks verwenden die Anleitung oben und ihre eigenen Ressourcen; diese Angaben sind keine Einrichtungsvorgabe.

Vercel-Projekt: `silas-web/gp50-song-studio`. Produktionsadresse: https://gp50-song-studio.vercel.app . GitHub-Repository verbunden; Root Directory `gp50-song-studio`, Produktionsbranch `main`. Die frühere ChatGPT-Sites-Veröffentlichung ist davon unabhängig und bleibt unverändert.

## Aufbau

React/Vite bleibt bestehen. `vercel.json` baut `dist/`, setzt Sicherheitsheader und routet `/api/*` an eine gemeinsame Node-24-Funktion. Der API-Einstieg ist `.mjs`; der reguläre Typecheck prüft die Serverquellen und esbuild bündelt sie vor Vercels Function-Tracing zu `.server/api.mjs`. Dadurch benötigt Vercels separater Function-Compiler keinen zweiten TypeScript-Typenlauf. Das generierte Serverbundle ist weder Clientasset noch Teil von Git; es enthält ausschließlich Laufzeitreferenzen auf Umgebungsvariablen. GPL-Quellarchiv und Lizenzen bleiben im statischen Build enthalten, echte Secrets nicht.

API-Parser, Origin-/Hostprüfung, Betreiber-Sessions und Fehlerantworten werden zwischen eigenständigem Node-Server und Vercel geteilt. Funktion maximal 60 Sekunden, Upstream-Timeouts 15 Sekunden, Neon-HTTP-Timeout 8 Sekunden ohne automatische Anwendungs-Retries. Nur exakte konfigurierte Origins, die Vercel-Deployment-Origin und in Produktion die von Vercel bereitgestellten Projekt-Produktionsdomains sind zulässig. Keine Domain-Wildcards oder vom Client gelieferten Ziel-URLs. Auf Vercel wird ausschließlich der durch die Plattform gesetzte `x-vercel-forwarded-for`-Header für Rate-Limits verwendet; IPs werden vor dem Speichern gehasht.

## Gemeinsamer Speicher

Vercels Dateisystem und `/tmp` sind **kein** dauerhafter Kosten-/Cache-Speicher. Produktion verwendet `server/neon-store.ts` und eine eigene Neon-Free-Datenbank `gp50-ai-store` in Frankfurt, nur für Production verbunden. Der offizielle MIT-lizenzierte Neon-Serverless-Treiber sendet parametrisierte SQL-Abfragen über HTTPS; nur `*.neon.tech` mit `sslmode=require` wird akzeptiert. Zugangsdaten bleiben im Hosting, Providerfehler werden bereinigt.

Alle Kosten-/Cache-Mutationen benötigen eine gemeinsame 90-Sekunden-Lease. Atomare SQL-Updates prüfen zufälligen UUID-Besitzertoken und Datenbankzeit; ein später alter Worker kann nach Ablauf keine neueren Zähler überschreiben oder fremde Sperren freigeben. Erfolgreiche Antworten und nicht erstattete Kostenreservierungen liegen ohne TTL im Kostenjournal. Fehlversuchsmarker verhindern erneute kostenpflichtige Aufrufe nach Timeout/Workerverlust. Rate-Limits verwenden atomare Upserts mit Ablaufzeit; abgelaufene andere Einträge werden begrenzt bereinigt. Die Anbindung fällt bei Neonfehlern niemals auf Memory, lokale Dateien oder eine eventuell vorhandene Redis-Ressource zurück. Der bisherige Redis-Adapter bleibt optional und getestet.

Das Journal wird **niemals beim Funktionsstart automatisch erzeugt oder zurückgesetzt**. Eine verlorene/beschädigte Datenbank sperrt Modellaufrufe; ein leerer Ersatzstore darf kein neues Budget eröffnen. Auf einer ausdrücklich neuen Datenbank wird einmalig ausgeführt:

```sh
vercel env run -e production -- node scripts/initialize-neon.mjs --new-store --namespace=gp50:production:v1
```

Dieser Befehl erstellt Tabellen und Index idempotent und fügt das Journal nur mit `ON CONFLICT DO NOTHING` ein. Er überschreibt kein vorhandenes Journal und führt keine Modellanfrage aus. Der Namespace ist ein nicht geheimer expliziter Parameter, weil Vercel sensible Produktionsvariablen nicht für lokale CLI-Werkzeuge freigibt. Nach tatsächlich verlorenem Produktionsjournal zuerst Abrechnung und bisherige Reservierungen rekonstruieren; nicht blind neu initialisieren. `GENERATION_NAMESPACE` nach Kostenbetrieb nicht wechseln. Die Umstellung von der kurzzeitig angelegten Redis-Datenbank geschah bei nachweislich 0 Modellaufrufen und 0 Kostenreservierung.

## Variablen und Aktivierung

Nur **Production** erhält kostenfähige Konfiguration. Preview-Deployments ignorieren kopierte Produktions-Schlüssel, nutzen keinen Produktionsstore, keine Betreiber-Secrets und kein Budget.

| Variable | Zweck / Einstellung |
|---|---|
| `GENERATION_PASSWORD` | Separates zufälliges Betreiberpasswort, als Secret gesetzt |
| `SESSION_SECRET` | Separater zufälliger Signing-Key, als Secret gesetzt |
| `OPENROUTER_API_KEY` | Neuer, nicht offengelegter Key; vom Betreiber ausschließlich im Vercel-Dashboard setzen |
| `GENERATION_MODE` | `live`; ohne vollständige Konfiguration bleibt der Status dennoch offline |
| `GENERATION_MAX_USD` | `1`, konservatives Gesamtbudget, kein täglicher automatischer Reset |
| `GENERATION_MAX_REQUESTS` | `100` insgesamt |
| `GENERATION_MAX_REQUEST_USD` | `0.02` pro Part |
| `GENERATION_NAMESPACE` | `gp50:production:v1`, danach stabil halten |
| `GENERATION_STORAGE` | `neon`, ausdrücklich gewählt; kein automatischer Ausweichspeicher |
| `DATABASE_URL` | Ausschließlich Server, von Neon Marketplace als Produktionsvariable verbunden |
| `OPENROUTER_MODEL` | `google/gemini-2.5-flash-lite`, offizielle Modellliste vor Livebetrieb erneut prüfen |
| `APP_ORIGIN` | Optional feste eigene HTTPS-Domain; Standard nutzt die automatisch von Vercel bereitgestellten exakten Deployment-/Produktionsdomains |

Der Betreiber hat einen **neuen** `OPENROUTER_API_KEY` als Secret ausschließlich für Production hinterlegt. Er wird nicht lokal ausgelesen. Den zuvor im Chat offengelegten Key widerrufen; er wurde nicht übernommen. Keine Secrets in `VITE_*`, Git, Clientbundle, Prompts, Tests oder Logs eintragen. Das neu erzeugte Loginpasswort wurde separat als private lokale Zugangsdatei bereitgestellt; diese Datei liegt außerhalb des Repositorys. SESSION_SECRET bleibt im Hosting. Nicht in Chats kopieren.

Ein Key allein aktiviert keine Generierung: Speicher, initialisiertes Journal, separates Passwort, Session-Secret und positive Limits müssen vorhanden sein. `/api/status` zeigt `storageReady` und den Modus ohne Secretwerte. Ein echter, ausdrücklich freigegebener Test wurde nach sicherer Konfiguration ausgeführt; Ergebnis und Kosten stehen in STATUS.md und evidence/neon-live-ai.json.

## Kosten und Grenzen

Vercel-Compute unterliegt deinem vorhandenen Kontotarif. Neon ist ausdrücklich im **Free-Tarif ($0)** eingerichtet; ausgeschöpfte Compute-/Transferfreikontingente sperren den Datenbankzugriff bis zum nächsten Abrechnungszeitraum oder einem bewussten Upgrade. Die KI bleibt dann geschlossen gesperrt. Es ist kein kostenpflichtiges Neon-Upgrade eingerichtet. Das separate KI-Gesamtbudget beträgt $1, maximal $0.02 Reservierung pro Part und höchstens 100 Aufrufe; kein monatlicher automatischer Reset.

Upstash wurde zunächst nach Nutzerfreigabe mit Pay as You Go provisioniert und ohne KI-Aufruf geprüft. Dessen Oberfläche akzeptiert aber ein hartes Monatsbudget erst ab $20 und keine passende alternative Befehlsgrenze. Der Nutzer lehnte diese Obergrenze ab; deshalb erfolgt der tatsächliche KI-Betrieb auf Neon Free. Die vorhandene Upstash-Datenbank einer anderen Website wird nicht wiederverwendet oder verändert.

Bekannte Softwaregrenzen: voller Offline-Datensatz erhöht den Clientchunk; kein formaler Performanceaudit. Browser-Sammlungen sind an die Domain gebunden. Vorhandene gespeicherte Sounds vom bisherigen Site-Link bei Bedarf einmal als Sammlung sichern und auf der neuen Domain importieren. Das neue Hosting bestätigt keine GP-50-/BLE-/Suite-/Klangfähigkeit; HARDWARE-TEST.md bleibt erforderlich.

## Verifikation

184 Tests bestanden: Zu den 171 bisherigen Tests kommen 9 Neon- und 2 Providerstatus-Prüfungen sowie 2 JSONB-/Compiler-Regressionen. Neon-Prüfungen: fehlendes/beschädigtes Journal, idempotente Initialisierung, abgelaufene Lease und fremde Sperren, getrennter Cache, verteilte Raten und Ablauf, erlaubte TLS-Hosts, gesperrter Ausweichspeicher, Preview-Isolation und bereinigter Status. Zusätzlich wurden die echte neue Neon-Datenbank, SQL-Concurrency, Fencing, gemeinsamer Cache und Ratenablauf ohne Modellaufruf ausgeführt. Nur eigene isolierte Testzeilen wurden anschließend entfernt. Das neue Produktionsjournal wurde mit 0 Requests initialisiert.

Offizielle Quellen: [Vercel Functions](https://vercel.com/docs/functions/runtimes/node-js), [Dateisystemgrenzen](https://vercel.com/docs/functions/runtimes), [Monorepos](https://vercel.com/docs/monorepos), [Vercel-Requestheader](https://vercel.com/docs/headers/request-headers), [Upstash REST](https://upstash.com/docs/redis/features/restapi), [Upstash Preise](https://upstash.com/pricing/redis), [Redis-Free-TLS-Grenze](https://redis.io/docs/latest/operate/rc/security/database-security/tls-ssl/).

Weitere offizielle Quellen: [Neon-Free-Grenzen](https://neon.com/docs/introduction/plans), [Vercel-Integration](https://neon.com/docs/guides/vercel-managed-integration), [Neon-HTTP-Treiber](https://neon.com/docs/serverless/serverless-driver).

Der bereinigte Vercel-Build bündelt die API ohne separaten Vercel-TypeScript-Diagnosefehler. Der Client-Datensatz-Chunk bleibt als dokumentierter Größenhinweis bestehen. Der ursprüngliche Redis-Netzwerk-/Lua-Test wurde vor dem Wechsel ebenfalls erfolgreich ausgeführt; die alte Ressource wurde nach ausdrücklicher Nutzerfreigabe endgültig gelöscht.

Live-Test mit dem vereinfachten Structured-Output-Schema erfolgreich: `Two Faced` / Linkin Park / Rhythmus, gemeldete $0.0007279, 552 Byte und Roundtrip bestanden, Wiederholung aus Cache. Ein zuvor abgelehnter Test wird nicht automatisch erneut aufgerufen oder aus dem Budget entfernt. Gesamte Testreservierung $0.00759671. Die Provider-Grammatik verwendet erlaubte Modell-ID-Enums ohne großes `anyOf` innerhalb des Blockarrays; alle kontextabhängigen Kataloggrenzen werden weiterhin hart durch `validateDraft`/Compiler geprüft. [Gemini-Schema-Grenzen](https://ai.google.dev/gemini-api/docs/structured-output).

Der Browser-Cachetest deckte eine JSON-Objektschlüsselreihenfolge-Abhängigkeit des ursprünglichen semantischen Compilervergleichs auf. `validateDraft` und `decodeStrict` rekonstruieren nun eine feste Objektform; umgeordnete JSONB-Felder ändern keine Bytes. Zwei Regressionstests prüfen Compiler sowie Speichern/Prüfen/Import nach vollständiger Schlüsselumordnung. Werte, Modellzuordnung, Parametergrenzen, CRC und kanonische Dateirekonstruktion bleiben hart geprüft.
