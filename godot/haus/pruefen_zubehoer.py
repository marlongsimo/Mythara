#!/usr/bin/env python3
"""Prüfung im Bau: jede Zubehör-Art der Baupläne (realtime/welt/bibliothek/bauplaene.json „zubehoer“) muss in haus/bauten_klar.py gezeichnet werden,
sonst Abbruch mit der Liste der fehlenden Arten. Aufruf: python3 pruefen_zubehoer.py"""
import json, os, re, sys
hier = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(hier))   # Pfad-Modul pfade.py im Godot-Ordner
src = open(os.path.join(hier, "bauten_klar.py"), encoding="utf8").read()
start = src.index("def zubehoer")
behandelt = set(re.findall(r'a == "([a-z_]+)"', src[start:start + 12000]))
b = json.load(open(os.path.join(__import__("pfade").WURZEL, "realtime", "welt", "bibliothek", "bauplaene.json"), encoding="utf8"))
pl = b["bauplaene"] if "bauplaene" in b else b
arten = set()
for v in (pl.values() if isinstance(pl, dict) else pl):
    for z in (v.get("zubehoer", []) if isinstance(v, dict) else []):
        arten.add(z.get("art") if isinstance(z, dict) else z)
fehlt = sorted(arten - behandelt)
print("ZUBEHOER %d Arten in den Bauplänen, %d gezeichnet, fehlen: %s" % (len(arten), len(arten & behandelt), fehlt))
sys.exit(1 if fehlt else 0)
