# Architektur: Song → validiertes GP-50-Preset → eigenständiges Pedal

Stand 28.10.2026. Entwurf auf Basis von VLTN Tone Studio 0.8.1, Commit `9591679ea3c41ec56938ff5af937af6c3ba2bdef`. Dies ist ein Erweiterungsvorschlag, keine bereits implementierte Funktion. Befunde und Testgrenzen: [AUDIT.md](AUDIT.md). Reihenfolge und Aufwand: [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).

## 1. Architekturentscheidung

Eine kleine, GP-50-spezifische Song-/Preset-Schicht ergänzen. Den vorhandenen React-/TypeScript-Stack und den Preset-Codec weiterverwenden, soweit Rechte und Abhängigkeiten geklärt sind. Keine neue Geräte-Firmware und kein eigener DSP auf dem Pedal.

Die erste nutzbare Ausbaustufe erzeugt **vollständige Presetdateien aus eingebauten Modellen**, die auf dem iPhone in Valeton Suite importiert und dort gespeichert werden. Der Mac übernimmt bei Bedarf KI-Anfragen und Audioanalyse. Für Bandproben liegen die fertigen Sounds im Pedal; iPhone, Mac, Internet und KI-Dienst gehören dann nicht zum Audiosignalweg.

Eigener direkter Bluetooth-Transfer ist eine spätere, austauschbare Transportkomponente. Für die erste Version weder den fremden BLE-Webeditor übernehmen noch SnapTone-Konvertierung voraussetzen. Das vermeidet die im Audit identifizierten Transport- und Rechteabhängigkeiten im Kernablauf.

**Abgrenzung:** Der offizielle Dateiaustausch enthält einen manuellen Import-/Speicherschritt. Vollautomatisches Suchen, Generieren und Übertragen innerhalb einer eigenen iPhone-App ist erst mit einem abgenommenen BLE-Adapter erreicht. Ein Ergebnis ohne diese letzte Stufe muss entsprechend bezeichnet werden.

## 2. Systembild

```mermaid
flowchart TD
  Phone["iPhone: Song suchen, Abschnitt und Ziel wählen"] --> Library["Lokale Songbibliothek / Cache"]
  Library --> Planner["Rezept oder KI-Entwurf"]
  Audio["Optional: eigene/lizenzierte Audiodatei auf Mac"] --> Analysis["Stem-Split und Tone Match auf Mac"]
  Analysis --> Planner
  Catalog["Versionierter und zulässiger GP-50-Katalog"] --> Validator["Strikte Validierung"]
  Planner --> Validator
  Validator --> Compiler["Deterministischer .prst-Compiler"]
  Compiler --> Artifact["552-Byte-Preset + Manifest + Hash"]
  Artifact --> Files["Stufe 1: iOS Dateien / Download"]
  Files --> Suite["Valeton Suite: Import und Speichern"]
  Artifact --> USB["Mac: vorhandener USB-Adapter nach Abnahme"]
  Artifact --> BLE["Später: eigener iPhone-BLE-Adapter"]
  Suite --> Pedal["GP-50: gespeicherter Slot"]
  USB --> Pedal
  BLE --> Pedal
  Pedal --> PA["Kabel → PA/Monitor oder CUBE Line In"]
```

Alle Transportwege verwenden dasselbe geprüfte Artefakt. Die Validierung ist kein UI-Detail: Compiler, Export und eigener Schreibdienst müssen sie jeweils erzwingen. Das LLM darf weder MIDI-Bytes erzeugen noch direkt Gerätebefehle auslösen.

## 3. Ausbaustufen und Betriebsarten

| Stufe | Bedienung | Berechnung | Transfer | Standalone nach Speichern |
|---|---|---|---|---|
| A: Machbarkeitsprobe | Mac | kein KI-Dienst erforderlich | Testdatei über Suite | auf Hardware zu beweisen |
| B: solides MVP | iPhone-Weboberfläche, Mac für neue Berechnung | kuratierte Rezepte, optional KI auf Mac/über gewählten Anbieter | Datei → offizielle iOS-App, manuell speichern | Muss-Abnahme |
| C: Audioassistenz | iPhone plus Mac | lokale Demucs-/Tone-Match-Verarbeitung | derselbe Dateiweg | unverändert |
| D: direkte Funkübertragung | eigene iPhone-Oberfläche | Cache / optional Mac / optional Dienst | eigener BLE-Adapter mit Schreibjournal | erneut abzunehmen |

Zwei sinnvolle Betriebsarten für B:

- **Mac verfügbar:** iPhone sendet eine Song-ID und gewünschte Variante an einen ausdrücklich gekoppelten lokalen Dienst. Dieser liefert einen validierten Entwurf bzw. eine Presetdatei. Die genaue lokale Netzbereitstellung ist noch zu implementieren; der aktuelle Vite-Server ist kein abgesicherter Produktionsdienst.
- **Mac nicht verfügbar:** bereits freigegebene Songs/Presets liegen im iPhone-Cache. Suche und erneuter Dateiexport funktionieren offline. Neue KI-Generierung ohne Mac setzt einen separat konfigurierten Dienst voraus und ist keine zugesagte Offlinefunktion.

Bei Ausfall der KI bleibt die Suche nach freigegebenen Rezepten verfügbar. Ohne bekannten Song wird kein vermeintlich authentischer Sound erfunden: als allgemeine Annäherung kennzeichnen oder keine Generierung anbieten. Laufende KI-Gebühren sind nicht im Hardwarebudget enthalten; Standardkonfiguration mit Kostenlimit 0 und ohne Dienstschlüssel muss benutzbar bleiben.

## 4. Datenmodell

### Song und Referenzen

`SongRecord` enthält:

- stabile interne ID, Titel, Künstler, alternative Schreibweisen;
- Version: Studio, Live, Cover oder benutzerdefiniert; keine Zusammenfassung verschiedener Aufnahmen unter einem angeblich identischen Klang;
- Abschnitte wie `intro`, `rhythm`, `lead`, benannte Varianten;
- Herkunft der Metadaten und Rechte-/Quellenhinweise;
- gewünschtes Klangziel in verständlicher Sprache;
- optional Referenz-Ausschnitt, Audiohash und Zeitbereich; keine eingebetteten kommerziellen Songs;
- `reviewStatus`: Entwurf, Dateivalidierung bestanden, auf Hardware geprüft, in Probe freigegeben;
- persönliche Abnahmeangaben: Gitarre/Pickups, Stimmung, Eingangspegel, PA oder CUBE.

Die durchsuchbare Bibliothek startet lokal mit eigenen Einträgen. Suche normalisiert Groß-/Kleinschreibung und Schreibweisen, filtert Künstler, Variante und Freigabestatus. Ein externer Metadatenanbieter ist optional und darf nur über dessen zulässige Schnittstelle angebunden werden. Eine Metadaten-ID ist keine Audionutzungserlaubnis.

### Gerätefähigkeiten

`DeviceProfile` und `CatalogRevision` enthalten Gerätemodell **gp50**, gemessene Firmwareversion, Kataloghash, Modell-IDs je Block, Parameterindices, Wertebereiche, Schritte, Enum-/Sync-Regeln und getestete Fähigkeiten. Der bisherige Katalog ist eine technische Referenz, aber wegen seines NOTICE keine ungeprüfte Grundlage zur öffentlichen Weitergabe.

Zulässiger Katalogweg: Rechte nachweisen oder eine erlaubte lokale Benutzerdaten-Importfunktion erstellen. Herkunft und Nutzungsstatus müssen erhalten bleiben. Nicht heimlich Suite-Dateien auslesen und öffentlich weiterverteilen. Katalog und Firmware können unabhängig versioniert sein; eine unbekannte Kombination erfordert erneute Prüfung.

### KI-Entwurf und freigegebenes Rezept

`PresetDraft` ist rein deklarativ:

```ts
type PresetDraft = {
  schemaVersion: 1;
  target: "gp50";
  catalogRevision: string;
  songId: string;
  sectionId: string;
  variant: string;
  shortName: string;
  blocks: Array<{
    block: "NR" | "PRE" | "DST" | "NS" | "AMP" | "CAB" | "EQ" | "MOD" | "DLY" | "RVB";
    modelKey: string;
    enabled: boolean;
    params: Record<string, number>;
  }>;
  routingProfile: string;
  outputProfile: "pa-mono" | "cube-line-mono";
  explanation: string;
};
```

Das ist eine vorgeschlagene Schnittstelle, keine neue existierende Repositorydatei. `modelKey` verweist ausschließlich auf den erlaubten Katalog; keine freien FXIDs aus dem Modell übernehmen. Fußschalter, Patchvolume, Standardtempo, EXP und unbenutzte Parameter kommen zunächst aus kontrollierten lokalen Defaults. Wenn KI diese Felder später beeinflussen darf, nur über eine explizite Schemaerweiterung mit eigenen Tests.

Ein `ApprovedRecipe` speichert zusätzlich validierte Werte, Compiler-/Katalogversion, Eingabehash, Herkunft (`curated`, `ai`, `audio-assisted`), Änderungsverlauf und Abnahme. LLM-Selbsteinschätzungen sind keine Qualitätsbeweise.

### Artefakt und Abhängigkeiten

`PresetArtifact` besteht aus:

- der tatsächlichen `.prst`-Datei;
- SHA-256, erwarteten 552 Byte und semantischer Darstellung;
- Manifest mit Geräte-/Firmwareprofil, Compiler-/Katalogversion, Datum und Herkunft;
- Abhängigkeiten als Liste von IR-/SnapTone-Dateihashes, Slotzuordnungen und Nutzungsrechten;
- getrennten Statusfeldern für Dateiprüfung, Übertragung, Read-back, Neustart und Hörabnahme.

Im MVP ist die Abhängigkeitenliste leer: eingebaute Amp-/Cab-/Effektmodelle genügen. Ein Preset mit User-Slot-Verweis darf nicht als vollständig exportierbares Rig gelten, solange zugehörige Inhalte fehlen.

## 5. Kontrollierte Generierung und Compiler

1. Song und Abschnitt eindeutig auswählen; letzter freigegebener Stand zuerst.
2. KI bekommt nur Metadaten, Benutzerziel, erlaubte Modelle und kompakte Parametervorgaben. Kein MIDI, Dateisystem, Shell oder freier Toolzugriff.
3. Antwort als JSON gemäß festem Schema lesen. Größenlimit, Zeitlimit und höchstens ein korrigierender Wiederholungsversuch. Danach kuratierten Vorschlag anbieten oder nachvollziehbar abbrechen.
4. Katalogbasierte und semantische Validierung. Keine stillschweigende Umdeutung eines unbekannten Modells.
5. Aus `blankGp50Prst()` und validierten Defaults alle benötigten Felder deterministisch aufbauen. Bei Modellwechsel die neuen Defaults vollständig setzen; nicht Parameter des vorherigen Modells weitertragen.
6. CRC berechnen, Datei erneut parsen und semantisch mit dem validierten Entwurf vergleichen. Exakt 552 Byte und erwarteter Header. Noch einmal validieren, dann erst exportieren.
7. Ein kurzer verständlicher Ergebnistext nennt Grundklang, aktivierte Effekte, Annäherungscharakter und Abnahmestatus.

### Verbindliche Validierungsregeln

| Prüfung | Verhalten bei Fehler |
|---|---|
| Zielmodell und bekannte Container-/Schemaversion | ablehnen |
| Exakt bekannte Blockliste, keine Duplikate | ablehnen |
| Modell gehört zu diesem GP-50-Block | ablehnen |
| Alle Werte `Number.isFinite` | ablehnen; kein NaN/Infinity |
| Min/Max, Schrittweite, Enumwerte, Bool-/Sync-Semantik | ablehnen oder explizite Änderung zur Bestätigung zeigen; kein heimliches Clamping |
| Zulässige Reihenfolge mit festem Kern | ablehnen |
| Höchstens drei unterschiedliche Blöcke je Fußschalter, keine Doppelbelegung | ablehnen |
| Kein EXP, keine unbekannten Globals/experimentellen Kommandos im MVP | ablehnen |
| NS ersetzt AMP/CAB im GP-50-Profil | im MVP NS aus; später explizite Routingregel |
| User-IR-/SnapTone-Verweis ohne passendes Manifest | ablehnen |
| Ausgabename und Länge | druckbares ASCII, höchstens zehn Zeichen, Namenskollision sichtbar machen |
| Ungültiger Header/CRC/TLV oder semantischer Roundtrip-Unterschied | ablehnen |
| Unbekannte Firmware-/Katalogkombination bei eigenem Schreibadapter | zunächst nur Export anbieten, keine automatische Schreibfreigabe |

Die heutige Funktion `checkPrst` ist für diese Anforderungen **nicht ausreichend**, wie die Zusatztests zeigen. `applyEdits` ist ein Byte-Editor, kein Sicherheitsvalidator. Auch ein späterer Transferadapter muss die vollständige Validierung selbst aufrufen; ein übersprungener UI-Dialog darf die Regeln nicht umgehen.

## 6. Audioanalyse als optionale Zusatzinformation

Die vorhandenen Module `song/stems/*` und `song/tonematch/*` können nach Rechteprüfung als Mac-Funktion weitergenutzt werden. Sie laufen nicht auf dem Pedal. Standard-Demucs mit sechs Stems ist für den Gitarrenweg relevant; der angebotene vierstemmige Fine-tuned-Modus liefert keinen separaten Gitarrenstem.

Neue Vorprüfung: ausreichender Aktivitätsanteil, Mindestlänge, brauchbarer Pegel, keine überwiegend stille oder offensichtlich übersteuerte Referenz. Bei ungeeignetem Material abbrechen. Aus mehreren Songabschnitten nicht automatisch ein einziges Mittelwertpreset machen.

Tone-Match-Ergebnisse beeinflussen zunächst Gainklasse, Helligkeit/EQ und mögliche Delay-/Hallideen. Heuristische Confidence und Capture-Ranking bleiben als solche gekennzeichnet. Ein an einem NAM-Surrogat optimierter Drivewert ist keine kalibrierte GP-50-Amp-Gainmessung.

Eigene Aufnahme für IR-Matching ist eine gesonderte Kalibrierung: cabloses Pedalsignal aufnehmen, genügend Headroom, Aufnahmequelle und Rate dokumentieren, dann erst die Korrektur berechnen. Für GP-50 die tatsächlich auf **512 Taps** begrenzte, quantisierte IR analysieren und hören. Kein stilles automatisches Überschreiben belegter IR-Slots.

Für Numb und Mayonaise zuerst je zwei klar bezeichnete Hörziele anlegen. Beispielhafte Kandidaten sind nur erlaubte Katalogmodelle: `Mess DualM`, `UK 800`, `Sora Fuzz` oder `Red Haze`, sofern der lokal validierte Katalog sie im richtigen Block führt. Die Auswahl ist ein Ausgangspunkt zur Hörprüfung, keine Behauptung über die Originalaufnahme. Im geprüften automatischen Tone-Match-Vorschlag fehlt eine Fuzz-/Modulationserkennung.

## 7. Transporte

### Offizielle iOS-Dateiübergabe

Das iPhone erhält eine fertige Datei über Download oder erlaubten Dateiaustausch. Anschließend Import in Valeton Suite, Zielslot wählen und tatsächlich speichern. Import-/Share-Sheet-Verhalten muss mit der installierten App getestet werden; kein unbelegtes Deep-Link-API erfinden. Die [Store-Beschreibung](https://apps.apple.com/us/app/valeton-suite/id6739420888) nennt Import/Export, garantiert aber keinen unseren Compiler betreffenden Rundlauf.

Die eigene Oberfläche kann die Speicherung in Suite nicht verlässlich beobachten. Deshalb Status **„Datei übergeben, Speichern nicht bestätigt“**. Erst ein nachfolgender Export-/Hardwaretest bzw. eine ausdrücklich als solche gekennzeichnete manuelle Bestätigung erweitert den Status. Keine erfundene Fortschrittsanzeige „100 % auf Pedal“, nur weil ein Download beendet ist.

Sicherung vor diesem Weg erfolgt zunächst in Suite. Ein offener Export-/Importpfad ersetzt keine automatisierte Transaktion; Wiederherstellung bleibt hier ein dokumentierter manueller Prozess.

### Vorhandener Mac-USB-Adapter

`Gp5Driver` und `Gp5Session` hinter eine schmale neue Schnittstelle setzen. Vorbedingungen: GP-50 identifiziert, getestete Firmware, keine ungespeicherten Änderungen/anderen Jobs, frisches Backup, validierte Datei. Vollständiger Schreibvorgang mit anschließender Auswahl und Read-back. Name zusätzlich über die Namensliste prüfen.

GP-50-Export-Read ist derzeit experimentell. Bei dessen deaktiviertem Zustand vorhandenes sicheres Lesen über Slotwahl nutzen, vorher ungespeicherte Edits auflösen; keinesfalls die experimentelle Funktion heimlich freischalten.

### Späterer direkter iPhone-BLE-Adapter

Zwei zu untersuchende Varianten:

- eigene kleine native iOS-Brücke über öffentliche Apple-Bluetooth-/MIDI-Schnittstellen;
- eigene Web-Bluetooth-Implementierung in einem geeigneten iOS-Brückenbrowser wie Bluefy, als zusätzliche Betriebsvoraussetzung.

Die [Web-Bluetooth-Implementierungsübersicht](https://github.com/whatwg/bluetooth/blob/main/implementation-status.md) belegt keinen nativen Safari-BLE-Pfad. Die konkrete native API-/Frameworkwahl wird erst in einem Spike festgelegt. Weder MIDI-UUIDs noch ein Webeditorbeispiel beweisen, dass der vorhandene USB-Transport unverändert funktioniert.

Adapteranforderungen: BLE-MIDI-Timestamps und SysEx-Fragmentierung korrekt verarbeiten; Notification-Reassembly; MTU-/Chunkgrenzen; eine Schreibwarteschlange; ACK-Zuordnung und Zeitlimits; Verbindungsabbruch, Appwechsel, Sperrbildschirm und Reconnect; echte Persistenzprüfung. Startwerte konservativ aus eigenen Messungen ableiten, keine 2-ms-Szenenbehauptung als Vollpreset-Freigabe übernehmen.

Die Transportschnittstelle muss asynchrones Senden unterstützen: `Gp5Session` nimmt aktuell `send(bytes): void` an. Ein GATT-Write ist asynchron. Ein Adapter darf ein Write-Promise nicht unbeobachtet verlieren oder ACK-Timing vor dem tatsächlichen Senden beginnen lassen. Diese Schnittstellenfrage ist Teil des BLE-Spikes.

Keine Einbettung/Kopie des fremden Editors ohne passende Rechte. Bei Wiederverwendung von GPL-Code auch das native Vertriebsmodell prüfen; Quellcodepflichten, weitere Lizenzen und ein möglicher App-Store-Vertrieb sind eigenständige Freigabepunkte. Kein zusätzlicher Bluetooth-Dongle im Budget angenommen.

## 8. Sicherungen, Fehlerbehandlung und Rollback

### Eigenen Schreibvorgang als Zustandsmaschine behandeln

```text
draft → validated → preflight → backup_saved → writing
      → verifying → stored_verified → power_cycle_verified → rehearsal_approved
```

Fehlerzustände: `rejected`, `failed_before_write`, `state_unknown`, `restore_required`, `restored_verified`. „ACK erhalten“, „Bytes zurückgelesen“, „Neustart bestanden“ und „klanglich abgenommen“ sind verschiedene Nachweise.

Vor dem ersten Byte muss ein persistentes Journal vorliegen: Transaktions-ID, Geräte-/Firmwarekennung, Zielslot, Datei-/Backuphash, vorheriger Name, Abhängigkeiten und bisheriger Fortschritt. Fehlschlag beim Backup/Journal blockiert den Schreibbeginn. Ein alter Snapshot mit nur gleichem Namen genügt nicht.

Nach Transferfehler niemals pauschal „Slot unverändert“ melden. Verbindung prüfen und Zustand neu lesen. Wenn das nicht gelingt: **Zustand unbekannt**, keine automatische Kaskade weiterer Schreibversuche. Wiederholungen begrenzen; nach Reconnect zuerst identifizieren und Zielzustand ermitteln.

Automatisches Rollback ist nur zulässig, wenn Gerät und Zielslot eindeutig sind, eine valide frische Sicherung existiert, Verbindung wieder stabil ist und keine neuen Benutzereingriffe überschrieben werden. Wiederherstellung ebenfalls zurücklesen. Andernfalls klaren manuellen Wiederherstellungsweg anbieten. Ein Stromausfall kann nicht softwareseitig atomar gemacht werden.

### Drei verschiedene Sicherungen

1. **Preset-Sicherung:** vollständige ursprüngliche `.prst`, Hash und Zielslot. Vor jeder automatisierten Überschreibung verpflichtend.
2. **Rig-Sicherung:** ursprüngliche IR-/NAM-Quelldateien plus Slotmanifest. Nicht rücklesbare Inhalte ohne Originaldatei dürfen nicht automatisch überschrieben werden. Möglichst neue freie Slots verwenden; Bestandsabhängigkeiten nicht verschieben.
3. **Software-Sicherung:** Compiler-/Katalogversion, Teststand und exportierte freigegebene Presets. Nach Update alte Dateien weiter exportierbar halten; keine automatische Neuberechnung freigegebener Sounds.

Browser-IndexedDB ist ein Cache und eine lokale Arbeitskopie; zusätzlich expliziten Dateiexport anbieten. Gelöschte Website-Daten dürfen nicht die einzige Sicherung vernichten. SnapTone/IR bleiben bis zur vollständigen Wiederherstellbarkeit optionale Expertenerweiterungen.

## 9. Sicherheit, Betrieb und Wartbarkeit

- Keine Cloudpflicht für bereits freigegebene Sounds; keine Audio-Uploads als Standard.
- Dienstschlüssel gehören auf den Mac/serverseitig in den Schlüsselbund, niemals ins ausgelieferte JavaScript oder Presetmanifest.
- Ein zukünftiger Macdienst braucht explizite Kopplung, authentifizierte kurze Sitzungen, erlaubte Origins, Anfragegrößen-/Ratenlimits und keine frei wählbaren Dateipfade oder Shellbefehle. Keine Veröffentlichung des Vite-Entwicklungsservers ins Internet.
- Suchtexte, Audiodateimetadaten und importierte JSON-Daten als untrusted behandeln. Ein Songtitel ist keine Systemanweisung.
- Protokoll-/Joblogs ohne Tokens und ohne vollständige Musikdateien; Roh-MIDI nur als gesonderten Diagnoseexport.
- Abhängigkeiten und Katalog gepinnt halten; Sicherheitsupdates in einer Kandidatenversion mit Protokollregressionstests und einem echten GP-50 testen. Kein automatisches Update während der Probe.
- Hardware-Freigabematrix nach Firmware, iOS/App-/Browserversion, Transport und Compiler/Katalog pflegen. Ungetestete Kombinationen sichtbar kennzeichnen.

## 10. Vorgeschlagene neue Module und vorhandene Anknüpfungspunkte

Die neuen Pfade sind Planung; sie wurden nicht angelegt. Basis jeweils `app/src/` im geklonten Projekt.

| Neuer Bereich | Aufgabe | Vorhandene Anknüpfung |
|---|---|---|
| `shared/song-presets/schema.ts` | versioniertes Entwurfs-/Manifestschema | `shared/host/*` |
| `shared/song-presets/validate.ts` | strikte reine Validierung, keine Gerätezugriffe | `renderer/src/state/preset-codec.ts`, Katalogregeln |
| `shared/song-presets/compiler.ts` | geprüften Entwurf in GP-50-Datei übersetzen | `renderer/src/gp5/lib/prst.mjs` |
| `shared/song-presets/catalog.ts` | erlaubter GP-50-Katalog mit Herkunft | `renderer/src/gp5/lib/catalog.mjs`, `gp5/NOTICE.md` |
| `renderer/src/song-library/*` | Song-/Abschnittssuche, Varianten und Freigabestatus | bestehende React-/Zustand-Struktur |
| `main/song-presets/planner.ts` | optionaler KI-Adapter mit Limits | Host-/IPC-Muster, neuer streng geprüfter Endpunkt |
| `main/song-presets/store.ts` | versionierte Bibliothek und Artefakte | `main/ipc/files-store.ts` |
| `renderer/src/song-presets/export.ts` | validierter Dateiexport | `host/web/files.ts`, Desktop-FilesApi |
| `renderer/src/song-presets/transfers/*` | USB-/später BLE-Abstraktion | `state/driver/gp5-driver.ts`, `gp5/lib/session.mjs` |
| `main/song-presets/journal.ts` | Backup/Schreibjournal/Recovery | vorhandene Write- und Restore-Flows |

Beim Herauslösen reiner Module Importgrenzen beachten: der heutige `preset-codec.ts` lädt Renderer-Stores und weitere Gerätefamilien. Den iPhone-Compiler nicht einfach samt Electron, Tokenverwaltung und proprietärem SnapTone-Port bundeln. Kleine, dependency-arme GP-50-Kernfunktionen sind das Ziel; ein Frameworkwechsel ist dafür nicht nötig.

**Freigabegrenze:** Ohne Hardware sind Bibliothek, Compiler und Fehlerzustände ausführbar prüfbar. Die endgültige Garantie „iPhone weg, Pedal spielt zuverlässig weiter“ erfordert die in Audit und Plan festgelegten physischen Tests.
