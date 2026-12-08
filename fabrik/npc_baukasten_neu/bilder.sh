#!/bin/zsh
# Erzeugt standbild.png, ansichten.png, vergleich.png, posen.png und npc-vorschau.mp4 (nach ./alle.sh)
cd "$(dirname "$0")"; B=/Applications/Blender.app/Contents/MacOS/Blender; FF=../node_modules/ffmpeg-static/ffmpeg
T=$(mktemp -d); NPC=(schmied marktfrau baeuerin wanderer haendler wache_dorf); ALT=(schmied marktfrau baeuerin wanderer)
bild() { $B -b $1 --python bild.py -- $2 ${@:3} >/dev/null 2>&1 }
stapel() { local out=$1; shift; local ins=(); for f in $@; do ins+=(-i $f); done; $FF -y -loglevel error $ins -filter_complex hstack=$# $out }
# Standbild: alle sechs
for n in $NPC; do bild $n.blend $T/s_$n.png; done; stapel standbild.png $T/s_*.png(on)
# Ansichten: nackter Mann/Frau vorn + seitlich + Gesicht
python3 -c "import json;json.dump({'mann':{'teile':[],'frisur':'glatze'},'frau':{'koerper':'frau','teile':[],'frisur':'glatze'}},open('$T/nackt.json','w'))"
for k in mann frau; do
  $B -b --python bau_npc.py -- $T/nackt.json $k $T/$k.blend 2>&1 | grep -E "Modell"
  bild $T/$k.blend $T/a_${k}1.png az=0; bild $T/$k.blend $T/a_${k}2.png az=90; bild $T/$k.blend $T/a_${k}3.png az=-20 d=0.75 z=1.62 h=800 el=3
done
for k in mann frau; do stapel $T/ar_$k.png $T/a_${k}1.png $T/a_${k}2.png $T/a_${k}3.png; done
$FF -y -loglevel error -i $T/ar_mann.png -i $T/ar_frau.png -filter_complex vstack=2 ansichten.png
# Vergleich: oben alter Baukasten (2,9 m), unten neu
for n in $ALT; do bild ../npc_baukasten/$n.blend $T/v0_$n.png d=4.9 z=1.48; bild $n.blend $T/v1_$n.png; done
stapel $T/v0.png $T/v0_{schmied,marktfrau,baeuerin,wanderer}.png; stapel $T/v1.png $T/v1_{schmied,marktfrau,baeuerin,wanderer}.png
$FF -y -loglevel error -i $T/v0.png -i $T/v1.png -filter_complex vstack=2 vergleich.png
# Posen: je NPC eine Bewegung
P=(schmied:ruhe:1 marktfrau:gehen:9 baeuerin:reden:30 wanderer:gehen:25 haendler:reden:50 wache_dorf:winken:24); i=0
for x in $P; do a=(${(s/:/)x}); mkdir -p $T/p$i; $B -b $a[1].blend --python posen.py -- $T/p$i $a[2]:$a[3] -30 >/dev/null 2>&1; i=$((i+1)); done
stapel posen.png $T/p{0..5}/00.png
# Video 480x480: jeder NPC geht und winkt
for n in $NPC; do $B -b $n.blend --python vorschau_anim.py -- $T/f_$n b=480 h=480 z=0.95 d=3.1 folge=gehen,winken >/dev/null 2>&1; done
k=0; mkdir -p $T/alle; for n in $NPC; do for f in $T/f_$n/*.png(on); do mv $f $T/alle/$(printf %05d $k).png; k=$((k+1)); done; rm -rf $T/f_$n; done
$FF -y -loglevel error -framerate 24 -i $T/alle/%05d.png -c:v libx264 -pix_fmt yuv420p -crf 23 npc-vorschau.mp4
rm -rf $T; ls -la standbild.png ansichten.png vergleich.png posen.png npc-vorschau.mp4
