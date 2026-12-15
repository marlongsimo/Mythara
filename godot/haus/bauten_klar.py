#!/usr/bin/env python3
"""Alle Gebäude der Waldmark im Stil „Klar“, aus denselben Bauplänen wie der Live-Client (welt3d/bauten.ts):
Körper (x, d, b, t, h), Wände je Art, Giebel, Dachform und Deckung, Türen (x = Mitte), Fenster (Süd: x Mitte, Ost: d Mitte; z = Unterkante),
Zubehör. Ursprung = Fuß (Mitte der Südwand des ersten Körpers), x Osten, z Süden (Norden = −z).
Ausgabe: <ziel>/<bauplan>.glb und <ziel>/bauten.json (Plätze in der Waldmark).
Aufruf: python3 bauten_klar.py <ziel>"""
import json, os, sys
import numpy as np
from klar_bau import Netz, glb, glb2, lin, rng, wahl

W3D = os.environ.get("WELT3D_DIR", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "daten", "welt3d"))
import sys as _sys; _sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); from pfade import WURZEL
WAND = {"bretter": "#8b6542", "blockbohlen": "#7b5535", "stein": "#8e8a80", "putz": "#d9cfb6", "fachwerk": "#ddd3b8", "quader": "#9b968c", "ziegel": "#9c5a42"}
DECKUNG = {"ziegel": "#a2553a", "schindel": "#6f5c49", "stroh": "#b49a62", "schiefer": "#4c5462"}
BALKEN, DUNKEL, HOLZ = "#5a3d26", "#2a1d14", "#6a4a2c"
AUF = 0.16                     # Dach liegt auf den Wänden auf

def hexf(rgb):
    return "#%02x%02x%02x" % tuple(int(v) for v in rgb)

def variiert(h, s=0.08):
    """Helligkeit ±s und ein wenig Farbton je Kanal (±s/2): kein Teil ist genau gleich"""
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) * (1 + rng.uniform(-s, s)) * (1 + rng.uniform(-s / 2, s / 2, 3))
    return hexf(np.clip(c, 0, 255))

def mischen(h, ziel, t):
    a = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32); b = np.array([int(ziel[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
    return hexf(np.clip(a * (1 - t) + b * t, 0, 255))

def stab(N, a, b, d, farbe, streu=0.04):
    """Balken mit quadratischem Querschnitt d zwischen a und b"""
    a, b = np.asarray(a, np.float32), np.asarray(b, np.float32)
    ach = b - a; L = np.linalg.norm(ach)
    if L < 1e-4: return
    ach /= L
    hilf = np.array([0, 1, 0], np.float32) if abs(ach[1]) < 0.9 else np.array([1, 0, 0], np.float32)
    u = np.cross(ach, hilf); u /= np.linalg.norm(u); v = np.cross(u, ach)
    f = lin(farbe) * (1 + rng.uniform(-streu, streu))
    e = [a + (su * u + sv * v) * d / 2 for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    E = [p + ach * L for p in e]
    for i in range(4):
        j = (i + 1) % 4
        N.quad(e[i], e[j], E[j], E[i], f * (0.8 + 0.2 * (i % 2)))
    N.quad(e[3], e[2], e[1], e[0], f * 0.7); N.quad(E[0], E[1], E[2], E[3], f)

def dunkler(h, f):
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) * f
    return hexf(np.clip(c, 0, 255))

class Wand:
    """eine Wandseite eines Körpers: u entlang der Wand, v Höhe, w nach außen; loecher: (u0, u1, v0, v1) für Fenster/Türen"""
    def __init__(self, N, k, seite, loecher=None):
        self.N, self.seite = N, seite
        x0, x1, zs, zn = k["x"], k["x"] + k["b"], -k["d"], -k["d"] - k["t"]
        self.x0, self.x1, self.zs, self.zn = x0, x1, zs, zn
        self.u0, self.u1 = (x0, x1) if seite in "sn" else (zn, zs)
        self.h = k["h"]
        self.loecher = loecher or []
    def ao(self, v):
        """eingebackene Verschattung: zum Boden dunkler, unter der Dachkante dunkler"""
        unten = 0.72 + 0.28 * min(1.0, max(0.0, v / 1.0))
        oben = 1.0 - 0.2 * min(1.0, max(0.0, (v - (self.h - 0.6)) / 0.6))
        return unten * oben
    def box(self, u0, u1, v0, v1, w0, w1, farbe, streu=0.05, ganz=False):
        """ganz=False: die zur Wand zeigende Seite und die Unterseite weglassen (unsichtbar, spart Dreiecke)"""
        s = self.seite
        if s == "s": self.N.box(u0, u1, v0, v1, self.zs + w0, self.zs + w1, farbe, streu, "osnweu" if ganz else "osew")
        elif s == "n": self.N.box(u0, u1, v0, v1, self.zn - w1, self.zn - w0, farbe, streu, "osnweu" if ganz else "onew")
        elif s == "o": self.N.box(self.x1 + w0, self.x1 + w1, v0, v1, u0, u1, farbe, streu, "osnweu" if ganz else "osne")
        else: self.N.box(self.x0 - w1, self.x0 - w0, v0, v1, u0, u1, farbe, streu, "osnweu" if ganz else "osnw")
    def fase(self, u0, u1, v0, v1, w0, w1, farbe, streu=0.04, f=0.025):
        s = self.seite
        if s == "s": self.N.fasenbox(u0, u1, v0, v1, self.zs + w0, self.zs + w1, farbe, streu, f)
        elif s == "n": self.N.fasenbox(u0, u1, v0, v1, self.zn - w1, self.zn - w0, farbe, streu, f)
        elif s == "o": self.N.fasenbox(self.x1 + w0, self.x1 + w1, v0, v1, u0, u1, farbe, streu, f)
        else: self.N.fasenbox(self.x0 - w1, self.x0 - w0, v0, v1, u0, u1, farbe, streu, f)
    def punkt(self, u, v, w):
        s = self.seite
        if s == "s": return (u, v, self.zs + w)
        if s == "n": return (u, v, self.zn - w)
        if s == "o": return (self.x1 + w, v, u)
        return (self.x0 - w, v, u)
    def frei_v(self, u0, u1, v0, v1):
        """Teilstücke von [v0, v1] in der Breite u0..u1, die kein Loch schneiden (für senkrechte Balken)"""
        st = [(v0, v1)]
        for (a, b, c, d) in self.loecher:
            if b <= u0 or a >= u1: continue
            neu = []
            for (x, y) in st:
                if d <= x or c >= y: neu.append((x, y)); continue
                if c > x: neu.append((x, c - 0.1))
                if d < y: neu.append((d + 0.1, y))
            st = neu
        return [(x, y) for (x, y) in st if y - x > 0.05]
    def frei(self, u0, u1, v0, v1):
        """Teilstücke von [u0, u1] in der Höhe v0..v1, die kein Loch schneiden"""
        st = [(u0, u1)]
        for (a, b, c, d) in self.loecher:
            if d <= v0 + 0.005 or c >= v1 - 0.005: continue
            neu = []
            for (x, y) in st:
                if b <= x or a >= y: neu.append((x, y)); continue
                if a > x: neu.append((x, a))
                if b < y: neu.append((b, y))
            st = neu
        return [(x, y) for (x, y) in st if y - x > 0.03]

CODE = {"bretter": 0.1, "blockbohlen": 0.1, "stein": 0.3, "quader": 0.3, "ziegel": 0.3, "putz": 0.5, "fachwerk": 0.5}

def reihen(W, art, v0, v1, breite=None):
    """Wandfläche zwischen v0 und v1 in Reihen füllen; breite(v) -> (u0, u1) für Giebel (sonst ganze Wand); Löcher bleiben frei"""
    W.N.art = CODE.get(art, 0.0)
    hoch = {"bretter": 0.2, "blockbohlen": 0.27, "stein": 0.32, "quader": 0.4, "putz": 0.55, "fachwerk": 0.55, "ziegel": 0.18}[art]
    grenzen = [v0]
    v = v0
    kanten = sorted({c for (_, _, c, d) in W.loecher for c in (c, d) if v0 < c < v1})
    while v < v1 - 0.02:
        nxt = min(v + hoch, v1)
        for kk in kanten:
            if v + 0.04 < kk < nxt - 0.04: nxt = kk; break
        grenzen.append(nxt); v = nxt
    for i in range(len(grenzen) - 1):
        v, vn = grenzen[i], grenzen[i + 1]; h = vn - v
        u0, u1 = breite(vn - 0.01) if breite else (W.u0, W.u1)   # Giebel: Breite an der Oberkante, nichts sticht durchs Dach
        if u1 - u0 <= 0.05: continue
        ao = W.ao(v + h / 2)
        for (a0, a1) in W.frei(u0, u1, v, vn):
            schmutz = max(0.0, 1.0 - (v + h / 2) / 0.9) * 0.35          # unten erdiger
            if art in ("bretter", "blockbohlen"):
                aus = 0.03 + (0.015 if i % 2 else 0) + (0.02 if art == "blockbohlen" else 0)
                grund = mischen(WAND[art], "#8a8478", 0.22) if W.seite == "w" else WAND[art]   # Wetterseite verblasst
                if rng.random() < 0.04 and v > 0.5:            # morsche Bohle: zurückgesetzt und dunkel
                    W.box(a0, a1, v + 0.01, vn - 0.01, -0.06, 0.0, dunkler(variiert("#4a3a28", 0.12), ao), 0.0)
                else:
                    W.box(a0, a1, v + 0.01, vn - 0.01, -0.06, aus + rng.uniform(-0.012, 0.018), dunkler(mischen(variiert(grund, 0.12), "#4a3a28", schmutz), ao), 0.0)
                if art == "blockbohlen":
                    W.box(a0, a1, v + 0.01, v + 0.04, aus, aus + 0.01, dunkler("#4a3020", ao), 0.0)
            elif art in ("stein", "quader", "ziegel"):
                t = a0 - (0.3 if i % 2 else 0)
                while t < a1 - 0.03:
                    l = 0.7 if art == "quader" else (0.4 if art == "ziegel" else rng.uniform(0.5, 0.9))
                    a, b = max(t, a0), min(t + l, a1)
                    if b - a > 0.05:
                        st_f = mischen(variiert(WAND[art], 0.11), "#5a6a3a", 0.25) if rng.random() < 0.06 and v < 1.2 else variiert(WAND[art], 0.11)   # vereinzelt Moos unten
                        W.box(a + 0.015, b - 0.015, v + 0.015, vn - 0.015, -0.05, 0.03 + rng.uniform(0, 0.02), dunkler(mischen(st_f, "#4a3a28", schmutz), ao), 0.0)
                    t += l
            else:   # Putz: Felder mit spürbarer Farbstreuung
                W.box(a0, a1, v, vn, -0.05, 0.02, dunkler(mischen(variiert(WAND[art], 0.06), "#6a5a44", schmutz), ao), 0.0)

def oeffnungen(plan, K, ki):
    """Fenster- und Türöffnungen eines Körpers je Seite: (u0, u1, v0, v1) mit Rand für den Rahmen"""
    o = {"s": [], "o": []}
    nr = lambda r: next((i for i, k in enumerate(K) if k.get("id") == r), r if isinstance(r, int) else 0) if r is not None else 0
    k = K[ki]
    for t in plan.get("tueren", []):
        if nr(t.get("koerper")) == ki:
            o["s"].append((t["x"] - t["b"] / 2, t["x"] + t["b"] / 2, -1.0, t["h"]))
    for f in plan.get("fenster", []):
        if nr(f.get("koerper")) != ki or f.get("art") == "rund": continue
        if f["wand"] == "ost":
            m = -f.get("d", k["t"] / 2); o["o"].append((m - f["b"] / 2, m + f["b"] / 2, f["z"], f["z"] + f["h"]))
        else:
            m = f.get("x", 0); o["s"].append((m - f["b"] / 2, m + f["b"] / 2, f["z"], f["z"] + f["h"]))
    return o

INNEN = {"bretter": "#6e5236", "blockbohlen": "#68492f", "fachwerk": "#cfc2a2", "putz": "#cfc2a2", "stein": "#7d776e", "quader": "#85807a", "ziegel": "#7a5a48"}
MOEBEL = {"tisch": (1.2, 0.75, 0.8, "#7a5232"), "bett": (1.0, 0.55, 2.0, "#a8443a"), "theke": (2.4, 1.0, 0.6, "#6a4527"), "fass": (0.6, 0.8, 0.6, "#7a5232"),
          "amboss": (0.7, 0.7, 0.4, "#3c3c40"), "regal": (1.2, 1.8, 0.4, "#6a4527"), "ofen": (1.0, 1.3, 1.0, "#6c655e"), "altar": (1.4, 1.0, 0.7, "#bdb5a5"),
          "bank": (1.5, 0.45, 0.4, "#7a5232"), "kessel": (0.7, 0.6, 0.7, "#34332f"), "heu": (1.2, 0.8, 1.0, "#c9a85a"), "saecke": (0.9, 0.6, 0.6, "#c2ae86"),
          "muehlstein": (1.2, 0.5, 1.2, "#8e8a80"), "frisierstuhl": (0.7, 0.55, 0.7, "#74428c")}

def innenraum(N, plan, k, loch, art, h):
    """hohler Raum: Innenwände (mit Türen- und Fensteröffnungen) und ein Boden; die Außenwand davor bleibt wie sie ist"""
    x0, x1, zs, zn = k["x"], k["x"] + k["b"], -k["d"], -k["d"] - k["t"]
    farbe = INNEN.get(art, "#6e5236"); alt = N.art
    N.art = CODE.get(art, 0.1)
    for seite in "snow":
        W = Wand(N, k, seite, loch.get(seite, []))
        vs = sorted({0.0, h} | {min(max(c, 0.0), h) for (_, _, c, d) in W.loecher for c in (c, d)})
        for i in range(len(vs) - 1):
            va, vb = vs[i], vs[i + 1]
            if vb - va < 0.01: continue
            for (a0, a1) in W.frei(W.u0, W.u1, va, vb):
                W.box(a0, a1, va, vb, -0.2, -0.06, dunkler(variiert(farbe, 0.05), 0.96 if seite in "ow" else 1.0), 0.0, ganz=True)
    # Boden: Dielen oder Steinplatten
    stein = plan.get("innen", {}).get("boden") == "stein"
    N.art = 0.3 if stein else 0.1
    t = zn + 0.14
    while t < zs - 0.14:
        w_ = min(0.3 if not stein else 0.6, zs - 0.14 - t)
        N.box(x0 + 0.14, x1 - 0.14, 0.0, 0.05, t, t + w_ + 0.002, variiert("#8a857c" if stein else "#86603c", 0.1), 0.0, "o")
        t += w_
    N.box(x0 + 0.14, x1 - 0.14, -0.1, 0.045, zn + 0.14, zs - 0.14, "#3a2c20", 0.0, "o")
    N.art = alt

def moebel_bauen(N, L, plan):
    """Möbel aus innen.moebel (x Mitte, d Tiefe nach Norden) im Stil „Klar“: einfache Formen, Farbe je Teil"""
    N.art = 0.1
    for m in plan.get("innen", {}).get("moebel", []):
        art = m["art"]; x, z = m["x"], -m["d"]
        if art in ("spiegel", "schalter", "tresor", "treppe", "treppe_oben"):
            b_, h_, t_, c_ = {"spiegel": (1.0, 1.95, 0.14, "#c49c46"), "schalter": (1.6, 1.0, 0.5, "#7a5232"), "tresor": (1.1, 1.2, 0.8, "#34363c"), "treppe": (1.1, 1.4, 2.4, "#7a5232"), "treppe_oben": (1.2, 0.05, 2.4, "#181210")}[art]
        else:
            b_, h_, t_, c_ = MOEBEL.get(art, (0.8, 0.8, 0.8, "#7a5232"))
        c_ = variiert(c_, 0.06)
        if art == "tisch":
            N.fasenbox(x - b_ / 2, x + b_ / 2, h_ - 0.07, h_, z - t_ / 2, z + t_ / 2, c_, 0.03, 0.015)
            for dx in (-1, 1):
                for dz in (-1, 1):
                    N.fasenbox(x + dx * (b_ / 2 - 0.08) - 0.04, x + dx * (b_ / 2 - 0.08) + 0.04, 0.05, h_ - 0.07, z + dz * (t_ / 2 - 0.08) - 0.04, z + dz * (t_ / 2 - 0.08) + 0.04, c_, 0.04, 0.01)
        elif art == "bett":
            N.fasenbox(x - b_ / 2, x + b_ / 2, 0.05, 0.3, z - t_ / 2, z + t_ / 2, "#6a4527", 0.04, 0.02)
            N.box(x - b_ / 2 + 0.06, x + b_ / 2 - 0.06, 0.3, 0.46, z - t_ / 2 + 0.06, z + t_ / 2 - 0.06, c_, 0.04, "osnwe")
            N.box(x - 0.3, x + 0.3, 0.46, 0.55, z - t_ / 2 + 0.08, z - t_ / 2 + 0.4, "#e8dcc0", 0.03, "osnwe")
        elif art == "regal":
            N.box(x - b_ / 2, x + b_ / 2, 0.05, h_, z - t_ / 2, z + t_ / 2, c_, 0.03, "osnwe")
            for i in range(4):
                yy = 0.35 + i * 0.4
                N.box(x - b_ / 2 + 0.03, x + b_ / 2 - 0.03, yy, yy + 0.04, z - t_ / 2 - 0.01, z + t_ / 2 + 0.01, "#4e321d", 0.02)
                for j in range(5):
                    N.box(x - b_ / 2 + 0.1 + j * 0.22, x - b_ / 2 + 0.2 + j * 0.22, yy + 0.04, yy + 0.04 + rng.uniform(0.18, 0.3), z - 0.1, z + 0.1, wahl("#8a3a2a", "#3a5a7a", "#6a5a2a", "#4a6a3a"), 0.08)
        elif art == "fass":
            from kleinteile_klar import fass as _fass
            N.art = 0.1; _fass(N, x, z, 0.3, 0.8)
        elif art == "theke":
            N.box(x - b_ / 2, x + b_ / 2, 0.05, 0.92, z - t_ / 2, z + t_ / 2, c_, 0.04, "osnwe")
            N.fasenbox(x - b_ / 2 - 0.05, x + b_ / 2 + 0.05, 0.92, 1.0, z - t_ / 2 - 0.06, z + t_ / 2 + 0.06, "#8a6440", 0.03, 0.015)
        elif art in ("ofen", "amboss", "altar", "muehlstein", "kessel"):
            N.art = 0.3
            N.fasenbox(x - b_ / 2, x + b_ / 2, 0.05, h_, z - t_ / 2, z + t_ / 2, c_, 0.05, 0.03)
            if art == "ofen":
                L.box(x - 0.3, x + 0.3, 0.35, 0.7, z + t_ / 2 - 0.02, z + t_ / 2 + 0.03, "#ff8a30", 0.0, "s")
            N.art = 0.1
        elif art == "heu":
            N.art = 0.85; N.box(x - b_ / 2, x + b_ / 2, 0.05, h_, z - t_ / 2, z + t_ / 2, variiert(c_, 0.1), 0.0, "osnwe"); N.art = 0.1
        else:
            N.fasenbox(x - b_ / 2, x + b_ / 2, 0.05, h_, z - t_ / 2, z + t_ / 2, c_, 0.05, 0.02)

def koerper_bauen(N, L, DN, plan, k, ki=0, hull=False):
    art = k.get("wand", "bretter")
    loch = oeffnungen(plan, plan["koerper"], ki)
    x0, x1, zs, zn, h = k["x"], k["x"] + k["b"], -k["d"], -k["d"] - k["t"], k["h"]
    D = k.get("dach") or {"form": "flach"}
    H, ue, form = D.get("hoehe", 1.6), D.get("ueber", 0.35) + 0.12, D.get("form", "flach")   # Überstand etwas tiefer: kräftigere Schatten
    top = h + H
    kern = {"stein": "#5a554e", "quader": "#5a554e", "ziegel": "#5a3a2c", "putz": "#cfc5ad", "fachwerk": "#d5cbb0"}.get(art, DUNKEL)
    N.art = CODE.get(art, 0.0)
    if k.get("betretbar"):
        innenraum(N, plan, k, loch, art, h)
        if hull: return   # Außenwände und Dach kommen aus der Hülle (huelle_einsetzen), Innenraum (Wände innen, Boden) bleibt
    elif hull:
        return
    else:
        N.box(x0 + 0.16, x1 - 0.16, 0.0, h, zn + 0.16, zs - 0.16, kern, 0.0)   # Kern zurückgesetzt: Laibungen haben Tiefe
    N.art = 0.3
    # Sockel aus Steinen
    hs = 0.35 if (k.get("sockel") or art in ("stein", "quader")) else 0.3
    for seite in "snow":
        W = Wand(N, k, seite); t = W.u0 - 0.1
        while t < W.u1 + 0.1:
            l = rng.uniform(0.45, 0.8); a, b = t, min(t + l, W.u1 + 0.1)
            W.box(a + 0.02, b - 0.02, -0.2, hs - 0.05, -0.05, 0.1, dunkler(wahl("#7d776e", "#8a847a", "#716b63", "#837b6f"), 0.85), 0.05)
            t += l
        W.fase(W.u0 - 0.12, W.u1 + 0.12, hs - 0.06, hs, -0.05, 0.13, "#8f897e", 0.03, 0.02)   # Sockelkante
    # Wände
    for seite in "snow":
        W = Wand(N, k, seite, loch.get(seite, []))
        reihen(W, art, hs, h)
    # Balken bei Holz- und Fachwerkbauten
    N.art = 0.1
    if art in ("bretter", "blockbohlen", "fachwerk"):
        bk = "#5a3d26" if art == "fachwerk" else "#64452a"
        for cx in (x0, x1):
            for cz in (zs, zn):
                N.fasenbox(cx - 0.14, cx + 0.14, hs - 0.02, h + 0.04, cz - 0.14, cz + 0.14, bk, 0.04, 0.035)
        for seite in "snow":
            W = Wand(N, k, seite, loch.get(seite, []))
            W.fase(W.u0 - 0.1, W.u1 + 0.1, h - 0.16, h + 0.02, -0.02, 0.1, bk, 0.03)
            if art == "fachwerk":   # Balken als Leisten, 5 cm vor dem Putz; an Öffnungen unterbrochen
                for (vv0, vv1) in ((hs, hs + 0.12), (h * 0.45, h * 0.45 + 0.13)):
                    for (a0, a1) in W.frei(W.u0, W.u1, vv0, vv1):
                        W.fase(a0, a1, vv0, vv1, -0.02, 0.07, bk, 0.03, 0.02)
                n = max(2, round((W.u1 - W.u0) / 1.4))
                for i in range(1, n):
                    u = W.u0 + (W.u1 - W.u0) * i / n
                    for (v_a, v_b) in W.frei_v(u - 0.07, u + 0.07, hs, h):
                        W.fase(u - 0.07, u + 0.07, v_a, v_b, -0.02, 0.07, bk, 0.03, 0.02)
                for i in range(n):                     # Streben im unteren Feld, abwechselnd – nicht über Öffnungen
                    ua = W.u0 + (W.u1 - W.u0) * i / n + 0.1; ub = W.u0 + (W.u1 - W.u0) * (i + 1) / n - 0.1
                    if W.frei(ua, ub, hs, h * 0.45) != [(ua, ub)]: continue
                    a, b = ((ua, hs + 0.12), (ub, h * 0.45)) if i % 2 else ((ua, h * 0.45), (ub, hs + 0.12))
                    stab(N, W.punkt(a[0], a[1], 0.03), W.punkt(b[0], b[1], 0.03), 0.1, bk)
    N.art = 0.3
    if art in ("putz", "fachwerk"):   # Abplatzungen: Putz fehlt stellenweise, darunter Stein
        for seite in "snow":
            W = Wand(N, k, seite, loch.get(seite, []))
            for _ in range(max(1, int((W.u1 - W.u0) / 2.2))):
                u = rng.uniform(W.u0 + 0.4, max(W.u0 + 0.5, W.u1 - 0.8)); v = rng.uniform(hs + 0.05, max(hs + 0.1, min(h - 0.5, hs + 1.1))); bw, bh = rng.uniform(0.3, 0.7), rng.uniform(0.2, 0.45)
                if not W.frei(u, u + bw, v, v + bh) == [(u, u + bw)] or abs(u - W.u0) < 0.3: continue
                W.box(u, u + bw, v, v + bh, 0.0, 0.025, "#6b655c", 0.08)
                t = u
                while t < u + bw - 0.05:
                    l = rng.uniform(0.18, 0.3); b_ = min(t + l, u + bw)
                    W.box(t + 0.01, b_ - 0.01, v + 0.01, v + bh - 0.01, 0.025, 0.045, dunkler(variiert("#8a8478", 0.12), 0.9), 0.0)
                    t += l
    if art == "putz":   # Eckquader
        for seite in "snow":
            W = Wand(N, k, seite); v = hs; i = 0
            while v < h - 0.05:
                l = 0.42 if i % 2 else 0.28
                for u in (W.u0, W.u1):
                    W.fase(u - (0.0 if u == W.u0 else l), u + (l if u == W.u0 else 0.0), v + 0.02, v + 0.28, -0.02, 0.09, dunkler(variiert("#a39d92", 0.06), W.ao(v)), 0.03, 0.02)
                v += 0.3; i += 1
    # Giebel und Dach (eigenes Netz: blendet sich aus, wenn man das Haus betritt)
    DN.art = CODE.get(art, 0.0)
    xm, zm = (x0 + x1) / 2, (zs + zn) / 2
    ex0, ex1, ezs, ezn = x0 - ue, x1 + ue, zs + ue, zn - ue
    dfarbe = hexf(D["farbe"]) if D.get("farbe") else DECKUNG.get(D.get("deckung", "schindel"), DECKUNG["schindel"])
    deck = D.get("deckung", "schindel")
    def giebel(seite, f):
        W = Wand(DN, k, seite)
        if art in ("putz", "fachwerk"):
            pts = [W.punkt(W.u0, h, 0.0), W.punkt(W.u1, h, 0.0)]
            # Dreieck in Putzfarbe, mit Balken
            reihen(W, art, h, top + AUF, lambda v: f(v))
            return
        reihen(W, art, h, top + AUF, lambda v: f(v))
    if form == "sattel" and D.get("first", "x") == "x":
        for s in "ow":
            giebel(s, lambda v: (zm - (zs - zm) * max(0.0, 1 - (v - h - AUF) / H), zm + (zs - zm) * max(0.0, 1 - (v - h - AUF) / H)) if v > h + AUF else (zn, zs))
    if form == "sattel" and D.get("first") == "d":
        for s in "sn":
            giebel(s, lambda v: (xm - (x1 - xm) * max(0.0, 1 - (v - h - AUF) / H), xm + (x1 - xm) * max(0.0, 1 - (v - h - AUF) / H)) if v > h + AUF else (x0, x1))
    if form == "pult":
        for s in "ow":
            giebel(s, lambda v: (zn, zn + (zs - zn) * max(0.0, 1 - (v - h - AUF) / H)) if v > h + AUF else (zn, zs))
    flaechen = []   # (A, B, C, D): Traufe A->B, oben D<-C
    y0 = h + AUF
    if form == "sattel" and D.get("first", "x") == "x":
        fall = H / (k["t"] / 2) * ue
        flaechen = [((ex0, y0 - fall, ezs), (ex1, y0 - fall, ezs), (ex1, top + AUF, zm), (ex0, top + AUF, zm)),
                    ((ex1, y0 - fall, ezn), (ex0, y0 - fall, ezn), (ex0, top + AUF, zm), (ex1, top + AUF, zm))]
        first = [((ex0 - 0.05, top + AUF, zm), (ex1 + 0.05, top + AUF, zm))]
        ortgang = [((ex0, y0 - fall, ezs), (ex0, top + AUF, zm)), ((ex0, y0 - fall, ezn), (ex0, top + AUF, zm)),
                   ((ex1, y0 - fall, ezs), (ex1, top + AUF, zm)), ((ex1, y0 - fall, ezn), (ex1, top + AUF, zm))]
        grate = []
    elif form == "sattel":
        fall = H / (k["b"] / 2) * ue
        flaechen = [((ex1, y0 - fall, ezs), (ex1, y0 - fall, ezn), (xm, top + AUF, ezn), (xm, top + AUF, ezs)),
                    ((ex0, y0 - fall, ezn), (ex0, y0 - fall, ezs), (xm, top + AUF, ezs), (xm, top + AUF, ezn))]
        first = [((xm, top + AUF, ezs + 0.05), (xm, top + AUF, ezn - 0.05))]
        ortgang = [((ex0, y0 - fall, ezs), (xm, top + AUF, ezs)), ((ex1, y0 - fall, ezs), (xm, top + AUF, ezs)),
                   ((ex0, y0 - fall, ezn), (xm, top + AUF, ezn)), ((ex1, y0 - fall, ezn), (xm, top + AUF, ezn))]
        grate = []
    elif form == "pult":
        fall = H / k["t"] * ue
        flaechen = [((ex0, y0 - fall, ezs), (ex1, y0 - fall, ezs), (ex1, top + AUF + fall, ezn), (ex0, top + AUF + fall, ezn))]
        first = []; grate = []
        ortgang = [((ex0, y0 - fall, ezs), (ex0, top + AUF + fall, ezn)), ((ex1, y0 - fall, ezs), (ex1, top + AUF + fall, ezn))]
    elif form in ("walm", "zelt"):
        yv = h - 0.25 + AUF; lang = k["b"] >= k["t"]; r = 0 if form == "zelt" else abs(k["b"] - k["t"]) / 2
        a = (xm - r, top + AUF, zm) if lang else (xm, top + AUF, zm - r)
        b = (xm + r, top + AUF, zm) if lang else (xm, top + AUF, zm + r)
        sw, se, ne, nw = (ex0, yv, ezs), (ex1, yv, ezs), (ex1, yv, ezn), (ex0, yv, ezn)
        if lang:
            flaechen = [(sw, se, b, a), (ne, nw, a, b), (nw, sw, a, a), (se, ne, b, b)]
        else:
            flaechen = [(se, ne, b, a) if False else (se, ne, a, b), (nw, sw, b, a), (sw, se, b, b), (ne, nw, a, a)]
        first = [(a, b)] if r > 0.05 else []
        grate = [(sw, a if lang else b), (nw, a), (se, b), (ne, b if lang else a)]
        ortgang = []
    else:   # flach
        DN.box(ex0, ex1, h, h + 0.25, ezn, ezs, dfarbe, 0.04)
        return
    for (A, B_, C, D_) in flaechen:
        dach_flaeche(DN, A, B_, C, D_, deck, dfarbe)
    DN.art = 0.1
    for (p, q) in first:   # First mit leichtem Durchhang
        p, q = np.array(p) + [0, 0.08, 0], np.array(q) + [0, 0.08, 0]
        L_ = np.linalg.norm(q - p); sag = min(0.06, 0.008 * L_)
        for i_ in range(6):
            t0, t1 = i_ / 6, (i_ + 1) / 6
            a_ = p + (q - p) * t0 - [0, sag * 4 * t0 * (1 - t0), 0]; b_ = p + (q - p) * t1 - [0, sag * 4 * t1 * (1 - t1), 0]
            stab(DN, a_, b_, 0.22, variiert("#4a3528" if deck != "stroh" else "#8a7040", 0.06))
    for (p, q) in grate:
        stab(DN, np.array(p) + [0, 0.08, 0], np.array(q) + [0, 0.08, 0], 0.16, "#4a3528" if deck != "stroh" else "#9a7d48")
    for (p, q) in ortgang:
        stab(DN, np.array(p) + [0, 0.06, 0], np.array(q) + [0, 0.06, 0], 0.14, "#5a3c24")
    # Sparrenköpfe unter der Traufe (Sattel-/Pultdach)
    if form in ("sattel", "pult"):
        laengs = D.get("first", "x") == "x" or form == "pult"
        seiten_ = ([(ezs, zs, 1), (ezn, zn, -1)] if form == "sattel" else [(ezs, zs, 1)]) if laengs else [(ex1, x1, 1), (ex0, x0, -1)]
        for (aussen, wand, sg) in seiten_:
            u_a, u_b = (x0, x1) if laengs else (zn, zs)
            n_s = max(3, int((u_b - u_a) / 0.6))
            for i_ in range(n_s + 1):
                u = u_a + (u_b - u_a) * i_ / n_s
                ya = h + AUF - 0.12
                if laengs:
                    DN.fasenbox(u - 0.06, u + 0.06, ya - 0.14, ya, min(wand, aussen - sg * 0.05), max(wand, aussen - sg * 0.05), "#5a3d26", 0.06, 0.015)
                else:
                    DN.fasenbox(min(wand, aussen - sg * 0.05), max(wand, aussen - sg * 0.05), ya - 0.14, ya, u - 0.06, u + 0.06, "#5a3d26", 0.06, 0.015)
    # Traufbrett unter der vorderen und hinteren Kante
    for (A, B_, C, D_) in flaechen:
        if np.allclose(C, D_): continue
        stab(DN, np.array(A) - [0, 0.1, 0], np.array(B_) - [0, 0.1, 0], 0.14, "#5a3c24")

def dach_flaeche(N, A, B, C, D, deck, farbe):
    """Dachfläche (Traufe A->B, oben D..C; Dreieck, wenn C == D) aus Ziegeln/Schindeln/Strohlagen"""
    A, B, C, D = (np.asarray(v, np.float32) for v in (A, B, C, D))
    alt = N.art; N.art = 0.85 if deck == "stroh" else 0.7
    lang = max(np.linalg.norm(D - A), np.linalg.norm(C - B))
    zeile = {"ziegel": 0.34, "schiefer": 0.28, "schindel": 0.3, "stroh": 0.3}[deck]
    kachel = {"ziegel": 0.42, "schiefer": 0.36, "schindel": 0.32, "stroh": 0.34}[deck]
    dick = {"ziegel": 0.08, "schiefer": 0.06, "schindel": 0.07, "stroh": 0.13}[deck]
    n_r = max(2, int(round(lang / zeile)))
    nrm = np.cross(B - A, D - A)
    if np.linalg.norm(nrm) < 1e-6: nrm = np.cross(B - A, C - A)
    nrm /= np.linalg.norm(nrm)
    if nrm[1] < 0: nrm = -nrm
    # Unterlage (keine Lücken)
    if np.allclose(C, D):
        N.tri(A - nrm * 0.06, B - nrm * 0.06, C - nrm * 0.06, lin("#3a2418")); N.tri(A - nrm * 0.06, C - nrm * 0.06, B - nrm * 0.06, lin("#3a2418"))
    else:
        N.quad(A - nrm * 0.06, B - nrm * 0.06, C - nrm * 0.06, D - nrm * 0.06, lin("#3a2418")); N.quad(D - nrm * 0.06, C - nrm * 0.06, B - nrm * 0.06, A - nrm * 0.06, lin("#3a2418"))
    for r in range(n_r):
        t0, t1 = r / n_r, min((r + 1) / n_r + 0.06, 1.0)
        L0, R0 = A + (D - A) * t0, B + (C - B) * t0
        L1, R1 = A + (D - A) * t1, B + (C - B) * t1
        breite = np.linalg.norm(R0 - L0)
        n_k = max(1, int(round(breite / kachel)))
        vers = 0.5 if r % 2 else 0.0
        hub = nrm * (0.03 + (0.04 if deck == "stroh" else 0.0))
        traufe = 1.0 - r / max(n_r - 1, 1)                 # 1 an der Traufe, 0 am First
        for kk in range(-1, n_k + 1):
            u0 = (kk + vers) / n_k; u1 = (kk + 1 + vers) / n_k
            u0, u1 = max(u0, 0.0), min(u1, 1.0)
            if u1 - u0 < 0.02: continue
            spalt = 0.012 / max(breite, 0.1) if deck != "stroh" else 0.0
            u0 += spalt; u1 -= spalt
            p0 = L0 + (R0 - L0) * u0 + hub; p1 = L0 + (R0 - L0) * u1 + hub
            p2 = L1 + (R1 - L1) * u1; p3 = L1 + (R1 - L1) * u0
            if deck == "stroh":   # Bündel: unregelmäßige Unterkante, unten dunkler, mal heller, mal gräulich
                f = variiert(wahl(farbe, "#a68c58", "#c2a870", "#9a8a64"), 0.06)
                rauf = (A - D) / max(np.linalg.norm(A - D), 1e-3)
                p0 = p0 + rauf * rng.uniform(0.0, 0.1); p1 = p1 + rauf * rng.uniform(0.0, 0.1)
            else:
                f = variiert(farbe, 0.12)
                if traufe > 0.6 and rng.random() < 0.35 * traufe: f = mischen(f, "#56663a", rng.uniform(0.25, 0.5))   # Moos an der Traufe
                rand = min(u0, 1 - u1)
                if rand < 0.08: f = dunkler(f, 0.85)                                       # Ränder dunkler
                f = dunkler(f, 0.88 + 0.12 * (1 - traufe * 0.6))                           # zur Traufe hin dunkler (Verschattung, Regen)
            if deck != "stroh" and rng.random() < 0.03 and 0.15 < r / max(n_r - 1, 1) < 0.9:
                continue                                   # fehlender Ziegel: man sieht die dunkle Unterlage
            if rng.random() < 0.04: f = dunkler(f, 0.78)    # verbrannter/nasser Ziegel
            # unregelmäßig gelegt: jede Platte leicht verschoben
            wack = nrm * rng.uniform(-0.012, 0.012)
            p0, p1, p2, p3 = p0 + wack, p1 + wack + nrm * rng.uniform(-0.01, 0.01), p2 + wack, p3 + wack
            if np.linalg.norm(p2 - p3) < 1e-3 and np.linalg.norm(p1 - p0) < 1e-3: continue
            N.platte([p0, p1, p2, p3], dick, f, 0.0, unten=False)
    N.art = alt

def laibung(W, a, b, v0, v1, tief=0.14, farbe="#6a4a2c"):
    """Innenseiten der Öffnung (verschattet) und ein Rahmen mit Fasen, der leicht vor der Wand steht"""
    W.box(a - 0.02, a + 0.03, v0, v1, -tief, 0.0, dunkler(farbe, 0.6), 0.0, ganz=True)
    W.box(b - 0.03, b + 0.02, v0, v1, -tief, 0.0, dunkler(farbe, 0.6), 0.0, ganz=True)
    W.box(a, b, v1 - 0.03, v1 + 0.02, -tief, 0.0, dunkler(farbe, 0.5), 0.0, ganz=True)
    W.fase(a - 0.1, a, v0, v1 + 0.1, -0.02, 0.06, BALKEN, 0.03, 0.018)
    W.fase(b, b + 0.1, v0, v1 + 0.1, -0.02, 0.06, BALKEN, 0.03, 0.018)
    W.fase(a - 0.14, b + 0.14, v1, v1 + 0.14, -0.02, 0.08, BALKEN, 0.03, 0.02)

def tuer(N, L, k, t, hull=False):
    N.art = 0.1
    W = Wand(N, k, "s")
    a, b, hh = t["x"] - t["b"] / 2, t["x"] + t["b"] / 2, (min(t["h"], 2.26) if hull else t["h"])
    art = t.get("art", "einfach")
    if not hull: laibung(W, a, b, 0.0, hh)
    fl = [(a + 0.03, b - 0.03)] if art == "einfach" else [(a + 0.03, (a + b) / 2 - 0.01), ((a + b) / 2 + 0.01, b - 0.03)]
    if k.get("betretbar"): fl = []      # begehbare Häuser: Tür steht offen (Durchgang frei)
    for (fa, fb) in fl:
        n = max(2, int(round((fb - fa) / 0.22)))
        for i in range(n):
            u0 = fa + (fb - fa) * i / n; u1 = fa + (fb - fa) * (i + 1) / n
            W.box(u0 + 0.006, u1 - 0.006, 0.02, hh - 0.03, -0.12, -0.08, dunkler(wahl("#6e4a2a", "#76502e", "#684526"), 0.85), 0.06)
        for yy in (hh * 0.22, hh * 0.72):
            W.fase(fa + 0.04, fb - 0.04, yy, yy + 0.09, -0.08, -0.05, "#4a3a2c", 0.02, 0.012)
        if art == "tor":
            stab(N, W.punkt(fa + 0.08, hh * 0.3, -0.06), W.punkt(fb - 0.08, hh * 0.68, -0.06), 0.08, "#5a3a20")
    gx = b - 0.2 if art == "einfach" else (a + b) / 2 - 0.12
    if not k.get("betretbar"): W.box(gx, gx + 0.06, hh * 0.47, hh * 0.53, -0.08, -0.03, "#3a3632", 0.0)
    N.art = 0.3
    if not hull: W.fase(a - 0.3, b + 0.3, 0.0, 0.18, 0.0, 0.5, "#8a847a", 0.04, 0.03)      # Stufe
    N.art = 0.1

def tueren_daten(plan, hull=False):
    """Türflügel begehbarer Häuser für die App (skripte/tueren.gd): die Öffnung bleibt im Modell frei, der Flügel wird in Godot gebaut und
    schwingt bei Annäherung auf (Auftrag des Nutzers 15.12.). Hauskoordinaten wie tuer(): Südwand z = -d, Flügel 0,10 m hinter der Wandfläche.
    angel = Drehpunkt [x, 0, z], richtung = +1 (Flügel reicht nach +x) / -1, auf = Öffnungswinkel in Grad (positiv = nach innen, -z)"""
    K = plan["koerper"]; aus = []
    for t in plan.get("tueren", []):
        ki = 0 if "koerper" not in t else next((i for i, k in enumerate(K) if k.get("id") == t["koerper"]), 0)
        k = K[ki]
        if not k.get("betretbar"): continue
        a, b = t["x"] - t["b"] / 2, t["x"] + t["b"] / 2
        hh = min(t["h"], 2.26) if hull else t["h"]
        z = -k["d"] - 0.10
        if t.get("art", "einfach") == "einfach":
            aus.append({"angel": [round(a + 0.03, 3), 0.0, round(z, 3)], "breite": round(b - a - 0.06, 3), "hoehe": round(hh - 0.05, 3), "richtung": 1, "auf": 95})
        else:
            w = round((b - a) / 2 - 0.04, 3)
            aus.append({"angel": [round(a + 0.03, 3), 0.0, round(z, 3)], "breite": w, "hoehe": round(hh - 0.05, 3), "richtung": 1, "auf": 95})
            aus.append({"angel": [round(b - 0.03, 3), 0.0, round(z, 3)], "breite": w, "hoehe": round(hh - 0.05, 3), "richtung": -1, "auf": -95})
    return aus

def huellen_tueren(plan, angeln, blatt):
    """Hüllen mit eigenem Türblatt (Welt #535): die Hülle hat keine Tür mehr, das Blatt (img/objekte3d/stil/<blatt>, Ursprung im Scharnier, entlang +x,
    öffnet mit positiver Drehung um y nach innen) kommt in der App an jede Angel. Nur begehbare Häuser öffnen sich (zu = true: bleibt geschlossen)."""
    offen = any(k.get("betretbar") for k in plan["koerper"])
    return [{"angel": [round(a[0], 3), round(a[1], 3), round(a[2], 3)], "dreh": round(a[3] if len(a) > 3 else 0, 1), "modell": "stil/" + blatt, "auf": 100, "zu": not offen} for a in angeln]

GLAS = {"glut": "#e7a640", "gruen": "#24332a", "violett": "#33283f"}

def fenster(N, L, plan, K, f):
    ki = 0
    if "koerper" in f:
        ki = next((i for i, k in enumerate(K) if k.get("id") == f["koerper"]), f["koerper"] if isinstance(f["koerper"], int) else 0)
    k = K[ki]
    N.art = 0.1
    seite = "o" if f["wand"] == "ost" else "s"
    W = Wand(N, k, seite)
    m = (-(f.get("d", k["t"] / 2))) if seite == "o" else f.get("x", 0)
    b2, y0, y1 = f["b"] / 2, f["z"], f["z"] + f["h"]
    art = f.get("art", "kreuz")
    glas = GLAS.get(art, "#1f2a33")
    ziel = L if art == "glut" else N
    if art == "rund":
        r = max(b2, f["h"] / 2); cy = (y0 + y1) / 2
        for i in range(10):
            w0, w1 = 2 * np.pi * i / 10, 2 * np.pi * (i + 1) / 10
            p = lambda rr, w, off: W.punkt(m + np.cos(w) * rr, cy + np.sin(w) * rr, off)
            N.quad(p(r, w0, 0.06), p(r, w1, 0.06), p(r + 0.12, w1, 0.06), p(r + 0.12, w0, 0.06), lin(BALKEN))
            N.art = 0.02
            N.tri(p(0, 0, 0.04), p(r, w0, 0.04), p(r, w1, 0.04), lin("#1f2a33"))
            N.tri(p(0, 0, 0.04), p(r, w1, 0.04), p(r, w0, 0.04), lin("#1f2a33"))
            N.art = 0.1
        W.box(m - 0.03, m + 0.03, cy - r, cy + r, 0.04, 0.08, BALKEN, 0.0)
        W.box(m - r, m + r, cy - 0.03, cy + 0.03, 0.04, 0.08, BALKEN, 0.0)
        return
    # zurückgesetzte Scheibe in der Laibung, Rahmen, Sprossen, Fensterbank
    Wz = Wand(ziel, k, seite)
    alt = ziel.art; ziel.art = 1.0 if ziel is L else 0.02
    Wz.box(m - b2, m + b2, y0, y1, -0.13, -0.11, glas, 0.0)
    ziel.art = alt if ziel is L else 0.1
    laibung(W, m - b2, m + b2, y0, y1, 0.14, "#d0c4a8" if k.get("wand") in ("putz", "fachwerk") else "#6a4a2c")
    W.box(m - b2, m - b2 + 0.05, y0, y1, -0.11, -0.07, BALKEN, 0.0); W.box(m + b2 - 0.05, m + b2, y0, y1, -0.11, -0.07, BALKEN, 0.0)
    W.fase(m - b2 - 0.16, m + b2 + 0.16, y0 - 0.07, y0, -0.12, 0.14, "#8a847a" if k.get("wand") in ("stein", "quader", "putz") else "#6e4a2a", 0.03, 0.015)   # Fensterbank
    if art == "kreuz":
        W.box(m - 0.025, m + 0.025, y0, y1, -0.11, -0.07, BALKEN, 0.0)
        W.box(m - b2, m + b2, (y0 + y1) / 2 - 0.025, (y0 + y1) / 2 + 0.025, -0.11, -0.07, BALKEN, 0.0)
    if art == "schmal":
        W.box(m - b2, m + b2, y1 - 0.25, y1 - 0.21, -0.11, -0.07, BALKEN, 0.0)
    if f.get("laeden"):
        for (u0, u1) in ((m - b2 - 0.12 - b2, m - b2 - 0.12), (m + b2 + 0.12, m + b2 + 0.12 + b2)):
            W.box(u0, u1, y0, y1, 0.06, 0.1, "#3f6a3c", 0.04)
            for i in (1, 2):
                v = u0 + (u1 - u0) * i / 3
                W.box(v - 0.008, v + 0.008, y0, y1, 0.1, 0.11, "#2c4a2a", 0.0)
    if f.get("blumen"):
        W.box(m - b2 - 0.08, m + b2 + 0.08, y0 - 0.3, y0 - 0.1, 0.12, 0.36, "#5a3a20", 0.03)
        n = max(4, int(f["b"] / 0.12))
        for i in range(n):
            u = m - b2 + f["b"] * (i + 0.5) / n; w = 0.18 + rng.uniform(0, 0.1)
            W.box(u - 0.05, u + 0.05, y0 - 0.1, y0 + rng.uniform(0, 0.07), w - 0.05, w + 0.05, "#3e6a2c", 0.1)
            if i % 2 == 0:
                hb = y0 + 0.04 + rng.uniform(0, 0.05)
                W.box(u - 0.045, u + 0.045, hb, hb + 0.07, w - 0.045, w + 0.045, wahl("#d23c2e", "#f0c93c", "#f2efe6", "#c04a8a"), 0.04)

def zubehoer(N, L, plan, K, z):
    ki = 0
    if "koerper" in z:
        ki = next((i for i, k in enumerate(K) if k.get("id") == z["koerper"]), 0)
    k = K[ki]; D = k.get("dach") or {}; top = k["h"] + D.get("hoehe", 1.6) + AUF
    W = Wand(N, k, "s")
    a = z["art"]
    N.art = 0.3 if a == "kamin" else 0.1
    if a == "kamin":
        cx, cz, s = z.get("x", 0), -(z.get("d", k["t"] / 2)), z.get("b", 0.6) / 2
        y = k["h"] - 0.2
        while y < top + 0.7:
            N.box(cx - s, cx + s, y, y + 0.2, cz - s, cz + s, wahl("#7d776e", "#8a847a", "#716b63"), 0.05); y += 0.2
        N.box(cx - s - 0.08, cx + s + 0.08, y, y + 0.1, cz - s - 0.08, cz + s + 0.08, "#5f5a53", 0.03)
        N.box(cx - s + 0.1, cx + s - 0.1, y + 0.1, y + 0.12, cz - s + 0.1, cz + s - 0.1, "#1d1814", 0.0)
    elif a == "banner":
        x, y = z.get("x", 0), z.get("z", 2.0); farbe = hexf(z["farbe"]) if z.get("farbe") else "#9b2f2a"
        W.box(x - 0.38, x + 0.38, y, y + 0.06, 0.02, 0.12, HOLZ, 0.0)
        W.box(x - 0.3, x + 0.3, y - 0.95, y, 0.05, 0.08, farbe, 0.03)
        f = lin(farbe)
        N.tri(W.punkt(x - 0.3, y - 0.95, 0.08), W.punkt(x, y - 1.2, 0.08), W.punkt(x + 0.3, y - 0.95, 0.08), f)
        N.tri(W.punkt(x - 0.3, y - 0.95, 0.05), W.punkt(x + 0.3, y - 0.95, 0.05), W.punkt(x, y - 1.2, 0.05), f * 0.7)
        W.box(x - 0.1, x + 0.1, y - 0.55, y - 0.35, 0.08, 0.09, "#e8c547", 0.03)   # Wappen
    elif a == "laterne":
        x, y = z.get("x", 0), z.get("z", 2.0)
        W.box(x - 0.03, x + 0.03, y, y + 0.05, 0.02, 0.3, "#2b2622", 0.0)
        W.box(x - 0.11, x + 0.11, y - 0.36, y - 0.32, 0.14, 0.36, "#2b2622", 0.0)
        W.box(x - 0.09, x + 0.09, y - 0.06, y - 0.02, 0.16, 0.34, "#2b2622", 0.0)
        Wand(L, k, "s").box(x - 0.07, x + 0.07, y - 0.32, y - 0.06, 0.18, 0.32, "#ffcf6a", 0.0)
    elif a == "schild":
        x, y = z.get("x", 0), z.get("z", 2.0); farbe = hexf(z["farbe"]) if z.get("farbe") else "#8a6440"
        W.box(x - 0.03, x + 0.03, y, y + 0.05, 0.02, 0.55, "#2b2622", 0.0)
        W.box(x - 0.02, x + 0.02, y - 0.5, y - 0.05, 0.28, 0.32, "#9a7048", 0.04)
        W.box(x - 0.025, x + 0.025, y - 0.42, y - 0.13, 0.23, 0.37, farbe, 0.03)
    elif a == "vordach":
        x0, x1, t, h0 = z.get("x0", -1), z.get("x1", 1), z.get("tiefe", 1), z.get("z", 2.2)
        zs = -k["d"]; deck = z.get("deckung", "schindel"); farbe = hexf(z["farbe"]) if z.get("farbe") else DECKUNG.get(deck, DECKUNG["schindel"])
        dach_flaeche(N, (x0 - 0.15, h0 - 0.05, zs + t + 0.15), (x1 + 0.15, h0 - 0.05, zs + t + 0.15), (x1 + 0.15, h0 + 0.45, zs), (x0 - 0.15, h0 + 0.45, zs), deck, farbe)
        for px in (x0, x1):
            N.box(px - 0.07, px + 0.07, 0, h0 - 0.05, zs + t - 0.07, zs + t + 0.07, HOLZ, 0.04)
        stab(N, (x0 - 0.1, h0 - 0.1, zs + t), (x1 + 0.1, h0 - 0.1, zs + t), 0.12, BALKEN)
    elif a == "glocke":
        x, y = z.get("x", 0), z.get("z", 5.0)
        kk = k; zz = -kk["d"] + 0.25
        N.box(x - 0.45, x + 0.45, y + 0.5, y + 0.62, zz - 0.06, zz + 0.06, BALKEN, 0.03)
        for i in range(8):
            w0, w1 = 2 * np.pi * i / 8, 2 * np.pi * (i + 1) / 8
            f = lin("#b08a3a") * (0.8 + 0.2 * np.cos(w0))
            pa = lambda r, w, yy: (x + np.cos(w) * r, yy, zz + 0.2 + np.sin(w) * r)
            N.quad(pa(0.32, w0, y - 0.05), pa(0.32, w1, y - 0.05), pa(0.16, w1, y + 0.45), pa(0.16, w0, y + 0.45), f)
            N.tri(pa(0, 0, y + 0.5), pa(0.16, w0, y + 0.45), pa(0.16, w1, y + 0.45), f)
    elif a == "fluegel":
        # Windmühlenflügel: vier Arme im Kreuz vor der Turmfront (Länge laenge), Holzstange + Tuchfläche, Nabe in der Mitte
        cx, cy, L_ = z.get("x", 0.5), z.get("z", 5.2), z.get("laenge", 3.4); zz = -k["d"] - 0.45
        N.box(cx - 0.22, cx + 0.22, cy - 0.22, cy + 0.22, zz - 0.25, zz + 0.12, "#4a3420", 0.03)
        for (ax, ay) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if ax:   # waagerechter Arm
                x0, x1 = (cx + 0.22, cx + L_) if ax > 0 else (cx - L_, cx - 0.22)
                N.box(x0, x1, cy - 0.06, cy + 0.06, zz - 0.04, zz + 0.04, "#6a4a2c", 0.03)
                N.box(x0 + 0.1, x1 - 0.05, cy + 0.06, cy + 0.52, zz - 0.02, zz + 0.02, "#cdbf9e", 0.04)
            else:    # senkrechter Arm
                y0, y1 = (cy + 0.22, cy + L_) if ay > 0 else (cy - L_, cy - 0.22)
                N.box(cx - 0.06, cx + 0.06, y0, y1, zz - 0.04, zz + 0.04, "#6a4a2c", 0.03)
                N.box(cx + 0.06, cx + 0.52, y0 + 0.05, y1 - 0.1, zz - 0.02, zz + 0.02, "#cdbf9e", 0.04)
    elif a == "muehlrad":
        # Mühlrad: Ring aus 12 Schaufel-Blöcken (Radius r, Breite b) mit Nabe und vier Speichen, an der Hausfront
        cx, R, B = z.get("x", 1.0), z.get("r", 1.5), z.get("b", 0.8); zz = -k["d"] - 0.2; cy = R + 0.15
        N.box(cx - 0.15, cx + 0.15, cy - 0.15, cy + 0.15, zz - 0.1, zz + B + 0.1, "#3e2b19", 0.03)
        for (ax, ay) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if ax:
                N.box(cx + (0.15 if ax > 0 else -R), cx + (R if ax > 0 else -0.15), cy - 0.05, cy + 0.05, zz + 0.05, zz + 0.12, "#5a3f26", 0.03)
                N.box(cx + (0.15 if ax > 0 else -R), cx + (R if ax > 0 else -0.15), cy - 0.05, cy + 0.05, zz + B - 0.12, zz + B - 0.05, "#5a3f26", 0.03)
            else:
                N.box(cx - 0.05, cx + 0.05, cy + (0.15 if ay > 0 else -R), cy + (R if ay > 0 else -0.15), zz + 0.05, zz + 0.12, "#5a3f26", 0.03)
                N.box(cx - 0.05, cx + 0.05, cy + (0.15 if ay > 0 else -R), cy + (R if ay > 0 else -0.15), zz + B - 0.12, zz + B - 0.05, "#5a3f26", 0.03)
        for i in range(12):
            w = 2 * np.pi * i / 12; px, py = cx + np.cos(w) * R, cy + np.sin(w) * R
            N.box(px - 0.13, px + 0.13, py - 0.13, py + 0.13, zz, zz + B, "#6a4a2c", 0.05)
    elif a == "kraeuter":
        x0, x1, n = z.get("x0", -1.9), z.get("x1", 1.9), z.get("anzahl", 6)
        y = k["h"] - 0.55
        W.box(x0, x1, y, y + 0.05, 0.3, 0.36, BALKEN, 0.0)
        for i in range(n):
            x = x0 + (x1 - x0) * (i + 0.5) / n
            W.box(x - 0.01, x + 0.01, y - 0.15, y, 0.32, 0.34, "#b89a62", 0.0)
            W.box(x - 0.07, x + 0.07, y - 0.45, y - 0.15, 0.26, 0.4, wahl("#5f8a3a", "#7a9a48", "#8a6a3a", "#6a8a4a"), 0.08)
    elif a == "esse":
        # Glut im Inneren schimmert durch die Tür: leuchtender Block hinter der Wand
        x0, x1 = z.get("x0", -1), z.get("x1", 1)
        Wand(L, k, "s").box((x0 + x1) / 2 - 0.4, (x0 + x1) / 2 + 0.4, 0.5, 0.9, -0.6, -0.3, "#ff8a30", 0.0)

MUSTER_ART = {"glatt": 0.5, "holz": 0.1, "stein": 0.3, "ziegel": 0.7}
HULL_OHNE_ZUBEHOER = ("kamin", "banner", "laterne", "schild", "vordach")   # wie im Web (bauten.ts): die Hülle bringt sie selbst


def huelle_einsetzen(N, DN, hull):
    """Dreiecke der Hülle (huelle_lesen.lesen) in die Netze: Wände -> N (Gruppe „huelle“), Dach -> DN (Gruppe „dach“, blendet sich beim Betreten aus)"""
    for gruppe, netz in (("huelle", N), ("dach", DN)):
        for (a, b, c, f, m) in hull.get(gruppe, []):
            netz.art = MUSTER_ART.get(m, 0.0) if not (gruppe == "dach" and m == "glatt") else 0.0
            netz.tri(a, b, c, f)


def bauen(plan, hull=None):
    N, L, DN = Netz(), Netz(1.0), Netz()
    K = plan["koerper"]
    for ki, k in enumerate(K):
        koerper_bauen(N, L, DN, plan, k, ki, hull=bool(hull))
    if hull: huelle_einsetzen(N, DN, hull)
    for t in plan.get("tueren", []):
        ki = 0 if "koerper" not in t else next((i for i, k in enumerate(K) if k.get("id") == t["koerper"]), 0)
        tuer(N, L, K[ki], t, hull=bool(hull))
    for f in ([] if hull else plan.get("fenster", [])):
        fenster(N, L, plan, K, f)
    for z in plan.get("zubehoer", []):
        if hull and z.get("art") in HULL_OHNE_ZUBEHOER: continue
        zubehoer(N, L, plan, K, z)
    moebel_bauen(N, L, plan)
    raeume = [[k["x"], k["x"] + k["b"], -k["d"] - k["t"], -k["d"]] for k in K if k.get("betretbar")]
    return [("huelle", [N, L]), ("dach", [DN])], raeume

if __name__ == "__main__":
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    import stilobj, huelle_lesen
    _HJ = json.load(open(os.path.join(stilobj.STIL, "huellen.json")))
    HUELLEN = set(_HJ["plaene"])
    H_TUEREN, H_BLATT = _HJ.get("tueren", {}), _HJ.get("tuerblatt", {})   # Welt (#535): Türangeln der Hüllen [x, y, z, dreh] und Türblatt je Stil
    ziel = sys.argv[1] if len(sys.argv) > 1 else "bauten"
    os.makedirs(ziel, exist_ok=True)
    idx = json.load(open(os.path.join(W3D, "index.json")))
    T, B = idx["typen"], idx["bauplaene"]
    plaetze, fertig = [], set(); RAEUME = {}; TUEREN = {}
    P = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "daten", "welt", "plaetze.json")))
    for (tid, x, y, sk, dr, kat, _glb, _ms) in P:
        if kat != "gebaeude" or tid not in B: continue
        key, hull = tid, None
        st = stilobj.stil_von(x + 6400, y + 6400)                       # Hülle des Regionsstils (huellen.json „gebiete“/„plaene“), wie im Web
        if st and (tid + "@" + st) in HUELLEN and not os.environ.get("OHNE_HUELLEN"):
            key = tid + "__" + st                                       # "@" im Dateinamen vermeiden
        plaetze.append({"id": key, "x": round(x, 3), "y": round(y, 3), "s": sk, "dreh": dr})
        if key not in fertig:
            try:
                if key != tid:
                    hull = huelle_lesen.lesen(os.path.join(stilobj.STIL, tid + "@" + st + ".glb"))
                knoten, raeume = bauen(B[tid], hull); glb2(os.path.join(ziel, key + ".glb"), knoten, kompakt=bool(hull)); fertig.add(key); RAEUME[key] = raeume; TUEREN[key] = (huellen_tueren(B[tid], H_TUEREN.get(tid + "@" + st), H_BLATT.get(st)) if key != tid and H_TUEREN.get(tid + "@" + st) and H_BLATT.get(st) else tueren_daten(B[tid], bool(hull)))
            except Exception as e:
                print("Bauplan fehlgeschlagen:", key, repr(e)[:160]); plaetze.pop()
    for pl in plaetze:
        pl["raeume"] = RAEUME.get(pl["id"], [])
        if TUEREN.get(pl["id"]): pl["tueren"] = TUEREN[pl["id"]]
    json.dump(plaetze, open(os.path.join(ziel, "bauten.json"), "w"), indent=1)
    print(len(plaetze), "Gebäude,", len(fertig), "Baupläne")
