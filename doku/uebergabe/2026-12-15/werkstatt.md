# Übergabe Werkstatt (15.12.2026) → „Welt & Werkstatt“

## 1. Aufbau und wichtige Dateien
Die Riftmere Werkstatt ist eine eigene Mac-App (Godot 4.6.2, Feature-Tag `werkstatt`, Preset „Werkstatt macOS“). Sie lädt `main.tscn` ohne Server als Hintergrund und legt die Bearbeitung darüber. Alles liegt in `godot/werkstatt/`:
- `werkstatt.gd`: Kern (Region laden, Objekte, Rückgängig, Eingaben, **Selbsttest**). Wechselt per Klick oder beim Fliegen über die Grenze automatisch das Gebiet; „Anhängen“ (Taste T).
- `oberflaeche.gd`: Oberfläche (Reiterleiste links, „So geht’s“, Eigenschaften rechts, Palette mit Gruppen und Filter „nur neue Teile“).
- `quelle.gd`: Lesen und Schreiben **nur in den vorhandenen Formaten** (Zeilen-Treue, `objekt_zeilen`, `python_json`). „Offen“ zählt nur echte Änderungen.
- Reiter-Module: `wege.gd`, `boden.gd`, `hoehe.gd` (Gelände/Wasser), `lager.gd` (radius/wandern/leine, Wegwarnung), `npcs.gd`, `skilling.gd` (Rohstoffe **und** Stationen: setzen, verschieben, löschen, ws_-Kennungen, Verweis-Warnung).
- Hintergrund folgt den Werkstatt-Daten: `skilling.gd` `spiel_spiegeln` (Rohstoffe, Werkstätten, Bank) statt Godot-Schnappschuss; keine Offline-Gegner.
- `github.gd` (Aktualisieren/Veröffentlichen, GitHub-App-Anmeldung, Token nur im Schlüsselbund), `modelle.gd` + `modelle_roh.py` (meshopt-Modelle für die Laufzeit entpacken), `boden3d.gd` (Bodenbaukasten, standardmäßig aus), `test_format.gd`, `LIESMICH.md`.
- Workflow: `.github/workflows/werkstatt-macos.yml` (Bau, Ad-hoc-Signatur, Release „werkstatt“).

## 2. Was gilt (Entscheidungen des Nutzers)
- Nur in vorhandene Weltformate schreiben; neue Formate legt Systeme/Welt fest (stationen_orte, skilling/stationen_verweise, raster.laenge, gruppe).
- Palette zeigt standardmäßig nur neue Teile (je Modell ein Eintrag); „Alte Teile zeigen“ als Schalter.
- Boden: bisheriger Boden, der neue nur per Schalter.
- Stationen = Modelle aus #473; Bankgebäude gibt es nicht mehr (nur Bankschalter). Stufe im Lager ausgeblendet.
- Keine Vorschaubilder (Nutzer: „Ne“), kein Linien-Werkzeug für Mauern (später).

## 3. Offen
- **Haus-Generator** (nächster Auftrag).
- **Nahtloses Bearbeiten mehrerer Regionen** zurückgestellt (Wort des Nutzers); jetzt nur automatischer Gebietswechsel.
- **Mauer ziehen** später.
- **Veröffentlichen** nie live getestet (GitHub-App, Client-ID `Iv23liS9V2DyasaSRDyl` öffentlich in `github_client.json`).
- Godot-Spiel zeigt Werkstatt-Änderungen erst nach Neubau des Godot-Schnappschusses (`godot/daten/welt`, `haus/kleinteile`) – Sache der Godot-Lead.

## 4. Stolperfallen
- **Release:** `werkstatt-macos.yml` mit `release=ja`; Link `…/releases/download/werkstatt/Riftmere-Werkstatt-Mac.zip`. Ohne Ad-hoc-Signatur + `ditto` meldet macOS „beschädigt“ (Abhilfe: `xattr -cr`).
- Neue Basisdateien für die App müssen in die Liste `welt.txt` im Workflow (z. B. `config.ts`, `huellen.json`).
- **Format-Test:** `godot --headless --path godot -s res://werkstatt/test_format.gd` muss „verschieden: 0“ melden.
- **Selbsttest:** `xvfb-run … res://werkstatt/werkstatt.tscn -- selbsttest speichern bilder=<ordner>`; nach neuen Spielskripten erst `--import` (sonst „Identifier not found“).
- **Region laden:** bearbeitet wird nur die geladene Region; gebackene Teile werden per Art+Lage ausgeblendet (Palisaden: alle als `dorf_palisade_01` in Godot).
- Squash-Merges: eigene Zweige danach vom neuen feature aus neu anlegen; Konflikte durch `feature` einmergen, nie force-push.

## 5. Offene Zweige
Keine offenen Werkstatt-PRs; alle Zweige `claude/werkstatt-*` sind gemergt (Squash) und können weg. Diese Übergabe: Zweig `claude/werkstatt-uebergabe`.
