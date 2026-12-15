#!/usr/bin/env python3
"""Werkstatt: Modelle der Bibliothek (realtime/welt/bibliothek/objekte.json → modell3d.url), die das Spiel (noch) nicht als Godot-Modell hat
(z. B. der Hafenbaukasten), nach godot/werkstatt/modelle/ kopieren und entpacken (meshopt + Quantisierung → Godot), wie bauen_glb.py.
Läuft im Workflow „Werkstatt macOS“ nach ci/daten_bauen.sh; danach importiert Godot sie. werkstatt/ liegt in keinem Inhaltspaket."""
import json, os, shutil, subprocess, sys
HIER = os.path.dirname(os.path.abspath(__file__)); GODOT = os.path.dirname(HIER)
sys.path.insert(0, GODOT); from pfade import WURZEL
GT = os.environ.get("GLTF_TRANSFORM", "npx --yes @gltf-transform/cli@4").split()
bib = json.load(open(os.path.join(WURZEL, "realtime/welt/bibliothek/objekte.json")))["objekte"]
n = fehlt = 0
for o in bib:
    url = (o.get("modell3d") or {}).get("url", "")
    if not url.endswith(".glb"):
        continue
    rel = url.replace("img/objekte3d/", "")
    if os.path.exists(os.path.join(GODOT, "modelle", rel)):
        continue   # hat das Spiel schon
    quelle = os.path.join(WURZEL, url)
    if not os.path.exists(quelle):
        fehlt += 1; continue
    ziel = os.path.join(HIER, "modelle", rel)
    os.makedirs(os.path.dirname(ziel), exist_ok=True)
    if not os.path.exists(ziel):
        shutil.copy(quelle, ziel)
        tmp = ziel + ".tmp.glb"
        subprocess.run(GT + ["dequantize", ziel, tmp], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        os.replace(tmp, ziel)
    n += 1
# Haus-Generator (Welt & Werkstatt 15.12.): Außenmodule der Gebäudepipeline des Nutzers (img/objekte3d/stil/module/<ordner>/<Teil>.glb)
MOD = os.path.join(WURZEL, "img", "objekte3d", "stil", "module")
for wurzel, _, dateien in os.walk(MOD):
    for d in dateien:
        if not d.endswith(".glb"):
            continue
        quelle = os.path.join(wurzel, d)
        ziel = os.path.join(HIER, "modelle", "stil", "module", os.path.relpath(quelle, MOD))
        os.makedirs(os.path.dirname(ziel), exist_ok=True)
        if not os.path.exists(ziel):
            subprocess.run(GT + ["dequantize", quelle, ziel], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        n += 1
print(n, "Werkstatt-Modelle bereit,", fehlt, "fehlen im Repo")
