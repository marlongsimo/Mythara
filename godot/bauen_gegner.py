#!/usr/bin/env python3
"""Gegner der ganzen Welt: Gegnerplätze (realtime/welt/gegnerplaetze.json) + Modelle der Gegnerarten (figuren/gegner3d.json) + Werte
(shared/config.ts MONSTER). Schreibt daten/welt/gegner.json und kopiert die glb-Modelle nach modelle/figuren/ (entpackt).
Aufruf: python3 bauen_gegner.py"""
import json, os, re, shutil, subprocess
from pathlib import Path
HIER = os.path.dirname(os.path.abspath(__file__)); os.chdir(HIER)
import sys as _sys; _sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pfade import WURZEL as W
GT = os.environ.get("GLTF_TRANSFORM", "npx --yes @gltf-transform/cli@4").split()
g = json.load(open(os.path.join(W, "realtime/welt/gegnerplaetze.json")))
cfg = open(os.path.join(W, "realtime/shared/config.ts"), encoding="utf8").read()
# Modelle der Gegnerarten: eigene Quelle figuren/gegner3d.json (Aufräumen 18.12.; vorher Regex über den eingefrorenen Web-Client held3d.ts GEGNER3D)
modelle = {}; einzel = {}
for _art, _e in json.load(open(os.path.join(HIER, "figuren", "gegner3d.json"), encoding="utf8"))["arten"].items():
    modelle[_art] = _e["datei"]
    einzel[_art] = {"angriff": _e.get("angriff", "angriff"), "variante": _e.get("variante", ""), "teile": list(_e.get("teile", [])),
                    "mass": _e.get("mass"), "modellHoehe": _e.get("modellHoehe"), "tempo": _e.get("tempo"), "ruhe": _e.get("ruhe"), "lauf": _e.get("lauf"), "kampf": _e.get("kampf")}
# alle Gegnerarten des Servers (MONSTER in config.ts) plus die der Plätze: auch Tiere (Kuh, Schaf …), die der Server überall aufstellen kann
monster = set(re.findall(r'\n  ([a-z_0-9]+): \{ name:', cfg))
monster |= set(re.findall(r"\n\s*MONSTER\.([a-z_0-9]+) = \{ name:", cfg))
# Rein visuelle Varianten übernehmen die Serverwerte derselben Gegnerart.
stilarten = {"federmutter_bogen": "federmutter", "federmutter_speer": "federmutter"}
wechsel = json.load(open(os.path.join(W, "realtime/shared/wechselgegner.json"), encoding="utf8"))
varianten = {e["id"]: alt for alt, e in wechsel.items()}
typen = sorted(set(varianten) | set(stilarten) | {a for p in g["plaetze"] for a in p["gegner"]} | (monster & set(modelle)))
# Die animierten Modelle aus Build 126 sind bereits Godot-fertig. Auch die Szenen
# für Projektile, Schilde und Morvath brauchen ihre GLBs im vollständigen Export.
figuren = Path("modelle/figuren")
figuren.mkdir(parents=True, exist_ok=True)
fertig = {name + ".glb" for name in modelle.values() if "126_" in name}
for szene in Path("effekte").glob("*126_*.tscn"):
    fertig.update(re.findall(r'path="res://modelle/figuren/([a-z0-9_]+[.]glb)"', szene.read_text(encoding="utf8")))
for dateiname in sorted(fertig):
    shutil.copyfile(Path(W) / "img/figuren-echt3d" / dateiname, figuren / dateiname)

aus = {}; fehlt = []
for t in typen:
    m = re.search(r'\n\s*(?:MONSTER\.)?' + re.escape(stilarten.get(t, varianten.get(t, t))) + r'(?::|\s*=)\s*\{[^\n]*?hoehe:\s*(\d+(?:\.\d+)?)[^\n]*?tempo:\s*(\d+(?:\.\d+)?)', cfg)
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
    aus[t] = {"pfad": f"res://{ziel}", "h": round(h_ziel, 3), "basis": round(basis, 3), "tempo": ev0.get("tempo") or round(max(0.7, min(2.4, tempo / 2.6)), 2), "angriff": einzel.get(t, {}).get("angriff", "angriff")}
    # Modelle mit mehreren Waffen/Teilen (Baukasten): nur die Teile der Variante bzw. die genannten Teile zeigen (held3d.ts gegnerTeileSichtbar)
    ev = einzel.get(t, {})
    sicht = list(ev.get("teile", []))
    if not sicht and ev.get("variante"):
        jf = os.path.join(W, "img/figuren-echt3d", datei + ".json")
        if os.path.exists(jf):
            sicht = list(json.load(open(jf)).get("varianten", {}).get(ev["variante"], []))
    if sicht:
        aus[t]["sicht"] = sicht
    for k in ("ruhe", "lauf"):   # eigene Ruhe-/Laufbewegung je Art (z. B. Späher mit Bogen), sonst ruhe/gehen
        if ev.get(k):
            aus[t][k] = ev[k]
    if ev.get("kampf"):   # Banditen V2 u. a.: Länge des Angriffs und Zeitpunkt von Treffer/Schussauslösung (Sekunden ab Clipbeginn), die App liest sie je Art
        aus[t]["angriff_dauer"] = ev["kampf"]["dauer"]; aus[t]["kontakt"] = ev["kampf"]["kontakt"]
for art in ("federmutter", *stilarten):
    if art in aus:
        aus[art + "_wechsel"] = aus[art].copy()
ALIAS = {"karawanenraeuber": "bandit_dolch", "strandraeuber": "bandit_dolch", "wegelagerer": "wegelagerer_knueppel", "wolf": "steppenwolf"}   # im Spiel nur 2D-Ersatz: Probe nimmt ein ähnliches 3D-Modell
plaetze = [[round(p["x"] - 6400, 1), round(p["y"] - 6400, 1), [ALIAS.get(a, a) for a in p["gegner"] if a in aus or a in ALIAS], str(p.get("stufe", ""))] for p in g["plaetze"]]
plaetze = [p for p in plaetze if p[2]]
os.makedirs("daten/welt", exist_ok=True)
json.dump({"typen": aus, "plaetze": plaetze}, open("daten/welt/gegner.json", "w"), separators=(",", ":"), ensure_ascii=False)
print(len(aus), "Gegnerarten mit Modell,", len(plaetze), "Plätze; ohne Modell:", fehlt)
