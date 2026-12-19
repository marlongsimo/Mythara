#!/usr/bin/env python3
"""Skilling-Objekte (Bäume, Erzadern, Kräuter, Pflanzen, Seelenlichter, Fangstellen, Wurmacker) für die Probe.
Quelle: welt/skilling_quelle.json (aus den Listen des Web-Spiels, export/skilling_dump.mjs). Schreibt daten/welt/skilling.json
und kopiert die Modelle nach modelle/skilling/ (entpackt später bauen_daten.py)."""
import json, os, shutil, subprocess
HIER = os.path.dirname(os.path.abspath(__file__)); import sys as _sys; _sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pfade import WURZEL
os.chdir(HIER)
nur_daten = "--nur-daten" in _sys.argv
quelle = json.load(open("welt/skilling_quelle.json"))
os.makedirs("modelle/skilling", exist_ok=True); os.makedirs("daten/welt", exist_ok=True)
modelle, index, objekte = [], {}, []
def modell_nr(m):
    """Index eines Modells in der Liste (kopiert die Datei beim ersten Gebrauch); -1 = Datei fehlt"""
    if not m:
        return -1
    if m not in index:
        q = os.path.join(WURZEL, m)
        if not os.path.exists(q):
            return -1
        if not nur_daten:
            shutil.copy(q, "modelle/skilling/" + os.path.basename(m))
        index[m] = len(modelle); modelle.append(os.path.basename(m))
    return index[m]

for o in quelle:
    mi = modell_nr(o.get("modell"))
    if o.get("modell") and mi < 0:
        raise FileNotFoundError(o["modell"])
    # [Art, Modell, x, z, Maß, Schwebehöhe, Farbe, Kennung, Modell leer/gefällt, Name] – Koordinaten lokal (Welt − 6400)
    objekte.append([o["k"], mi, round(o["x"] - 6400, 2), round(o["y"] - 6400, 2), o.get("mass", 1.0), o.get("schweben", 0.0), o.get("farbe", 0), o["id"], modell_nr(o.get("leer")), o.get("name", "")])
json.dump({"modelle": modelle, "objekte": objekte}, open("daten/welt/skilling.json", "w"), separators=(",", ":"))
if nur_daten:
    _sys.exit(0)
# Die Spiel-Modelle sind mit meshopt + Quantisierung gepackt (three.js liest das); Godot nicht -> entpacken
GT = os.environ.get("GLTF_TRANSFORM", "npx --yes @gltf-transform/cli@4").split()
for n in modelle:
    f = "modelle/skilling/" + n; tmp = f + ".tmp.glb"
    subprocess.run(GT + ["dequantize", f, tmp], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    os.replace(tmp, f)
# Tierplätze (Ziegen, Schafe, Murmeltiere): Liste und Modelle (die Tiere laufen deterministisch nach der Uhr wie im Web, skripte/tiere.gd)
shutil.copy(os.path.join(WURZEL, "realtime", "shared", "tierplaetze.json"), "daten/welt/tiere.json")
os.makedirs("modelle/figuren", exist_ok=True)
for n in ("ziege3d", "schaf3d", "murmeltier3d"):
    z = "modelle/figuren/" + n + ".glb"; q = os.path.join(WURZEL, "img", "figuren-echt3d", n + ".mobil.glb")
    if os.path.exists(q):
        shutil.copy(q, z); subprocess.run(GT + ["dequantize", z, z + ".tmp.glb"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); os.replace(z + ".tmp.glb", z)
# Werkstätten (Werkbank, Schneidertisch, Kessel, Herd, Backofen, Räucherhütte, Lagerfeuer, Bindestein; Stationsmodelle 15.12.) für den Darsteller-Betrieb: dieselben Modelle wie im Web (handwerk3d.ts)
os.makedirs("modelle/handwerk", exist_ok=True)
for _qn, _zn in (("skilling/handwerk/werkbank.glb", "werkbank"), ("schneidertisch.glb", "schneidertisch"), ("handwerk/kessel.glb", "kessel"), ("handwerk/herd.glb", "herd"), ("handwerk/backofen.glb", "backofen"), ("kueste/raeucherhuette.glb", "raeucherhuette"), ("handwerk/lagerfeuer.glb", "lagerfeuer"), ("wahrzeichen/bindestein.glb", "bindestein")):
    _q = os.path.join(WURZEL, "img", "objekte3d", _qn); _z = "modelle/handwerk/" + _zn + ".glb"
    if os.path.exists(_q) and not os.path.exists(_z):
        shutil.copy(_q, _z); subprocess.run(GT + ["dequantize", _z, _z + ".tmp.glb"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); os.replace(_z + ".tmp.glb", _z)
# Werkzeuge in der Hand (Beil, Spitzhacke, Angelrute, Hammer, Messer …): img/objekte3d/skilling/utensilien/*.glb -> modelle/utensilien/ (Darsteller hängt sie an die rechte Hand)
os.makedirs("modelle/utensilien", exist_ok=True)
_uq = os.path.join(WURZEL, "img", "objekte3d", "skilling", "utensilien")
for _f in sorted(os.listdir(_uq)):
    if _f.endswith(".glb"):
        _z = "modelle/utensilien/" + _f
        if not os.path.exists(_z):
            shutil.copy(os.path.join(_uq, _f), _z); subprocess.run(GT + ["dequantize", _z, _z + ".tmp.glb"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); os.replace(_z + ".tmp.glb", _z)
shutil.copy("welt/gegnerstufen.json", "daten/welt/gegnerstufen.json")   # Stufe je Gegnerart (shared/config.ts stufeVon, export/gegnerstufen_dump.mjs)
# Häfen und Fähren (shared/schiffe.ts, shared/faehre.ts; export/schiffe_dump.mjs): Koordinaten lokal (Welt - 6400), Schiffsmodell und Kapitän kopieren
_sc = json.load(open("welt/schiffe_quelle.json"))
def _l(v): return round(v - 6400, 2)
json.dump({"haefen": [{"id": h["id"], "name": h["name"], "kapitaen": {"name": h["kapitaen"]["name"], "x": _l(h["kapitaen"]["x"]), "z": _l(h["kapitaen"]["y"]), "blick": h["kapitaen"]["blick"]},
                       "schiff": {"x": _l(h["schiff"]["x"]), "z": _l(h["schiff"]["y"]), "dreh": h["schiff"]["dreh"]}} for h in _sc["haefen"]],
           "faehren": [{"id": f["id"], "a": {"name": f["a"]["name"], "x": _l(f["a"]["x"]), "z": _l(f["a"]["y"])}, "b": {"name": f["b"]["name"], "x": _l(f["b"]["x"]), "z": _l(f["b"]["y"])}} for f in _sc["faehren"]]},
          open("daten/welt/schiffe.json", "w"), ensure_ascii=False)
_q = os.path.join(WURZEL, "img", "objekte3d", "kueste", "segelschiff.glb"); _z = "modelle/skilling/segelschiff.glb"
if os.path.exists(_q) and not os.path.exists(_z):
    shutil.copy(_q, _z); subprocess.run(GT + ["dequantize", _z, _z + ".tmp.glb"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); os.replace(_z + ".tmp.glb", _z)
# Banken: Bankmitarbeiter und Schalter (shared/bank.ts, export/bank_dump.mjs)
_b = json.load(open("welt/bank_quelle.json"))
json.dump({"bankiers": [{"id": x["id"], "name": x["name"], "modell": x["modell"].replace(".", "_"), "x": round(x["x"] - 6400, 2), "z": round(x["y"] - 6400, 2), "blick": x.get("blick", [0, 1]), "schalter": x.get("schalter", "")} for x in _b["bankiers"]],
           "schalter": [{"id": x["id"], "x": round(x["x"] - 6400, 2), "z": round(x["y"] - 6400, 2), "name": x.get("bank", "Bank")} for x in _b["schalter"]],
           "kisten": [{"id": x["id"], "x": round(x["x"] - 6400, 2), "z": round(x["y"] - 6400, 2)} for x in _b.get("kisten", [])]}, open("daten/welt/bank.json", "w"), ensure_ascii=False)
_sj = os.path.join(WURZEL, "img", "objekte3d", "stationen_modelle.json")   # Kollisionskästen/Stehplätze je Station (PR #473)
if os.path.exists(_sj):
    shutil.copy(_sj, "daten/welt/stationen_modelle.json")
for _bq, _bz in (("bank/bankschalter.glb", "bankschalter"), ("steinhag/bankkiste.glb", "bankkiste")):   # Stationsmodelle 15.12.: Bankschalter und Bankkiste (orte.gd zeichnet sie an jedem Schalter/jeder Kiste)
    _q = os.path.join(WURZEL, "img", "objekte3d", _bq); _z = "modelle/bank/" + _bz + ".glb"
    if os.path.exists(_q):
        os.makedirs("modelle/bank", exist_ok=True); shutil.copy(_q, _z)
        subprocess.run(GT + ["dequantize", _z, _z + ".tmp.glb"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); os.replace(_z + ".tmp.glb", _z)
for n in ("npc.bankmitarbeiter", "npc.bankmitarbeiterin", "npc.kapitaen"):
    z = "modelle/figuren/" + n.replace(".", "_") + ".glb"; q = os.path.join(WURZEL, "img", "figuren-echt3d", n + ".mobil.glb")
    if os.path.exists(q) and not os.path.exists(z):
        shutil.copy(q, z); subprocess.run(GT + ["dequantize", z, z + ".tmp.glb"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); os.replace(z + ".tmp.glb", z)
print("Skilling:", len(objekte), "Objekte,", len(modelle), "Modelle")
