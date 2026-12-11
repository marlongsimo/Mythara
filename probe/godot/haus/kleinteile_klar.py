#!/usr/bin/env python3
"""Kleinteile der Waldmark im Stil „Klar“ (Maße und Fuß wie welt3d/natur.ts bzw. die Kenney-Modelle in echtzeit/welt3d/modelle.json).
Ausgabe: <ziel>/<typ>.glb und <ziel>/kleinteile.json (Plätze mit Drehung wie im Live-Client: Palisaden nach Nachbarn ausgerichtet).
Aufruf: python3 kleinteile_klar.py <ziel>"""
import json, os, sys
import numpy as np
from klar_bau import Netz, glb, lin, rng, wahl
from bauten_klar import stab, WURZEL, W3D

HOLZ, BALKEN = "#7a5634", "#4e321d"
STEIN = ("#7d776e", "#8a847a", "#716b63", "#837b6f")

def pfahl(N, x, z, r, h, farbe):
    """sechseckiger Pfahl mit Spitze und heller Schnittfläche"""
    n = 6
    for i in range(n):
        w0, w1 = 2 * np.pi * i / n, 2 * np.pi * (i + 1) / n
        f = lin(farbe) * (0.82 + 0.18 * np.cos(w0 - 0.6))
        p = lambda w, y, rr=r: (x + np.cos(w) * rr, y, z + np.sin(w) * rr)
        N.quad(p(w1, 0), p(w0, 0), p(w0, h), p(w1, h), f)
        N.tri(p(w1, h), p(w0, h), (x, h + 0.42, z), lin("#c9a56e") * (0.85 + 0.15 * np.cos(w0 - 0.6)))

def fass(N, x, z, r=0.3, h=0.72, y0=0.0):
    for i in range(10):
        w0, w1 = 2 * np.pi * i / 10, 2 * np.pi * (i + 1) / 10
        for (ya, yb, ra, rb) in ((0.0, h / 2, r * 0.88, r), (h / 2, h, r, r * 0.88)):
            f = lin(wahl("#7a5232", "#83593a", "#704a2c")) * (0.85 + 0.15 * np.cos(w0 - 0.7))
            N.quad((x + np.cos(w1) * ra, y0 + ya, z + np.sin(w1) * ra), (x + np.cos(w0) * ra, y0 + ya, z + np.sin(w0) * ra),
                   (x + np.cos(w0) * rb, y0 + yb, z + np.sin(w0) * rb), (x + np.cos(w1) * rb, y0 + yb, z + np.sin(w1) * rb), f)
        for yr in (h * 0.18, h * 0.78):
            rr = r * 0.96 + 0.015
            N.quad((x + np.cos(w1) * rr, y0 + yr, z + np.sin(w1) * rr), (x + np.cos(w0) * rr, y0 + yr, z + np.sin(w0) * rr),
                   (x + np.cos(w0) * rr, y0 + yr + 0.05, z + np.sin(w0) * rr), (x + np.cos(w1) * rr, y0 + yr + 0.05, z + np.sin(w1) * rr), lin("#3b3530"))
        N.tri((x, y0 + h, z), (x + np.cos(w1) * r * 0.88, y0 + h, z + np.sin(w1) * r * 0.88), (x + np.cos(w0) * r * 0.88, y0 + h, z + np.sin(w0) * r * 0.88), lin("#8a6440"))

def kiste(N, x0, x1, y0, y1, z0, z1):
    N.box(x0 + 0.04, x1 - 0.04, y0, y1 - 0.02, z0 + 0.04, z1 - 0.04, "#8b6440", 0.06)
    for (a, b) in ((x0, x0 + 0.07), (x1 - 0.07, x1)):
        for (c, d) in ((z0, z0 + 0.07), (z1 - 0.07, z1)):
            N.box(a, b, y0, y1, c, d, BALKEN, 0.04)
    for (c, d) in ((z0, z0 + 0.05), (z1 - 0.05, z1)):
        N.box(x0, x1, y1 - 0.07, y1, c, d, BALKEN, 0.03); N.box(x0, x1, y0, y0 + 0.07, c, d, BALKEN, 0.03)
    for (a, b) in ((x0, x0 + 0.05), (x1 - 0.05, x1)):
        N.box(a, b, y1 - 0.07, y1, z0, z1, BALKEN, 0.03)
    stab(N, (x0 + 0.08, y0 + 0.08, z1 + 0.005), (x1 - 0.08, y1 - 0.08, z1 + 0.005), 0.05, "#5a3a20")
    for k in range(1, 3):
        x = x0 + (x1 - x0) * k / 3
        N.box(x - 0.006, x + 0.006, y0 + 0.07, y1 - 0.07, z1 - 0.035, z1 - 0.03, "#4a2e1a", 0.0)

def palisade():
    N = Netz(0.1)
    for i in range(5):
        x = -0.8 + i * 0.4; h = 2.0 + rng.uniform(0, 0.3)
        pfahl(N, x, -0.35, 0.19, h, wahl("#6e4c2e", "#76522f", "#664528"))
    for y in (0.5, 1.4):
        N.box(-1.0, 1.0, y, y + 0.14, -0.2, -0.1, "#4f3420", 0.04)
    for i in range(5):
        x = -0.8 + i * 0.4
        N.box(x - 0.2, x + 0.2, 1.42, 1.5, -0.17, -0.15, "#2b2622", 0.0)   # Eisenband
    return [N, Netz(1.0)]

def hecke():
    N = Netz(0.3)
    t = -1.2
    while t < 1.2:   # niedrige Steinmauer
        l = rng.uniform(0.4, 0.7); b = min(t + l, 1.2)
        N.box(t + 0.02, b - 0.02, 0.0, 0.4, -0.96, 0.0, wahl(*STEIN), 0.05); t = b
    N.art = 0.0
    N.box(-1.15, 1.15, 0.4, 1.25, -0.9, -0.06, "#3f6a30", 0.03)
    for i in range(18):   # Blattbüschel
        x = rng.uniform(-1.05, 1.05); z = rng.uniform(-0.85, -0.12); y = rng.uniform(0.55, 1.25)
        s = rng.uniform(0.16, 0.26)
        N.kugel((x, y, z), s, wahl("#4a7a34", "#3f6a30", "#5a8a3c", "#4f7f38"), 0.06, platt=0.8, seg=6, ringe=3)
    for i in range(6):
        x = rng.uniform(-1.0, 1.0)
        N.kugel((x, 1.3, rng.uniform(-0.7, -0.25)), 0.2, wahl("#5a8a3c", "#4a7a34"), 0.05, platt=0.7, seg=6, ringe=3)
    return [N, Netz(1.0)]

def holzstapel():
    N = Netz(0.1)
    for r in range(3):
        n = 4 - r
        for i in range(n):
            z = -0.3 + (i - (n - 1) / 2) * 0.25; y = 0.13 + r * 0.22
            N.walze((-0.75, y, z), (0.75, y, z), 0.13, 7, wahl("#8a6440", "#7a5634", "#93704a"), 0.05, deckel=False)
            for x in (-0.76, 0.76):
                N.walze((x - 0.005, y, z), (x + 0.005, y, z), 0.125, 7, "#c9a56e", 0.05)
    return [N, Netz(1.0)]

def k_faesser():
    N = Netz(0.1)
    fass(N, -0.3, -0.32, 0.27, 0.9); fass(N, 0.28, -0.3, 0.25, 0.82); fass(N, 0.02, -0.12, 0.17, 0.42)
    return [N, Netz(1.0)]

def dorf_fass():
    N = Netz(0.1); fass(N, 0, -0.1); return [N, Netz(1.0)]

def dorf_kiste():
    N = Netz(0.1); kiste(N, -0.41, 0.41, 0.0, 0.6, -0.52, -0.02); return [N, Netz(1.0)]

def k_kiste():
    N = Netz(0.1); kiste(N, -0.3, 0.3, 0.0, 0.6, -0.6, 0.0); return [N, Netz(1.0)]

def laterne():
    N, L = Netz(), Netz(1.0)
    N.box(-0.15, 0.15, 0, 0.15, -0.15, 0.15, wahl(*STEIN), 0.04)
    N.box(-0.05, 0.05, 0.15, 1.9, -0.05, 0.05, "#3b3530", 0.03)
    N.box(-0.05, 0.5, 1.78, 1.84, -0.03, 0.03, "#3b3530", 0.0)
    N.box(0.28, 0.52, 1.58, 1.62, -0.12, 0.12, "#2b2622", 0.0)
    N.box(0.3, 0.5, 1.2, 1.24, -0.1, 0.1, "#2b2622", 0.0)
    for (a, b) in ((0.29, 0.31), (0.49, 0.51)):
        for (c, d) in ((-0.11, -0.09), (0.09, 0.11)):
            N.box(a, b, 1.24, 1.58, c, d, "#2b2622", 0.0)
    L.box(0.32, 0.48, 1.25, 1.57, -0.08, 0.08, "#ffcf6a", 0.0)
    return [N, L]

def bank():
    N = Netz(0.1)
    for k in range(3):
        N.box(-0.7, 0.7, 0.42, 0.5, -0.36 + k * 0.12, -0.36 + k * 0.12 + 0.11, wahl("#8a6440", "#83603f", "#916a45"), 0.05)
    for x in (-0.6, 0.6):
        N.box(x - 0.05, x + 0.05, 0, 0.42, -0.34, -0.02, "#5b3b22", 0.04)
    return [N, Netz(1.0)]

def heuballen():
    N = Netz(0.1)
    for i in range(12):
        w0, w1 = 2 * np.pi * i / 12, 2 * np.pi * (i + 1) / 12
        f = lin(wahl("#c8a55a", "#d2b068", "#bc9a52")) * (0.8 + 0.2 * np.sin(w0 + 1))
        p = lambda w, x: (x, 0.48 + np.sin(w) * 0.48, np.cos(w) * 0.48)
        N.quad(p(w0, 0.45), p(w1, 0.45), p(w1, -0.45), p(w0, -0.45), f)
        N.tri((0.45, 0.48, 0), p(w1, 0.45), p(w0, 0.45), lin("#b08a48"))
        N.tri((-0.45, 0.48, 0), p(w0, -0.45), p(w1, -0.45), lin("#b08a48"))
    for x in (-0.2, 0.2):   # Schnüre
        for i in range(12):
            w0, w1 = 2 * np.pi * i / 12, 2 * np.pi * (i + 1) / 12
            p = lambda w, xx: (xx, 0.48 + np.sin(w) * 0.495, np.cos(w) * 0.495)
            N.quad(p(w0, x + 0.02), p(w1, x + 0.02), p(w1, x - 0.02), p(w0, x - 0.02), lin("#7a6a48"))
    return [N, Netz(1.0)]

def tor():
    N = Netz(0.1)
    for x in (-2.1, 2.1):
        N.box(x - 0.38, x + 0.38, 0, 0.5, -0.58, 0.18, wahl(*STEIN), 0.04)
        pfahl(N, x, -0.2, 0.27, 4.0, "#6e4c2e")
    N.box(-2.55, 2.55, 3.2, 3.52, -0.38, -0.02, "#5b3b22", 0.04)
    for x in (-1.6, 1.6):
        stab(N, (x, 3.2, -0.2), (x + (0.5 if x < 0 else -0.5), 2.7, -0.2), 0.12, "#5b3b22")
    N.box(-0.85, 0.85, 2.2, 2.92, -0.04, 0.04, "#9a7048", 0.04)
    N.box(-0.75, 0.75, 2.3, 2.82, 0.04, 0.05, "#7a5634", 0.03)
    for i in range(4):   # Schriftzug angedeutet
        N.box(-0.5 + i * 0.27, -0.33 + i * 0.27, 2.5, 2.62, 0.05, 0.06, "#e8c547", 0.0)
    for x in (-0.6, 0.6):
        N.box(x - 0.01, x + 0.01, 2.92, 3.2, -0.01, 0.01, "#2b2622", 0.0)
    return [N, Netz(1.0)]

BAU = {"dorf_palisade_01": palisade, "dorf_palisade_02": palisade, "k_hecke": hecke, "dorf_holzstapel_01": holzstapel, "k_faesser": k_faesser,
       "dorf_fass_01": dorf_fass, "dorf_kiste_01": dorf_kiste, "k_kiste": k_kiste, "dorf_laterne_01": laterne, "dorf_bank_01": bank,
       "dorf_heuballen_01": heuballen, "dorf_tor_01": tor}

if __name__ == "__main__":
    ziel = sys.argv[1] if len(sys.argv) > 1 else "kleinteile"
    os.makedirs(ziel, exist_ok=True)
    idx = json.load(open(os.path.join(W3D, "index.json")))
    T = idx["typen"]
    alle = []
    for cx, cy in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "daten", "chunks.json"))):
        if True:
            d = json.load(open(os.path.join(W3D, f"{cx}_{cy}.json")))
            alle += [(T[t[0]]["id"], t) for t in d["dinge"]]
    reihen = [t for (i, t) in alle if i.startswith("dorf_palisade") or i.startswith("dorf_zaun")]
    plaetze, fertig = [], set()
    for (tid, t) in alle:
        if tid not in BAU: continue
        x, y, dr = t[1], t[2], (t[6] if len(t) > 6 and t[6] else 0)
        ry = 0.0
        if tid.startswith("dorf_palisade") and dr:     # wie reihe.ts (reiheDrehung): eine in den Daten gesetzte Drehung gilt allein
            ry = -dr * np.pi / 180
        elif tid.startswith("dorf_palisade"):          # sonst nach Nachbarn in einer Reihe ausrichten
            waag, senk = 99, 99
            for q in reihen:
                ax, ay = abs(q[1] - x), abs(q[2] - y)
                if ax + ay < 0.1: continue
                if ay < 0.3 and ax < 2.6: waag = min(waag, ax)
                if ax < 0.3 and ay < 2.6: senk = min(senk, ay)
            if senk < waag: ry = np.pi / 2
        if not tid.startswith("dorf_palisade"): ry -= dr * np.pi / 180
        datei = "dorf_palisade_01" if tid.startswith("dorf_palisade") else tid
        plaetze.append({"id": datei, "x": round(x - 6400, 3), "y": round(y - 6400, 3), "s": t[3], "ry": round(float(ry), 4)})
        if datei not in fertig:
            glb(os.path.join(ziel, datei + ".glb"), BAU[tid]()); fertig.add(datei)
    # Objekte mit eigenem glb (Kessel, Herd …): bleiben die echten Modelle, nur neu gesetzt (die festen Teile der Waldmark werden ausgeblendet)
    glbteile = []
    for (tid, t) in alle:
        typ = next(q for q in T if q["id"] == tid)
        if typ.get("glb") and typ.get("kategorie") != "bewuchs" and 6400 <= t[1] < 6496 and 6400 <= t[2] < 6464:
            glbteile.append({"glb": typ["glb"].replace("img/objekte3d/", ""), "x": round(t[1] - 6400, 3), "y": round(t[2] - 6400, 3),
                             "s": t[3] * typ.get("massstab", 1), "ry": round(-(t[6] if len(t) > 6 and t[6] else 0) * np.pi / 180, 4)})
    json.dump(glbteile, open(os.path.join(ziel, "glbteile.json"), "w"), indent=1)
    print("glb-Teile:", [g["glb"] for g in glbteile])
    json.dump(plaetze, open(os.path.join(ziel, "kleinteile.json"), "w"), indent=1)
    print(len(plaetze), "Kleinteile,", len(fertig), "Modelle")
