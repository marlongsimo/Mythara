#!/usr/bin/env python3
"""Fehlende HUD-Bilder (hud/bilder/ding/ding_<id>.webp) aus den Bildern der Spieldaten erzeugen (256 × 256, wie die übrigen).
Aufruf aus godot/: python3 ci/dingbilder.py  (ruft netz/werkzeug/dingbilder.mjs; vorhandene Bilder bleiben unberührt)."""
import json, os, subprocess, sys
from PIL import Image
HIER = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(HIER)
sys.path.insert(0, HIER); from pfade import WURZEL
liste = json.loads(subprocess.check_output(["node", "netz/werkzeug/dingbilder.mjs"]))
neu, fehlt = [], []
for gid, bild in sorted(liste.items()):
    ziel = f"hud/bilder/ding/ding_{gid}.webp"
    if os.path.exists(ziel):
        continue
    q = os.path.join(WURZEL, bild)
    if not os.path.exists(q):
        fehlt.append(gid); continue
    im = Image.open(q).convert("RGBA"); im.thumbnail((256, 256), Image.LANCZOS)
    c = Image.new("RGBA", (256, 256), (0, 0, 0, 0)); c.paste(im, ((256 - im.width) // 2, (256 - im.height) // 2)); c.save(ziel, "WEBP", quality=88)
    neu.append(gid)
print("neu:", len(neu), neu[:40]); print("Quelle fehlt:", len(fehlt), fehlt[:20])
