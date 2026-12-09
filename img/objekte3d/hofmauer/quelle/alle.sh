#!/bin/zsh
# Hofmauer-Baukasten komplett neu bauen: Teile + Texturen -> Farbvarianten -> Bilder -> Zip
set -e
cd "$(dirname "$0")"
B=/Applications/Blender.app/Contents/MacOS/Blender
FF=../node_modules/ffmpeg-static/ffmpeg
FONT=/System/Library/Fonts/Supplemental/Arial.ttf
TMP=bilder_tmp; mkdir -p $TMP

$B -b --python bau.py 2>&1 | grep -E "^TEIL|Error|Traceback" || true
python3 faerben.py

# Texturen auch als webp
for p in texturen/*.png; do $FF -y -loglevel error -i $p -lossless 1 ${p:r}.webp; done

# Szene in vier Farben (2 x 2)
for v in grau verputzt sandstein lehm; do
  $B -b --python bild.py -- szene $v $TMP/s_$v.png >/dev/null 2>&1
  $FF -y -loglevel error -i $TMP/s_$v.png -vf "drawtext=fontfile=${FONT}:text='${v}':x=24:y=20:fontsize=40:fontcolor=white:borderw=3:bordercolor=black@0.6" $TMP/sl_$v.png
done
$FF -y -loglevel error -i $TMP/sl_grau.png -i $TMP/sl_verputzt.png -i $TMP/sl_sandstein.png -i $TMP/sl_lehm.png \
  -filter_complex "[0][1][2][3]xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0" szene.png

# Teile-Übersicht (5 x 3, letztes Feld leer) mit Dreieckszahl
$B -b --python bild.py -- teile $TMP >/dev/null 2>&1
ins=(); i=0
for t in $(python3 -c "import json;print(' '.join(json.load(open('dreiecke.json'))))"); do
  n=$(python3 -c "import json;print(json.load(open('dreiecke.json'))['$t'])")
  $FF -y -loglevel error -i $TMP/teil_$t.png -vf "pad=520:580:0:0:color=0x2b2f36,drawtext=fontfile=${FONT}:text='${t}  -  ${n} Dreiecke':x=(w-text_w)/2:y=532:fontsize=26:fontcolor=white" $TMP/tl_$i.png
  ins+=(-i $TMP/tl_$i.png); i=$((i+1))
done
lay=""; for k in $(seq 0 12); do c=$((k%5)); r=$((k/5)); lay="$lay|$((c*520))_$((r*580))"; done
$FF -y -loglevel error ${ins[@]} -filter_complex "xstack=inputs=13:fill=0x2b2f36:layout=${lay:1}" teile.png

# Farbvarianten (gleiche glb, nur Bilder getauscht)
$B -b --python bild.py -- farben $TMP >/dev/null 2>&1
fl=()
for v in grau sandstein dunkelstein rotziegel moosig verputzt lehm; do
  $FF -y -loglevel error -i $TMP/farbe_$v.png -vf "drawtext=fontfile=${FONT}:text='${v}':x=20:y=16:fontsize=34:fontcolor=white:borderw=3:bordercolor=black@0.6" $TMP/fl_$v.png
  fl+=(-i $TMP/fl_$v.png)
done
$FF -y -loglevel error -i texturen/stein_verputzt.png -i texturen/farben_verputzt.png -filter_complex "[1]scale=180:180:flags=neighbor[a];[0]scale=360:360:flags=neighbor[b];color=c=0x2b2f36:s=900x560[bg];[bg][b]overlay=60:100[t];[t][a]overlay=480:100,drawtext=fontfile=${FONT}:text='stein_<variante>.png   farben_<variante>.png':x=60:y=490:fontsize=26:fontcolor=white" -frames:v 1 $TMP/tafel.png
$FF -y -loglevel error ${fl[@]} -i $TMP/tafel.png -filter_complex "xstack=inputs=8:layout=0_0|900_0|1800_0|2700_0|0_560|900_560|1800_560|2700_560" farben.png

rm -f Hofmauer_Baukasten.zip
zip -qr Hofmauer_Baukasten.zip teile varianten texturen szene.png teile.png farben.png LIESMICH.md dreiecke.json bau.py faerben.py bild.py alle.sh
rm -rf $TMP
echo fertig
