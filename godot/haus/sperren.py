#!/usr/bin/env python3
"""Sperrt im Gehraster (daten/welt/geh.bild) die Felder unter den Palisaden (Kollisionsrechteck 2 x 0,8 um den Fuß, nach kleinteile.json gedreht).
Läuft nach kleinteile_klar.py. Das gebackene Gehraster der Weltdaten kennt die neuen Palisadenringe noch nicht (Hinweis an Welt/Bugs)."""
import json, os
import numpy as np
from PIL import Image
HIER = os.path.dirname(os.path.abspath(__file__))
W = os.path.join(HIER, "..", "daten", "welt")
meta = json.load(open(os.path.join(W, "welt.json")))
X0, Z0, B, H = meta["x0"], meta["z0"], meta["b"], meta["h"]
geh = np.array(Image.open(os.path.join(W, "geh.bild")))
n = 0
for k in json.load(open(os.path.join(HIER, "kleinteile", "kleinteile.json"))):
    if not k["id"].startswith("dorf_palisade"):
        continue
    gx, gz = k["x"] - X0, k["y"] - Z0
    if abs(abs(k.get("ry", 0.0)) - 1.5708) < 0.1:
        r = (gx - 0.75, gz - 1.0, gx + 0.05, gz + 1.0)
    else:
        r = (gx - 1.0, gz - 0.75, gx + 1.0, gz + 0.05)
    for yy in range(int(np.floor(r[1])), int(np.ceil(r[3]))):
        for xx in range(int(np.floor(r[0])), int(np.ceil(r[2]))):
            if 0 <= xx < B and 0 <= yy < H and min(r[2], xx + 1) - max(r[0], xx) > 0.15 and min(r[3], yy + 1) - max(r[1], yy) > 0.15:
                geh[yy, xx] = 255; n += 1
Image.fromarray(geh, "L").save(os.path.join(W, "geh.bild"), format="PNG", optimize=True)
print("Palisadenfelder gesperrt:", n)
