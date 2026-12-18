"""Mythara Fabrik – Berufssymbole Holzkunst und Schneiderei (Big Update, Teilung des Handwerks; Auftrag über den Nutzer 09.12.).
Im Stil der übrigen Skill-Symbole (img/objekte3d/skilling/symbole/, fabrik/skill_symbole.py): goldenes Zeichen auf schwarzer Scheibe mit Goldring.
Gezeichnet in 1024 px, dann auf 256 × 256 (<name>.webp) und 64 × 64 (<name>_klein.webp) verkleinert.

  python3 fabrik/beruf_symbole_neu.py [zielordner]      (Standard: img/objekte3d/skilling/symbole)
  holzkunst    Schnitzmesser vor einem Holzscheit, aus dem ein Bogen herauswächst
  schneiderei  Nadel mit Faden vor einer Garnspule
  gaunerei     Schlüsselbund mit Dietrich vor einem Handschuh (Big Update, Gaunerei)

  python3 fabrik/beruf_symbole_neu.py [zielordner] [namen, z. B. gaunerei]
"""
import math, os, sys, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ZIEL = sys.argv[1] if len(sys.argv) > 1 else os.path.join(W, "img/objekte3d/skilling/symbole")
N = 1024; C = N / 2

def scheibe():
    """schwarze Scheibe mit leichter Körnung und Goldring (wie die Vorlage)"""
    rnd = np.random.default_rng(3); y, x = np.mgrid[:N, :N]; d = np.hypot(x + 0.5 - C, y + 0.5 - C)
    grund = 18 + 10 * rnd.random((N, N)); grund = np.array(Image.fromarray(grund.astype(np.uint8)).filter(ImageFilter.GaussianBlur(3)), np.float32)
    img = np.zeros((N, N, 4), np.float32)
    img[..., 0] = grund * 1.05; img[..., 1] = grund * 0.85; img[..., 2] = grund * 0.55
    R0, R1 = 0.455 * N, 0.5 * N - 6
    ring = (d >= R0) & (d <= R1); t = np.clip((y - (C - R1)) / (2 * R1), 0, 1)
    gold = np.stack([250 - 40 * t, 196 - 70 * t, 80 - 50 * t], -1)
    img[ring, :3] = gold[ring]
    rand = (d > R0 - 6) & (d < R0); img[rand, :3] = img[rand, :3] * 0.5                   # dunkle Innenkante
    img[..., 3] = np.clip((R1 + 2 - d) * 1.2, 0, 1) * 255
    return img

def golden(maske):
    """Glyphe (Maske 0/255) in Gold mit Verlauf von oben hell nach unten satt"""
    m = np.array(maske, np.float32) / 255; y = np.mgrid[:N, :N][0]; t = np.clip((y - 0.15 * N) / (0.7 * N), 0, 1)
    farbe = np.stack([252 - 30 * t, 196 - 60 * t, 72 - 40 * t], -1)
    return m, farbe

def setzen(img, maske):
    m, farbe = golden(maske); m3 = m[..., None]
    img[..., :3] = img[..., :3] * (1 - m3) + farbe * m3
    return img

def poly(dr, pts, f=255): dr.polygon([(C + x * N, C + y * N) for x, y in pts], fill=f)
def dicke_linie(dr, pts, b, f=255):
    P = [(C + x * N, C + y * N) for x, y in pts]; dr.line(P, fill=f, width=int(b * N), joint="curve")
    for p in (P[0], P[-1]): r = b * N / 2; dr.ellipse((p[0] - r, p[1] - r, p[0] + r, p[1] + r), fill=f)

def drehpunkt(cx, cy, w):
    ca, sa = math.cos(math.radians(w)), math.sin(math.radians(w))
    return lambda x, y: (cx + x * ca - y * sa, cy + x * sa + y * ca)
def ellipse_gedreht(M, cx, cy, rx, ry, w, f=255, umriss=0):
    E = Image.new("L", (N, N), 0); de = ImageDraw.Draw(E); box = (C + (cx - rx) * N, C + (cy - ry) * N, C + (cx + rx) * N, C + (cy + ry) * N)
    de.ellipse(box, fill=None if umriss else 255, outline=255 if umriss else None, width=umriss or 1)
    E = E.rotate(-w, center=(C + cx * N, C + cy * N)); M.paste(f, mask=E)
def freistellen(M, K, rand=22):
    M.paste(0, mask=K.filter(ImageFilter.MaxFilter(rand | 1))); M.paste(255, mask=K)

def holzkunst():
    M = Image.new("L", (N, N), 0); d = ImageDraw.Draw(M)
    # Holzscheit, leicht ansteigend, Stirnseite links mit Jahresringen
    w = -18; R = drehpunkt(-0.06, 0.16, w); L, H = 0.24, 0.085
    poly(d, [R(-L, -H), R(L, -H), R(L + 0.03, 0), R(L, H), R(-L, H)])
    ex, ey = R(-L, 0); ellipse_gedreht(M, ex, ey, 0.05, H, w)
    for r in (0.7, 0.4): ellipse_gedreht(M, ex, ey, 0.05 * r, H * r, w, 0, 8)
    for yy in (-0.035, 0.03): a_, b_ = R(-L + 0.08, yy), R(L - 0.04, yy); d.line([(C + a_[0] * N, C + a_[1] * N), (C + b_[0] * N, C + b_[1] * N)], fill=0, width=7)
    # Bogenansatz: ein Bogenarm wächst aus dem rechten Ende des Scheits nach oben, mit Sehne
    x0, y0 = R(L - 0.03, -0.03); pts = []
    for i in range(17):
        t = i / 16; pts.append((x0 - 0.18 * t + 0.14 * math.sin(math.pi * t), y0 - 0.40 * t))
    for i, (p, q) in enumerate(zip(pts, pts[1:])): dicke_linie(d, [p, q], 0.062 * (1 - i / 18) + 0.022)
    d.line([(C + pts[-1][0] * N, C + pts[-1][1] * N), (C + x0 * N - 0.02 * N, C + y0 * N)], fill=255, width=6)
    # Schnitzmesser vorn, quer über dem Scheit: Griff rechts unten, Klinge nach links oben
    K = Image.new("L", (N, N), 0); dk = ImageDraw.Draw(K); Q = drehpunkt(0.06, 0.22, -35)
    poly(dk, [Q(0.04, -0.04), Q(0.26, -0.04), Q(0.29, 0.0), Q(0.26, 0.04), Q(0.04, 0.04)])          # Griff
    poly(dk, [Q(-0.01, -0.047), Q(0.04, -0.047), Q(0.04, 0.047), Q(-0.01, 0.047)])                  # Zwinge
    poly(dk, [Q(-0.30, 0.01), Q(-0.22, -0.035), Q(-0.01, -0.03), Q(-0.01, 0.028), Q(-0.2, 0.028)])   # Klinge
    freistellen(M, K)
    for (xa, ya), (xb, yb), br in (((0.07, 0.0), (0.24, 0.0), 7), ((-0.2, 0.012), (-0.03, 0.012), 5)):
        a_, b_ = Q(xa, ya), Q(xb, yb); d.line([(C + a_[0] * N, C + a_[1] * N), (C + b_[0] * N, C + b_[1] * N)], fill=0, width=br)
    return M

def schneiderei():
    M = Image.new("L", (N, N), 0); d = ImageDraw.Draw(M)
    sx, sy = 0.07, -0.02
    def rr(x0, y0, x1, y1, f=255, r=0.02): d.rounded_rectangle((C + x0 * N, C + y0 * N, C + x1 * N, C + y1 * N), radius=r * N, fill=f)
    rr(sx - 0.2, sy - 0.24, sx + 0.2, sy - 0.17); rr(sx - 0.2, sy + 0.17, sx + 0.2, sy + 0.24)       # Ränder der Spule
    rr(sx - 0.15, sy - 0.17, sx + 0.15, sy + 0.17, r=0.01)                                           # Garn
    for k in range(7):
        yy = sy - 0.13 + k * 0.043; d.line([(C + (sx - 0.14) * N, C + (yy + 0.01) * N), (C + (sx + 0.14) * N, C + (yy - 0.01) * N)], fill=0, width=6)
    # Nadel vorn, schräg: Spitze links unten, Öhr rechts oben
    K = Image.new("L", (N, N), 0); dk = ImageDraw.Draw(K); R = drehpunkt(-0.02, 0.04, -45)
    poly(dk, [R(-0.40, 0.0), R(-0.30, -0.02), R(0.30, -0.026), R(0.35, 0.0), R(0.30, 0.026), R(-0.30, 0.02)])
    freistellen(M, K, 24)
    o = R(0.27, 0.0); ellipse_gedreht(M, o[0], o[1], 0.04, 0.011, -45, 0)                             # Öhr
    # Faden: durch das Öhr, ein Schwung nach rechts und zurück an die Spule
    fp = [o]
    for i in range(1, 24):
        t = i / 23; fp.append((o[0] + 0.2 * math.sin(math.pi * t) + 0.03 * t, o[1] + 0.33 * t))
    for p, q in zip(fp, fp[1:]): dicke_linie(d, [p, q], 0.016)
    dicke_linie(d, [fp[-1], (sx + 0.14, sy + 0.1)], 0.016)
    return M


def gaunerei():
    M = Image.new("L", (N, N), 0); d = ImageDraw.Draw(M)
    # Handschuh hinten (leicht schräg): Handfläche, vier Finger, Daumen, Stulpe
    H = Image.new("L", (N, N), 0); dh = ImageDraw.Draw(H)
    def rr(x0, y0, x1, y1, r, dr=dh, f=255): dr.rounded_rectangle((C + x0 * N, C + y0 * N, C + x1 * N, C + y1 * N), radius=r * N, fill=f)
    ox = -0.07
    rr(ox - 0.15, -0.05, ox + 0.15, 0.2, 0.06)                                                         # Handfläche
    for x, l in ((-0.15, 0.19), (-0.075, 0.24), (0.0, 0.23), (0.075, 0.18)): rr(ox + x, -0.05 - l, ox + x + 0.066, 0.0, 0.033)   # Finger
    dh.polygon([(C + (ox - 0.15) * N, C + 0.1 * N), (C + (ox - 0.29) * N, C - 0.0 * N), (C + (ox - 0.3) * N, C - 0.07 * N), (C + (ox - 0.23) * N, C - 0.08 * N), (C + (ox - 0.12) * N, C + 0.01 * N)], fill=255)   # Daumen
    rr(ox - 0.18, 0.18, ox + 0.18, 0.31, 0.02)                                                          # Stulpe
    H = H.rotate(-12, center=(C, C)); M.paste(255, mask=H)
    N2 = Image.new("L", (N, N), 0); dn = ImageDraw.Draw(N2)
    for x in (-0.083, -0.008, 0.067): dn.line([(C + (ox + x) * N, C - 0.24 * N), (C + (ox + x) * N, C - 0.05 * N)], fill=255, width=6)
    dn.line([(C + (ox - 0.18) * N, C + 0.19 * N), (C + (ox + 0.18) * N, C + 0.19 * N)], fill=255, width=8)
    M.paste(0, mask=N2.rotate(-12, center=(C, C)))
    # Schlüsselbund vorn rechts: Ring, zwei Schlüssel, ein Dietrich – mit dunklem Rand freigestellt
    K = Image.new("L", (N, N), 0); dk = ImageDraw.Draw(K); rx, ry = 0.14, 0.02
    dk.ellipse((C + (rx - 0.085) * N, C + (ry - 0.085) * N, C + (rx + 0.085) * N, C + (ry + 0.085) * N), outline=255, width=int(0.026 * N))
    def schluessel(w, l, art="bart"):
        Rr = drehpunkt(rx, ry, w); kopf = Rr(0.0, 0.12)
        dk.ellipse((C + (kopf[0] - 0.045) * N, C + (kopf[1] - 0.045) * N, C + (kopf[0] + 0.045) * N, C + (kopf[1] + 0.045) * N), fill=255)
        poly(dk, [Rr(-0.014, 0.12), Rr(0.014, 0.12), Rr(0.014, 0.12 + l), Rr(-0.014, 0.12 + l)])
        if art == "bart": poly(dk, [Rr(0.014, 0.12 + l - 0.07), Rr(0.06, 0.12 + l - 0.07), Rr(0.06, 0.12 + l - 0.035), Rr(0.035, 0.12 + l - 0.035), Rr(0.035, 0.12 + l), Rr(0.014, 0.12 + l)])
        else: poly(dk, [Rr(-0.014, 0.12 + l - 0.012), Rr(0.045, 0.12 + l + 0.03), Rr(0.035, 0.12 + l + 0.05), Rr(-0.014, 0.12 + l + 0.012)])   # Haken des Dietrichs
        return kopf
    kp = [schluessel(-28, 0.17), schluessel(30, 0.14), schluessel(2, 0.2, "haken")]
    freistellen(M, K, 22)
    for k in kp: ImageDraw.Draw(M).ellipse((C + (k[0] - 0.016) * N, C + (k[1] - 0.016) * N, C + (k[0] + 0.016) * N, C + (k[1] + 0.016) * N), fill=0)
    return M

NAMEN = sys.argv[2].split(",") if len(sys.argv) > 2 else ["holzkunst", "schneiderei", "gaunerei"]
for name, f in [(n, globals()[n]) for n in NAMEN]:
    img = setzen(scheibe(), f().filter(ImageFilter.GaussianBlur(1.2)))
    b = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), "RGBA")
    os.makedirs(ZIEL, exist_ok=True)
    b.resize((256, 256), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.0, 60, 2)).save(os.path.join(ZIEL, name + ".webp"), "WEBP", quality=92)
    b.resize((64, 64), Image.LANCZOS).filter(ImageFilter.UnsharpMask(0.6, 60, 2)).save(os.path.join(ZIEL, name + "_klein.webp"), "WEBP", quality=92)
    print("Symbol:", name)
