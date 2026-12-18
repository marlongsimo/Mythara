#!/usr/bin/env python3
"""Waldlande (Waldmark, Kreuzwald, Weidenhain, Rabenmoor + Umgebung der Waldmark): holt die Chunks aus den gebackenen Weltdaten
(realtime/werkzeug/welt/drei.mjs), lässt nur 30 % der Bäume stehen (gleichmäßig verteilt, immer dieselben) und gibt freigeräumte Felder im
Gehraster wieder frei. Schreibt nach daten/welt3d/ (für die Python-Bauskripte) und, wenn angegeben, in einen Server-Ordner für den Szenen-Export.
Aufruf: python3 bauen_welt.py <Ordner mit gebackenen Weltdaten> [<Ausgabe für den Export>]"""
import json, os, sys, shutil, hashlib

QUELLE = sys.argv[1]
EXPORT = sys.argv[2] if len(sys.argv) > 2 else None
ANTEIL = 0.30
RECHTECKE = [(6400, 6496, 6400, 6464), (6336, 6592, 6464, 6656), (6400, 6528, 6656, 6752), (6272, 6400, 6656, 6752)]   # Waldmark, Kreuzwald, Weidenhain, Rabenmoor
BAUM = ("baum", "tanne", "eiche", "birke", "linde", "erle", "eibe", "akazie", "apfel", "herbst", "laub", "tot_")
KEIN_BAUM = ("stamm", "busch", "schilf", "hecke")

chunks = set()
for a, b, c, d in RECHTECKE:
    for cx in range(a // 32, (b - 1) // 32 + 1):
        for cy in range(c // 32, (d - 1) // 32 + 1):
            chunks.add((cx, cy))
for cx in range(199, 204):          # Umgebung der Waldmark wie bisher
    for cy in range(199, 203):
        chunks.add((cx, cy))

idx = json.load(open(os.path.join(QUELLE, "index.json")))
T = idx["typen"]
baum = {i for i, t in enumerate(T) if t["kategorie"] == "bewuchs" and any(k in t["id"] for k in BAUM) and not any(k in t["id"] for k in KEIN_BAUM)}

def behalten(x, y):
    h = int(hashlib.md5(f"{x:.2f},{y:.2f}".encode()).hexdigest()[:8], 16) / 0xFFFFFFFF
    return h < ANTEIL

ziel = os.path.join(os.path.dirname(os.path.abspath(__file__)), "daten", "welt3d")
shutil.rmtree(ziel, ignore_errors=True); os.makedirs(ziel)
idx["chunks"] = [f"{cx}_{cy}" for cx, cy in sorted(chunks) if os.path.exists(os.path.join(QUELLE, f"{cx}_{cy}.json"))]
json.dump(idx, open(os.path.join(ziel, "index.json"), "w"))
vor = nach = 0; da = []
for cx, cy in sorted(chunks):
    f = os.path.join(QUELLE, f"{cx}_{cy}.json")
    if not os.path.exists(f):
        continue
    d = json.load(open(f)); da.append((cx, cy))
    neu = []
    for t in d["dinge"]:
        if t[0] in baum:
            vor += 1
            if not behalten(t[1], t[2]):
                lx, ly = int(t[1]) - cx * 32, int(t[2]) - cy * 32
                if 0 <= lx < 32 and 0 <= ly < 32 and d["geh"][ly][lx] == "#":
                    d["geh"][ly] = d["geh"][ly][:lx] + "." + d["geh"][ly][lx + 1:]
                continue
            nach += 1
        neu.append(t)
    d["dinge"] = neu
    json.dump(d, open(os.path.join(ziel, f"{cx}_{cy}.json"), "w"))
print(len(da), "Chunks, Bäume", vor, "->", nach)
json.dump([list(c) for c in da], open(os.path.join(ziel, "..", "chunks.json"), "w"))
if EXPORT:
    shutil.rmtree(EXPORT, ignore_errors=True); os.makedirs(EXPORT)
    for fn in os.listdir(QUELLE):
        if fn not in {f"{c[0]}_{c[1]}.json" for c in da} and fn != "index.json":
            os.symlink(os.path.join(QUELLE, fn), os.path.join(EXPORT, fn))
    for fn in os.listdir(ziel):
        shutil.copy(os.path.join(ziel, fn), os.path.join(EXPORT, fn))
