#!/bin/bash
# Mythara Fabrik – Helden v4: die drei Grundsets (Plattenpanzer, Waldläufer, Magier) von Mann und Frau in allen Stufen einfärben.
#   BL=<blender-python> fabrik/v4_stufen.sh <zielordner> [mann|frau] [set]
# Schreibt <ziel>/<mann|frau>/<set>/<stufe>.glb. Gefärbt werden nur Kopf, Brust und Beine (Hände und Füße kommen vom Grundkörper).
# Die Dateien sind erzeugt (aus quelle.glb + fabrik/seltenheit.py) und werden nicht committet.
set -e; cd "$(dirname "$0")/.."; Z=$1; WER=${2:-mann frau}; NUR=$3; A=fabrik/assets/helden.v4
for g in $WER; do
  e=""; [ $g = frau ] && e="_F"
  for zeile in "nahkampf/plattenpanzer PlateIron stark=1" "fernkampf/waldlaeufer Ranger art=leder beschlag_l=75" "magie/magier Magier art=stoff"; do
    set -- $zeile; weg=$1; n=$2; shift 2; s=${weg#*/}
    [ -n "$NUR" ] && [ "$NUR" != "$s" ] && continue
    mkdir -p $Z/$g/$s
    for stufe in gewoehnlich selten episch legendaer mythisch; do
      q=$A/$g/ruestung/$weg/quelle.glb
      for teil in Helmet UpperBody LowerBody; do
        $BL fabrik/seltenheit.py $q $Z/$g/$s/$stufe.glb $stufe bild=${n}_${teil}_BaseColor "$@" 2>&1 | grep -E "Bereiche|Error|Traceback" | sed "s|^|$g $s $stufe $teil: |"; q=$Z/$g/$s/$stufe.glb
      done
    done
  done
done
