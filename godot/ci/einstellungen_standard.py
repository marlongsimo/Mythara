#!/usr/bin/env python3
"""Erzeugt netz/einstellungen_standard.json: je Schlüssel von netz/einstellungen.json die Art (zahl, ganz, an, liste, tabelle, wert) aus den
Werte.*-Aufrufen im Code und den Standardwert (Rückfall im Code) – damit die Werkstatt „Standard“ zeigen kann, auch wenn einstellungen.json geändert wurde.
Aufruf (in godot/):  python3 ci/einstellungen_standard.py          – ergänzt neue Schlüssel (Standard = aktueller Wert der Datei, solange sie noch dem Code gleicht)
Prüfung: ci/werte_test.gd vergleicht die Standardwerte der Datei mit den Zahlen/Schaltern im Code.
Quelle der Wahrheit für die Werte bleibt netz/einstellungen.json; diese Datei enthält nur die Standards und wird nicht von Hand gepflegt."""
import json, os, re, sys
HIER = os.path.dirname(os.path.abspath(__file__)); GODOT = os.path.abspath(os.path.join(HIER, ".."))
ALS_TEXT = {"npc.saetze", "haltung.art", "haltung.start", "haltung.waffe", "spezial.texte"}   # Tabellen, die nicht in Einzelwerte zerlegt werden
def flach(o, p=""):
    for k, v in o.items():
        if k.startswith("_"): continue
        q = p + k
        if isinstance(v, dict) and v and q not in ALS_TEXT: yield from flach(v, q + ".")
        else: yield q, v
rx = re.compile(r'Werte\.(zahl|ganz|an|liste|tabelle|wert)\("([^"]+)"(\s*\+)?')
arten = {}
for wurzel, _, dateien in os.walk(GODOT):
    if any(s in wurzel for s in ("/werkstatt", "/.godot", "/build", "/test", "/ci")): continue
    for f in dateien:
        if f.endswith(".gd") and f not in ("werte.gd",):
            for m in rx.finditer(open(os.path.join(wurzel, f), encoding="utf8").read()):
                k = m.group(2).rstrip("."); k = k + "*" if m.group(3) else k; arten[k] = "ganz" if "ganz" in (arten.get(k), m.group(1)) else arten.get(k, m.group(1))   # ganz geht vor zahl (z. B. Schriftgrößen)
pfad = os.path.join(GODOT, "netz", "einstellungen_standard.json")
alt = json.load(open(pfad, encoding="utf8"))["werte"] if os.path.exists(pfad) else {}
datei = json.load(open(os.path.join(GODOT, "netz", "einstellungen.json"), encoding="utf8"))
aus = {}
for k, v in flach(datei):
    art = arten.get(k) or next((a for kk, a in arten.items() if kk.endswith("*") and k.startswith(kk[:-1])), None)
    if art is None: art = "tabelle" if isinstance(v, dict) else "liste" if isinstance(v, list) else "an" if isinstance(v, bool) else "zahl" if isinstance(v, (int, float)) else "wert"
    aus[k] = {"art": art, "standard": alt.get(k, {}).get("standard", v)}
json.dump({"_hinweis": "Erzeugt von ci/einstellungen_standard.py – Standardwerte (Rückfall im Code) und Art je Schlüssel von einstellungen.json. Nicht von Hand ändern.", "werte": aus},
          open(pfad, "w", encoding="utf8"), ensure_ascii=False, indent=1); open(pfad, "a").write("\n")
print(len(aus), "Schlüssel →", os.path.relpath(pfad, GODOT))
