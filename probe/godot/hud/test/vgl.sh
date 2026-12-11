#!/bin/bash
# vgl.sh <fenster_variante> <live.png> <name> <x0> <y0> <x1> <y1> [en|de]: Foto der Godot-Szene und Vergleich mit der Live-Aufnahme (oben live, unten Godot)
cd "$(dirname "$0")/../.."
S=/tmp/claude-0/s/197972404892/scratchpad
G="${G:-$S/godot/Godot_v4.6-stable_linux.x86_64}" ./hud/test/foto.sh res://hud/test/fenster_zeigen.tscn $S/fotos/$3.png 1560 720 ${8:-en} hud:$1
python3 $S/ref2/vgl.py "$2" $S/fotos/$3.png $S/fotos/${3}_vgl.png $4 $5 $6 $7
