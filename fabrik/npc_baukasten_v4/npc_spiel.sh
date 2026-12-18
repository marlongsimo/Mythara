#!/usr/bin/env bash
# NPC-Baukasten v4: alle NPCs für das Spiel in einem Lauf (Stand 12.12.2026).
#   Voraussetzungen: Blender 5 (BLENDER), Node mit @gltf-transform/core, extensions, functions und meshoptimizer (npm i im Ordner NODE), Python 3.
#   bash fabrik/npc_baukasten_v4/npc_spiel.sh [NAME ...]       (ohne NAME: alle Rezepte)
# 1. Bewegungen je Geschlecht (ruhe aus der Heldendatei, gehen aus Meshy walking auf 1,8 m/s geeicht)  2. alle NPCs bauen  3. Meshopt-Kompression nach img/figuren-echt3d/
# 4. Handy-Fassung: zweiter Bau mit MOBIL=1 (rund 1.500 Dreiecke, kleinere Hände, gröbere Röcke), dann mobil.mjs (Bild 256 px, nur Drehungen und Hüftweg, keine Fingerknochen, Kurven vereinfacht, Meshopt)
set -euo pipefail
W="$(cd "$(dirname "$0")/../.." && pwd)"; BLENDER="${BLENDER:-blender}"; NODE="${NODE:?Ordner mit npm-Paketen (gltf-transform, meshoptimizer) in NODE setzen}"; T="${TMPDIR:-/tmp}/npc_v4"; mkdir -p "$T"
for g in mann frau; do
  [ -f "$T/held4${g}_u.glb" ] || node "$NODE/entpacken.mjs" "$W/img/figuren-echt3d/held4$g.glb" "$T/held4${g}_u.glb"
  "$BLENDER" -b -P "$W/fabrik/v4_meshy_umlegen.py" -- "$T/held4${g}_u.glb" "$T/gehen_$g.glb" gehen="$W/fabrik/assets/helden.v4/bewegungen_meshy/quellen/walking.glb"=1.80
  "$BLENDER" -b -P "$W/fabrik/npc_baukasten_v4/npc_bewegungen.py" -- "$T/held4${g}_u.glb" "$T/gehen_$g.glb" "$W/fabrik/assets/npc.baukasten.v4/bewegungen/$g.glb"
done
rm -rf "$T/npcs"; VORSCHAU="${VORSCHAU:-}" "$BLENDER" -b -P "$W/fabrik/npc_baukasten_v4/npc_bau.py" -- "$W/fabrik/npc_baukasten_v4/konfig.json" "$T/npcs" "$@"
for f in "$T"/npcs/*.glb; do b="$(basename "$f" .glb)"; node "$NODE/komprimieren.mjs" "$f" "$W/img/figuren-echt3d/$b.glb"; cp "$T/npcs/$b.json" "$W/img/figuren-echt3d/$b.json"; done
MOBIL=1 "$BLENDER" -b -P "$W/fabrik/npc_baukasten_v4/npc_bau.py" -- "$W/fabrik/npc_baukasten_v4/konfig.json" "$T/npcs" "$@"
for f in "$T"/npcs/mobil/*.glb; do b="$(basename "$f" .glb)"; node "$NODE/mobil.mjs" "$f" "$W/img/figuren-echt3d/$b.mobil.glb" 256 0.004; done
echo "fertig: $(ls "$T"/npcs/*.glb | wc -l) NPCs nach img/figuren-echt3d/"
