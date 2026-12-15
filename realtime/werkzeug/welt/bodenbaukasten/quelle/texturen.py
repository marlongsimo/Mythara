"""Riftmere – Bodentexturen (prozedural, gemalter Stil, kachelbar).

Jede Schicht ist ein Quadrat N x N, das an allen Rändern nahtlos weiterläuft.
Ausgabe:
  boden_farbe_512.webp / boden_farbe_256.webp  4 x 4 Raster, Farbe (sRGB)
  boden_hoehe_512.webp / boden_hoehe_256.webp  4 x 4 Raster, Höhe (grau, für die Höhenmischung)
  boden_schichten.json                          Namen, Kachelmaß in Metern, mittlere Farbe (linear)
Aufruf: python3 texturen.py <ausgabeordner>
"""
import json, math, os, sys
import numpy as np
import cv2

N = 512
F32 = np.float32


# ───────── Grundbausteine (alle periodisch) ─────────
def rauschen(zellen, seed, n=N):
    """glattes Wertrauschen 0..1, exakt periodisch für jede Stützstellenzahl (kubisch über cv2.remap)"""
    zx, zy = (zellen, zellen) if np.isscalar(zellen) else zellen
    r = np.random.default_rng(seed).random((zy, zx)).astype(F32)
    pad = 3
    rp = np.pad(r, pad, mode="wrap")
    xs = ((np.arange(n, dtype=np.float64) + 0.5) * zx / n - 0.5 + pad).astype(F32)
    ys = ((np.arange(n, dtype=np.float64) + 0.5) * zy / n - 0.5 + pad).astype(F32)
    mx, my = np.meshgrid(xs, ys)
    return cv2.remap(rp, mx, my, cv2.INTER_CUBIC)


def fbm(zellen, seed, oktaven=4, n=N, abfall=0.5):
    s, a, summe = np.zeros((n, n), F32), 1.0, 0.0
    for i in range(oktaven):
        z = zellen * 2 ** i
        if z > n // 2:
            break
        s += rauschen(z, seed * 31 + i, n) * a
        summe += a
        a *= abfall
    s /= summe
    lo, hi = np.percentile(s, 1), np.percentile(s, 99)
    return np.clip((s - lo) / (hi - lo + 1e-6), 0, 1)


def worley(zx, zy, seed, zitter=0.85, versatz=0.0, n=N):
    """Voronoi periodisch. Rückgabe F1, F2 (in Zelleinheiten), Zellnummer, Vektor zum nächsten Punkt (dx, dy)"""
    rng = np.random.default_rng(seed)
    off = rng.random((zy, zx, 2)).astype(F32)
    y, x = np.mgrid[0:n, 0:n].astype(F32)
    x = (x + 0.5) / n * zx
    y = (y + 0.5) / n * zy
    cy = np.floor(y).astype(np.int32)
    b1 = np.full((n, n), 9.0, F32); b2 = b1.copy(); idn = np.zeros((n, n), np.int32)
    vx = np.zeros((n, n), F32); vy = np.zeros((n, n), F32)
    wx = np.zeros((n, n), F32); wy = np.zeros((n, n), F32)
    for dy in (-1, 0, 1):
        yy = cy + dy
        ny = yy % zy
        # Reihenversatz (Läuferverband): ungerade Reihen um `versatz` Zellen nach rechts
        sh = (ny % 2) * versatz
        cx = np.floor(x - sh).astype(np.int32)
        for dx in (-1, 0, 1):
            xx = cx + dx
            nx = xx % zx
            o = off[ny, nx]
            px = xx + sh + 0.5 + (o[..., 0] - 0.5) * zitter
            py = yy + 0.5 + (o[..., 1] - 0.5) * zitter
            ddx, ddy = x - px, y - py
            d = np.sqrt(ddx * ddx + ddy * ddy)
            neu = d < b1
            zweit = (~neu) & (d < b2)
            wx = np.where(neu, vx, np.where(zweit, ddx, wx)); wy = np.where(neu, vy, np.where(zweit, ddy, wy))
            b2 = np.where(neu, b1, np.minimum(b2, d))
            b1 = np.where(neu, d, b1)
            idn = np.where(neu, ny * zx + nx, idn)
            vx = np.where(neu, ddx, vx); vy = np.where(neu, ddy, vy)
    # Abstand zur Mittelsenkrechten zwischen nächstem und zweitnächstem Punkt, mal 2 (gleiche Einheit wie F2-F1)
    lx, ly = wx - vx, wy - vy
    kante = (wx * wx + wy * wy - vx * vx - vy * vy) / (np.sqrt(lx * lx + ly * ly) + 1e-6)
    return b1, b1 + np.maximum(kante, 0), idn, vx, vy


def zellwert(idn, seed, anzahl):
    return np.random.default_rng(seed).random(anzahl + 1).astype(F32)[idn]


def mische(bild, farbe, maske):
    """bild (n,n,3) float 0..1, farbe rgb 0..255 oder Feld, maske 0..1"""
    f = np.asarray(farbe, F32) / 255.0 if not isinstance(farbe, np.ndarray) or farbe.ndim == 1 else farbe
    m = maske[..., None]
    return bild * (1 - m) + f * m


def verlauf(t, a, b):
    a = np.asarray(a, F32) / 255; b = np.asarray(b, F32) / 255
    return a + (b - a) * t[..., None]


def glatt(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


class Pinsel:
    """Striche und Ellipsen, exakt nahtlos: jede Form wird einmal auf eine 3n x 3n große Fläche gezeichnet
    (Mitte = die Kachel) und die Fläche danach auf die Kachel zurückgefaltet. So schneidet OpenCV nichts am Rand ab.
    Formen werden in Farbstufen gesammelt; jede Stufe ist eine Maske und wird zum Schluss einmal aufgetragen."""

    def __init__(self, n=N):
        self.n = n
        self.stufen = {}

    def _maske(self, farbe, hoehe):
        k = (tuple(int(c) for c in farbe), round(hoehe, 2))
        if k not in self.stufen:
            self.stufen[k] = np.zeros((3 * self.n, 3 * self.n), np.uint8)
        return self.stufen[k]

    def _p(self, x, y):
        return int(round((x % self.n + self.n) * 16)), int(round((y % self.n + self.n) * 16))

    def strich(self, p0, p1, farbe, dicke, hoehe=0.6):
        m = self._maske(farbe, hoehe)
        a = self._p(*p0)
        b = (a[0] + int(round((p1[0] - p0[0]) * 16)), a[1] + int(round((p1[1] - p0[1]) * 16)))
        cv2.line(m, a, b, 255, max(1, int(round(dicke))), cv2.LINE_AA, 4)

    def ellipse(self, mitte, achsen, winkel, farbe, hoehe=0.6):
        m = self._maske(farbe, hoehe)
        ax = (max(1, int(round(achsen[0] * 16))), max(1, int(round(achsen[1] * 16))))
        cv2.ellipse(m, self._p(*mitte), ax, winkel, 0, 360, 255, -1, cv2.LINE_AA, 4)

    def _falten(self, m):
        n = self.n
        return np.max(m.reshape(3, n, 3, n).transpose(0, 2, 1, 3).reshape(9, n, n), axis=0)

    def auftragen(self, bild, hoehe, deck=1.0, hoehe_mischen=True):
        for (farbe, h), m in self.stufen.items():
            a = self._falten(m).astype(F32) / 255.0 * deck
            bild = mische(bild, farbe, a)
            if hoehe_mischen:
                hoehe = hoehe * (1 - a) + h * a
        self.stufen = {}
        return bild, hoehe


def stufe(farbe, k=10):
    """Farbe auf ein Raster runden, damit sich Striche in wenigen Masken sammeln"""
    return tuple(int(round(c / k) * k) for c in farbe)


def tonvar(farbe, rng, v=0.12, stich=0.04):
    f = np.asarray(farbe, F32) * (1 + (rng.random() - 0.5) * 2 * v)
    f = f * (1 + (rng.random(3) - 0.5) * 2 * stich)
    return np.clip(f, 0, 255)


def weich(bild, s=0.7):
    if s <= 0:
        return bild
    k = int(math.ceil(s * 3)) * 2 + 1
    p = k
    b = np.pad(bild, ((p, p), (p, p)) + ((0, 0),) * (bild.ndim - 2), mode="wrap")
    b = cv2.GaussianBlur(b, (k, k), s)
    return b[p:-p, p:-p]


def rnd(seed):
    return np.random.default_rng(seed)


# ───────── Schichten ─────────
def gras_grund(seed, dunkel, hell, gelb, n_striche, strich_hell, strich_dunkel):
    r = rnd(seed)
    t = fbm(4, seed, 4)
    bild = verlauf(t, dunkel, hell)
    g = fbm(3, seed + 1, 3)
    bild = mische(bild, gelb, glatt(0.55, 0.95, g) * 0.55)
    hoehe = 0.35 + 0.3 * fbm(8, seed + 2, 3)
    flow = fbm(2, seed + 3, 2) * math.pi * 2
    P = Pinsel()
    for _ in range(n_striche):
        x, y = r.random() * N, r.random() * N
        a = flow[int(y) % N, int(x) % N] + (r.random() - 0.5) * 1.6
        l = 5 + r.random() * 9
        if r.random() < 0.55:
            f, h = stufe(tonvar(strich_hell, r)), 0.8
        else:
            f, h = stufe(tonvar(strich_dunkel, r)), 0.45
        P.strich((x, y), (x + math.cos(a) * l, y + math.sin(a) * l), f, 1.5 + r.random() * 1.5, h)
    bild, hoehe = P.auftragen(bild, hoehe, 0.85)
    for _ in range(700):  # dunkle Lücken zwischen den Halmen
        x, y = r.random() * N, r.random() * N
        P.ellipse((x, y), (1.2 + r.random() * 1.8, 1 + r.random()), r.random() * 180, stufe(np.asarray(strich_dunkel) * 0.6), 0.1)
    bild, hoehe = P.auftragen(bild, hoehe, 0.6)
    return bild, hoehe, r


def s_gras(seed=11):
    bild, hoehe, r = gras_grund(seed, (54, 88, 36), (92, 130, 52), (124, 136, 54), 9000, (120, 158, 66), (48, 78, 32))
    return weich(bild, 0.6), weich(hoehe, 0.8)


def s_gras_trocken(seed=12):
    bild, hoehe, r = gras_grund(seed, (122, 114, 62), (160, 146, 84), (176, 156, 88), 8000, (190, 172, 104), (104, 98, 54))
    kahl = glatt(0.62, 0.8, fbm(5, seed + 9, 4))
    erde = verlauf(fbm(16, seed + 10, 3), (118, 94, 62), (142, 116, 80))
    bild = bild * (1 - kahl[..., None] * 0.85) + erde * kahl[..., None] * 0.85
    hoehe = hoehe * (1 - kahl * 0.7)
    P = Pinsel()
    for _ in range(500):  # kleine Risse und Krümel im kahlen Boden
        x, y = r.random() * N, r.random() * N
        if kahl[int(y), int(x)] > 0.5:
            P.ellipse((x, y), (1.5 + r.random() * 2, 1 + r.random()), r.random() * 180, stufe((96, 76, 50)), 0.2)
    bild, hoehe = P.auftragen(bild, hoehe, 0.7)
    return weich(bild, 0.6), weich(hoehe, 0.8)


def s_gras_blumen(seed=13):
    bild, hoehe, r = gras_grund(seed, (60, 96, 40), (100, 138, 56), (128, 140, 58), 8500, (126, 164, 70), (50, 82, 34))
    bild, hoehe = weich(bild, 0.5), weich(hoehe, 0.7)
    P = Pinsel()
    farben = [(238, 234, 222), (244, 208, 72), (196, 166, 222), (236, 164, 184), (250, 250, 240)]
    for _ in range(70):
        cx, cy = r.random() * N, r.random() * N
        f = farben[r.integers(len(farben))]
        for _ in range(r.integers(6, 18)):
            x, y = cx + r.normal() * 14, cy + r.normal() * 14
            rr = 2.0 + r.random() * 2.0
            P.ellipse((x + 1.2, y + 1.4), (rr, rr), 0, stufe((40, 64, 28)), 0.5)  # Schatten
            P.ellipse((x, y), (rr, rr * 0.9), r.random() * 180, stufe(tonvar(f, r, 0.06, 0.02), 6), 0.95)
    bild, hoehe = P.auftragen(bild, hoehe)
    for _ in range(0):
        pass
    return bild, hoehe


def s_waldboden(seed=14):
    r = rnd(seed)
    bild = verlauf(fbm(5, seed, 4), (66, 52, 36), (96, 76, 50))
    moos = glatt(0.6, 0.85, fbm(4, seed + 1, 4))
    bild = mische(bild, (78, 92, 46), moos * 0.8)
    hoehe = 0.3 + 0.2 * fbm(10, seed + 2, 3)
    P = Pinsel()
    blatt = [(122, 84, 44), (148, 104, 52), (100, 70, 40), (132, 98, 48), (112, 108, 58), (140, 96, 52), (88, 62, 38), (96, 92, 52)]
    for _ in range(1500):
        x, y = r.random() * N, r.random() * N
        f = stufe(tonvar(blatt[r.integers(len(blatt))], r, 0.1, 0.03))
        a = r.random() * 180
        L, B = 4 + r.random() * 6, 2.2 + r.random() * 2.5
        P.ellipse((x + 1, y + 1.2), (L, B), a, stufe((44, 34, 24)), 0.3)
        P.ellipse((x, y), (L, B), a, f, 0.7 + r.random() * 0.25)
    bild, hoehe = P.auftragen(bild, hoehe, 0.92)
    for _ in range(1300):  # Nadeln
        x, y = r.random() * N, r.random() * N; a = r.random() * math.pi; l = 4 + r.random() * 5
        P.strich((x, y), (x + math.cos(a) * l, y + math.sin(a) * l), stufe(tonvar((150, 112, 66), r)), 1, 0.75)
    for _ in range(26):  # Zweige
        x, y = r.random() * N, r.random() * N; a = r.random() * math.pi * 2; l = 30 + r.random() * 50
        f = stufe(tonvar((72, 54, 36), r))
        P.strich((x, y), (x + math.cos(a) * l, y + math.sin(a) * l), f, 2.5, 0.9)
        for _ in range(3):
            t = r.random(); bx, by = x + math.cos(a) * l * t, y + math.sin(a) * l * t
            b = a + (r.random() - 0.5) * 1.8; bl = 8 + r.random() * 12
            P.strich((bx, by), (bx + math.cos(b) * bl, by + math.sin(b) * bl), f, 1.5, 0.85)
    bild, hoehe = P.auftragen(bild, hoehe, 0.9)
    return weich(bild, 0.5), weich(hoehe, 0.8)


def kiesel(P, r, anzahl, rmin, rmax, farben, schatten, hoehe_k=0.85, maske=None):
    for _ in range(anzahl):
        x, y = r.random() * N, r.random() * N
        if maske is not None and r.random() > maske[int(y) % N, int(x) % N]:
            continue
        a = rmin + r.random() * (rmax - rmin); b = a * (0.6 + r.random() * 0.35); w = r.random() * 180
        f = np.asarray(farben[r.integers(len(farben))], F32) * (0.85 + r.random() * 0.3)
        P.ellipse((x + a * 0.25, y + a * 0.35), (a * 1.05, b * 1.05), w, stufe(schatten), 0.2)
        P.ellipse((x, y), (a, b), w, stufe(f, 8), hoehe_k)
        P.ellipse((x - a * 0.2, y - a * 0.25), (a * 0.5, b * 0.45), w, stufe(np.minimum(f * 1.18, 255), 8), min(1, hoehe_k + 0.1))


def s_erde(seed=15):
    """Trampelpfad / Erdweg: festgetreten, fleckig, Kiesel"""
    r = rnd(seed)
    bild = verlauf(fbm(4, seed, 4), (112, 86, 58), (140, 108, 74))
    hell = glatt(0.55, 0.85, fbm(6, seed + 1, 3))
    bild = mische(bild, (156, 124, 86), hell * 0.55)
    hoehe = 0.35 + 0.25 * fbm(12, seed + 2, 3)
    k = fbm(64, seed + 3, 2)
    bild = bild * (0.93 + 0.14 * k[..., None])
    P = Pinsel()
    for _ in range(140):  # Trittspuren als weiche, dunklere Bögen
        x, y = r.random() * N, r.random() * N; a = r.random() * 180
        P.ellipse((x, y), (9 + r.random() * 6, 5 + r.random() * 3), a, stufe((104, 80, 54)), 0.25)
    bild, hoehe = P.auftragen(bild, hoehe, 0.35)
    kiesel(P, r, 190, 2.2, 5.5, [(150, 144, 132), (170, 158, 136), (128, 120, 110), (176, 168, 150)], (78, 60, 42))
    bild, hoehe = P.auftragen(bild, hoehe)
    return weich(bild, 0.55), weich(hoehe, 0.7)


def s_lehm_rissig(seed=16):
    """vertrockneter Boden mit Rissen"""
    r = rnd(seed)
    f1, f2, idn, _, _ = worley(9, 9, seed, 0.9)
    e = f2 - f1
    g1, g2, _, _, _ = worley(23, 23, seed + 1, 0.9)
    e2 = g2 - g1
    pv = zellwert(idn, seed + 2, 81)
    bild = verlauf(fbm(5, seed + 3, 4), (160, 128, 88), (184, 152, 108))
    bild = bild * (0.92 + 0.14 * pv[..., None])
    rand = glatt(0.16, 0.04, e)  # aufgebogene, hellere Schollenränder
    bild = mische(bild, (200, 172, 130), rand * 0.45)
    riss = glatt(0.085, 0.04, e)
    fein = glatt(0.045, 0.02, e2) * glatt(0.45, 0.65, fbm(6, seed + 4, 3))
    bild = mische(bild, (88, 66, 46), np.maximum(riss, fein * 0.8))
    hoehe = glatt(0.0, 0.2, e) * 0.7 + 0.25 + 0.05 * pv
    hoehe = hoehe * (1 - fein * 0.5)
    return weich(bild, 0.55), weich(hoehe, 0.6)


def s_schlamm(seed=17):
    r = rnd(seed)
    bild = verlauf(fbm(4, seed, 4), (58, 46, 32), (84, 68, 46))
    hoehe = 0.25 + 0.4 * fbm(6, seed + 1, 4)
    p = fbm(5, seed + 2, 4)
    pfuetze = glatt(0.74, 0.79, p)
    rand = glatt(0.66, 0.74, p) * (1 - pfuetze)
    bild = mische(bild, (96, 78, 54), rand * 0.45)
    spiegel = verlauf(glatt(0.74, 0.95, p), (52, 44, 34), (70, 68, 60))
    bild = bild * (1 - pfuetze[..., None]) + spiegel * pfuetze[..., None]
    hoehe = hoehe * (1 - pfuetze) + 0.02 * pfuetze
    P = Pinsel()
    for _ in range(300):  # Schlieren
        x, y = r.random() * N, r.random() * N; a = r.random() * math.pi; l = 10 + r.random() * 18
        mx, my = x + math.cos(a) * l * 0.5 + (r.random() - 0.5) * 6, y + math.sin(a) * l * 0.5 + (r.random() - 0.5) * 6
        f = stufe(tonvar((96, 78, 52), r, 0.15))
        P.strich((x, y), (mx, my), f, 2 + r.random() * 2, 0.55)
        P.strich((mx, my), (x + math.cos(a) * l, y + math.sin(a) * l), f, 2 + r.random() * 2, 0.55)
    bild, hoehe = P.auftragen(bild, hoehe, 0.5 * 1)
    glanz = glatt(0.74, 0.77, p) * (1 - glatt(0.79, 0.84, p))
    bild = mische(bild, (120, 118, 104), glanz * 0.35)
    return weich(bild, 0.8), weich(hoehe, 1.0)


def s_sand(seed=18):
    r = rnd(seed)
    bild = verlauf(fbm(4, seed, 4), (190, 164, 120), (212, 188, 142))
    warp = fbm(3, seed + 1, 3)
    y, x = np.mgrid[0:N, 0:N].astype(F32) / N
    phase = y * 14 + x * 2 + warp * 3.0
    w = 0.5 + 0.5 * np.sin(phase * 2 * math.pi)
    w = w ** 1.6
    staerke = 0.35 + 0.65 * fbm(3, seed + 2, 2)
    bild = mische(bild, (226, 204, 160), w * 0.55 * staerke)
    bild = mische(bild, (170, 144, 104), (1 - w) ** 3 * 0.45 * staerke)
    k = fbm(128, seed + 3, 1)
    bild = bild * (0.95 + 0.1 * k[..., None])
    hoehe = 0.35 + 0.35 * w * staerke + 0.1 * fbm(8, seed + 4, 2)
    P = Pinsel()
    kiesel(P, r, 25, 1.5, 3, [(150, 140, 126), (236, 226, 210), (196, 176, 150)], (150, 126, 92))
    bild, hoehe = P.auftragen(bild, hoehe)
    return weich(bild, 0.5), weich(hoehe, 0.8)


def s_kies(seed=19):
    """Kies und Geröll: dichte, runde Steine"""
    r = rnd(seed)
    f1, f2, idn, vx, vy = worley(34, 34, seed, 0.9)
    n = 34 * 34
    rad = 0.36 + 0.14 * zellwert(idn, seed + 1, n)
    t = np.clip(f1 / rad, 0, 1.2)
    stein = glatt(1.02, 0.9, t)
    gew = np.sqrt(np.clip(1 - t * t, 0, 1))
    grau = 0.42 + 0.3 * zellwert(idn, seed + 2, n)
    warm = zellwert(idn, seed + 3, n)
    farbe = np.stack([grau * (1.0 + 0.08 * warm), grau * (0.98 + 0.03 * warm), grau * (0.93 - 0.04 * warm)], -1)
    licht = 0.72 + 0.28 * gew + 0.12 * np.clip((-vx - vy) / (rad + 1e-3), -1, 1) * gew
    farbe = farbe * licht[..., None]
    grund = verlauf(fbm(8, seed + 4, 3), (58, 52, 44), (84, 76, 64))
    bild = grund * (1 - stein[..., None]) + farbe * stein[..., None]
    bild = bild * (0.94 + 0.12 * fbm(40, seed + 5, 2)[..., None])
    hoehe = stein * (0.4 + 0.6 * gew) * (0.85 + 0.15 * zellwert(idn, seed + 6, n))
    return weich(bild, 0.45), weich(hoehe, 0.6)


def pflaster(seed, zx, zy, versatz, zitter, fuge, grau_lo, grau_hi, fugenfarbe, moos, rund):
    r = rnd(seed)
    f1, f2, idn, vx, vy = worley(zx, zy, seed, zitter, versatz)
    n = zx * zy
    e = f2 - f1
    stein = glatt(fuge * 0.6, fuge * 1.4, e)
    w = glatt(fuge, fuge + rund, e)  # Wölbung
    pv = zellwert(idn, seed + 1, n)
    g = grau_lo + (grau_hi - grau_lo) * pv
    stich = zellwert(idn, seed + 2, n) - 0.5
    farbe = np.stack([g * (1 + 0.05 * stich), g * (1 + 0.01 * stich), g * (1 - 0.05 * stich)], -1) / 255.0
    flecken = fbm(10, seed + 3, 4)
    farbe = farbe * (0.86 + 0.2 * flecken[..., None])
    farbe = farbe * (0.74 + 0.26 * w[..., None])
    farbe = mische(farbe, np.minimum(farbe * 1.18, 1), glatt(0.5, 1.0, w) * glatt(0.5, 0.8, fbm(14, seed + 4, 2)) * 0.5)
    fugen = verlauf(fbm(12, seed + 5, 3), np.asarray(fugenfarbe) * 0.8, fugenfarbe)
    fugen = mische(fugen, (70, 92, 46), glatt(0.55, 0.75, fbm(6, seed + 6, 3)) * moos)
    bild = fugen * (1 - stein[..., None]) + farbe * stein[..., None]
    hoehe = 0.15 + 0.8 * w * (0.85 + 0.15 * pv)
    return bild, hoehe


def s_kopfstein(seed=20):
    bild, hoehe = pflaster(seed, 10, 12, 0.5, 0.42, 0.11, 118, 168, (88, 80, 68), 0.55, 0.22)
    return weich(bild, 0.5), weich(hoehe, 0.6)


def s_steinplatten(seed=21):
    bild, hoehe = pflaster(seed, 6, 6, 0.0, 0.85, 0.075, 140, 178, (82, 88, 60), 0.85, 0.08)
    return weich(bild, 0.5), weich(hoehe, 0.6)


def s_fels(seed=22):
    """Fels: liegende Bänke mit Absätzen, kantige Brocken, offene Klüfte (an Hängen seitlich projiziert, y = oben)"""
    r = rnd(seed)
    y, x = np.mgrid[0:N, 0:N].astype(F32) / N
    warp = fbm(3, seed + 1, 3)
    bank_pos = y * 7 + warp * 1.4
    bank = np.floor(bank_pos); innen = bank_pos - bank
    bid = (bank.astype(np.int32) % 7 + 7) % 7
    bton = np.random.default_rng(seed + 2).random(7).astype(F32)[bid]
    # Brocken je Bank: in x gestreckte Zellen
    f1, f2, idn, vx, vy = worley(6, 14, seed + 3, 0.9)
    e = f2 - f1
    kx = zellwert(idn, seed + 4, 84) - 0.5
    facette = 0.86 + 0.32 * (0.5 - innen) * 0.9 + 0.22 * kx * np.clip(vx * 2, -1, 1)
    grund = verlauf(fbm(6, seed + 5, 4), (110, 104, 94), (150, 144, 132))
    bild = grund * (0.88 + 0.24 * bton[..., None]) * facette[..., None]
    # Absatz unten an jeder Bank: dunkle Schattenkante, oben helle Kante
    absatz = glatt(0.1, 0.0, innen) + glatt(0.9, 1.0, innen) * 0.0
    obenhell = glatt(0.85, 0.98, innen)
    bild = mische(bild, (60, 56, 50), absatz * 0.85)
    bild = mische(bild, (176, 170, 156), obenhell * 0.35)
    # Klüfte: nur ein Teil der Zellgrenzen, als feine dunkle Linien
    sicht = glatt(0.45, 0.6, fbm(4, seed + 6, 3))
    kluft = glatt(0.07, 0.02, e) * sicht
    bild = mische(bild, (66, 62, 56), kluft * 0.8)
    flecken = fbm(12, seed + 7, 4)
    bild = bild * (0.9 + 0.18 * flecken[..., None])
    flechte = glatt(0.82, 0.87, fbm(26, seed + 8, 3)) * glatt(0.5, 0.75, fbm(5, seed + 11, 2))
    bild = mische(bild, (150, 152, 104), flechte * 0.4)
    bild = mische(bild, (176, 136, 84), glatt(0.91, 0.94, fbm(30, seed + 9, 2)) * 0.3)
    hoehe = 0.25 + 0.5 * (1 - absatz) * (0.6 + 0.4 * innen) + 0.15 * flecken - 0.25 * kluft
    return weich(bild, 0.5), weich(np.clip(hoehe, 0, 1), 0.7)


def s_schnee(seed=23):
    r = rnd(seed)
    t = fbm(3, seed, 4)
    bild = verlauf(t, (196, 210, 228), (238, 242, 248))
    w = fbm(5, seed + 1, 3)
    y, x = np.mgrid[0:N, 0:N].astype(F32) / N
    wind = 0.5 + 0.5 * np.sin((x * 6 + y * 3 + w * 2) * 2 * math.pi)
    bild = mische(bild, (214, 224, 238), (1 - wind) ** 2 * 0.35)
    P = Pinsel()
    for _ in range(260):
        x0, y0 = r.random() * N, r.random() * N
        P.ellipse((x0, y0), (0.9, 0.9), 0, (255, 255, 255), 0.9)
    bild, _ = P.auftragen(bild, np.zeros((N, N), F32), 0.8, False)
    hoehe = 0.3 + 0.5 * t + 0.1 * wind
    return weich(bild, 0.6), weich(hoehe, 1.0)


def s_eis(seed=24):
    r = rnd(seed)
    t = fbm(3, seed, 4)
    bild = verlauf(t, (128, 178, 214), (186, 220, 240))
    tief = glatt(0.62, 0.85, fbm(4, seed + 1, 3))
    bild = mische(bild, (100, 150, 196), tief * 0.6)
    f1, f2, _, _, _ = worley(5, 5, seed + 2, 0.95)
    g1, g2, _, _, _ = worley(13, 13, seed + 3, 0.95)
    riss = np.maximum(glatt(0.03, 0.008, f2 - f1), glatt(0.025, 0.006, g2 - g1) * glatt(0.5, 0.7, fbm(5, seed + 4, 3)))
    bild = mische(bild, (232, 244, 250), riss * 0.85)
    P = Pinsel()
    for _ in range(160):  # eingeschlossene Luftblasen als helle Schlieren
        x0, y0 = r.random() * N, r.random() * N; a = r.random() * math.pi; l = 6 + r.random() * 16
        P.strich((x0, y0), (x0 + math.cos(a) * l, y0 + math.sin(a) * l), (214, 234, 246), 1.5, 0.5)
    bild, _ = P.auftragen(bild, np.zeros((N, N), F32), 0.5, False)
    hoehe = 0.45 + 0.15 * t - 0.25 * riss
    return weich(bild, 0.5), weich(hoehe, 0.8)


def s_dielen(seed=25):
    r = rnd(seed)
    breite = N / 10  # 10 Bretter auf 2 m = 0,2 m
    y, x = np.mgrid[0:N, 0:N].astype(F32)
    brett = np.floor(y / breite).astype(np.int32)
    lage = (y - brett * breite) / breite
    # Stöße: je Brett 1–2 Stöße an zufälligen Stellen (periodisch in x)
    stoss_maske = np.zeros((N, N), F32); id2 = np.zeros((N, N), np.int32)
    for b in range(10):
        n_s = r.integers(1, 3)
        xs = np.sort(r.random(n_s) * N)
        zeile = brett == b
        xr = x[zeile]
        seg = np.searchsorted(xs, xr) % n_s
        id2[zeile] = b * 4 + seg
        d = np.min(np.abs(((xr[:, None] - xs[None]) + N / 2) % N - N / 2), axis=1)
        stoss_maske[zeile] = glatt(2.2, 0.8, d)
    pv = zellwert(id2, seed + 1, 40)
    ton = np.stack([pv, pv, pv], -1)
    grund = verlauf(np.clip(0.2 + 0.6 * pv, 0, 1), (104, 72, 44), (150, 108, 68))
    mase = rauschen((6, 80), seed + 2)
    mase2 = rauschen((14, 160), seed + 3)
    maserung = 0.5 + 0.5 * np.sin((mase * 6 + mase2 * 2 + lage * 3) * 2 * math.pi)
    bild = grund * (0.86 + 0.18 * maserung[..., None])
    fuge = glatt(0.06, 0.0, np.minimum(lage, 1 - lage))
    kante = glatt(0.14, 0.05, np.minimum(lage, 1 - lage))
    bild = bild * (1 - 0.18 * kante[..., None])
    bild = mische(bild, (46, 32, 22), np.maximum(fuge, stoss_maske))
    P = Pinsel()
    for b in range(10):  # Nägel
        for _ in range(3):
            xn = r.random() * N
            for o in (0.3, 0.7):
                P.ellipse((xn, (b + o) * breite), (1.6, 1.6), 0, (58, 50, 44), 0.6)
    bild, _ = P.auftragen(bild, np.zeros((N, N), F32), 0.9, False)
    hoehe = 0.75 * (1 - np.maximum(fuge, stoss_maske)) + 0.15 * pv + 0.05 * maserung
    return weich(bild, 0.45), weich(hoehe, 0.5)


def s_acker(seed=26):
    r = rnd(seed)
    y, x = np.mgrid[0:N, 0:N].astype(F32) / N
    wob = rauschen((4, 4), seed) * 0.4
    s = 0.5 + 0.5 * np.cos((y * 8 + wob) * 2 * math.pi)
    s = s ** 0.8
    bild = verlauf(s, (86, 62, 40), (136, 104, 70))
    bild = bild * (0.9 + 0.2 * fbm(20, seed + 1, 3)[..., None])
    P = Pinsel()
    for _ in range(900):  # Schollen auf den Kämmen
        x0, y0 = r.random() * N, r.random() * N
        if s[int(y0), int(x0)] < 0.55:
            continue
        a = 2 + r.random() * 3.5
        P.ellipse((x0 + 1, y0 + 1.3), (a, a * 0.7), r.random() * 180, (70, 50, 32), 0.4)
        P.ellipse((x0, y0), (a, a * 0.7), r.random() * 180, stufe(tonvar((146, 114, 78), r, 0.1)), 0.95)
    bild, _ = P.auftragen(bild, np.zeros((N, N), F32), 0.85, False)
    for _ in range(220):  # Stoppeln
        x0, y0 = r.random() * N, r.random() * N; a = r.random() * math.pi; l = 4 + r.random() * 4
        P.strich((x0, y0), (x0 + math.cos(a) * l, y0 + math.sin(a) * l), stufe(tonvar((182, 162, 106), r)), 1.2, 0.9)
    bild, _ = P.auftragen(bild, np.zeros((N, N), F32), 0.8, False)
    hoehe = 0.15 + 0.75 * s
    return weich(bild, 0.5), weich(hoehe, 0.8)


# Name, Funktion, Kachelmaß in Metern (so viele Meter deckt ein Bild ab)
SCHICHTEN = [
    ("gras", s_gras, 7.0),
    ("gras_trocken", s_gras_trocken, 7.0),
    ("gras_blumen", s_gras_blumen, 7.0),
    ("waldboden", s_waldboden, 4.0),
    ("erde", s_erde, 3.0),
    ("lehm_rissig", s_lehm_rissig, 4.0),
    ("schlamm", s_schlamm, 4.0),
    ("sand", s_sand, 5.0),
    ("kies", s_kies, 2.5),
    ("kopfstein", s_kopfstein, 3.4),
    ("steinplatten", s_steinplatten, 4.2),
    ("fels", s_fels, 7.0),
    ("schnee", s_schnee, 6.0),
    ("eis", s_eis, 5.0),
    ("dielen", s_dielen, 2.0),
    ("acker", s_acker, 4.0),
]


def srgb_lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def main(ziel):
    os.makedirs(ziel, exist_ok=True)
    farben, hoehen, info = [], [], []
    for name, f, mass in SCHICHTEN:
        bild, hoehe = f()
        bild = np.clip(bild, 0, 1)
        hoehe = np.clip(hoehe, 0, 1)
        # Höhe auf 0..1 strecken (die Mischung im Shader rechnet mit dem vollen Bereich)
        lo, hi = np.percentile(hoehe, 0.5), np.percentile(hoehe, 99.5)
        hoehe = np.clip((hoehe - lo) / (hi - lo + 1e-6), 0, 1)
        farben.append((bild * 255 + 0.5).astype(np.uint8))
        hoehen.append((hoehe * 255 + 0.5).astype(np.uint8))
        lin = srgb_lin(farben[-1].astype(F32) / 255).reshape(-1, 3).mean(0)
        info.append(dict(name=name, mass=mass, mittel_linear=[round(float(v), 5) for v in lin],
                         mittel_srgb="#%02x%02x%02x" % tuple(int(v) for v in farben[-1].reshape(-1, 3).mean(0))))
        print(f"{name:14s} {info[-1]['mittel_srgb']}", flush=True)
    # Raster 4 x 4 mit Rand: jede Zelle ist g + 2 * rand breit, der Rand ist die eigene Fortsetzung (nahtlos),
    # damit die WebP-Kompression keine Nachbarschicht in die Kachel zieht. Der Lader schneidet den Rand ab.
    def raster(L, g):
        rd = g * 3 // 64
        z = [np.pad(cv2.resize(t, (g, g), interpolation=cv2.INTER_AREA) if t.shape[0] != g else t, ((rd, rd), (rd, rd)) + ((0, 0),) * (t.ndim - 2), mode="wrap") for t in L]
        return np.vstack([np.hstack(z[i * 4:(i + 1) * 4]) for i in range(4)])
    for g in (512, 256):
        f, h = raster(farben, g), raster(hoehen, g)
        q = 90 if g == 512 else 95  # kleine Fassung: höhere Güte, sonst wird das Kompressionsrauschen an der Kante sichtbar
        cv2.imwrite(os.path.join(ziel, f"boden_farbe_{g}.webp"), cv2.cvtColor(f, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_WEBP_QUALITY, q])
        cv2.imwrite(os.path.join(ziel, f"boden_hoehe_{g}.webp"), cv2.cvtColor(h, cv2.COLOR_GRAY2BGR), [cv2.IMWRITE_WEBP_QUALITY, q])
    cv2.imwrite(os.path.join(ziel, "boden_farbe_512_verlustfrei.png"), cv2.cvtColor(np.vstack([np.hstack(farben[i * 4:(i + 1) * 4]) for i in range(4)]), cv2.COLOR_RGB2BGR))
    json.dump(dict(raster=[4, 4], groessen=[512, 256], rand={'512': 24, '256': 12}, schichten=info), open(os.path.join(ziel, "boden_schichten.json"), "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "out")
