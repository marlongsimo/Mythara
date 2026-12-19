#!/usr/bin/env python3
"""Ausrüstung der Helden (Rüstung, Helme, Waffen, Schilde): Gegenstand -> Teile-Dateien je Geschlecht (wie held4.ts teilV4).
Quelle: welt/ausruestung_quelle.json (export/ausruestung_dump.mjs). Schreibt daten/ausruestung.json und kopiert die Mobil-Teile nach
modelle/figuren/held5<g>_teile/ (entpackt). Mit --nur-daten nur die JSON-Zuordnung aktualisieren.
Held v5: Rüstung/Helme aus img/figuren-echt3d/held5/held5<g>.teile (held5<g>.json), Waffen/Schilde/Werkzeug weiter aus held4<g>.teile (held5<g>.json: waffen_aus).
Gegenstände ohne v5-Teil (Handschuhe, Füße, Umhänge, Amulette) entfallen – die Grundkleidung (Körpernetze) bleibt sichtbar. v4-Rüstung passt NICHT aufs v5-Skelett."""
import json, os, shutil, subprocess, sys
HIER = os.path.dirname(os.path.abspath(__file__)); import sys as _sys; _sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pfade import WURZEL
os.chdir(HIER)
STUFEN4 = ["gewoehnlich", "selten", "episch", "legendaer", "mythisch"]
FIG5 = os.path.join(WURZEL, "img", "figuren-echt3d", "held5")
FIG4 = os.path.join(WURZEL, "img", "figuren-echt3d")
GT = os.environ.get("GLTF_TRANSFORM", "npx --yes @gltf-transform/cli@4").split()
nur_zaehlen = "--zaehlen" in sys.argv
HALB = os.environ.get("HELD_HALB", "") not in ("", "0")   # Handy-Fassung des v5-Helden (…halb.glb); fehlt eine, gilt die volle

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

def ordner(version, g): return os.path.join(FIG5, f"held5{g}.teile") if version == 5 else os.path.join(FIG4, f"held4{g}.teile")
def teil_datei(version, g, t):
    for sfx in ((".halb.glb",) if (HALB and version == 5) else ()) + (".mobil.glb", ".glb"):
        f = os.path.join(ordner(version, g), t + sfx)
        if os.path.exists(f): return f
    return None
def ist_waffe(eb): return eb.startswith("waffe.") or eb.startswith("schild.")

quelle = json.load(open("welt/ausruestung_quelle.json"))
aus = {}; dateien = {"mann": {}, "frau": {}}   # Teil -> Quelldatei
SCHMUCK = os.path.join(WURZEL, "img", "objekte3d", "schmuck", "getragen"); schmuck_dateien = set()
for g in ("mann", "frau"):
    V5 = json.load(open(os.path.join(FIG5, f"held5{g}.json")))
    V4 = json.load(open(os.path.join(FIG4, f"held4{g}.json")))
    for iid, e in quelle.items():
        teile = []; ebenen = []; verd = set(); haar = True; bart = True
        amu = next((eb.split(".", 1)[1] for eb in e["ebenen"] if eb.startswith("amulett.")), "")
        if amu and os.path.exists(os.path.join(SCHMUCK, amu + ".glb")):   # #234: getragenes Amulett (img/objekte3d/schmuck/getragen/<modell>.glb), Lage rechnet figuren/amulett.gd
            aus.setdefault(iid, {})[g] = {"teile": [], "ebenen": ["amulett." + amu], "verdeckt": [], "haar": True, "bart": True, "platz": e["platz"], "amulett": amu}
            schmuck_dateien.add(amu)
            continue
        for eb in e["ebenen"]:
            v = 4 if ist_waffe(eb) else 5          # nur Waffen/Schilde aus v4; Rüstung nur v5
            V = V4 if v == 4 else V5
            t = teil_v4(eb, V, e["seltenheit"])
            sp = eb.split("."); basis = ".".join(sp[:-1]) if len(sp) > 2 and sp[-1] in STUFEN4 else eb
            T = V["teile"].get(V["ersetzt"].get(basis, basis)) or V["teile"].get(".".join(t.split(".")[:-1]) if t.split(".")[-1] in STUFEN4 else t) or V["teile"].get(t) or {}
            q = teil_datei(v, g, t)
            if q is None:
                continue
            teile.append(t); ebenen.append(eb); verd.update(T.get("verdeckt", []))
            if T.get("haar") is False: haar = False
            if T.get("bart") is False: bart = False
            dateien[g][t] = q
        if teile:
            aus.setdefault(iid, {})[g] = {"teile": teile, "ebenen": ebenen, "verdeckt": sorted(verd), "haar": haar, "bart": bart, "platz": e["platz"]}
for _g in dateien:   # Werkzeug-Teile in der Hand beim Sammeln/Werken (figuren.gd _werkzeug_an), aus v4
    for _t in ("waffe.angelrute", "waffe.hammer", "waffe.messer"):
        q = teil_datei(4, _g, _t)
        if q: dateien[_g][_t] = q
print("Gegenstände:", len(aus), "Teile-Dateien:", {g: len(v) for g, v in dateien.items()})
if nur_zaehlen:
    print("Größe (gepackt) MB:", round(sum(os.path.getsize(q) for g in dateien for q in dateien[g].values()) / 1e6, 1)); sys.exit()
os.makedirs("daten", exist_ok=True); json.dump(aus, open("daten/ausruestung.json", "w"), separators=(",", ":"))
if "--nur-daten" in sys.argv: sys.exit(0)
for g, ts in dateien.items():
    ordner_z = f"modelle/figuren/held5{g}_teile"
    shutil.rmtree(ordner_z, ignore_errors=True)   # Fassung (voll/halb) kann wechseln: nie Reste der anderen behalten
    os.makedirs(ordner_z, exist_ok=True)
    for t, q in sorted(ts.items()):
        ziel = os.path.join(ordner_z, t + ".glb")
        if os.path.exists(ziel): continue
        shutil.copy(q, ziel); subprocess.run(GT + ["dequantize", ziel, ziel + ".tmp.glb"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); os.replace(ziel + ".tmp.glb", ziel)
os.makedirs("modelle/schmuck", exist_ok=True)
for m in sorted(schmuck_dateien):
    ziel = os.path.join("modelle/schmuck", m + ".glb")
    shutil.copy(os.path.join(SCHMUCK, m + ".glb"), ziel); subprocess.run(GT + ["dequantize", ziel, ziel + ".tmp.glb"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); os.replace(ziel + ".tmp.glb", ziel)
print("Ausrüstung gebaut (Amulette: %d)" % len(schmuck_dateien))
