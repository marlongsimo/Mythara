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

# ── Palette (klar und kräftig: satter, wärmer, mit eigener Struktur je Art) ──
PAL = {".": (76, 114, 49), ",": (83, 119, 51), "v": (75, 106, 49), "f": (58, 85, 38), "e": (139, 106, 68), "a": (112, 80, 48),
       "p": (146, 138, 124), "k": (156, 148, 134), "s": (198, 178, 128), "h": (96, 88, 76), "t": (78, 60, 44), "m": (92, 76, 52),
       "w": (52, 92, 60), "~": (52, 92, 60), "o": (40, 52, 44), "d": (122, 86, 56)}
GRAS = set(".,vf")

def glatt(per, amp, form=(H * PX, B * PX)):
    """weiches Rauschen mit Periode per (in Feldern)"""
    n = rng.normal(0, 1, (int(form[0] / PX / per) + 3, int(form[1] / PX / per) + 3)).astype(np.float32)
    n = (n - n.min()) / (n.max() - n.min()) * 255
    im = Image.fromarray(n.astype(np.uint8)).resize((form[1] + int(PX * per * 2), form[0] + int(PX * per * 2)), Image.BICUBIC)
    a = np.asarray(im).astype(np.float32)[int(PX * per):int(PX * per) + form[0], int(PX * per):int(PX * per) + form[1]]
    return (a / 255 - 0.5) * 2 * amp

# ── Weiche Masken je Geländeart: Gras-Arten fließen ineinander, Wege/Pflaster liegen mit runden, unregelmäßigen Rändern darüber ──
yy, xx = np.mgrid[0:H * PX, 0:B * PX].astype(np.float32)
zeichen = sorted({c for r in boden for c in r})
LR = 4                                              # Bildpunkte je Feld für die Masken (danach hochgerechnet)

def gauss(a, s):
    """trennbare Gaußglättung (s in Bildpunkten der Arbeitsauflösung)"""
    r = int(s * 3) + 1; k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum()
    a = np.pad(a, r, mode="edge")
    a = np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), 0, a)
    return np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), 1, a).astype(np.float32)

def hoch(a):
    """Arbeitsauflösung -> volle Auflösung (bikubisch)"""
    return np.asarray(Image.fromarray(a.astype(np.float32), "F").resize((B * PX, H * PX), Image.BICUBIC)).astype(np.float32)

def anteil(c):
    return np.kron(np.array([[1.0 if ch == c else 0.0 for ch in r] for r in boden], np.float32), np.ones((LR, LR), np.float32))

def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)

hell1, hell2, hell3 = glatt(7, 0.13), glatt(1.6, 0.07), rng.normal(0, 0.035, (H * PX, B * PX)).astype(np.float32)
gelb = np.clip(glatt(5, 1.0), 0, 1)
rand_lo, rand_hi = glatt(2.2, 0.16), glatt(0.5, 0.07)

# 1) Grund: alle Gras-Arten weich gemischt (Sigma 1,2 Felder)
summe = np.zeros((H * LR, B * LR), np.float32); farbe = np.zeros((H * LR, B * LR, 3), np.float32)
for c in zeichen:
    if c not in GRAS: continue
    w = gauss(anteil(c), 1.2 * LR) + 1e-4
    summe += w; farbe += w[..., None] * np.array(PAL[c], np.float32)
farbe /= summe[..., None]
bild = np.stack([hoch(farbe[..., i]) for i in range(3)], -1)
bild *= (1 + hell1 + hell2 + hell3)[..., None]
bild += gelb[..., None] * np.array([14, 8, -5], np.float32)

# 2) Auflagen in Rangfolge: Erde/Kies, Acker, Wasserboden, Pflaster, Steinweg
def kiesel_erde(c):
    f = 1 + hell2 * 0.8 + rng.normal(0, 0.06, hell2.shape).astype(np.float32)
    f[rng.random(hell2.shape) < 0.012] *= 1.25
    return np.array(PAL[c], np.float32)[None, None, :] * f[..., None]

def acker(c):
    f = 1 + 0.12 * np.sin(yy / PX * np.pi * 2 / 0.5) + hell2 * 0.5
    return np.array(PAL[c], np.float32)[None, None, :] * f[..., None]

def pflaster(c, m):
    S = 0.42 if c == "p" else 0.55
    out = np.zeros(m.shape + (3,), np.float32); sel = m > 0.01
    px, pz = xx[sel] / PX / S, yy[sel] / PX / S
    ix, iz = np.floor(px).astype(np.int64), np.floor(pz).astype(np.int64)
    d1 = np.full(px.shape, 9.0, np.float32); d2 = d1.copy(); idc = np.zeros(px.shape, np.int64)
    for dx in (-1, 0, 1):
        for dz in (-1, 0, 1):
            cx_, cz_ = ix + dx, iz + dz
            hsh = ((cx_ * 73856093) ^ (cz_ * 19349663)) & 0xFFFFFFF
            jx = ((hsh * 2654435761) % 1000) / 1000.0; jz = ((hsh * 40503) % 1000) / 1000.0
            d = np.hypot(cx_ + 0.15 + jx * 0.7 - px, cz_ + 0.15 + jz * 0.7 - pz).astype(np.float32)
            neu = d < d1
            d2 = np.where(neu, d1, np.minimum(d2, d)); idc = np.where(neu, hsh, idc); d1 = np.where(neu, d, d1)
    fuge = np.clip((d2 - d1) / 0.09, 0, 1)
    stein = 0.88 + (((idc * 2246822519) & 0xFFFFFFFFFF) % 1000) / 1000.0 * 0.24
    f = (0.55 + 0.45 * fuge) * stein * (1 + hell3[sel])
    out[sel] = np.array(PAL[c], np.float32)[None, :] * f[:, None]
    return out

for gruppe, art in (("emtshd", kiesel_erde), ("a", acker), ("w~o", kiesel_erde), ("p", None), ("k", None)):
    for c in gruppe:
        if c not in zeichen: continue
        weich = hoch(gauss(anteil(c), 0.45 * LR))
        m = smooth(0.40, 0.60, weich + rand_lo + rand_hi)
        if not m.any(): continue
        col = pflaster(c, m) if art is None else art(c)
        # Rand: Gras daneben etwas abgetreten (dunkler, bräunlicher)
        saum = smooth(0.05, 0.45, weich + rand_lo) * (1 - m)
        bild = bild * (1 - 0.10 * saum)[..., None] + saum[..., None] * np.array([6, -2, -6], np.float32)
        bild = bild * (1 - m[..., None]) + col * m[..., None]

# leicht weich (Kantenglättung), Weg-Ränder im Gras etwas abgetreten
img = Image.fromarray(np.clip(bild, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
os.makedirs("daten", exist_ok=True)
img.save("daten/boden_modern.png", optimize=True)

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

json.dump({"x0": X0, "z0": Z0, "b": B, "h": H, "boden": ["".join(r) for r in boden], "geh": ["".join(r) for r in geh],
           "hoehe": [round(float(v), 2) for v in hoehe.ravel()]}, open("daten/umgebung.json", "w"), separators=(",", ":"))

# Schrift für die Oberfläche (aus fonts/, Lizenz OFL)
import shutil
os.makedirs("schrift", exist_ok=True)
for f in ("cinzel-latin-600-normal.woff2", "inter-latin-600-normal.woff2", "OFL-Cinzel.txt", "OFL-Inter.txt"):
    shutil.copy(os.path.join(WURZEL, "fonts", f), "schrift/" + f)
print("boden_modern.png", img.size, "Felder", B, "x", H)
