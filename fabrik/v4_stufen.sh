#!/bin/bash
# Mythara Fabrik – Helden v4: die drei Grundsets (Plattenpanzer, Waldläufer, Magier) von Mann und Frau in allen Stufen einfärben.
#   BL=<blender-python> fabrik/v4_stufen.sh <zielordner> [mann|frau] [set]
# Schreibt <ziel>/<mann|frau>/<set>/<stufe>.glb (fabrik/v4_stufe.py). Die Dateien sind erzeugt und werden nicht committet.
set -e; cd "$(dirname "$0")/.."; Z=$1; WER=${2:-mann frau}; NUR=$3; A=fabrik/assets/helden.v4
for g in $WER; do
  for weg in nahkampf/plattenpanzer fernkampf/waldlaeufer magie/magier; do
    s=${weg#*/}; [ -n "$NUR" ] && [ "$NUR" != "$s" ] && continue
    mkdir -p $Z/$g/$s
    for stufe in gewoehnlich selten episch legendaer mythisch; do
      $BL fabrik/v4_stufe.py -- $A/$g/ruestung/$weg/quelle.glb $Z/$g/$s/$stufe.glb $stufe 2>&1 | grep -E "^v4_stufe|Error|Traceback" | sed "s|^|$g $s: |"
    done
  done
done
