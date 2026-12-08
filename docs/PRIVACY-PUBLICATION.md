# Datenschutz vor der Veröffentlichung

**Entscheidung vom 8. Dezember 2026.** Der Nutzer hat das eigenständige Repository `SilasBr7/gp50-song-studio` mit genau einem bereinigten Initialcommit genehmigt: zunächst privat, nach erfolgreicher frischer CI öffentlich als Alpha. Das bestehende Repository `SilasBr7/gp50-tone-studio-audit` als privates Entwicklungsarchiv behalten. So lässt sich vor der Veröffentlichung vollständig bestimmen, welche Dateien und Commit-Metadaten an das neue Ziel gelangen. Der Preis ist eine neue öffentliche URL. Die bisherige Entwicklungsgeschichte einschließlich der PR-Diskussionen bleibt nur für Berechtigte nachvollziehbar.

## Entscheidungsgrundlage

Die gewünschte Bereinigung betrifft die persönliche Commit-E-Mail und historische lokale Benutzerpfade. Der erfasste Bestand umfasst 57 lokale Commits, 12 Branches, 11 Pull Requests, 60 Actions-Läufe und 48 Artefakte. Die Textprüfung des heruntergeladenen HEAD-Artefakts ergab keine Treffer. 23 Bilder wurden dabei nicht per OCR geprüft. Für ältere Artefakte und Laufprotokolle lässt sich daraus keine Aussage ableiten. Die vorbereiteten Änderungen sind noch uncommittet, das Original ist privat.

| Bei einer Veröffentlichung im bisherigen Repository | Bedeutung für die Freigabe |
|---|---|
| **Git-Historie und Pull Requests** | Ein Rewrite kann die bestehende URL und eine bereinigte Versionsgeschichte erhalten. Er erfordert die Bereinigung aller betroffenen Branches und Tags sowie einen Force-Push. Commit-IDs ändern sich, PR-Diffs können verloren gehen. GitHubs interne `refs/pull/*` sind schreibgeschützt. Alte Commits können über PRs, bekannte SHAs oder zwischengespeicherte Ansichten erreichbar bleiben. Ob GitHub Support diese personenbezogenen Angaben für eine Entfernung akzeptiert, ist offen. [GitHub zum Entfernen sensibler Daten](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository) |
| **Actions-Läufe und Artefakte** | Beim Wechsel auf öffentlich werden Actions-Verlauf und Logs für alle sichtbar. Noch verfügbare Artefakte können angemeldete Personen mit Lesezugriff herunterladen. Vor einer Umstellung müssten historische Logs und verfügbare Artefakte geprüft oder mit Freigabe gelöscht werden. Das Löschen eines Laufs entfernt auch seine Artefakte. [Sichtbarkeitswechsel](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility) · [Artefaktzugriff](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/download-workflow-artifacts) · [Löschwirkung](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/remove-workflow-artifacts) |
| **Actions-Caches** | Vorhandene Caches sind separat zu prüfen. Ob ein Workflow ihren Inhalt wiederherstellen kann, hängt unter anderem vom Branch ab. Auch Workflows für Pull Requests aus Forks können passende Caches des Basisbranches lesen. [GitHub zum Cache-Zugriff](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching) |

## Freigabe des neuen Repositorys

1. Aus dem geprüften Arbeitsstand einschließlich der vorgesehenen uncommitteten Änderungen lokal ein frisches Git-Repository erzeugen. Nur die freizugebenden Dateien übernehmen, einschließlich Lizenz- und Urheberhinweisen. Für Autor und Committer einen öffentlichen Anzeigenamen und die GitHub-Noreply-Adresse verwenden.
2. Am fertigen Kandidaten genau einen Commit ohne Eltern prüfen. Dateiliste, Dateiinhalte, Commit-Metadaten und mitgelieferte Archive auf die bekannten Angaben kontrollieren. Zur Veröffentlichung vorgesehene Bilder auf sichtbare Pfade oder Adressen durchsehen.
3. Das genehmigte Ziel `SilasBr7/gp50-song-studio` zunächst privat anlegen und ausschließlich den frisch geprüften Kandidaten übertragen. Nach erfolgreicher frischer CI und den übrigen Prüfungen als öffentliche Alpha freigeben. Das Original bleibt privat; seine alten 48 Artefakte und Logs benötigen keine öffentliche Freigabe.


## Geprüfter lokaler Kandidat

Der Nutzer hat am 8. Dezember entschieden, persönliche Angaben vor Veröffentlichung zu bereinigen. Ein unabhängiger lokaler Kandidat enthält 235 freigegebene Arbeitsdateien und genau einen Initialcommit ohne Eltern: `2c138b25db5a8d208c2df98cad0c5d7d0a051baa`. Autor und Committer verwenden den öffentlichen GitHub-Namen und die GitHub-Noreply-Adresse. Es ist kein Remote konfiguriert.

Alle 263 erreichbaren Git-Objekte (ein Commit, 28 Trees, 234 Blobs) wurden auf die bekannte persönliche Commit-Adresse und den persönlichen Home-Verzeichnispfad geprüft: keine Treffer. Gitleaks prüfte den einzigen Commit mit der bestehenden eng begrenzten Konfiguration: null Meldungen. Der aktuelle npm-Audit vom 8. Dezember meldet ebenfalls null bekannte Schwachstellen. Die Prüfung sichtbarer Inhalte aller zur Veröffentlichung vorgesehenen Bilder und eine neue CI-Ausführung am endgültigen Ziel bleiben Bestandteil der Veröffentlichungsprüfung.

Der Kandidat wurde ausschließlich im temporären Arbeitsbereich erstellt. Das bestehende Repository, seine Historie, Remote-Branches, PRs und Actions-Daten wurden nicht verändert. Der beschriebene Kandidat ist ein historischer Prüfstand; für die endgültige Veröffentlichung wird aus den abschließend geprüften Dateien ein neuer unabhängiger Kandidat erstellt. Frische CI und Veröffentlichung am genehmigten Ziel stehen noch aus.
