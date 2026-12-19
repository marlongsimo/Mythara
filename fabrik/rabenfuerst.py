#!/usr/bin/env python3
"""Rabenfürst (neues Modell des Obersten Rabenpriesters, Thronsaal) übernehmen: img/figuren-echt3d/rabenfuerst3d.glb.
Die Bewegungen werden auf die Namen umbenannt, die das Spiel für diesen Boss schon kennt (netz/effekte.json, gegner3d.json):
Idle→ruhe, Walk→gehen, Attack→doppelhieb, SpinAttack→rundumschlag, Hit→treffer, Death→tod, Drink→trinken, Takeoff→abheben, Fly→schweben, Land→landen.
Sonst bleibt alles wie geliefert. Aufruf: python3 fabrik/rabenfuerst.py <Riftmere_Rabenfuerst.zip oder Ordner mit Rabenfuerst.glb>"""
import glob, json, os, sys, tempfile, zipfile
import banditen_v2 as b

BEWEGUNGEN = {"Idle": "ruhe", "Walk": "gehen", "Attack": "doppelhieb", "SpinAttack": "rundumschlag", "Hit": "treffer", "Death": "tod",
              "Drink": "trinken", "Takeoff": "abheben", "Fly": "schweben", "Land": "landen"}

if len(sys.argv) != 2:
    sys.exit(__doc__)
q = sys.argv[1]
ordner = q if os.path.isdir(q) else tempfile.mkdtemp(prefix="rabenfuerst_")
if not os.path.isdir(q):
    zipfile.ZipFile(q).extractall(ordner)
pfad = glob.glob(os.path.join(ordner, "**", "Rabenfuerst.glb"), recursive=True)[0]
j, rest = b.lesen(pfad)
lang = b.laengen(j)
for a in j["animations"]:
    assert a["name"] in BEWEGUNGEN, a["name"]
    a["name"] = BEWEGUNGEN[a["name"]]
b.schreiben(os.path.join(b.ZIEL, "rabenfuerst3d.glb"), j, rest)
gesamt = max(x["max"][1] for m in j["meshes"] for p in m["primitives"] for x in [j["accessors"][p["attributes"]["POSITION"]]])
print(json.dumps({"hoehe_gesamt": round(gesamt, 3), "laenge": {BEWEGUNGEN[k]: v for k, v in lang.items()}}, indent=1))
