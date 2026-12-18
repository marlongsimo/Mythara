#!/usr/bin/env python3
"""Kopiert die glb-Modelle der Objektarten, die keine Bibliotheks-Geometrie haben (Bäume, Felsen, Bauteile …), nach modelle/ und entpackt sie
(meshopt + Quantisierung -> Godot). Liest daten/welt/ und daten/untergrund/objekte.json (bauen_welt.py) und daten/szene.json (Bibliothek, zusammenfassen.py)."""
import json, os, shutil, subprocess
HIER = os.path.dirname(os.path.abspath(__file__)); os.chdir(HIER)
import sys as _sys; _sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pfade import WURZEL
GT = os.environ.get("GLTF_TRANSFORM", "npx --yes @gltf-transform/cli@4").split()
bib = json.load(open("daten/szene.json")).get("bib", {})
dateien = set()
for f in ("daten/welt/objekte.json", "daten/untergrund/objekte.json"):   # Oberwelt und Untergrund
    if os.path.exists(f):
        dateien |= {g for t, g in json.load(open(f))["glb"].items() if g and t not in bib}
        dateien |= {r["fern"] for r in json.load(open(f)).get("raum", {}).values() if r.get("fern")}   # Fernmodelle der Modell-Gebäude
dateien = sorted(dateien)
n = 0
for g in dateien:
    quelle = os.path.join(WURZEL, g if g.startswith("img/") else os.path.join("img/objekte3d", g))
    ziel = os.path.join("modelle", g.replace("img/objekte3d/", ""))
    if not os.path.exists(quelle):
        print("fehlt:", g); continue
    os.makedirs(os.path.dirname(ziel), exist_ok=True)
    if not os.path.exists(ziel):
        shutil.copy(quelle, ziel)
        tmp = ziel + ".tmp.glb"
        subprocess.run(GT + ["dequantize", ziel, tmp], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        os.replace(tmp, ziel)
    n += 1
print(n, "glb-Modelle bereit")
