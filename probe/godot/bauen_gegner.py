#!/usr/bin/env python3
"""Gegner der ganzen Welt: Gegnerplätze (realtime/welt/gegnerplaetze.json) + Modelle der Gegnerarten (client/src/welt3d/held3d.ts GEGNER3D) + Werte
(shared/config.ts MONSTER). Schreibt daten/welt/gegner.json und kopiert die glb-Modelle nach modelle/figuren/ (entpackt).
Aufruf: python3 bauen_gegner.py"""
import json, os, re, shutil, subprocess
HIER = os.path.dirname(os.path.abspath(__file__)); os.chdir(HIER)
W = os.path.abspath(os.path.join(HIER, "..", ".."))
GT = os.environ.get("GLTF_TRANSFORM", "npx --yes @gltf-transform/cli@4").split()
g = json.load(open(os.path.join(W, "realtime/welt/gegnerplaetze.json")))
held = open(os.path.join(W, "realtime/client/src/welt3d/held3d.ts"), encoding="utf8").read()
cfg = open(os.path.join(W, "realtime/shared/config.ts"), encoding="utf8").read()
modelle = {m.group(1): m.group(2) for m in re.finditer(r'\b([a-z_0-9]+):\s*\{\s*datei:\s*"([^"]+)"', held)}
typen = sorted({a for p in g["plaetze"] for a in p["gegner"]})
aus = {}; fehlt = []
for t in typen:
    m = re.search(r'\n\s*' + re.escape(t) + r':\s*\{[^\n]*?hoehe:\s*(\d+(?:\.\d+)?)[^\n]*?tempo:\s*(\d+(?:\.\d+)?)', cfg)
    hoehe, tempo = (float(m.group(1)), float(m.group(2))) if m else (96.0, 3.0)
    datei = modelle.get(t)
    quelle = os.path.join(W, "img/figuren-echt3d", (datei or "") + ".mobil.glb")
    if not datei or not os.path.exists(quelle):
        quelle = os.path.join(W, "img/figuren-echt3d", (datei or "") + ".glb")
    if not datei or not os.path.exists(quelle):
        fehlt.append(t); continue
    ziel = f"modelle/figuren/{datei}.glb"
    if not os.path.exists(ziel):
        os.makedirs("modelle/figuren", exist_ok=True); shutil.copy(quelle, ziel); tmp = ziel + ".tmp.glb"
        subprocess.run(GT + ["dequantize", ziel, tmp], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); os.replace(tmp, ziel)
    aus[t] = {"pfad": f"res://{ziel}", "h": round(2.0 * hoehe / 96.0, 3), "tempo": round(max(0.7, min(2.4, tempo / 2.6)), 2)}
ALIAS = {"karawanenraeuber": "bandit_dolch", "strandraeuber": "bandit_dolch", "wegelagerer": "wegelagerer_knueppel", "wolf": "steppenwolf"}   # im Spiel nur 2D-Ersatz: Probe nimmt ein ähnliches 3D-Modell
plaetze = [[round(p["x"] - 6400, 1), round(p["y"] - 6400, 1), [ALIAS.get(a, a) for a in p["gegner"] if a in aus or a in ALIAS], str(p.get("stufe", ""))] for p in g["plaetze"]]
plaetze = [p for p in plaetze if p[2]]
os.makedirs("daten/welt", exist_ok=True)
json.dump({"typen": aus, "plaetze": plaetze}, open("daten/welt/gegner.json", "w"), separators=(",", ":"), ensure_ascii=False)
print(len(aus), "Gegnerarten mit Modell,", len(plaetze), "Plätze; ohne Modell:", fehlt)
