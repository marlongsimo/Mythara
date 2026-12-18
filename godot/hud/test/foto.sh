#!/bin/bash
# Bildschirmfoto: hud/test/foto.sh <szene> <ausgabe.png> <breite> <hoehe> [de|en] [testdaten]
# Braucht Godot 4.6 (Umgebungsvariable G) und xvfb.
cd "$(dirname "$0")/../.."
timeout 90 xvfb-run -a -s "-screen 0 1600x1000x24" "${G:-godot}" --path . --audio-driver Dummy --rendering-driver opengl3 --rendering-method gl_compatibility -s res://hud/test/foto.gd -- "$@" 2>&1 | grep -E "gespeichert|SCRIPT ERROR|ERROR:|at: " | grep -v ALSA
