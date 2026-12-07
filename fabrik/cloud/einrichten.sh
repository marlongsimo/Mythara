#!/bin/bash
# Mythara Fabrik – Figuren-Werkstatt in der Cloud (Ausweichmöglichkeit zum Mac, kleine Änderungen an Modellen und Animationen).
# Richtet Blender (pip-bpy 5.3.0 = wie auf dem Mac, ohne Oberfläche) und die Node-Werkzeuge ein und macht einen Probelauf. Ändert nichts im Repo.
#   Aufruf im Repo-Wurzelordner:  bash fabrik/cloud/einrichten.sh [werkzeugordner=../werkzeug-cloud] [--ohne-probe]
# Danach:  export BL=<werkzeugordner>/bl/bin/python  und  export PATH=<werkzeugordner>/npm/node_modules/.bin:$PATH
# Stand/Bundle holen:  bash fabrik/cloud/einrichten.sh --bundle <datei.bundle>   (spielt die Zweige des Bundles als lokale Zweige ein)
set -e
REPO=$(cd "$(dirname "$0")/../.." && pwd)
W=${1:-$REPO/../werkzeug-cloud}; [ "${1:0:2}" = "--" ] && W=$REPO/../werkzeug-cloud
if [ "$1" = "--bundle" ]; then cd "$REPO"; git bundle verify "$2" >/dev/null; git fetch -q "$2" '+refs/heads/*:refs/heads/*' 2>&1 | tail -2; echo "Zweige aus dem Bundle:"; git bundle list-heads "$2"; exit 0; fi
mkdir -p "$W"; W=$(cd "$W" && pwd)
BPY=5.3.0   # gleiche Hauptversion wie auf dem Mac (Blender 5.3); andere Fassungen nur nach Probelauf
if [ ! -x "$W/bl/bin/python" ] || ! "$W/bl/bin/python" -c "import bpy,sys;sys.exit(bpy.app.version_string!='$BPY')" 2>/dev/null; then
  echo "• Blender (bpy $BPY) einrichten …"; python3 -m venv "$W/bl"; "$W/bl/bin/pip" install -q "bpy==$BPY" pillow scipy numpy
fi
if [ ! -d "$W/npm/node_modules/@gltf-transform" ]; then
  echo "• Node-Werkzeuge (gltf-transform, meshoptimizer) …"; mkdir -p "$W/npm"; (cd "$W/npm" && { [ -f package.json ] || npm init -y >/dev/null; } && npm i --silent @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/cli@4 meshoptimizer)
fi
# Handprüfung braucht die Node-Pakete neben der Datei: Kopie im Werkzeugordner
cp "$REPO/fabrik/haende_umhaengen.mjs" "$W/npm/haende_umhaengen.mjs"
echo "BL=$W/bl/bin/python"; echo "PATH-Zusatz: $W/npm/node_modules/.bin"
[ "$1" = "--ohne-probe" ] || [ "$2" = "--ohne-probe" ] && exit 0
echo "• Probelauf (schreibt nur nach /tmp/figuren-probe) …"; P=/tmp/figuren-probe; mkdir -p $P
export PATH="$W/npm/node_modules/.bin:$PATH"
H=$REPO/img/figuren-echt3d/held4mann.glb
[ -f "$H" ] || { echo "held4mann.glb fehlt – falscher Zweig?"; exit 1; }
gltf-transform copy "$H" $P/held4mann.entpackt.glb >/dev/null 2>&1          # Blender liest kein Meshopt
(cd "$W/npm" && node haende_umhaengen.mjs pruefen "$H")
"$W/bl/bin/python" "$REPO/fabrik/cloud/testbild.py" -- $P/held4mann.entpackt.glb $P/testbild.png ruhe 2>&1 | grep -E "^testbild|Traceback|Error" || true
[ -s $P/testbild.png ] && echo "OK: Testbild $P/testbild.png" || { echo "FEHLER: kein Testbild"; exit 1; }
