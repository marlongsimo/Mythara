#!/usr/bin/env python3
"""Stil „Modern“ der Godot-Probe: backt aus den Chunks um die Waldmark eine Bodentextur mit weichen, natürlichen Übergängen
(statt harter Kacheln), Pflastersteinen, Kieswegen und Grasflecken, dazu eine kachelbare Detailtextur und das Raster
(Geländeart, begehbar, Höhe) für Grasbüschel und Figuren. Liest nur, ändert nichts außerhalb von probe/godot.
Braucht numpy und Pillow."""
import json, os
import numpy as np
from PIL import Image, ImageFilter

WURZEL = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
_ch = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "daten", "chunks.json")))
CX, CY = range(min(c[0] for c in _ch), max(c[0] for c in _ch) + 1), range(min(c[1] for c in _ch), max(c[1] for c in _ch) + 1)   # Rechteck um die Waldlande
C = 32
B, H = len(CX) * C, len(CY) * C                     # 160 x 128 Felder
X0, Z0 = CX[0] * C - 6400, CY[0] * C - 6400         # -32, -32 (lokal, Waldmark-Ursprung = 0)
PX = 8                                             # Bildpunkte je Feld
rng = np.random.default_rng(11)

boden = [[" "] * B for _ in range(H)]
geh = [["#"] * B for _ in range(H)]
hoehe = np.zeros((H + 1, B + 1), np.float32)
for i, cx in enumerate(CX):
    for k, cy in enumerate(CY):
        _f = os.path.join(os.environ.get("WELT3D_DIR", os.path.join(os.path.dirname(os.path.abspath(__file__)), "daten", "welt3d")), f"{cx}_{cy}.json")
        if not os.path.exists(_f):
            continue                                  # Chunk liegt außerhalb der Waldlande: bleibt gesperrt und leer
        d = json.load(open(_f))
        for ly in range(C):
            for lx in range(C):
                boden[k * C + ly][i * C + lx] = d["boden"][ly + 1][lx + 1]
                geh[k * C + ly][i * C + lx] = d["geh"][ly][lx]
        for ly in range(C + 1):
            for lx in range(C + 1):
                hoehe[k * C + ly, i * C + lx] = d["hoehe"][(ly + 1) * (C + 3) + lx + 1] / 100

# Palisaden sperren (das gebackene Gehraster kennt den neuen Ring noch nicht): Kollisionsrechteck 2 x 0,8 um den Fuß
_kt = os.path.join(os.path.dirname(os.path.abspath(__file__)), "haus", "kleinteile", "kleinteile.json")
if os.path.exists(_kt):
    for k in json.load(open(_kt)):
        if not k["id"].startswith("dorf_palisade"):
            continue
        gx, gz = k["x"] - X0, k["y"] - Z0
        if abs(abs(k.get("ry", 0.0)) - 1.5708) < 0.1:      # quer gedreht
            r = (gx - 0.75, gz - 1.0, gx + 0.05, gz + 1.0)
        else:
            r = (gx - 1.0, gz - 0.75, gx + 1.0, gz + 0.05)
        for yy in range(int(np.floor(r[1])), int(np.ceil(r[3]))):
            for xx in range(int(np.floor(r[0])), int(np.ceil(r[2]))):
                if 0 <= xx < B and 0 <= yy < H and min(r[2], xx + 1) - max(r[0], xx) > 0.15 and min(r[3], yy + 1) - max(r[1], yy) > 0.15:
                    geh[yy][xx] = "#"

# ── Palette je Geländeart (der Boden wird im Spiel aus Höhenbild + Splatmap im Shader gezeichnet, siehe skripte/gelaende.gd) ──
PAL = {".": (76, 114, 49), ",": (83, 119, 51), "v": (75, 106, 49), "f": (58, 85, 38), "e": (139, 106, 68), "a": (112, 80, 48),
       "p": (146, 138, 124), "k": (156, 148, 134), "s": (198, 178, 128), "h": (96, 88, 76), "t": (78, 60, 44), "m": (92, 76, 52),
       "w": (52, 92, 60), "~": (52, 92, 60), "o": (40, 52, 44), "d": (122, 86, 56)}
TYPEN = " .,vfeapkshtmw~odj"                       # Reihenfolge = Index in der Splatmap (Leerzeichen = außerhalb, j = unbekannt -> Gras)
# Klasse je Art für den Shader: 0 Gras, 1 Erde/Kies, 2 Acker, 3 Pflaster, 4 Steinplatten, 5 Wasserboden
KLASSE = {" ": 0, ".": 0, ",": 0, "v": 0, "f": 0, "j": 0, "e": 1, "s": 1, "h": 1, "t": 1, "m": 1, "d": 1, "a": 2, "p": 3, "k": 4, "w": 5, "~": 5, "o": 5}
os.makedirs("daten", exist_ok=True)
for z in {c for r in boden for c in r}:
    assert z in TYPEN, "unbekannte Geländeart " + repr(z)
splat = np.array([[TYPEN.index(c) for c in r] for r in boden], np.uint8)
Image.fromarray(splat, "L").save("daten/splat.bild", format="PNG", optimize=True)
# Höhenbild: 16 Bit je Punkt (Zentimeter + 16 m) auf Rot (hoch) und Grün (tief) verteilt; Godot lädt 8-Bit-Kanäle verlustfrei
hc = np.round((hoehe + 16.0) * 100.0).astype(np.int64)
assert hc.min() >= 0 and hc.max() < 65536
Image.fromarray(np.stack([hc >> 8, hc & 255, np.zeros_like(hc)], -1).astype(np.uint8), "RGB").save("daten/hoehe.bild", format="PNG", optimize=True)
chunks_rel = [[i, k] for i, cx in enumerate(CX) for k, cy in enumerate(CY) if f"{cx}_{cy}" in {f"{a}_{b}" for a, b in _ch}]

# Detailtextur (kachelbar, grau): kurze Halme in allen Richtungen und feines Korn – im Shader mit dem Boden multipliziert
from PIL import ImageDraw
N = 512
dt = Image.new("L", (N, N), 200); dd = ImageDraw.Draw(dt)
r = np.random.default_rng(5)
for _ in range(9000):
    x, y = r.uniform(0, N, 2); a = r.uniform(-0.6, 0.6) + np.pi / 2 * r.integers(0, 2) * 0; l = r.uniform(4, 11)
    a = r.uniform(0, np.pi)
    v = int(r.uniform(120, 255))
    for ox in (-N, 0, N):
        for oy in (-N, 0, N):
            dd.line([(x + ox, y + oy), (x + ox + np.cos(a) * l, y + oy + np.sin(a) * l)], fill=v, width=2)
dt = dt.filter(ImageFilter.GaussianBlur(0.5))
dt.save("daten/detail.png")

json.dump({"x0": X0, "z0": Z0, "b": B, "h": H, "geh": ["".join(r) for r in geh], "typen": TYPEN, "klasse": [KLASSE[c] for c in TYPEN],
           "pal": [[round(PAL.get(c, PAL["."])[i] / 255, 4) for i in range(3)] for c in TYPEN], "chunks": chunks_rel},
          open("daten/umgebung.json", "w"), separators=(",", ":"))

# Schrift für die Oberfläche (aus fonts/, Lizenz OFL)
import shutil
os.makedirs("schrift", exist_ok=True)
for f in ("cinzel-latin-600-normal.woff2", "inter-latin-600-normal.woff2", "OFL-Cinzel.txt", "OFL-Inter.txt"):
    shutil.copy(os.path.join(WURZEL, "fonts", f), "schrift/" + f)
print("splat.bild/hoehe.bild", B, "x", H, "Felder")
