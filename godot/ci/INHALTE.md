# Nachladbare Inhalte (ohne neuen Build)

Neue Modelle, Welt, Gebäude, Texturen und Client-Daten kommen ohne App-Update in die App: als **Ressourcenpakete (.pck, kein Code)** aus R2.

## Ablauf
1. **Quellen** wie bisher im Repo (`img/figuren-echt3d/…`, `img/objekte3d/…`, `realtime/welt/…`, `godot/daten/…`). Der Datenbau (`ci/daten_bauen.sh`) macht daraus die Godot-Dateien (`godot/modelle`, `godot/haus`, `godot/daten`, …).
2. **`ci/pakete.json`** teilt die Dateien in Pakete (erste passende Zeile gewinnt). Kleine Änderungen = kleine Pakete: ein neues Paket vor das passende allgemeine setzen.
3. **`ci/pakete_bauen.py --plattform <ios|android|windows|macos>`** schreibt je Paket ein Export-Preset, ruft `godot --export-pack` auf, **säubert** das Paket (`ci/pckwerk.py`: Godot packt Projekteinstellungen und die Autoload-Skripte zwangsläufig mit ein – sie werden entfernt), benennt es nach dem Inhalt (`<name>.<sha8>.pck`), schreibt `manifest.<plattform>.<version>.json` (Godot-Version, Datei, Größe, SHA-256) und den Zeiger `aktuell.json`.
4. **`ci/pck_pruefen.py`** bricht ab, wenn ein Paket Skripte, Bibliotheken, Projekteinstellungen oder `.tscn/.tres` enthält (Apple-Bedingung).
5. **Workflow `godot-inhalte.yml`** (von Hand): baut alle vier Plattformen, lädt auf Wunsch nach R2 (`godot/<plattform>/<version>/…`, nie überschreiben, nur der Zeiger `godot/<plattform>/aktuell.json` wird ersetzt – zuletzt).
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
- **Vergleich in der CI (17.12.):** Die GitHub-Läufer erreichen die öffentliche Adresse nicht (Cloudflare 403). Dafür setzt die CI `INHALTE_VERGLEICH=<Ordner>` mit dem veröffentlichten Stand wie in R2: `<plattform>/aktuell.json` und `<plattform>/<version>/manifest.<plattform>.<version>.json`, Pakete optional. Liegt ein übernommenes Paket nicht im Ordner, steht es in `<aus>/<plattform>/<version>/uebernehmen.json` (`datei`, `von`). Der Upload muss es dann in R2 serverseitig von `godot/<plattform>/<von>/<datei>` nach `godot/<plattform>/<version>/<datei>` kopieren, vor dem Zeiger.
- **Erster Lauf:** Ältere Manifeste haben noch keine `quelle`, darum meldet der erste Lauf nach der Umstellung noch alle Pakete als neu. Erst ab dem zweiten Lauf zeigt „neu“ die echten Änderungen.
