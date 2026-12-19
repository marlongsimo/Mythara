#!/usr/bin/env bash
# Gemeinsamer Daten- und Modellbau für alle Export-Fassungen (Android, macOS, Windows). Läuft in godot, braucht $GODOT (Pfad zur Godot-Datei),
# python3 mit pillow/numpy, node 22 (Weltdaten), gltf-transform (wird bei Bedarf per npm geholt). Entspricht den Schritten „Daten und Modelle bauen“,
# „Seiten-Pakete entfernen“ und der Ansichtsprüfung in .github/workflows/ios-godot-probe.yml (Godot-HUD, ohne WebView).
set -euo pipefail
: "${GODOT:?GODOT (Pfad zur Godot-Datei) fehlt}"
python3 -m pip install --quiet pillow numpy
if ! command -v gltf-transform >/dev/null 2>&1 && [ -z "${GLTF_TRANSFORM:-}" ]; then
  npm install --silent --no-save --prefix "${RUNNER_TEMP:-/tmp}/gt" @gltf-transform/cli
  export GLTF_TRANSFORM="${RUNNER_TEMP:-/tmp}/gt/node_modules/.bin/gltf-transform"
fi
python3 bauen_daten.py
python3 bauen_gegner.py
python3 bauen_skilling.py
python3 bauen_ausruestung.py
python3 bauen_ton.py
python3 bauen_modern.py
python3 bauen_texturen.py
python3 bauen_klar_texturen.py
python3 bauen_stilmodelle.py   # neue Objektmodelle (Palisaden, Zäune, Bäume, Props) nach modelle/stil/obj – sonst fehlen sie im Paket stil_objekte
python3 bauen_glb.py   # übrige glb-Objektmodelle aus daten/welt/objekte.json (Bauteile, Tore, Hecken …) nach modelle/ – lief bisher nirgends
(cd haus && python3 props_klar.py . && python3 bauten_klar.py bauten && python3 kleinteile_klar.py kleinteile && python3 sperren.py && python3 pruefen_zubehoer.py)
# Gegnerbilder für die Jagdaufträge (Etappe 1, hud/fenster_jagd.gd): die Wiki-Bilder des Web-Spiels (img/wiki/gegner) – erzeugt, nicht eingecheckt
mkdir -p hud/bilder/gegner && cp ../img/wiki/gegner/*.webp hud/bilder/gegner/
"$GODOT" --headless --path . --import
"$GODOT" --headless --path . -s ci/angriffsclips_pruefen.gd
# Skript-Prüfung: ein Parse-Fehler in einem Skript lässt das Spiel nach „Ins Spiel“ abstürzen – dann abbrechen
LOG="${RUNNER_TEMP:-/tmp}/skript.log"
for a in "offline" "offline n=0"; do
  "$GODOT" --headless --path . --quit-after 60 -- $a > "$LOG" 2>&1 || true
  if grep -E "SCRIPT ERROR: Parse Error|SCRIPT ERROR: Compile Error" "$LOG"; then echo "Skriptfehler (Skript-Prüfung)"; exit 1; fi
done
# Vollständigkeitsprüfung: jede Gegner-/NPC-Art braucht ein ladbares Modell
"$GODOT" --headless --path . -s pruefe_modelle.gd 2>&1 | tee "${RUNNER_TEMP:-/tmp}/modelle.log" | grep -E "MODELLPRUEFUNG|FEHLT" || true
if grep -q "FEHLT" "${RUNNER_TEMP:-/tmp}/modelle.log"; then echo "Modelle fehlen (Vollständigkeitsprüfung)"; exit 1; fi
# Ansicht: Godot-HUD (die WebView ist abgeschafft), Startszene start.tscn
if ! grep -q 'run/main_scene="res://start.tscn"' project.godot; then echo "Startszene ist nicht start.tscn"; exit 1; fi
echo "ANSICHT=spiel (Godot-HUD, keine WebView, Startszene $(grep run/main_scene project.godot))"
