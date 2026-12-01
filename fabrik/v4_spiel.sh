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
  AUGEN=; [ -f $A/$g/grundkoerper/augen.png ] && AUGEN=augen=$A/$g/grundkoerper/augen.png   # #219: gemalte offene Augen (fabrik/augen_malen.py)
  $BL fabrik/hautfarben.py $A/$g/grundkoerper/grundkoerper.glb $Z held4$g.haut groesse=1024 bezug=85 $AUGEN 2>&1 | leise
  python3 - $Z held4$g <<'PY'
import json, sys
z, f = sys.argv[1:3]; j = json.load(open(f"{z}/{f}.json")); json.dump({k: {"verdeckt": v["verdeckt"], "haar": v["haar"], "bart": v["bart"]} for k, v in j["teile"].items() if "verdeckt" in v}, open(f"{z}/{f}.regeln.tmp.json", "w"))
PY
  python3 fabrik/teil_regeln.py $Z/held4$g.teile $Z/held4$g.regeln.tmp.json $Z/held4$g.glb; rm $Z/held4$g.regeln.tmp.json
  # Trainingsbogen: Einsteiger (wie geliefert) und Wachbogen – ohne Stufen (Entscheidung des Nutzers)
  QB=$A/waffen/fernkampf/trainingsbogen/quelle.glb; mkdir -p $W/bogen; BOGEN="$QB:waffe.bogen.jagd"
  [ -f $W/bogen/wache.glb ] || $BL fabrik/v4_bogen_stufen.py -- $QB $W/bogen/wache.glb wache 2>&1 | grep -E "Traceback" -A5 || true
  BOGEN="$BOGEN,$W/bogen/wache.glb:waffe.bogen.wache"
  # Kurz- und Langbogen aus dem Trainingsbogen (Entscheidung des Nutzers: lösen die Mondbögen aus v3 in allen Stufen ab); Datei ohne Stufe = selten
  for art in "kurz 0.85" "lang 1.3"; do set -- $art
    for a in gewoehnlich selten episch legendaer mythisch; do
      [ -f $W/bogen/$1.$a.glb ] || $BL fabrik/v4_bogen_stufen.py -- $QB $W/bogen/$1.$a.glb $a laenge=$2 2>&1 | grep -E "Traceback" -A5 || true
      [ $a = selten ] && BOGEN="$BOGEN,$W/bogen/$1.$a.glb:waffe.mondbogen.$1" || BOGEN="$BOGEN,$W/bogen/$1.$a.glb:waffe.mondbogen.$1.$a"
    done
  done
  # Waffen, Schilde, Umhänge von Helden v3 auf das neue Skelett (Meshopt vorher entpacken)
  mkdir -p $W/v3teile/$g
  for f in img/figuren-echt3d/base${g}3d.teile/*.glb; do n=$(basename $f)
    case $n in *.mobil.glb) continue;; waffe.*|schild.*|ruestung.umhang.*) [ -f $W/v3teile/$g/$n ] || npx -y @gltf-transform/cli@4 dequantize $f $W/v3teile/$g/$n >/dev/null 2>&1;; esac
  done
  $BL fabrik/v4_waffen.py -- $g $Z/held4$g.glb $W/v3teile/$g $Z/held4$g.teile bogen=$BOGEN 2>&1 | grep -E "^v4_waffen|Traceback" -A6
  # Standardwaffen, Schild, Werkzeuge: neue Modelle des Nutzers ersetzen die aus v3 (Entscheidung des Nutzers 30.11.)
  $BL fabrik/v4_waffen_neu.py -- $g $Z/held4$g.glb $A/waffen/standard $Z/held4$g.teile einzel=$A/waffen/einzel 2>&1 | grep -E "^v4_waffen_neu: [0-9]|Traceback" -A6
  python3 - $Z held4$g img/figuren-echt3d/base${g}3d.json <<'PY'
import json, os, sys
z, f, alt = sys.argv[1:4]; j = json.load(open(f"{z}/{f}.json")); a = json.load(open(alt))["teile"]; n = 0
for tid, e in a.items():
    if e.get("art") == "starr" and os.path.exists(f"{z}/{f}.teile/{tid}.glb"):
        st = [s for s in ("training", "gewoehnlich", "selten", "episch", "legendaer", "mythisch") if os.path.exists(f"{z}/{f}.teile/{tid}.{s}.glb")]
        j["teile"][tid] = {"art": "starr", "platz": e["platz"], "bewegungen": e.get("bewegungen", []), "datei": f"{f}.teile/{tid}.glb", **({"stufen": st} if st else {}),
                           **{k: e[k] for k in ("verdeckt", "haar", "bart") if k in e}}; n += 1
json.dump(j, open(f"{z}/{f}.json", "w"), ensure_ascii=False, indent=1); print("v4_spiel:", n, "starre Teile aus v3 ins Verzeichnis von", f)
PY
  $BL fabrik/mobil_figuren.py -- $Z/held4$g.glb $Z/held4$g.teile/*.glb 2>&1 | leise | tail -3
  for f in $Z/held4$g.teile/waffe.bogen.jagd*.glb $Z/held4$g.teile/waffe.bogen.wache.glb $Z/held4$g.teile/waffe.mondbogen.*.glb $Z/held4$g.teile/waffe.sternarmbrust*.glb $Z/held4$g.teile/waffe.bogen.hartwig.glb $Z/held4$g.teile/waffe.seelenbogen.glb; do case $f in *.mobil.glb) ;; *) cp $f ${f%.glb}.mobil.glb;; esac; done   # Bögen mit Spann-Form: klein genug, nicht ausdünnen (die Form ginge verloren)
done
