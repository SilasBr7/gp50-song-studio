# Changelog

## Unreleased — Alpha

Dieser Abschnitt beschreibt den vorhandenen Projektumfang; er behauptet keine Veröffentlichung oder neue Testergebnisse.

- Webanwendung für Songreferenzen, editierbare GP-50-Presets, lokale Sammlung, Setlists und `.prst`-Dateiexport.
- Experimenteller BLE-Pfad mit Zielbestätigung, Sicherung, Journal, ACK- und Readback-Prüfung sowie Wiederherstellungsablauf. Am 8. Dezember 2026 meldete der Nutzer eine erfolgreiche GP-50-Verbindung mit iPhone/Bluefy; beim Schließen von Bluefy bricht sie ab. Bluefy während der gesamten Übertragung geöffnet und im Vordergrund halten. Versionen wurden nicht erfasst; Schreib-, Flash-, Neustart-, Restore- und Klangabnahme bleiben offen.
- Optionale serverseitige KI und optionale Cloud-Bibliothek. Die Cloud nutzt ein gemeinsames Betreiberpasswort und ist kein Multiuser-System.
- Automatisierte Prüfungen und historische Nachweise sind von realen Geräteergebnissen getrennt; Einzelheiten und frühere Projektstände stehen im [Status](gp50-song-studio/docs/STATUS.md).
- Vorbereitung der öffentlichen Dokumentation mit Lizenz- und Drittanbieterhinweisen, Sicherheitsrichtlinie, Beitragsregeln und Release-Checkliste.
- CI-Konfiguration für Pull Requests und Forks mit Software-, Browser-, Abhängigkeits- und Secret-Prüfungen; das Produktions-Gate ist nur auf entsprechend konfigurierten Main-Pushes aktiv.
