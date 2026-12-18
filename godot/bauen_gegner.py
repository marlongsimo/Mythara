#!/usr/bin/env python3
"""Gegner der ganzen Welt: Gegnerplätze (realtime/welt/gegnerplaetze.json) + Modelle der Gegnerarten (client/src/welt3d/held3d.ts GEGNER3D) + Werte
(shared/config.ts MONSTER). Schreibt daten/welt/gegner.json und kopiert die glb-Modelle nach modelle/figuren/ (entpackt).
Aufruf: python3 bauen_gegner.py"""
import json, os, re, shutil, subprocess
HIER = os.path.dirname(os.path.abspath(__file__)); os.chdir(HIER)
import sys as _sys; _sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pfade import WURZEL as W
GT = os.environ.get("GLTF_TRANSFORM", "npx --yes @gltf-transform/cli@4").split()
g = json.load(open(os.path.join(W, "realtime/welt/gegnerplaetze.json")))
held = open(os.path.join(W, "realtime/client/src/welt3d/held3d.ts"), encoding="utf8").read()
cfg = open(os.path.join(W, "realtime/shared/config.ts"), encoding="utf8").read()
modelle = {}; einzel = {}
for m in re.finditer(r'\b([a-z_0-9]+):\s*\{\s*datei:\s*"([^"]+)"([^}]*)\}', held):
    modelle[m.group(1)] = m.group(2); rest = m.group(3)
    a = re.search(r'angriff:\s*"([^"]+)"', rest); v = re.search(r'variante:\s*"([^"]+)"', rest); t = re.search(r'teile:\s*\[([^\]]*)\]', rest)
    einzel[m.group(1)] = {"angriff": a.group(1) if a else "angriff", "variante": v.group(1) if v else "", "teile": re.findall(r'"([^"]+)"', t.group(1)) if t else []}
    ms = re.search(r'\bmass:\s*(\d+(?:\.\d+)?)', rest); mh = re.search(r'\bmodellHoehe:\s*(\d+(?:\.\d+)?)', rest)
    einzel[m.group(1)]["mass"] = float(ms.group(1)) if ms else None
    einzel[m.group(1)]["modellHoehe"] = float(mh.group(1)) if mh else None
# Bosse ohne Eintrag in held3d.ts (Web zeigt sie nur 2D): Godot nimmt die fertigen Modelle aus img/figuren-echt3d (Etappe 2, Skilling-Bosse)
# Modellhöhe im Bild gemessen (Godot, Maßstab 1 neben 1,8-m-Kapsel): Kernbaum ca. 8 m, Steinbohrer ca. 4,7 m; Zielhöhe aus MONSTER.hoehe (3,5 m bzw. 3,3 m)
for _t, (_d, _mh) in {"kernbaum": ("kranker_kernbaum3d", 8.0), "bohrwurm": ("steinbohrer3d", 4.7)}.items():
    if _t not in modelle:
        modelle[_t] = _d; einzel[_t] = {"angriff": "angriff", "variante": "", "teile": [], "mass": None, "modellHoehe": _mh}
# alle Gegnerarten des Servers (MONSTER in config.ts) plus die der Plätze: auch Tiere (Kuh, Schaf …), die der Server überall aufstellen kann
monster = set(re.findall(r'\n  ([a-z_0-9]+): \{ name:', cfg))
monster |= set(re.findall(r"\n\s*MONSTER\.([a-z_0-9]+) = \{ name:", cfg))
typen = sorted({a for p in g["plaetze"] for a in p["gegner"]} | (monster & set(modelle)))
aus = {}; fehlt = []
for t in typen:
    m = re.search(r'\n\s*(?:MONSTER\.)?' + re.escape(t) + r'(?::|\s*=)\s*\{[^\n]*?hoehe:\s*(\d+(?:\.\d+)?)[^\n]*?tempo:\s*(\d+(?:\.\d+)?)', cfg)
    hoehe, tempo = (float(m.group(1)), float(m.group(2))) if m else (96.0, 3.0)
    datei = modelle.get(t)
    quelle = os.path.join(W, "img/figuren-echt3d", (datei or "") + ".mobil.glb")
    if not datei or not os.path.exists(quelle):
        quelle = os.path.join(W, "img/figuren-echt3d", (datei or "") + ".glb")
    if not datei or not os.path.exists(quelle):
        fehlt.append(t); continue
    ziel = f"modelle/figuren/{os.path.basename(datei)}.glb"
    if not os.path.exists(ziel):
        os.makedirs("modelle/figuren", exist_ok=True); shutil.copy(quelle, ziel); tmp = ziel + ".tmp.glb"
        subprocess.run(GT + ["dequantize", ziel, tmp], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); os.replace(tmp, ziel)
    # Größe wie das Web (held3d.ts, Maßstab = (mass || h) / (modellHoehe || json.hoehe || 1,8)); Godot skaliert mit h / basis (main._figur_bauen),
    # darum stehen hier Zielhöhe h (Meter, auch Trefferhöhe) und Modellhöhe basis; Maßstab = h / basis. Vorher fehlten mass und die echte Modellhöhe: Kühe, Wölfe usw. halb so groß, neue Bosse zu groß (Build 106).
    ev0 = einzel.get(t, {})
    jf0 = os.path.join(W, "img/figuren-echt3d", datei + ".json")
    jh = json.load(open(jf0)).get("hoehe") if os.path.exists(jf0) else None
    basis = ev0.get("modellHoehe") or (float(jh) if isinstance(jh, (int, float)) and jh > 0.05 else None) or 1.8
    h_ziel = ev0.get("mass") or 2.0 * hoehe / 96.0
    aus[t] = {"pfad": f"res://{ziel}", "h": round(h_ziel, 3), "basis": round(basis, 3), "tempo": round(max(0.7, min(2.4, tempo / 2.6)), 2), "angriff": einzel.get(t, {}).get("angriff", "angriff")}
    # Modelle mit mehreren Waffen/Teilen (Baukasten): nur die Teile der Variante bzw. die genannten Teile zeigen (held3d.ts gegnerTeileSichtbar)
    ev = einzel.get(t, {})
    sicht = list(ev.get("teile", []))
    if not sicht and ev.get("variante"):
        jf = os.path.join(W, "img/figuren-echt3d", datei + ".json")
        if os.path.exists(jf):
            sicht = list(json.load(open(jf)).get("varianten", {}).get(ev["variante"], []))
    if sicht:
        aus[t]["sicht"] = sicht
ALIAS = {"karawanenraeuber": "bandit_dolch", "strandraeuber": "bandit_dolch", "wegelagerer": "wegelagerer_knueppel", "wolf": "steppenwolf"}   # im Spiel nur 2D-Ersatz: Probe nimmt ein ähnliches 3D-Modell
plaetze = [[round(p["x"] - 6400, 1), round(p["y"] - 6400, 1), [ALIAS.get(a, a) for a in p["gegner"] if a in aus or a in ALIAS], str(p.get("stufe", ""))] for p in g["plaetze"]]
plaetze = [p for p in plaetze if p[2]]
os.makedirs("daten/welt", exist_ok=True)
json.dump({"typen": aus, "plaetze": plaetze}, open("daten/welt/gegner.json", "w"), separators=(",", ":"), ensure_ascii=False)
print(len(aus), "Gegnerarten mit Modell,", len(plaetze), "Plätze; ohne Modell:", fehlt)
