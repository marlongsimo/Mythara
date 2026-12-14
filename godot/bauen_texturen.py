#!/usr/bin/env python3
"""Stil „Modern“: feinere Fassungen der grauen Muster aus welt3d/teile.ts (Bretter, Stein, Schindeln, Ziegel, Stroh, Putz, Rinde)
in 512 px, kachelbar, dazu je eine Normal-Map. Gleiche Grundhelligkeit wie das Original, damit die Hausfarben (Vertexfarben) stimmen.
Welche exportierte Textur welches Muster ist, erkennt das Skript an der Prüfsumme der Live-Textur (stabil, die Muster sind gesät).
Ergebnis: daten/muster_<art>.png, daten/muster_<art>_n.png, daten/muster.json {Texturnummer: Art}."""
import hashlib, json, os, glob
import numpy as np
from PIL import Image

N = 512
R = np.random.default_rng(21)
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)

def rauschen(zellen, amp=1.0, seed=None):
    """kachelbares weiches Rauschen (-amp..amp)"""
    g = (np.random.default_rng(seed) if seed is not None else R).random((zellen, zellen)).astype(np.float32)
    t = np.tile(g, (3, 3))
    im = Image.fromarray((t * 255).astype(np.uint8)).resize((N * 3, N * 3), Image.BICUBIC)
    a = np.asarray(im).astype(np.float32)[N:2 * N, N:2 * N] / 255
    return (a - 0.5) * 2 * amp

def kasten(px, pz, w, h, r):
    """abgerundetes Rechteck: Abstand zum Rand (positiv innen) für lokale Koordinaten in [0,w]x[0,h]"""
    dx = np.minimum(px, w - px); dz = np.minimum(pz, h - pz)
    ecke = (dx < r) & (dz < r)
    d = np.minimum(dx, dz)
    d = np.where(ecke, r - np.hypot(r - dx, r - dz), d)
    return d

def bretter():
    reihen = 5; h = N / reihen
    zeile = np.floor(yy / h); lz = yy - zeile * h
    versatz = (zeile * 137) % N
    laenge = N / 2
    lx = (xx + versatz) % laenge
    nummer = np.floor((xx + versatz) / laenge) + zeile * 7
    rand = kasten(lx, lz, laenge, h, 6)
    zeilenrausch = np.asarray(Image.fromarray((np.random.default_rng(3).random((N // 4, 1)) * 255).astype(np.uint8)).resize((1, N), Image.BICUBIC)).astype(np.float32)[:, 0] / 255
    maser = (np.sin(yy * 0.75 + rauschen(4, 1.3, 4)) * 0.5 + 0.5) * 0.6 + zeilenrausch[yy.astype(np.int32)] * 0.4
    hell = 0.86 + ((nummer * 9301 + 49297) % 233280) / 233280 * 0.16
    alb = hell * (0.84 + 0.16 * maser) * (1 + rauschen(40, 0.05, 5))
    alb *= np.clip(rand / 5, 0.35, 1)
    # Nägel nahe den Stößen
    for nx in (14, laenge - 14):
        for nz in (h * 0.3, h * 0.7):
            d = np.hypot(lx - nx, lz - nz)
            alb = np.where(d < 3.2, alb * 0.45, alb)
    hoehe = np.clip(rand / 6, 0, 1) * 0.8 + maser * 0.12
    return alb, hoehe

def steine(reihen, spalten, rund, fuge):
    h = N / reihen; w = N / spalten
    zeile = np.floor(yy / h); lz = yy - zeile * h
    lx0 = xx + (zeile % 2) * w / 2
    lx = lx0 % w; nummer = np.floor(lx0 / w) % spalten + zeile * 31
    d = kasten(lx, lz, w, h, rund) - fuge
    hell = 0.82 + ((nummer * 9301 + 49297) % 233280) / 233280 * 0.22
    form = np.clip(d / (rund * 0.8), 0, 1)
    alb = np.where(d > 0, hell * (0.9 + 0.1 * form) * (1 + rauschen(24, 0.06, 7) + rauschen(90, 0.04, 8)), 0.42 + rauschen(60, 0.04, 9))
    hoehe = np.where(d > 0, 0.4 + 0.6 * np.sqrt(form), 0.0) + rauschen(30, 0.05, 10)
    return alb, hoehe

def schindeln():
    reihen = 8; h = N / reihen; spalten = 8; w = N / spalten
    zeile = np.floor(yy / h); lz = yy - zeile * h
    lx = (xx + (zeile % 2) * w / 2) % w
    # runde Unterkante: Abstand zur Bogenlinie
    bogen = h * 0.78 + (1 - ((lx - w / 2) / (w / 2)) ** 2) * h * 0.2
    innen = lz < bogen
    t = np.clip(lz / bogen, 0, 1)
    rand = np.minimum(lx, w - lx)
    alb = (0.66 + 0.34 * t) * np.clip(rand / 3, 0.5, 1) * (1 + rauschen(30, 0.05, 11))
    alb = np.where(innen, alb, 0.55)
    hoehe = np.where(innen, t, 0.0)
    return alb, hoehe

def stroh():
    halme = np.sin(xx * 0.9 + rauschen(8, 1.4, 12)) * 0.5 + 0.5
    halme2 = np.sin(xx * 2.3 + rauschen(14, 1.0, 13)) * 0.5 + 0.5
    lagen = (yy % (N / 5)) / (N / 5)
    alb = (0.7 + 0.18 * halme + 0.08 * halme2) * (0.78 + 0.22 * lagen) * (1 + rauschen(20, 0.06, 14))
    return alb, halme * 0.5 + lagen * 0.5

def putz():
    alb = 0.9 + rauschen(6, 0.05, 15) + rauschen(30, 0.035, 16) + rauschen(160, 0.02, 17)
    riss = (np.abs(rauschen(9, 1.0, 18)) < 0.008) & (rauschen(3, 1.0, 23) > 0.35)
    return alb, alb - 0.9

def rinde():
    f = np.sin(xx * 0.16 + rauschen(5, 1.4, 19)) * 0.5 + 0.5
    fein = np.sin(xx * 0.7 + rauschen(12, 1.0, 20)) * 0.5 + 0.5
    alb = (0.55 + 0.35 * f + 0.1 * fein) * (1 + rauschen(30, 0.05, 22))
    return alb, f

def laub():
    from PIL import ImageDraw
    im = Image.new("L", (N, N), 70); hm = Image.new("L", (N, N), 0)
    d, dh = ImageDraw.Draw(im), ImageDraw.Draw(hm)
    r = np.random.default_rng(41)
    for _ in range(2600):
        x, y = r.uniform(0, N, 2); a = r.uniform(0, np.pi); l = r.uniform(7, 15); b = l * 0.45
        hell = int(r.uniform(120, 250)); hoch = int(r.uniform(90, 255))
        pts = [(x + np.cos(a) * l * c - np.sin(a) * b * s_, y + np.sin(a) * l * c + np.cos(a) * b * s_) for (c, s_) in ((1, 0), (0, 1), (-1, 0), (0, -1))]
        for dx in (-N, 0, N):
            for dy in (-N, 0, N):
                q = [(px + dx, py + dy) for (px, py) in pts]
                d.polygon(q, fill=hell); dh.polygon(q, fill=hoch)
    alb = np.asarray(im).astype(np.float32) / 255
    hoehe = np.asarray(hm).astype(np.float32) / 255
    return alb, hoehe

ARTEN = {"laub": laub, "holz": bretter, "stein": lambda: steine(6, 4, 14, 3), "ziegel": lambda: steine(12, 8, 4, 2), "schindel": schindeln,
         "stroh": stroh, "putz": putz, "rinde": rinde}
# Prüfsummen der Live-Muster (export/dump.mjs, welt3d/teile.ts) -> Art
BEKANNT = {}

def normal(hoehe, staerke):
    gx = (np.roll(hoehe, -1, 1) - np.roll(hoehe, 1, 1)) * staerke
    gz = (np.roll(hoehe, -1, 0) - np.roll(hoehe, 1, 0)) * staerke
    n = np.stack([-gx, gz, np.ones_like(gx)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return ((n * 0.5 + 0.5) * 255).astype(np.uint8)

def art_von(im):
    """grobe Erkennung über Bildmerkmale, falls die Prüfsumme unbekannt ist"""
    a = np.asarray(im.convert("L").resize((64, 64))).astype(np.float32) / 255
    sx = np.abs(np.diff(a, axis=1)).mean(); sz = np.abs(np.diff(a, axis=0)).mean()
    return sx, sz, a.mean()

if __name__ == "__main__":
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    zuordnung = json.load(open("muster_zuordnung.json"))
    sz = json.load(open("daten/szene.json"))
    ergebnis = {}
    for t in range(len(sz["textures"])):
        if not os.path.exists(f"daten/tex{t}.png"):
            continue                                   # schon entfernt (unbenutzt)
        md5 = hashlib.md5(open(f"daten/tex{t}.png", "rb").read()).hexdigest()
        art = zuordnung.get(md5)
        if art:
            ergebnis[t] = art
    for art in set(ergebnis.values()):
        alb, hoehe = ARTEN[art]()
        # mittlere Helligkeit wie das Live-Muster
        ref = [t for t, a in ergebnis.items() if a == art][0]
        ziel = np.asarray(Image.open(f"daten/tex{ref}.png").convert("L")).astype(np.float32).mean() / 255
        alb = np.clip(alb * (ziel / max(alb.mean(), 1e-3)), 0, 1)
        Image.fromarray((alb * 255).astype(np.uint8)).save(f"daten/muster_{art}.png")
        Image.fromarray(normal(hoehe, 3.0 if art in ("stein", "ziegel", "holz", "schindel") else 1.6)).save(f"daten/muster_{art}_n.png")
    json.dump({str(k): v for k, v in ergebnis.items()}, open("daten/muster.json", "w"))
    print("Muster:", ergebnis)
    # Die ersetzten Live-Texturen werden nicht mehr gebraucht (es gibt nur noch den neuen Stil): Dateien entfernen, spart Größe
    for t in ergebnis:
        for f in (f"daten/tex{t}.png", f"daten/tex{t}.png.import"):
            if os.path.exists(f): os.remove(f)
