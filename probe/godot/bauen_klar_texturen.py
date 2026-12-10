#!/usr/bin/env python3
"""Feine, kachelbare Materialkörnung für den Stil „Klar“ (graustufig, Mittelwert ~0,85): wird im Shader über die Flächenfarbe gelegt,
damit Holz, Stein, Putz, Dachdeckung und Stroh nach Material aussehen statt nach Farbfläche. Ohne Fugen/Kanten (die macht die Geometrie).
Ausgabe: daten/korn_<art>.png"""
import os
import numpy as np
from PIL import Image

N = 256
R = np.random.default_rng(31)

def rausch(zellen, seed, aniso=(1, 1)):
    g = np.random.default_rng(seed).random((zellen * aniso[1], zellen * aniso[0])).astype(np.float32)
    t = np.tile(g, (3, 3))
    im = Image.fromarray((t * 255).astype(np.uint8)).resize((N * 3, N * 3), Image.BICUBIC)
    return np.asarray(im).astype(np.float32)[N:2 * N, N:2 * N] / 255 - 0.5

def speichern(name, a):
    a = np.clip(a, 0, 1)
    a = a * (0.85 / max(a.mean(), 1e-3))
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(f"daten/korn_{name}.png")

os.makedirs("daten", exist_ok=True)
# Holz: feine Fasern entlang u (waagerecht), Astlöcher
fasern = rausch(4, 1, (1, 24)) * 0.5 + rausch(2, 2, (1, 60)) * 0.35
holz = 0.85 + fasern * 0.35 + rausch(6, 3) * 0.08
yy, xx = np.mgrid[0:N, 0:N]
for _ in range(3):
    cx, cy = R.integers(0, N, 2)
    d = np.hypot(((xx - cx + N / 2) % N - N / 2) / 2.2, (yy - cy + N / 2) % N - N / 2)
    holz -= np.clip(1 - d / 7, 0, 1) * 0.28
speichern("holz", holz)
# Stein: unruhige Fläche, kleine Poren, leichte Flecken
stein = 0.85 + rausch(5, 4) * 0.16 + rausch(20, 5) * 0.12 + rausch(64, 6) * 0.1
stein -= (R.random((N, N)) < 0.015) * 0.2
speichern("stein", stein)
# Putz: weiche Flecken, feines Korn
putz = 0.88 + rausch(3, 7) * 0.08 + rausch(40, 8) * 0.06 + rausch(128, 9) * 0.05
speichern("putz", putz)
# Dach (Ziegel/Schindeln): Brennflecken, Körnung, leichte Längsstreifen
dach = 0.85 + rausch(6, 10) * 0.14 + rausch(48, 11) * 0.1 + rausch(3, 12, (1, 10)) * 0.08
speichern("dach", dach)
# Stroh: viele feine Halme (senkrecht in der Textur = die Dachneigung hinab)
halme = rausch(3, 13, (40, 1)) * 0.5 + rausch(2, 14, (90, 1)) * 0.4
speichern("stroh", 0.85 + halme * 0.45 + rausch(8, 15) * 0.06)
print("korn_*.png geschrieben")
