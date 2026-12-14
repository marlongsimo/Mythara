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
