#!/usr/bin/env python3
"""Modelle der neuen Objektarten (Bäume, Zäune, Palisaden, Mauern, Props aus img/objekte3d/stil/obj) nach modelle/stil/obj.

bauen_welt.py schreibt daten/welt/objekte.json (eingecheckt) und legt dabei die Modelle an. modelle/ ist aber nicht eingecheckt,
und der Paket- bzw. App-Bau (ci/daten_bauen.sh) ruft bauen_welt.py nicht auf. Ohne diesen Schritt fehlten die Modelle im Paket
„stil_objekte“: die Welt kennt die Plätze, zeichnet aber nichts (Build 106: Palisaden der Waldmark weg).
Dieses Skript liest nur die eingecheckten Weltdaten und entpackt die dort genannten Modelle (meshopt/Quantisierung, sonst liest Godot sie nicht).
"""
import json, os, shutil, subprocess, sys

HIER = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HIER)
PRAEFIX = "img/objekte3d/stil/obj/"
ZIEL = os.path.join(HIER, "modelle", "stil", "obj")

def benoetigt():
    namen = set()
    for f in ("daten/welt/objekte.json", "daten/untergrund/objekte.json"):
        p = os.path.join(HIER, f)
        if os.path.exists(p):
            for v in json.load(open(p)).get("glb", {}).values():
                if str(v).startswith(PRAEFIX):
                    namen.add(str(v)[len(PRAEFIX):])
    return sorted(namen)

def main():
    gt = os.environ.get("GLTF_TRANSFORM", "npx --yes @gltf-transform/cli@4").split()
    namen = benoetigt()
    shutil.rmtree(ZIEL, ignore_errors=True)   # nur, was die Welt braucht (keine Reste früherer Läufe im Paket)
    os.makedirs(ZIEL, exist_ok=True)
    fehlt = []
    for n in namen:
        q = os.path.join(REPO, PRAEFIX, n)
        if not os.path.exists(q):
            fehlt.append(n)
            continue
        subprocess.run(gt + ["dequantize", q, os.path.join(ZIEL, n)], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(len(namen) - len(fehlt), "Stil-Modelle nach modelle/stil/obj")
    if fehlt:
        print("FEHLT (Quelle nicht im Repo):", ", ".join(fehlt))
        sys.exit(1)

if __name__ == "__main__":
    main()
