#!/usr/bin/env python3
"""Ausrüstung der Helden (Rüstung, Helme, Waffen, Schilde): Gegenstand -> Teile-Dateien je Geschlecht (wie held4.ts teilV4).
Quelle: welt/ausruestung_quelle.json (export/ausruestung_dump.mjs). Schreibt daten/ausruestung.json und kopiert die Mobil-Teile nach
modelle/figuren/held4<g>_teile/ (entpackt)."""
import json, os, shutil, subprocess, sys
HIER = os.path.dirname(os.path.abspath(__file__)); import sys as _sys; _sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pfade import WURZEL
os.chdir(HIER)
STUFEN4 = ["gewoehnlich", "selten", "episch", "legendaer", "mythisch"]
GT = os.environ.get("GLTF_TRANSFORM", "npx --yes @gltf-transform/cli@4").split()
nur_zaehlen = "--zaehlen" in sys.argv

def teil_v4(eid, V, selt):
    s = eid.split("."); letzte = s[-1]
    stufe = letzte if len(s) > 2 and letzte in STUFEN4 else ""
    basis = ".".join(s[:-1]) if stufe else eid
    b4 = V["ersetzt"].get(basis, basis); T = V["teile"].get(b4)
    if not T: return b4 + "." + stufe if stufe else b4
    st = T.get("stufen", []); muss = bool(T.get("datei") and "<stufe>" in T["datei"])
    if stufe and stufe in st: return b4 + "." + stufe
    if not muss: return b4
    ers = selt if selt and selt in st else "selten" if "selten" in st else (st[0] if st else "")
    return b4 + "." + ers if ers else b4

quelle = json.load(open("welt/ausruestung_quelle.json"))
aus = {}; dateien = {"mann": set(), "frau": set()}
for g in ("mann", "frau"):
    V = json.load(open(os.path.join(WURZEL, "img", "figuren-echt3d", f"held4{g}.json")))
    for iid, e in quelle.items():
        teile = []; ebenen = []; verd = set(); haar = True; bart = True
        for eb in e["ebenen"]:
            t = teil_v4(eb, V, e["seltenheit"]); b4 = V["ersetzt"].get(".".join(eb.split(".")[:-1]) if eb.split(".")[-1] in STUFEN4 and len(eb.split(".")) > 2 else eb, eb)
            T = V["teile"].get(V["ersetzt"].get(eb, eb)) or V["teile"].get(b4) or {}
            if not any(os.path.exists(os.path.join(WURZEL, "img", "figuren-echt3d", f"held4{g}.teile", t + sfx)) for sfx in (".mobil.glb", ".glb")):
                continue
            teile.append(t); ebenen.append(eb); verd.update(T.get("verdeckt", []))
            if T.get("haar") is False: haar = False
            if T.get("bart") is False: bart = False
            dateien[g].add(t)
        if teile:
            aus.setdefault(iid, {})[g] = {"teile": teile, "ebenen": ebenen, "verdeckt": sorted(verd), "haar": haar, "bart": bart, "platz": e["platz"]}
for _g in dateien:   # Werkzeug-Teile in der Hand beim Sammeln/Werken (figuren.gd _werkzeug_an, wie held3d.ts werkzeugTeil), auch ohne Gegenstand in der Quelle
    for _t in ("waffe.angelrute", "waffe.hammer", "waffe.messer"):
        if any(os.path.exists(os.path.join(WURZEL, "img", "figuren-echt3d", f"held4{_g}.teile", _t + _s)) for _s in (".mobil.glb", ".glb")): dateien[_g].add(_t)
print("Gegenstände:", len(aus), "Teile-Dateien:", {g: len(v) for g, v in dateien.items()})
if nur_zaehlen:
    tot = 0
    for g, ts in dateien.items():
        for t in ts:
            for sfx in (".mobil.glb", ".glb"):
                f = os.path.join(WURZEL, "img", "figuren-echt3d", f"held4{g}.teile", t + sfx)
                if os.path.exists(f): tot += os.path.getsize(f); break
    print("Größe (gepackt) MB:", round(tot / 1e6, 1)); sys.exit()
os.makedirs("daten", exist_ok=True); json.dump(aus, open("daten/ausruestung.json", "w"), separators=(",", ":"))
for g, ts in dateien.items():
    ordner = f"modelle/figuren/held4{g}_teile"; os.makedirs(ordner, exist_ok=True)
    for t in sorted(ts):
        ziel = os.path.join(ordner, t + ".glb")
        if os.path.exists(ziel): continue
        for sfx in (".mobil.glb", ".glb"):
            q = os.path.join(WURZEL, "img", "figuren-echt3d", f"held4{g}.teile", t + sfx)
            if os.path.exists(q):
                shutil.copy(q, ziel); subprocess.run(GT + ["dequantize", ziel, ziel + ".tmp.glb"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); os.replace(ziel + ".tmp.glb", ziel); break
print("Ausrüstung gebaut")
