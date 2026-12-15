#!/usr/bin/env python3
"""Musik und Klänge für Godot (autoload/Ton.gd): kopiert genau die Dateien, die das Web nutzt, nach ton/ (Paket „ton“, ci/pakete.json).
  echtzeit/musik/heiligtum.mp3  -> ton/heiligtum.mp3   (musik.ts: „Sanctuary of the Ancient“)
  ton/fx/*.mp3 (Repo-Wurzel)    -> ton/fx/*.mp3        (js/klang.js: Würfel, Hieb, Zauber, Heilung, Schild; Quellen: ton/fx/QUELLEN.md)
  ton/cc0/*.ogg (Repo-Wurzel)   -> ton/cc0/*.ogg       (CC0: Schritte, Klicks, Sammeln, Ereignisse, Umgebung)
NICHT kopiert: ton/dorf|intro|kampf|szene.mp3 (alte Seiten, Quelle und Lizenz unklar). Fehlen Quellen, wird übersprungen (kein Fehler)."""
import os, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pfade import GODOT, WURZEL

ZIEL = os.path.join(GODOT, "ton")
os.makedirs(os.path.join(ZIEL, "fx"), exist_ok=True)
n = 0
q = os.path.join(WURZEL, "echtzeit", "musik", "heiligtum.mp3")
if os.path.exists(q):
    shutil.copy(q, os.path.join(ZIEL, "heiligtum.mp3")); n += 1
fx = os.path.join(WURZEL, "ton", "fx")
if os.path.isdir(fx):
    for f in sorted(os.listdir(fx)):
        if f.endswith(".mp3"):
            shutil.copy(os.path.join(fx, f), os.path.join(ZIEL, "fx", f)); n += 1
cc0 = os.path.join(WURZEL, "ton", "cc0")   # CC0-Töne (Quellen: ton/cc0/QUELLEN.md): Schritte, Oberfläche, Sammeln, Ereignisse, Umgebung
if os.path.isdir(cc0):
    os.makedirs(os.path.join(ZIEL, "cc0"), exist_ok=True)
    for f in sorted(os.listdir(cc0)):
        if f.endswith(".ogg"):
            shutil.copy(os.path.join(cc0, f), os.path.join(ZIEL, "cc0", f)); n += 1
print("Ton gebaut:", n, "Dateien nach", ZIEL)
