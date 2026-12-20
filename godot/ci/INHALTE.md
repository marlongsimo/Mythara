# Nachladbare Inhalte (ohne neuen Build)

Neue Modelle, Welt, Gebäude, Texturen und Client-Daten kommen ohne App-Update in die App: als **Ressourcenpakete (.pck, kein Code)** aus R2.

## Ablauf
1. **Quellen** wie bisher im Repo (`img/figuren-echt3d/…`, `img/objekte3d/…`, `realtime/welt/…`, `godot/daten/…`). Der Datenbau (`ci/daten_bauen.sh`) macht daraus die Godot-Dateien (`godot/modelle`, `godot/haus`, `godot/daten`, …).
2. **`ci/pakete.json`** teilt die Dateien in Pakete (erste passende Zeile gewinnt). Kleine Änderungen = kleine Pakete: ein neues Paket vor das passende allgemeine setzen.
3. **`ci/pakete_bauen.py --plattform <ios|android|windows|macos>`** schreibt je Paket ein Export-Preset, ruft `godot --export-pack` auf, **säubert** das Paket (`ci/pckwerk.py`: Godot packt Projekteinstellungen und die Autoload-Skripte zwangsläufig mit ein – sie werden entfernt), benennt es nach dem Inhalt (`<name>.<sha8>.pck`), schreibt `manifest.<plattform>.<version>.json` (Godot-Version, Datei, Größe, SHA-256) und den Zeiger `aktuell.json`.
4. **`ci/pck_pruefen.py`** bricht ab, wenn ein Paket Skripte, Bibliotheken, Projekteinstellungen oder `.tscn/.tres` enthält (Apple-Bedingung).
5. **Workflow `godot-inhalte.yml`** (von Hand): baut eine oder alle vier Plattformen, lädt auf Wunsch nach R2 (`godot/<plattform>/<version>/…`, nie überschreiben, nur der Zeiger `godot/<plattform>/aktuell.json` wird ersetzt – zuletzt).
6. **App** (`autoload/Inhalte.gd`, aufgerufen in `start.gd`): beim Start zuletzt geprüfte Pakete aus `user://inhalte/` einhängen (kein Netz nötig), dann Zeiger → Manifest → nur geänderte Pakete laden (Ladebalken „Neue Inhalte werden geladen …“), Größe und SHA-256 prüfen, mit `ProjectSettings.load_resource_pack(pfad, true)` einhängen (überdeckt den Basisstand). Bei jedem Fehler bleibt der letzte gute Stand, sonst der mitgelieferte.

## Regeln
- **Kein Code** in Paketen (Apple); die Codeprüfung ist Pflicht und läuft im Paketbau.
- **Keine Castle-Grounds-Dateien** in Repo, Paketen oder R2 (Nutzerwort 14.12.).
- Upload nur unter `godot/…`; nie etwas Bestehendes überschreiben oder löschen (außer dem Zeiger).
- Pakete gelten nur für die **eigene Godot-Version** (`godot` im Manifest); ein neuer Godot-Stand braucht einen neuen Build.
- `daten/inhalte_basis.json` (`{"basis": "<ASSET_BASIS>/godot"}`) schreibt der Bau; fehlt sie (Editor, Entwicklung), ist das Nachladen aus. Im Editor nur mit Startargument `inhalte`.
- Heute sind die Pakete aller Plattformen **inhaltsgleich** (keine VRAM-Texturen: dieselben Prüfsummen für iOS/Windows); der Plattform-Schalter ist für später da (z. B. „halb“-Fassungen nur für das Handy).

## Lokal prüfen (Linux)
```
python3 ci/pakete_bauen.py --plattform linux --godot /opt/gd/godot --aus /tmp/pak --version T1 --lokal   # überschreibt export_presets.cfg (Sicherung .vorher): danach `git checkout export_presets.cfg`
echo '{"basis": "http://127.0.0.1:8765"}' > daten/inhalte_basis.json
(cd /tmp/pak && python3 -m http.server 8765 &)
godot --headless --path . res://ci/inhalte_test.tscn -- inhalte     # holt, prüft, hängt ein; zweiter Lauf ohne Server = Zwischenspeicher
```
Alles in `ci/` darf nie in ein Paket (steht in `AUSSCHLUSS_ORDNER`).


## Schnell nachladen (15.12.)
- **Basis-Manifest im Build:** `ci/basis_manifest.sh <plattform> <ausgabe>` baut die Pakete des Build-Stands und legt ihr Manifest (Name + SHA-256) als `daten/inhalte_manifest_basis.json` ins Spiel. Die App lädt nur Pakete nach, deren Prüfsumme davon (und vom Zwischenspeicher) abweicht; direkt nach einem Build ist nichts zu laden. Das Manifest liegt in keinem Paket.
- **Jeder App-Build lädt denselben Stand nach R2** (`ci/hochladen.sh`, nur `godot/…`, Vorhandenes übersprungen, Zeiger zuletzt). Die Pakete sind bitgleich reproduzierbar (zweimal gebaut = gleiche SHA-256).
- **Tempo:** 4 Downloads parallel, HTTPRequest mit Thread und 1-MB-Blöcken (Standard: kein Thread, 64 KB je Bild), eigene Überwachung: 20 s ohne neue Bytes = Abbruch und Weiterstart mit Zwischenspeicher/Build-Stand, höchstens 240 s je Paket. Der Ladebalken zeigt MB.
- **Diag-Foto:** zeigt die Zeile `Inhalte: …` (ok/Fehler, Stand, Pakete im Cache, Build-Stand, Dauer, letzter Fehler).

## Frage vor dem Laden (15.12., Entwurf vom Nutzer freigegeben)
- Ab **5 MB** (`Inhalte.FRAGE_AB`) zeigt die App das Fenster „Neue Inhalte für Riftmere“ (`hud/inhalte_fenster.gd`): Größe, WLAN-Hinweis, „Jetzt laden“ und „Später“. Kleinere Updates laden ohne Frage.
- **Später:** Start mit dem zuletzt geladenen Stand (bzw. Build-Stand); beim nächsten Start kommt die Frage wieder (`Inhalte.spaeter`, Diag „später (xx MB)“).
- **Pflicht:** Feld `"pflicht": true` im Manifest (Workflow `godot-inhalte.yml`, Eingabe `pflicht`, Integration & Builds) – dann nur „Jetzt laden“ mit „Dieses Update ist nötig, um weiterzuspielen.“
- Test lokal (Paket-Server wie oben, leerer Zwischenspeicher): `godot --headless --path . res://ci/inhalte_frage_test.tscn -- inhalte`.

## Nur Geändertes laden (17.12.)
- **Problem:** Godot liest Modelle nicht bitgleich ein (zufällige Kennungen in `.import` und Szenen, Animationsdaten). Darum bekam bisher jedes Modellpaket bei jedem Bau eine neue Prüfsumme, und Build 116 sollte 203 MB nachladen, obwohl nur Karte und Farben neu waren.
- **Lösung:** Jedes Paket bekommt im Manifest eine **Quell-Prüfsumme** `quelle`: Godot-Version, Plattform und je Datei Pfad, Inhalt und Import-Einstellungen. Die erzeugten Modelle sind bitgleich, das ist geprüft. Hat ein veröffentlichtes Paket dieselbe `quelle`, übernimmt `pakete_bauen.py` dessen Datei unverändert (gleicher Name, gleiche SHA-256), und die App lädt es nicht neu. Verglichen wird mit dem aktuellen Zeiger und den Build-Ständen aus `ci/pakete_vergleich.json`.
- **Zweiter Import** vor dem Export: Texturen in Modellen werden sonst je nach Zeitablauf mit oder ohne Mipmaps eingelesen.
- **Wirkung:** ab dem ersten Manifest mit `quelle`. Ältere Stände (bis Build 116) haben noch keine, dort wird einmal alles neu geladen. Das Protokoll zeigt am Ende „Gegenüber dem veröffentlichten Stand neu: … MB“ mit der Liste der neuen Pakete.

## Welcher Updateweg ist nötig?

Die PR-Zusammenfassung im Workflow Tests gibt eine Empfehlung aus. Lokal im Repo mit
`git diff --name-only --no-renames <Basis>...HEAD | python3 godot/ci/updateplan.py` prüfen.
Die Pfade allein sagen nichts über die Kompatibilität der Daten mit älteren Apps aus.

| Änderung | Auslieferung |
|---|---|
| Handel, Händler und Bankfunktionen steuern oder zeitweise pausieren | Schalterdatei auf dem Server |
| Kampfparameter in `realtime/shared/kampfbalance.json` | Server neu bauen und ausspielen |
| `handwerk_balance.json` oder `quest_waldland.json` in `realtime/shared/` | Server bauen und passende Godot-Daten abgleichen |
| HUD-Werte, Texte, Modelle und bestehende Ressourcen | Betroffene Inhaltspakete über Godot Inhalte |
| Neue Aktionen oder Fenster aus vorhandenen Bausteinen | Server, dabei Fähigkeiten älterer Clients beachten |
| Neue Godot-Logik, Szenen, Engine oder native Erweiterungen | App-Build der betroffenen Plattformen |

Bei Queständerungen IDs und Reihenfolge der Schritte wegen gespeicherter Fortschritte erhalten.
Belohnungsbeschreibung und Zahlen zusammen ändern. Die Tests prüfen unter anderem IDs, Platzhalter und Mengen.
Neue Spielmechaniken brauchen weiterhin eine Implementierung. Die Regeldateien unter `realtime/shared/` werden beim
Serverbau eingebunden. Für App-Daten nach dem Bau `bash godot/ci/daten_frisch.sh` ausführen,
erzeugte Änderungen prüfen, einchecken und mit dem Serverstand koordinieren.

### Änderbare Spielinhalte

| Quelle | Änderbar | Grenze |
|---|---|---|
| `realtime/shared/quest_inhalte.json` und `quest_waldland.json` | Questbuch, Schritttexte und Belohnungen | Bedingungen, Aktionen und Reihenfolge bleiben im Code |
| `realtime/shared/bossangriffe.json` | Ansagen, Angriffsflächen, Zeit und Schaden je Phase | Vorhandene Angriffstypen, IDs und Phasen benutzen |
| `realtime/shared/sammel_balance.json` | Stufen, XP, Erträge, Fundchancen und Regeneration | Werkzeuge und Spezialregeln bleiben im Code |
| `realtime/shared/produktion_balance.json` und `handwerk_balance.json` | Feste Rezeptwerte, Takt, Materialmengen und Berechnung der XP | Neue Rezeptmechaniken brauchen Serverlogik |
| `godot/netz/einstellungen.json` | Fenster, Dialoge, Karte, Sichtweiten, Feuer, Türen und Kamerafahrt im Vorspann | Grenzen und Beschreibungen in `einstellungen_texte.json` |
| `godot/netz/kampfbild.json` und `effekte.json` | Vorhandene Bewegungen, Partikel und Effekte kombinieren | Kampfregeln entscheidet der Server |
| `godot/netz/klangregeln.json` | Musik, Umgebung, Effekte, Lautstärke und Mindestabstand | Neue Audiodateien zusätzlich im Paket `ton` bereitstellen |

Bei Änderungen an Sammelstellen liest `ci/daten_frisch.sh` die Standorte aus den Serverquellen
neu ein. Es erzeugt `welt/skilling_quelle.json` und `daten/welt/skilling.json` ohne 3D-Export.
Geänderte Standorte über `welt_objekte` liefern. Neue Modelle brauchen zusätzlich die
entsprechenden Modellpakete. Für Kampfbild, Klangregeln und Einstellwerte genügt bei bereits
vorhandenen Ressourcen `client_daten`. Diese Zuordnungen gelten für die App mit den neuen Lesern.

### Handel ohne Neustart steuern

Nach Auslieferung des Servers `SPIELSCHALTER_DATEI` auf einen dauerhaften Pfad außerhalb
des Release-Ordners setzen. Standard ist `spielschalter.json` im Arbeitsverzeichnis des Servers.
Beispiel unter `realtime/server/spielschalter.beispiel.json`. Nur Betreiber dürfen die Datei
schreiben. Vollständig schreiben und atomar ersetzen.

```json
{"handelsanfragen": false, "marktauftraege": true}
```

Der Server liest bei der nächsten Nutzung nach fünf Sekunden neu. Laufende Geschäfte bleiben
zugänglich. Ungültige oder entfernte Dateien lassen den letzten gültigen Stand im Prozess aktiv.
Mit `{}` alle Schalter zurücksetzen. Ohne gültige Datei beim Start gelten die regulären Spielregeln.

Die sechs optionalen Schalter stehen in der Beispieldatei. `bankkisten` betrifft die Kisten,
`bankeinzahlungen` sperrt Einzahlungen. Auszahlungen am Bankschalter bleiben möglich.
`marktwertMax` begrenzt Menge mal Stückpreis neuer Kauf- und Verkaufsaufträge auf den
angegebenen Betrag in Splittern (1 bis 100 Milliarden). Ohne Angabe gilt kein zusätzliches Limit.

Bis zu zwölf Zeitfenster ohne Überschneidung sind möglich. Beginn inklusive, Ende exklusiv,
jeweils UTC. Der Server meldet den Text im Systemchat. Die optionale Liste `pause` sperrt
Funktionen nur im betreffenden Zeitfenster. Eine allgemeine Sperre bleibt auch nach dem Ende
aktiv. Beispiel für eine angekündigte Marktpause

```json
{
  "events": [{
    "von": "2030-01-01T10:00:00Z",
    "bis": "2030-01-01T10:15:00Z",
    "text": "Neue Marktaufträge sind bis 10:15 UTC pausiert.",
    "pause": ["marktauftraege"]
  }]
}
```

### Inhaltsupdates gezielt freigeben

1. Im Workflow **Godot Inhalte** die geprüfte Quellrevision, Plattform und zunächst
   `hochladen = nein` wählen. Bei unterschiedlichen Laufnummern pro Plattform getrennt ausliefern.
2. `min_build` und `max_build` gelten einschließlich, 0 bedeutet jeweils offen.
   Bei zwei Nullen bleibt der herkömmliche Zeiger erhalten. Bei Grenzen verwendet der
   Zeiger nur `manifest_v2`. Apps ohne diesen Loader behalten ihren bisherigen Stand.
   Der neue Loader braucht einmalig einen App-Build. Unbekannte Buildnummern erhalten
   keine eingeschränkten Inhalte. Format 1 und die Godot-Version müssen passen.
3. Artefakt, Größen und Kompatibilität in der Vorschau prüfen. Nach Freigabe dieselbe
   Revision mit Upload ausführen. Jede Plattform hat genau einen aktuellen Zeiger.
   Auch reguläre App-Builds können diesen Zeiger ersetzen. Grenzen bei jeder Freigabe prüfen.
4. Zum Rückbau die zuletzt geprüfte kompatible Revision als neue Inhaltsversion ausliefern.
   Ein Neustart ist erforderlich, um bereits eingehängte Ressourcen sicher zu entfernen.
   Bei fehlendem Manifest bleibt der letzte kompatible Cache erhalten.

Lokaler Integrationstest unter Linux mit Godot 4.6.2 im PATH oder als Umgebungsvariable
`GODOT` über `python3 godot/ci/inhalte_http_test.py`. Der Test nutzt einen lokalen HTTP-Server,
ein temporäres Projekt und einen eigenen Cache.

## Angriffe ohne neue App-Version variieren

Die Auswahl für normale Hiebe liegt in `realtime/shared/angriffsclips.json`. Leere Gruppen
behalten alle bisherigen Bewegungen bei. Beispiel für das Trainingsschwert mit zwei
bereits vorhandenen Clips und den Dolchbanditen mit einer zusätzlichen Animation

```json
{
  "waffen": {"ritterschwert": {"modus": "folge", "clips": ["hieb1h", "stich"]}},
  "gegner": {"bandit_dolch": {"modus": "zufall", "clips": ["angriff", "probe_schnell"]}},
  "bossphasen": {}
}
```

`probe_schnell` ist ein Testname. Vor dem Aktivieren die Bewegung ins Modell einbauen.
Bei Waffen die männliche und weibliche Heldenfassung einschließlich der reduzierten
Mobilmodelle aktualisieren. Bei Gegnern auch die bevorzugte `.mobil.glb` prüfen.
Der gemeinsame Paketbau prüft nach dem Import die tatsächlich vorhandenen Animationen mit
`ci/angriffsclips_pruefen.gd`. Für reine Serveränderungen den Prüfer separat mit den
jeweils ausgelieferten Modellen ausführen.

`folge` rotiert pro Angreifer und Auswahl über aufeinanderfolgende Hiebe.
`zufall` zieht für jeden Hieb neu, Wiederholungen sind möglich. Eine Bossphase wie
`rotmantel_2` hat Vorrang vor dem Gegnertyp. Der Server sendet den Clipnamen als
`b` im Ereignis `hieb`. Ein Hieb bleibt ein Hieb, eine Folge erzeugt keine weiteren Treffer.

In `godot/netz/kampfbild.json` können unter `clips` je Rolle (`held`, `spieler`, `gegner`)
die Bewegungen angepasst werden. Beispiel für einen Eintrag in `clips.gegner`

```json
{"probe_schnell": {"dauer": 0.75, "kontakt": 0.4, "alias": ["angriff"]}}
```

`dauer` und `kontakt` sind Sekunden im Clip. Explizites `tempo` (0,1 bis 5) hat Vorrang
vor der Ausrichtung am visuellen Kontaktziel. Die Trefferberechnung bleibt beim Server.
Bei fehlenden Clips probiert die App die Ersatznamen in Reihenfolge. Vor der ersten
Nutzung von Tempo und Alias ist die App mit der neuen Leselogik erforderlich.

Erst die Modell- und gegebenenfalls Datenpakete in der Vorschau prüfen und ausliefern,
dann die Auswahl mit dem Server veröffentlichen. Zum Rückbau zuerst die Auswahl entfernen.

## Welche Änderung braucht welche Auslieferung?

Die neue App muss einmal mit den erweiterten Lesern installiert werden. Die Daten in
`realtime/shared` werden beim Server- und Webbau eingelesen. Nach Änderungen
`bash godot/ci/daten_frisch.sh` im Repository ausführen und die erzeugten Dateien mitprüfen.
Bei einem Diff meldet der Lauf veraltete Dateien. Nach Aufnahme der gewollten Änderungen
in den Git-Index erneut prüfen. Geänderte Clientdaten und Modelle zuerst für die
Zielplattformen bereitstellen. Server und Web passend aktualisieren. Bestehende Clients
müssen die verwendeten Aktionen unterstützen. Neue Mechaniken, UI-Bausteine und
Skelettformate mit den jeweiligen App-Versionen abstimmen.

| Aufgabe | Quelle und Grenze |
|---|---|
| Gegnerverhalten | `gegnerki.json` enthält 52 Profile. Die Werkstatt kann Werte übersteuern. Prioritäten bleiben im Simulationscode. |
| Fähigkeiten und Spezialangriffe | `faehigkeiten.json` steuert die klassischen Helden. `spezialangriffe.json` steuert fünf Waffenspezialangriffe der Echtzeitwelt. |
| Neue Waffe | `gegenstaende_neu.json` erbt Steckplatz, Modell und Waffenart von einer Vorlage. Werte und vorhandene passive Effekte kombinieren. Fundort oder Händler separat hinterlegen. |
| Quest | `quest_ablaeufe.json` für Dialoge, Voraussetzungen und Schritte. Schritttexte in `quest_inhalte.json` oder `quest_waldland.json`. Bestehende Figuren und Objekte bleiben im Quellcode. |
| Neue Quest | Vollständige Definition in `quest_zusatz.json` mit eigenen Figuren- und Objekt-IDs, dazu Schrittfolge in `quest_stand.json`. Bestehende Signaturen schützen gespeicherten Fortschritt. Änderungen der Reihenfolge oder Zählziele benötigen eine geplante Migration. |
| Events | `realtime/server/spielschalter.beispiel.json` zeigt Zeitfenster und Boni. `xpMal` und `lohnMal` liegen zwischen 1 und 3. Questbelohnungen und Übertragungen bleiben unverändert. |
| Hilfe und Fenster | `godot/netz/hilfe.json` liefert deutsche und englische Hilfethemen. Der Server kann bis zu zwölf Seiten aus vorhandenen Fensterbausteinen senden. |

### Beispiel für eine zusätzliche Waffe

In `realtime/shared/gegenstaende_neu.json` einen neuen Eintrag ergänzen. Das Beispiel
ist im ausgelieferten Register deaktiviert. Die Zuweisung weiterer Clips folgt dem Abschnitt
über Angriffsanimationen. Bei einem neuen Clip müssen die passenden Modelle den Clip enthalten.

```json
{
  "testklinge": {
    "vorlage": "ritterschwert",
    "name": "Testklinge",
    "text": "Für die Vorschau",
    "waffe": {"ticks": 4, "reich": 2, "staerke": 50},
    "bewegung": "stich",
    "passiv": {"id": "nachhall", "chance": 0.24},
    "spezial": "wirbelwind"
  }
}
```

### Lokale Bearbeitung und Freigabe

Öffne `godot/werkstatt/inhalte.html` lokal im Browser. Wähle eine JSON-Tabelle,
suche nach der ID, ändere die Felder und speichere eine Kopie. Nur die geprüfte
Kopie an die Stelle der Quelldatei setzen. Der Editor bearbeitet vorhandene Felder.
Die Fachtests prüfen Wertebereiche und Querverweise. Die Seite hat keine Serveranbindung.

`Godot prüfen` exportiert ein Linux-Testpaket der eingecheckten Clientdaten nach
den Skripttests. Es enthält keine vollständige Welt. Die Vorschau bleibt sieben Tage
als Artefakt verfügbar. Für die Zielplattform weiterhin `Godot Inhalte` zuerst mit
`hochladen = nein` starten. Bei identischen Quellen können geprüfte Pakete aus dem
vorigen Lauf übernommen werden. Der Cache gilt auf dem Entwicklungszweig pro
Plattform, Engine und Exportkonfiguration. Ein Cachetreffer belegt keine Veröffentlichung.
Die Übersicht im Lauf zeigt die übernommenen Größen. Sämtliche Pakete durchlaufen
erneut die Codeprüfung. Live-Prüfung und Rückkehr zu einem freigegebenen Stand
sind in [ROLLBACK.md](ROLLBACK.md) beschrieben.

## Weitere Beispiele

[Stufe 5 · Werkstatt, Spielsysteme, gestaffelte Freigabe und Messung](STUFE5.md)

[Stufe 6 · Verwaltung, Überwachung und Geräteabnahme](STUFE6.md)

### Kampfdarstellung in der Admin-Welt ab dem nächsten TestFlight-Build

Die App fordert beim Kampf auf der Admin-Welt `bild=2` an. Der Server liefert je
sichtbarem Boss den aktuellen Stil und die Phase sowie für Fernangriffe die Ziel-ID.
Build 126 verwendet weiterhin die bisherige Darstellung. Für den ersten Einsatz
sind der neue Godot-Client und der zugehörige Admin-Server erforderlich.

- In `netz/formen.json` unter der Modell-ID `phase` und/oder `stil` ab Nummer 0
  eintragen. Schlüssel unter `clips` bezeichnen die bisherige Bewegung, Werte den
  Clip im selben Modell. Der Stil hat Vorrang. `angriff` ersetzt den Grundangriff,
  `kontakt` bezeichnet Sekunden ab Clipbeginn. `effekt` wählt bei einem Wechsel
  ohne explizites Serverrezept einen Eintrag aus `effekte.json`. Ein späterer
  Beitritt stellt die Haltung ohne erneuten Wechseleffekt dar.
- In `netz/flugbahnen.json` unter `gegner` die sichtbare Modell-ID verwenden.
  `bei` verzögert den Start in Sekunden, `tempo` gilt in Feldern pro Sekunde.
  `bogen` und `drift` verschieben den Scheitel nach oben und zur Seite.
  Das Ziel bleibt der Ort beim Angriff. Der Server bestimmt Treffer und Schaden.
  Bei `server` bleibt auch die Flugbahn servergesteuert.
- Für neue Geschosse ein zentriertes, skriptfreies GLB unter `godot/effekte/`
  importieren und den Pfad `res://effekte/NAME.glb` als `szene` angeben.
  `ausrichtung` ist die Vorwärtsachse (+x, -x, +z, -z). Bei fehlendem Modell
  greift `ersatz`. Vorhandene TSCN-Dateien gehören zur App. Nur Daten und
  importierte Modellressourcen nachladen. Beide JSON-Dateien gehören zu
  `client_daten`. Geänderte Modelle oder Effekte gemeinsam damit prüfen.

Für den iOS-Test den Workflow „iOS Godot-Probe“ und die Quelle auf
`codex/riftmere-stufen-1-6` bei identischem Commit setzen. Die App verwendet
`de.riftmere.app`, Riftmere, Version 2.2, Godot 4.6.2. Die Laufnummer bestimmt
beide Build-Grenzen. Der Admin-Bau archiviert die Pakete ohne Zeiger und lässt
den R2-Stand unverändert. Der Workflow lädt die App bei Erfolg zu TestFlight hoch.
Daher nur nach ausdrücklichem Auftrag starten. Vor einer späteren Paketfreigabe
beachten, dass der Admin-Kanal einen gemeinsamen Zeiger für alle Builds besitzt.
