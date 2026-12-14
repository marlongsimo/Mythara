#!/usr/bin/env python3
"""Holzhaus der Waldmark (Bauplan dorf_haus_holz_01) im Stil „Klar“ als glb:
flach schattierte Flächen, keine Texturen, Farbe je Fläche (leicht gestreut wie handgemalt), klare Silhouette mit vielen Details.
Maße wie der Bauplan: 5 m breit, 4 m tief, Satteldach mit First in x (1,7 m), Tür links der Mitte, Fenster Süd (mit Läden und
Blumenkasten) und Ost, Kamin. Ursprung = Fuß (Mitte der Südwand auf dem Boden); x nach Osten, y nach oben, z nach Süden.
Aufruf: python3 haus_klar.py <ziel.glb>"""
import json, struct, sys
import numpy as np

rng = np.random.default_rng(7)

def lin(hexf):
    c = np.array([int(hexf[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

class Netz:
    def __init__(self):
        self.p, self.n, self.c = [], [], []
    def tri(self, a, b, c, farbe):
        a, b, c = (np.asarray(v, np.float32) for v in (a, b, c))
        n = np.cross(b - a, c - a); l = np.linalg.norm(n)
        if l < 1e-9: return
        n /= l
        for v in (a, b, c):
            self.p.append(v); self.n.append(n); self.c.append(farbe)
    def quad(self, a, b, c, d, farbe):   # gegen den Uhrzeigersinn von außen gesehen (glTF)
        self.tri(a, b, c, farbe); self.tri(a, c, d, farbe)
    def box(self, x0, x1, y0, y1, z0, z1, hexf, streu=0.06, seiten=None):
        f = lin(hexf) * (1 + rng.uniform(-streu, streu))
        oben, unten = f * 1.0, f * 0.8
        P = lambda x, y, z: (x, y, z)
        s = seiten or "osnwou"
        if "o" in s: self.quad(P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), oben)          # oben
        if "u" in s: self.quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), unten)       # unten
        if "s" in s: self.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), f)          # Süd (+z)
        if "n" in s: self.quad(P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), f * 0.92)   # Nord
        if "e" in s: self.quad(P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), f * 0.96)   # Ost
        if "w" in s: self.quad(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), f * 0.96)   # West
    def platte(self, ecken, dicke, hexf, streu=0.05):
        """schräge Platte: 4 Ecken der Oberseite (gegen den Uhrzeigersinn von oben), nach unten entlang der Normalen verdickt"""
        f = lin(hexf) * (1 + rng.uniform(-streu, streu))
        a, b, c, d = (np.asarray(v, np.float32) for v in ecken)
        n = np.cross(b - a, d - a); n /= np.linalg.norm(n)
        A, B, C, D = (v - n * dicke for v in (a, b, c, d))
        self.quad(a, b, c, d, f)
        self.quad(B, A, D, C, f * 0.7)
        for (p, q, P_, Q) in ((a, b, A, B), (b, c, B, C), (c, d, C, D), (d, a, D, A)):
            self.quad(P_, Q, q, p, f * 0.82)

H = Netz(); LICHT = Netz()
BODEN, SOCKEL = 0.0, 0.32
X0, X1, ZN, ZS = -2.5, 2.5, -4.0, 0.0
WAND = SOCKEL + 2.25               # Oberkante Wand
DACH_AUF = 0.24                    # Dach liegt auf dem Rähm auf
FIRST = WAND + 1.7 + DACH_AUF
ZM = (ZN + ZS) / 2
UEBER = 0.42
HOLZ, BALKEN, DUNKEL = "#8b6542", "#4e321d", "#2a1d14"

# ── Steinsockel aus einzelnen Steinen ──
H.box(X0 - 0.1, X1 + 0.1, -0.5, SOCKEL - 0.04, ZN - 0.1, ZS + 0.1, "#6f6a62", 0.03)
for (ax0, ax1, az0, az1, laengs) in ((X0 - 0.12, X1 + 0.12, ZS + 0.02, ZS + 0.13, True), (X0 - 0.12, X1 + 0.12, ZN - 0.13, ZN - 0.02, True),
                                     (X1 + 0.02, X1 + 0.13, ZN - 0.12, ZS + 0.12, False), (X0 - 0.13, X0 - 0.02, ZN - 0.12, ZS + 0.12, False)):
    a, b = (ax0, ax1) if laengs else (az0, az1)
    for reihe, (y0, y1) in enumerate(((-0.1, 0.13), (0.13, SOCKEL))):
        t = a + (0.25 if reihe else 0)
        while t < b - 0.05:
            l = rng.uniform(0.45, 0.75); e = min(t + l, b)
            if laengs: H.box(t + 0.02, e - 0.02, y0 + 0.015, y1 - 0.015, az0, az1, rng.choice(["#7d776e", "#8a847a", "#716b63", "#837b6f"]), 0.05)
            else: H.box(ax0, ax1, y0 + 0.015, y1 - 0.015, t + 0.02, e - 0.02, rng.choice(["#7d776e", "#8a847a", "#716b63", "#837b6f"]), 0.05)
            t = e

# ── Innenraum (dunkel, schaut durch Tür und Fenster) ──
H.box(X0 + 0.1, X1 - 0.1, SOCKEL, WAND, ZN + 0.1, ZS - 0.1, DUNKEL, 0.0)

# Öffnungen: (Wand, von, bis entlang der Wand, y0, y1)
TUER = ("s", -1.0, 0.0, SOCKEL, SOCKEL + 1.95)
FS = ("s", 1.2 - 0.475, 1.2 + 0.475, SOCKEL + 1.0, SOCKEL + 1.85)
FO = ("o", -2.0 - 0.45, -2.0 + 0.45, SOCKEL + 1.0, SOCKEL + 1.8)
OEFF = [TUER, FS, FO]

# ── Bretterwände: waagerechte Bohlen, um Öffnungen ausgespart ──
def wand(seite, a0, a1):
    y = SOCKEL; i = 0
    while y < WAND - 0.01:
        h = min(0.205, WAND - y); i += 1
        aus = 0.04 + (0.015 if i % 2 else 0.0)
        luecken = sorted((o[1], o[2]) for o in OEFF if o[0] == seite and o[3] < y + h - 0.01 and o[4] > y + 0.01)
        t = a0
        for (l0, l1) in luecken + [(a1, a1)]:
            if l0 > t + 0.02:
                farbe = rng.choice(["#8b6542", "#83603f", "#916a45", "#7d5a3a"])
                if seite == "s": H.box(t, l0, y + 0.008, y + h - 0.008, ZS - 0.06, ZS + aus, farbe, 0.05, "osewu")
                if seite == "n": H.box(t, l0, y + 0.008, y + h - 0.008, ZN - aus, ZN + 0.06, farbe, 0.05, "onewu")
                if seite == "o": H.box(X1 - 0.06, X1 + aus, y + 0.008, y + h - 0.008, t, l0, farbe, 0.05, "oesnu")
                if seite == "w": H.box(X0 - aus, X0 + 0.06, y + 0.008, y + h - 0.008, t, l0, farbe, 0.05, "owsnu")
            t = max(t, l1)
        y += h
wand("s", X0 + 0.12, X1 - 0.12); wand("n", X0 + 0.12, X1 - 0.12)
wand("o", ZN + 0.12, ZS - 0.12); wand("w", ZN + 0.12, ZS - 0.12)

# ── Eckpfosten und Rähm ──
for x in (X0, X1):
    for z in (ZN, ZS):
        H.box(x - 0.14, x + 0.14, SOCKEL - 0.02, WAND + 0.06, z - 0.14, z + 0.14, BALKEN, 0.04)
H.box(X0 - 0.12, X1 + 0.12, WAND - 0.1, WAND + 0.06, ZS - 0.02, ZS + 0.12, BALKEN, 0.04)
H.box(X0 - 0.12, X1 + 0.12, WAND - 0.1, WAND + 0.06, ZN - 0.12, ZN + 0.02, BALKEN, 0.04)
H.box(X1 - 0.02, X1 + 0.12, WAND - 0.1, WAND + 0.06, ZN, ZS, BALKEN, 0.04)
H.box(X0 - 0.12, X0 + 0.02, WAND - 0.1, WAND + 0.06, ZN, ZS, BALKEN, 0.04)

# ── Giebel (Ost/West): senkrechte Bretter bis unter die Dachschräge ──
def dachhoehe(z):
    return WAND + DACH_AUF - 0.04 + (FIRST - WAND - DACH_AUF + 0.04) * (1 - abs(z - ZM) / ((ZS - ZN) / 2))
for x0, x1 in ((X0 - 0.02, X0 + 0.08), (X1 - 0.08, X1 + 0.02)):
    z = ZN
    while z < ZS - 0.01:
        z1 = min(z + 0.26, ZS); zm = (z + z1) / 2
        H.box(x0, x1, WAND + 0.06, dachhoehe(zm) - 0.05, z + 0.01, z1 - 0.01, rng.choice(["#7a5636", "#835c39", "#6f4e31"]), 0.05)
        z = z1
    H.box(x0 - 0.04, x1 + 0.04, WAND + 0.5, WAND + 0.6, ZN + 0.5, ZS - 0.5, BALKEN, 0.03)   # Querbalken im Giebel

# ── Dach: Ziegelreihen als einzelne, leicht versetzte Platten, Firstkappe, Windbretter ──
RX0, RX1 = X0 - UEBER, X1 + UEBER
for seite in (1, -1):   # 1 = Süd, -1 = Nord
    z_tr = ZS + UEBER if seite == 1 else ZN - UEBER
    y_tr = WAND + DACH_AUF - UEBER * (FIRST - WAND - DACH_AUF) / ((ZS - ZN) / 2)
    reihen = 8
    for r in range(reihen):
        t0, t1 = r / reihen, (r + 1) / reihen + 0.05
        z0 = z_tr + (ZM - z_tr) * t0; z1 = z_tr + (ZM - z_tr) * min(t1, 1.0)
        y0 = y_tr + (FIRST - y_tr) * t0 + 0.05; y1 = y_tr + (FIRST - y_tr) * min(t1, 1.0) + 0.05
        hub = 0.04
        n = 11; versatz = 0.5 if r % 2 else 0.0
        for k in range(-1, n + 1):
            xa = RX0 + (RX1 - RX0) * (k + versatz) / n; xb = RX0 + (RX1 - RX0) * (k + 1 + versatz) / n
            xa, xb = max(xa, RX0), min(xb, RX1)
            if xb - xa < 0.05: continue
            xa += 0.012; xb -= 0.012
            farbe = rng.choice(["#94503a", "#8a4733", "#9c573e", "#834331", "#8f4c35"])
            if seite == 1:
                ecken = [(xa, y0 + hub, z0 + 0.04), (xb, y0 + hub, z0 + 0.04), (xb, y1, z1), (xa, y1, z1)]
            else:
                ecken = [(xb, y0 + hub, z0 - 0.04), (xa, y0 + hub, z0 - 0.04), (xa, y1, z1), (xb, y1, z1)]
            H.platte(ecken, 0.1, farbe, 0.05)
    # Unterlage (verhindert Lücken zwischen den Ziegeln)
    if seite == 1:
        H.platte([(RX0, y_tr, z_tr), (RX1, y_tr, z_tr), (RX1, FIRST, ZM), (RX0, FIRST, ZM)], 0.06, "#4a2a1c", 0.0)
    else:
        H.platte([(RX1, y_tr, z_tr), (RX0, y_tr, z_tr), (RX0, FIRST, ZM), (RX1, FIRST, ZM)], 0.06, "#4a2a1c", 0.0)
    # Traufbrett
    zz = z_tr + seite * 0.02
    H.box(RX0, RX1, y_tr - 0.18, y_tr + 0.02, min(zz, zz - seite * 0.06), max(zz, zz - seite * 0.06), "#4a2e1a", 0.03)
# Firstkappe
for k in range(10):
    xa = RX0 + (RX1 - RX0) * k / 10; xb = RX0 + (RX1 - RX0) * (k + 1) / 10 - 0.02
    f = lin("#5e2a1c") * (1 + rng.uniform(-0.06, 0.06))
    a = (xa, FIRST + 0.2, ZM); b = (xb, FIRST + 0.2, ZM)
    H.quad((xa, FIRST + 0.02, ZM + 0.2), (xb, FIRST + 0.02, ZM + 0.2), b, a, f)
    H.quad((xb, FIRST + 0.02, ZM - 0.2), (xa, FIRST + 0.02, ZM - 0.2), a, b, f * 0.85)
    H.tri((xa, FIRST + 0.02, ZM - 0.2), (xa, FIRST + 0.02, ZM + 0.2), a, f * 0.7)
    H.tri((xb, FIRST + 0.02, ZM + 0.2), (xb, FIRST + 0.02, ZM - 0.2), b, f * 0.7)
# Windbretter an den Giebelkanten
for x in (RX0 - 0.02, RX1 + 0.02):
    for seite in (1, -1):
        z_tr = ZS + UEBER if seite == 1 else ZN - UEBER
        y_tr = WAND + DACH_AUF - UEBER * (FIRST - WAND - DACH_AUF) / ((ZS - ZN) / 2)
        a = np.array([x, y_tr + 0.02, z_tr]); b = np.array([x, FIRST + 0.12, ZM])
        q = np.array([0.06, 0, 0]); up = np.array([0, 0.2, 0])
        f = lin("#4a2e1a")
        ecken = [a - q, a + q, b + q, b - q]
        H.quad(*(v + up for v in (ecken[0], ecken[1], ecken[2], ecken[3])), f)
        H.quad(a - q, a + q + 0 * q, a + q + up, a - q + up, f * 0.8)
        H.quad(b + q, b - q, b - q + up, b + q + up, f * 0.8)
        H.quad(a + q, b + q, b + q + up, a + q + up, f * 0.9)
        H.quad(b - q, a - q, a - q + up, b - q + up, f * 0.9)
# ── Kamin ──
KX, KZ = 1.3, -2.6
y = WAND - 0.3; i = 0
while y < FIRST + 0.55:
    H.box(KX - 0.32, KX + 0.32, y, y + 0.18, KZ - 0.32, KZ + 0.32, rng.choice(["#7d776e", "#8a847a", "#716b63"]), 0.05)
    y += 0.18; i += 1
H.box(KX - 0.4, KX + 0.4, y, y + 0.1, KZ - 0.4, KZ + 0.4, "#5f5a53", 0.03)
H.box(KX - 0.2, KX + 0.2, y + 0.1, y + 0.12, KZ - 0.2, KZ + 0.2, "#1d1814", 0.0, "o")

# ── Tür ──
tx0, tx1, ty0, ty1 = TUER[1], TUER[2], TUER[3], TUER[4]
H.box(tx0 - 0.12, tx0, ty0, ty1 + 0.12, ZS - 0.02, ZS + 0.1, BALKEN, 0.03)
H.box(tx1, tx1 + 0.12, ty0, ty1 + 0.12, ZS - 0.02, ZS + 0.1, BALKEN, 0.03)
H.box(tx0 - 0.18, tx1 + 0.18, ty1, ty1 + 0.16, ZS - 0.02, ZS + 0.12, BALKEN, 0.03)
for k in range(4):
    a = tx0 + k * (tx1 - tx0) / 4
    H.box(a + 0.008, a + (tx1 - tx0) / 4 - 0.008, ty0, ty1, ZS - 0.1, ZS - 0.04, rng.choice(["#6e4a2a", "#76502e", "#684526"]), 0.05)
for yy in (ty0 + 0.35, ty1 - 0.35):
    H.box(tx0 + 0.04, tx1 - 0.04, yy, yy + 0.1, ZS - 0.04, ZS - 0.01, "#5a3a20", 0.03)
H.box(tx1 - 0.18, tx1 - 0.12, ty0 + 0.9, ty0 + 1.0, ZS - 0.01, ZS + 0.04, "#2b2622", 0.0)          # Griff
H.box(tx0 - 0.25, tx1 + 0.25, 0.0, ty0, ZS + 0.05, ZS + 0.55, "#8a847a", 0.04)                     # Stufe
# ── Fenster ──
def fenster(seite, a0, a1, y0, y1, laeden, blumen):
    def b(u0, u1, v0, v1, w0, w1, farbe, streu=0.04):
        # u = entlang der Wand, v = Höhe, w = nach außen
        if seite == "s": H.box(u0, u1, v0, v1, ZS + w0, ZS + w1, farbe, streu)
        else: H.box(X1 + w0, X1 + w1, v0, v1, -u1, -u0, farbe, streu)
    if seite == "o": a0, a1 = -a1, -a0
    b(a0, a1, y0, y1, -0.12, -0.08, "#33404c", 0.0)          # Scheibe (zurückgesetzt)
    b(a0 - 0.1, a0, y0, y1, -0.04, 0.09, BALKEN)
    b(a1, a1 + 0.1, y0, y1, -0.04, 0.09, BALKEN)
    b(a0 - 0.1, a1 + 0.1, y1, y1 + 0.1, -0.04, 0.09, BALKEN)
    b(a0 - 0.16, a1 + 0.16, y0 - 0.08, y0, -0.04, 0.16, "#6e4a2a")   # Sims
    m = (a0 + a1) / 2; ym = (y0 + y1) / 2
    b(m - 0.03, m + 0.03, y0, y1, -0.1, -0.04, BALKEN)       # Sprossenkreuz
    b(a0, a1, ym - 0.03, ym + 0.03, -0.1, -0.04, BALKEN)
    if laeden:
        w = (a1 - a0) / 2
        for u0, u1 in ((a0 - 0.12 - w, a0 - 0.12), (a1 + 0.12, a1 + 0.12 + w)):
            b(u0, u1, y0, y1, 0.06, 0.1, "#3f6a3c")
            for k in range(1, 3):
                v = u0 + (u1 - u0) * k / 3
                b(v - 0.008, v + 0.008, y0, y1, 0.1, 0.11, "#2c4a2a", 0.0)
            b(u0, u1, y0 + 0.15, y0 + 0.22, 0.1, 0.12, "#2c4a2a", 0.0)
            b(u0, u1, y1 - 0.22, y1 - 0.15, 0.1, 0.12, "#2c4a2a", 0.0)
    if blumen:
        b(a0 - 0.08, a1 + 0.08, y0 - 0.3, y0 - 0.1, 0.12, 0.38, "#5a3a20")
        for k in range(9):
            u = a0 + (a1 - a0) * (k + 0.5) / 9
            w = 0.18 + rng.uniform(0, 0.12)
            b(u - 0.06, u + 0.06, y0 - 0.1, y0 + 0.0 + rng.uniform(0, 0.08), w - 0.05, w + 0.05, "#3e6a2c", 0.1)
            if k % 2 == 0:
                hb = y0 + 0.05 + rng.uniform(0, 0.06)
                b(u - 0.05, u + 0.05, hb, hb + 0.08, w - 0.05, w + 0.05, rng.choice(["#d23c2e", "#f0c93c", "#f2efe6", "#c04a8a"]), 0.05)
fenster("s", FS[1], FS[2], FS[3], FS[4], True, True)
fenster("o", FO[1], FO[2], FO[3], FO[4], True, False)

# ── Laterne neben der Tür (leuchtet) ──
lx = tx1 + 0.42
H.box(lx - 0.03, lx + 0.03, ty1 - 0.1, ty1 - 0.04, ZS + 0.04, ZS + 0.3, "#2b2622", 0.0)
H.box(lx - 0.11, lx + 0.11, ty1 - 0.42, ty1 - 0.38, ZS + 0.16, ZS + 0.38, "#2b2622", 0.0)
H.box(lx - 0.09, lx + 0.09, ty1 - 0.14, ty1 - 0.1, ZS + 0.18, ZS + 0.36, "#2b2622", 0.0)
LICHT.box(lx - 0.07, lx + 0.07, ty1 - 0.38, ty1 - 0.14, ZS + 0.2, ZS + 0.34, "#ffcf6a", 0.0)

# ── Kleinkram: Holzstapel an der Westwand, Fass neben der Tür ──
for r in range(3):
    for k in range(5 - r):
        z = -3.4 + k * 0.32 + r * 0.16; y = 0.16 + r * 0.27
        n = 6; R = 0.15
        f = lin(rng.choice(["#8a6440", "#7a5634", "#93704a"]))
        for i in range(n):
            a0, a1 = 2 * np.pi * i / n, 2 * np.pi * (i + 1) / n
            p0 = (np.cos(a0) * R, np.sin(a0) * R); p1 = (np.cos(a1) * R, np.sin(a1) * R)
            xa, xb = X0 - 1.2, X0 - 0.15
            H.quad((xa, y + p0[1], z + p0[0]), (xb, y + p0[1], z + p0[0]), (xb, y + p1[1], z + p1[0]), (xa, y + p1[1], z + p1[0]), f * (0.8 + 0.2 * np.sin(a0 + 1)))
            H.tri((xb, y, z), (xb, y + p1[1], z + p1[0]), (xb, y + p0[1], z + p0[0]), lin("#c9a56e"))
            H.tri((xa, y, z), (xa, y + p0[1], z + p0[0]), (xa, y + p1[1], z + p1[0]), lin("#c9a56e"))
fx, fz = tx0 - 0.75, ZS + 0.5
for i in range(10):
    a0, a1 = 2 * np.pi * i / 10, 2 * np.pi * (i + 1) / 10
    for (ya, yb, ra, rb) in ((0.0, 0.4, 0.27, 0.32), (0.4, 0.8, 0.32, 0.27)):
        f = lin("#7a5232") * (0.9 + 0.1 * np.cos(a0))
        H.quad((fx + np.cos(a0) * ra, ya, fz + np.sin(a0) * ra), (fx + np.cos(a0) * rb, yb, fz + np.sin(a0) * rb),
               (fx + np.cos(a1) * rb, yb, fz + np.sin(a1) * rb), (fx + np.cos(a1) * ra, ya, fz + np.sin(a1) * ra), f)
    for yr in (0.12, 0.66):
        r = 0.3 if yr < 0.4 else 0.3
        H.quad((fx + np.cos(a0) * (r + 0.015), yr, fz + np.sin(a0) * (r + 0.015)), (fx + np.cos(a0) * (r + 0.015), yr + 0.05, fz + np.sin(a0) * (r + 0.015)),
               (fx + np.cos(a1) * (r + 0.015), yr + 0.05, fz + np.sin(a1) * (r + 0.015)), (fx + np.cos(a1) * (r + 0.015), yr, fz + np.sin(a1) * (r + 0.015)), lin("#3b3530"))
    H.tri((fx, 0.8, fz), (fx + np.cos(a1) * 0.27, 0.8, fz + np.sin(a1) * 0.27), (fx + np.cos(a0) * 0.27, 0.8, fz + np.sin(a0) * 0.27), lin("#8a6440"))

# ── glb schreiben ──
def glb(ziel, teile):
    bin_ = b""; acc = []; views = []; prims = []
    def add(arr, typ, comp, ziel_=None, mm=False):
        nonlocal bin_
        while len(bin_) % 4: bin_ += b"\0"
        off = len(bin_); bin_ += arr.tobytes()
        views.append({"buffer": 0, "byteOffset": off, "byteLength": arr.nbytes, **({"target": ziel_} if ziel_ else {})})
        a = {"bufferView": len(views) - 1, "componentType": comp, "count": int(arr.shape[0]), "type": typ}
        if mm: a["min"] = arr.min(0).tolist(); a["max"] = arr.max(0).tolist()
        acc.append(a); return len(acc) - 1
    for mi, n in enumerate(teile):
        P = np.array(n.p, np.float32); N = np.array(n.n, np.float32)
        C = np.concatenate([np.clip(np.array(n.c, np.float32), 0, 1), np.ones((len(n.c), 1), np.float32)], 1)
        I = np.arange(len(P), dtype=np.uint32)
        prims.append({"attributes": {"POSITION": add(P, "VEC3", 5126, 34962, True), "NORMAL": add(N, "VEC3", 5126, 34962), "COLOR_0": add(C, "VEC4", 5126, 34962)},
                      "indices": add(I, "SCALAR", 5125, 34963), "material": mi})
    gl = {"asset": {"version": "2.0", "generator": "riftmere haus_klar.py"}, "scene": 0, "scenes": [{"nodes": [0]}],
          "nodes": [{"mesh": 0, "name": "haus_holz_01_klar"}], "meshes": [{"primitives": prims}],
          "materials": [{"name": "haus", "pbrMetallicRoughness": {"baseColorFactor": [1, 1, 1, 1], "metallicFactor": 0, "roughnessFactor": 1}},
                        {"name": "licht", "pbrMetallicRoughness": {"baseColorFactor": [1, 1, 1, 1], "metallicFactor": 0, "roughnessFactor": 1}, "emissiveFactor": [1.0, 0.72, 0.32]}],
          "accessors": acc, "bufferViews": views, "buffers": [{"byteLength": len(bin_)}]}
    js = json.dumps(gl).encode(); js += b" " * ((4 - len(js) % 4) % 4)
    while len(bin_) % 4: bin_ += b"\0"
    out = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(bin_), 0x004E4942) + bin_
    open(ziel, "wb").write(out)
    print(ziel, "Dreiecke:", sum(len(n.p) // 3 for n in teile), "Größe:", len(out) // 1024, "KB")

glb(sys.argv[1] if len(sys.argv) > 1 else "haus_holz_01_klar.glb", [H, LICHT])
