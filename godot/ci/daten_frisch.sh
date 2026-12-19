#!/usr/bin/env bash
# Prüfung „Godot-Daten frisch“ (Aufräumen 18.12., Leitstelle): alle Erzeuger laufen lassen und prüfen, dass nichts Erzeugtes veraltet eingecheckt ist.
# Aufruf aus godot/:  bash ci/daten_frisch.sh [--welt]      (braucht node und realtime/node_modules; --welt zusätzlich python3 mit numpy/Pillow)
#   - netz/werkzeug/*.mjs (App-Daten), hud/werkzeug/*.mjs (Questbuch, Questtexte), ci/stationen_neu.sh (Stationen, Bank, Karte)
#   - mit --welt: realtime/werkzeug/welt/drei.mjs und bauen_welt.py (Oberwelt und Untergrund)
# Danach: git diff --exit-code godot/ – Ausgabe 1 mit Liste der veralteten Dateien. Beheben: dasselbe lokal laufen lassen und die Änderungen committen.
set -euo pipefail
cd "$(dirname "$0")/.."
WELT=0; [ "${1:-}" = "--welt" ] && WELT=1
for f in netz/werkzeug/*.mjs; do node "$f" > /dev/null; done
for f in hud/werkzeug/*.mjs; do node "$f" > /dev/null; done
# Sammelstellen aus denselben IDs und Positionen wie auf dem Server, ohne Modellexport.
node export/skilling_dump.mjs welt/skilling_quelle.json
python3 bauen_skilling.py --nur-daten
node export/ausruestung_dump.mjs welt/ausruestung_quelle.json
python3 bauen_ausruestung.py --nur-daten
bash ci/stationen_neu.sh > /dev/null
if [ "$WELT" = 1 ]; then
  (cd ../realtime && node werkzeug/welt/drei.mjs > /dev/null)
  python3 bauen_welt.py ../echtzeit/welt3d > /dev/null
  python3 bauen_welt.py ../echtzeit/welt3d untergrund > /dev/null
fi
# nur Dateien unter godot/ zählen (stationen_neu.sh schreibt auch in realtime/welt – das prüft die Welt-Pipeline)
if ! git diff --quiet -- . ; then
  echo "::error::Erzeugte Godot-Daten sind veraltet. Lokal: bash godot/ci/daten_frisch.sh$( [ $WELT = 1 ] && echo ' --welt') und die Änderungen committen."
  git diff --stat -- . | tail -40
  exit 1
fi
python3 ci/klickflaechen_pruefen.py
echo "Godot-Daten frisch."
