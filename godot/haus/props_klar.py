#!/usr/bin/env python3
"""Brunnen und Marktstände der Waldmark im Stil „Klar“ (glb). Maße und Fuß wie in welt3d/natur.ts (brunnen(), marktstand(tuch)),
damit sie an derselben Stelle stehen. Aufruf: python3 props_klar.py <zielordner>"""
import sys, os
import numpy as np
from klar_bau import Netz, glb, lin, rng, wahl

STEIN = ("#7d776e", "#8a847a", "#716b63", "#837b6f", "#77716a")
HOLZ, BALKEN = "#7a5634", "#4e321d"

def ziegeldach(N, x0, x1, z_vorn, z_hinten, y_vorn, y_hinten, reihen, spalten, farben, dicke=0.08):
    """eine Dachseite aus einzelnen Ziegeln, von der Traufe (vorn) zum First (hinten)"""
    rueck = z_hinten < z_vorn
    for r in range(reihen):
        t0, t1 = r / reihen, min((r + 1) / reihen + 0.06, 1.0)
        z0 = z_vorn + (z_hinten - z_vorn) * t0; z1 = z_vorn + (z_hinten - z_vorn) * t1
        y0 = y_vorn + (y_hinten - y_vorn) * t0 + 0.03; y1 = y_vorn + (y_hinten - y_vorn) * t1
        vers = 0.5 if r % 2 else 0.0
        for k in range(-1, spalten + 1):
            xa = x0 + (x1 - x0) * (k + vers) / spalten; xb = x0 + (x1 - x0) * (k + 1 + vers) / spalten
            xa, xb = max(xa, x0), min(xb, x1)
            if xb - xa < 0.04: continue
            xa += 0.01; xb -= 0.01
            dz = 0.03 if rueck else -0.03
            if rueck: e = [(xa, y0 + 0.03, z0 + dz), (xb, y0 + 0.03, z0 + dz), (xb, y1, z1), (xa, y1, z1)]
            else:     e = [(xb, y0 + 0.03, z0 + dz), (xa, y0 + 0.03, z0 + dz), (xa, y1, z1), (xb, y1, z1)]
            N.platte(e, dicke, wahl(*farben), 0.05)

# ───────────────────────── Brunnen ─────────────────────────
def brunnen():
    N = Netz(0.1); L = Netz()
    MX, MZ = 0.0, -0.35
    N.art = 0.3
    N.ring(MX, MZ, 0.0, 1.44, -0.12, 0.03, 24, "#4f4b45", 0.0, innen=False)                       # Mörtelbett
    N.ring(MX, MZ, 0.8, 1.0, 0.05, 0.86, 24, "#4f4b45", 0.0)                                       # Fugen hinter der Mauer
    N.ring(MX, MZ, 1.02, 1.42, -0.1, 0.07, 16, "#8a847a", 0.06, farben=STEIN)                 # Pflasterkranz
    N.ring(MX, MZ, 0.78, 1.02, 0.05, 0.42, 12, "#7d776e", 0.06, farben=STEIN)
    N.ring(MX, MZ, 0.78, 1.02, 0.42, 0.78, 12, "#7d776e", 0.06, a0=np.pi / 12, farben=STEIN)
    N.ring(MX, MZ, 0.72, 1.09, 0.78, 0.9, 16, "#9a948a", 0.04, farben=("#9a948a", "#a19b90", "#928c82"))   # Rand
    # Wasser
    N.art = 0.0
    for i in range(16):
        w0, w1 = 2 * np.pi * i / 16, 2 * np.pi * (i + 1) / 16
        f = lin(wahl("#2f6f8f", "#336f8c", "#2b6888"))
        N.tri((MX, 0.48, MZ), (MX + np.cos(w1) * 0.78, 0.48, MZ + np.sin(w1) * 0.78), (MX + np.cos(w0) * 0.78, 0.48, MZ + np.sin(w0) * 0.78), f)
    for i in range(5):   # Lichtflecken
        w = rng.uniform(0, 2 * np.pi); r = rng.uniform(0.15, 0.55)
        x, z = MX + np.cos(w) * r, MZ + np.sin(w) * r
        N.box(x - 0.06, x + 0.06, 0.48, 0.485, z - 0.02, z + 0.02, "#7fb4c8", 0.05, "o")
    N.art = 0.1
    # Pfosten, Querbalken mit Seilwinde, Kurbel
    for x in (-1.16, 1.16):
        N.box(x - 0.08, x + 0.08, -0.05, 2.25, MZ - 0.08, MZ + 0.08, BALKEN, 0.04)
        N.box(x - 0.11, x + 0.11, -0.05, 0.25, MZ - 0.11, MZ + 0.11, "#6f6a62", 0.05)              # Steinfuß
    N.walze((-1.1, 1.55, MZ), (1.1, 1.55, MZ), 0.07, 8, HOLZ)
    N.walze((-0.28, 1.55, MZ), (0.28, 1.55, MZ), 0.11, 8, "#b89a62", deckel=True)                   # Seilwickel
    N.box(1.24, 1.3, 1.49, 1.61, MZ - 0.03, MZ + 0.03, "#2b2622", 0.0)
    N.box(1.27, 1.33, 1.25, 1.61, MZ - 0.03, MZ + 0.03, "#2b2622", 0.0)
    N.walze((1.3, 1.25, MZ), (1.5, 1.25, MZ), 0.03, 6, HOLZ)
    # Seil und Eimer
    N.box(-0.015, 0.015, 1.05, 1.45, MZ + 0.1, MZ + 0.13, "#b89a62", 0.0)
    N.walze((0, 0.86, MZ + 0.12), (0, 1.07, MZ + 0.12), 0.13, 8, "#6e4a2a")
    N.walze((0, 0.88, MZ + 0.12), (0, 0.92, MZ + 0.12), 0.135, 8, "#3b3530", deckel=False)
    N.walze((0, 1.01, MZ + 0.12), (0, 1.05, MZ + 0.12), 0.135, 8, "#3b3530", deckel=False)
    N.box(-0.14, 0.14, 1.13, 1.15, MZ + 0.11, MZ + 0.13, "#3b3530", 0.0)
    # Eimer neben dem Brunnen
    N.walze((1.25, 0.0, MZ + 0.75), (1.25, 0.28, MZ + 0.75), 0.15, 8, "#6e4a2a")
    N.walze((1.25, 0.05, MZ + 0.75), (1.25, 0.09, MZ + 0.75), 0.155, 8, "#3b3530", deckel=False)
    N.art = 0.7
    # Dach: zwei Seiten aus Ziegeln, First in x, Giebelbalken, Firstkappe
    XA, XB, YT, YF = -1.42, 1.42, 2.05, 2.72
    ziegeldach(N, XA, XB, MZ + 0.95, MZ, YT, YF, 4, 7, ("#94503a", "#8a4733", "#9c573e", "#834331"))
    ziegeldach(N, XA, XB, MZ - 0.95, MZ, YT, YF, 4, 7, ("#94503a", "#8a4733", "#9c573e", "#834331"))
    for zs in (MZ + 0.95, MZ - 0.95):
        N.box(XA, XB, YT - 0.12, YT + 0.02, min(zs, zs - np.sign(zs - MZ) * 0.06), max(zs, zs - np.sign(zs - MZ) * 0.06), "#4a2e1a", 0.03)
    N.box(-1.2, 1.2, 2.18, 2.3, MZ - 0.06, MZ + 0.06, BALKEN, 0.03)                                # Pfette
    for x in (XA - 0.02, XB + 0.02):
        for s in (1, -1):
            a = np.array([x, YT - 0.02, MZ + s * 0.95]); b = np.array([x, YF + 0.08, MZ])
            q = np.array([0.05, 0, 0]); up = np.array([0, 0.16, 0]); f = lin("#4a2e1a")
            N.quad(a - q + up, a + q + up, b + q + up, b - q + up, f)
            N.quad(a + q, b + q, b + q + up, a + q + up, f * 0.9); N.quad(b - q, a - q, a - q + up, b - q + up, f * 0.9)
    for k in range(7):
        xa = XA + (XB - XA) * k / 7; xb = XA + (XB - XA) * (k + 1) / 7 - 0.02
        f = lin("#5e2a1c") * (1 + rng.uniform(-0.06, 0.06))
        a = (xa, YF + 0.16, MZ); b = (xb, YF + 0.16, MZ)
        N.quad((xa, YF - 0.01, MZ + 0.16), (xb, YF - 0.01, MZ + 0.16), b, a, f)
        N.quad((xb, YF - 0.01, MZ - 0.16), (xa, YF - 0.01, MZ - 0.16), a, b, f * 0.85)
        N.tri((xa, YF - 0.01, MZ - 0.16), (xa, YF - 0.01, MZ + 0.16), a, f * 0.7)
        N.tri((xb, YF - 0.01, MZ + 0.16), (xb, YF - 0.01, MZ - 0.16), b, f * 0.7)
    return [N, L]

# ───────────────────────── Marktstand ─────────────────────────
WAREN = {
    "01": ("#b8433a", "obst"),
    "02": ("#3f6aa0", "fisch"),
    "03": ("#5f8a3a", "gemuese"),
}

def marktstand(tuch, ware):
    N = Netz(0.1); L = Netz()
    hell = "#e8dcc0"
    # Pfosten: vorn niedriger (Tuch fällt nach vorn ab)
    for x in (-1.42, 1.42):
        N.box(x - 0.07, x + 0.07, 0, 2.08, -0.17, -0.03, BALKEN, 0.04)
        N.box(x - 0.07, x + 0.07, 0, 2.36, -1.07, -0.93, BALKEN, 0.04)
    N.box(-1.5, 1.5, 1.98, 2.08, -0.18, -0.02, BALKEN, 0.03)
    N.box(-1.5, 1.5, 2.26, 2.36, -1.08, -0.92, BALKEN, 0.03)
    # Theke: Bretter vorn, Platte oben, Seiten
    for k in range(8):
        x0 = -1.45 + k * 2.9 / 8
        N.box(x0 + 0.01, x0 + 2.9 / 8 - 0.01, 0.02, 0.86, -0.06, 0.0, wahl("#8a6440", "#83603f", "#916a45", "#7d5a3a"), 0.05, "osewu")
    N.box(-1.45, 1.45, 0.02, 0.86, -0.7, -0.06, "#5a3a20", 0.03, "nwe")
    N.box(-1.55, 1.55, 0.86, 0.95, -0.78, 0.06, "#9a7048", 0.04)
    for yy in (0.25, 0.6):
        N.box(-1.47, 1.47, yy, yy + 0.07, 0.0, 0.03, BALKEN, 0.03)
    N.art = 0.5
    # Tuch: Streifen, schräg von vorn (tief) nach hinten (hoch), vorn ein Zackensaum
    n = 8
    for k in range(n):
        xa = -1.6 + k * 3.2 / n; xb = xa + 3.2 / n
        farbe = tuch if k % 2 == 0 else hell
        N.platte([(xb, 2.02, 0.28), (xa, 2.02, 0.28), (xa, 2.56, -1.25), (xb, 2.56, -1.25)][::-1] if False else
                 [(xa, 2.02, 0.28), (xb, 2.02, 0.28), (xb, 2.56, -1.25), (xa, 2.56, -1.25)], 0.03, farbe, 0.03)
        f = lin(farbe)
        # Zacke vorn (beidseitig sichtbar)
        a, b, c = (xa, 2.0, 0.29), (xb, 2.0, 0.29), ((xa + xb) / 2, 1.76, 0.29)
        N.tri(a, c, b, f * 0.95); N.tri(a, b, c, f * 0.75)
        a2, b2 = (xa, 2.0, 0.29), (xb, 2.0, 0.29)
        N.quad((xa, 2.0, 0.29), (xb, 2.0, 0.29), (xb, 2.06, 0.29), (xa, 2.06, 0.29), f)
    N.art = 0.0
    # Tuch und Waren ohne Holzkörnung
    # Waren auf der Theke in flachen Kisten
    for k in range(4):
        cx = -1.1 + k * 0.73
        N.box(cx - 0.3, cx + 0.3, 0.95, 1.08, -0.62, -0.1, wahl("#7a5634", "#6e4c2e", "#83603f"), 0.05)
        for i in range(9):
            x = cx - 0.2 + (i % 3) * 0.2 + rng.uniform(-0.03, 0.03); z = -0.52 + (i // 3) * 0.16 + rng.uniform(-0.02, 0.02)
            if ware == "obst":
                N.kugel((x, 1.15, z), 0.085, wahl("#c0392b", "#d04a2c", "#b83226") if k % 2 == 0 else wahl("#c9c24a", "#b8c04a"), 0.08)
                if i % 3 == 0: N.box(x - 0.008, x + 0.008, 1.22, 1.27, z - 0.008, z + 0.008, "#4a3020", 0.0)
            elif ware == "fisch":
                if k % 2 == 0:
                    N.kugel((x, 1.12, z), 0.09, wahl("#9fb4c0", "#8aa3b3", "#b0c2cc"), 0.06, platt=0.45)
                    N.tri((x + 0.08, 1.12, z), (x + 0.15, 1.15, z + 0.05), (x + 0.15, 1.15, z - 0.05), lin("#6f8796"))
                else:
                    N.kugel((x, 1.13, z), 0.095, wahl("#b07a3e", "#c08a48", "#a06a34"), 0.06, platt=0.6)
            else:
                if k % 2 == 0:
                    N.kugel((x, 1.16, z), 0.1, wahl("#5f9a3c", "#6fae46", "#4f8a34"), 0.08)
                else:
                    N.walze((x - 0.07, 1.11, z), (x + 0.09, 1.11, z), 0.035, 5, wahl("#e07a2a", "#d06a22"))
                    N.box(x - 0.11, x - 0.06, 1.1, 1.13, z - 0.03, z + 0.03, "#4f8a34", 0.05)
    # Säcke und ein Korb vor dem Stand
    for (x, z) in ((-1.2, 0.45), (-0.85, 0.55)):
        sack = wahl("#b09a6a", "#a48d5e")
        N.kugel((x, 0.24, z), 0.22, sack, 0.05, platt=1.1, seg=7, ringe=4)
        N.walze((x, 0.36, z), (x, 0.5, z), 0.1, 6, sack)
        N.walze((x, 0.5, z), (x, 0.56, z), 0.07, 6, "#8a7650")
    N.walze((1.15, 0.0, 0.45), (1.15, 0.3, 0.45), 0.22, 8, "#a8844e")
    N.walze((1.15, 0.26, 0.45), (1.15, 0.31, 0.45), 0.235, 8, "#7a5a34", deckel=False)
    for i in range(5):
        N.kugel((1.15 + rng.uniform(-0.1, 0.1), 0.34, 0.45 + rng.uniform(-0.1, 0.1)), 0.08, "#c0392b" if ware == "obst" else ("#9fb4c0" if ware == "fisch" else "#5f9a3c"))
    # Schild am linken Pfosten
    N.box(-1.42 - 0.02, -1.42 + 0.02, 1.62, 1.66, -0.1, 0.28, BALKEN, 0.0)
    N.box(-1.42 - 0.03, -1.42 + 0.03, 1.28, 1.6, 0.0, 0.32, "#9a7048", 0.04)
    N.box(-1.42 - 0.04, -1.42 + 0.04, 1.36, 1.52, 0.06, 0.26, tuch, 0.03)
    return [N, L]

if __name__ == "__main__":
    ziel = sys.argv[1] if len(sys.argv) > 1 else "."
    glb(os.path.join(ziel, "brunnen_01_klar.glb"), brunnen())
    for nr, (tuch, ware) in WAREN.items():
        glb(os.path.join(ziel, f"marktstand_{nr}_klar.glb"), marktstand(tuch, ware))
