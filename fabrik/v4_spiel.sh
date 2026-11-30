#!/bin/bash
# Mythara Fabrik – Helden v4: alle Spieldateien in einem Lauf (Bewegungen, Stufen, Teile, Hauttexturen, Regeln, Handy-Fassungen).
#   BL=<blender-python> fabrik/v4_spiel.sh <arbeitsordner> [zielordner=img/figuren-echt3d]
# Im Arbeitsordner liegen die Zwischenstände (Bewegungen, Stufen); ins Ziel kommen held4<g>.glb, held4<g>.json, held4<g>.teile/, held4<g>.haut.<farbe>.webp
# und je Modell eine .mobil.glb. Danach im Ordner realtime: node werkzeug/modelle_komprimieren.mjs
set -e; cd "$(dirname "$0")/.."; W=$1; Z=${2:-img/figuren-echt3d}; A=fabrik/assets/helden.v4; mkdir -p $W $Z
leise(){ grep -E "^v4_|^Haut:|^teil_regeln|^mobil|Traceback|Error:" -A4 || true; }
for g in mann frau; do
  [ -f $W/$g.glb ] || $BL fabrik/v4_bewegungen.py -- $A/$g/grundkoerper/grundkoerper.glb $W/$g.glb 2>&1 | grep -E "Traceback|ZU WEIT" -A4 || true
  [ -d $W/stufen/$g ] || BL=$BL bash fabrik/v4_stufen.sh $W/stufen $g | grep -E "Traceback|Error" -A4 || true
  $BL fabrik/v4_bauen.py -- $g $W/$g.glb $Z stufen=$W/stufen 2>&1 | grep -E "^v4_bauen: (held|Kopf)|Traceback" -A6
  $BL fabrik/hautfarben.py $A/$g/grundkoerper/grundkoerper.glb $Z held4$g.haut groesse=1024 bezug=85 2>&1 | leise
  python3 - $Z held4$g <<'PY'
import json, sys
z, f = sys.argv[1:3]; j = json.load(open(f"{z}/{f}.json")); json.dump({k: {"verdeckt": v["verdeckt"], "haar": v["haar"], "bart": v["bart"]} for k, v in j["teile"].items() if "verdeckt" in v}, open(f"{z}/{f}.regeln.tmp.json", "w"))
PY
  python3 fabrik/teil_regeln.py $Z/held4$g.teile $Z/held4$g.regeln.tmp.json $Z/held4$g.glb; rm $Z/held4$g.regeln.tmp.json
  $BL fabrik/mobil_figuren.py -- $Z/held4$g.glb $Z/held4$g.teile/*.glb 2>&1 | leise | tail -3
done
