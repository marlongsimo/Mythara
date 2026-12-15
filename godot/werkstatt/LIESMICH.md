# Riftmere Werkstatt (Rolle Werkstatt)

Eigene Mac-App zum Bauen der Welt per Drag and Drop. Gleicher Godot-Code und gleiche Modelle wie die Spiel-App; die Spiel-App bleibt unberührt.

## Start
- **Mac-App:** Preset „Werkstatt macOS“ (Feature `werkstatt` → `run/main_scene.werkstatt` in `project.godot`), gebaut von `.github/workflows/werkstatt-macos.yml` (nur von Hand). Ad-hoc signiert (kein Developer-ID-Zertifikat): erstes Öffnen per Rechtsklick → Öffnen. Meldet macOS „beschädigt und kann nicht geöffnet werden“, im Terminal einmal `xattr -cr "/Applications/Riftmere Werkstatt.app"` eingeben (Pfad anpassen, falls die App woanders liegt) und erneut öffnen.
- **Entwicklung (Linux):** `godot --path godot res://werkstatt/werkstatt.tscn -- region=waldmark` (vorher `ci/daten_bauen.sh` für Modelle).
- **Selbsttest mit Bildern:** `xvfb-run godot --path godot --rendering-driver opengl3 --resolution 1600x900 res://werkstatt/werkstatt.tscn -- selbsttest bilder=/tmp/bilder [speichern]`
- **Formatprüfung:** `godot --headless --path godot -s res://werkstatt/test_format.gd` – alle Weltdateien werden Zeichen für Zeichen gleich zurückgeschrieben.

## Dateien
| Datei | Aufgabe |
|---|---|
| `werkstatt.gd` | lädt `main.tscn` (ohne Server) als Hintergrund, blendet Held/Gegner/Spiel-HUD aus, bearbeitbare Objekte der Region, Auswahl, Ziehen, Rückgängig |
| `modelle.gd` | Modell je Objektart wie im Spiel (Gebäude mit Dach getrennt, Kleinteile, Bibliothek, glb, sonst Platzhalter) |
| `kamera.gd` | Flugkamera (Maus, Trackpad, Tasten) |
| `oberflaeche.gd` | Leiste, Palette, Vorlagen, Eigenschaften, Prüfungen, Aktualisieren/Veröffentlichen |
| `wege.gd` | Wege als Linien (Hilfslinien nur in `user://werkstatt/wege.json`), ins Spiel kommt der Weg als Bodenzeichen in `gelaende.txt` |
| `boden.gd` | Boden malen in `realtime/welt/regionen/<r>/gelaende.txt` |
| `pruefungen.gd` | Schnellprüfungen (Wasser, Haus, Türen, Wege, Dreiecke je Chunk) |
| `quelle.gd` | Weltquellen lesen/schreiben im Stil der vorhandenen Dateien |
| `github.gd` | Aktualisieren (öffentliches Repo, ohne Anmeldung), Anmeldung (Device Flow oder Token im Schlüsselbund), PR anlegen |

## Regeln
- Speichern nur in die vorhandenen Weltformate unter `realtime/welt`. Keine neuen Formate ohne Leitstelle.
- Keine Geheimnisse in Dateien: die GitHub-Anmeldung liegt nur im macOS-Schlüsselbund. Standard ist ein Fine-grained Token nur für dieses Repo (Contents, Pull requests). Später eine **GitHub App** (keine OAuth App, die bräuchte `public_repo` = alle öffentlichen Repos) mit Device Flow, nur auf diesem Repo installiert; ihre Client-ID ist öffentlich (Variable `WERKSTATT_GITHUB_CLIENT_ID`).
- Keine Castle-Grounds-Dateien. `werkstatt/` liegt in keinem Inhaltspaket (`ci/pakete_bauen.py`, AUSSCHLUSS_ORDNER).
- Veröffentlichen legt `claude/werkstatt-<datum>-<zeit>` an und stellt einen PR gegen `feature/realtime-engine`; die Integration prüft, der Nutzer gibt frei.

## Absprachen (15.12.)
- **Welt:** Die Werkstatt schreibt nur Quellen (`regionen/<r>/objekte.json`, `gelaende.txt`). Neue Objekte heißen `ws_<Nummer>` (kein Welt-Skript löscht dieses Präfix). Erzeugte Dateien (`orte_wegenetz.json`, `wegenetz.json`, `gegnerplaetze.json` …) werden nur angezeigt.
- **Godot-Lead:** Einstieg per Feature-Tag und Ausschluss aus den Inhaltspaketen freigegeben; eigene Workflows, `godot-inhalte.yml` bleibt unberührt.
- **Offen:** automatischer Schritt „Welt backen → Godot-Daten → Pakete“ nach dem Merge (Vorschlag liegt bei Godot-Lead). Bis dahin wird „Veröffentlichen“ nicht genutzt.
