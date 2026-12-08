#!/bin/zsh
# Neuer NPC-Baukasten: baut, riggt und exportiert alle Rezepte aus rezepte.json:  ./alle.sh [name ...]
cd "$(dirname "$0")"; B=/Applications/Blender.app/Contents/MacOS/Blender
namen=("$@"); [ ${#namen} -eq 0 ] && namen=($(python3 -c "import json;print(' '.join(json.load(open('rezepte.json'))))"))
for n in $namen; do
  $B -b --python bau_npc.py -- $PWD/rezepte.json $n $PWD/$n.modell.blend 2>&1 | grep -E "Error|Modell"
  $B -b $n.modell.blend --python rig_npc.py -- $PWD/$n.blend 2>&1 | grep -E "Error|geschrieben"
  $B -b $n.blend --python ../boss3d/rabenkoenig/export.py -- $n.blend npc.$n.glb echtzeit=1 webp 2>&1 | grep -iE "Error|glb|geschrieben" | tail -2
  rm -f $n.modell.blend1 $n.blend1
done
