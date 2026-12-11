#!/usr/bin/env python3
"""Skilling-Objekte (Bäume, Erzadern, Kräuter, Pflanzen, Seelenlichter, Fangstellen, Wurmacker) für die Probe.
Quelle: welt/skilling_quelle.json (aus den Listen des Web-Spiels, export/skilling_dump.mjs). Schreibt daten/welt/skilling.json
und kopiert die Modelle nach modelle/skilling/ (entpackt später bauen_daten.py)."""
import json, os, shutil, subprocess
HIER = os.path.dirname(os.path.abspath(__file__)); WURZEL = os.path.abspath(os.path.join(HIER, "..", ".."))
os.chdir(HIER)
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
        shutil.copy(q, "modelle/skilling/" + os.path.basename(m))
        index[m] = len(modelle); modelle.append(os.path.basename(m))
    return index[m]

for o in quelle:
    mi = modell_nr(o.get("modell"))
    if o.get("modell") and mi < 0:
        continue
    # [Art, Modell, x, z, Maß, Schwebehöhe, Farbe, Kennung, Modell leer/gefällt, Name] – Koordinaten lokal (Welt − 6400)
    objekte.append([o["k"], mi, round(o["x"] - 6400, 2), round(o["y"] - 6400, 2), o.get("mass", 1.0), o.get("schweben", 0.0), o.get("farbe", 0), o["id"], modell_nr(o.get("leer")), o.get("name", "")])
json.dump({"modelle": modelle, "objekte": objekte}, open("daten/welt/skilling.json", "w"), separators=(",", ":"))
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
shutil.copy("welt/quests_quelle.json", "daten/welt/quests.json")   # Questmarker/Questobjekte (export/quests_dump.mjs)
shutil.copy("welt/gegnerstufen.json", "daten/welt/gegnerstufen.json")   # Stufe je Gegnerart (shared/config.ts stufeVon, export/gegnerstufen_dump.mjs)
# Banken: Bankmitarbeiter und Schalter (shared/bank.ts, export/bank_dump.mjs)
_b = json.load(open("welt/bank_quelle.json"))
json.dump({"bankiers": [{"id": x["id"], "name": x["name"], "modell": x["modell"].replace(".", "_"), "x": round(x["x"] - 6400, 2), "z": round(x["y"] - 6400, 2), "blick": x.get("blick", [0, 1]), "schalter": x.get("schalter", "")} for x in _b["bankiers"]],
           "schalter": [{"id": x["id"], "x": round(x["x"] - 6400, 2), "z": round(x["y"] - 6400, 2), "name": x.get("bank", "Bank")} for x in _b["schalter"]]}, open("daten/welt/bank.json", "w"), ensure_ascii=False)
for n in ("npc.bankmitarbeiter", "npc.bankmitarbeiterin"):
    z = "modelle/figuren/" + n.replace(".", "_") + ".glb"; q = os.path.join(WURZEL, "img", "figuren-echt3d", n + ".mobil.glb")
    if os.path.exists(q) and not os.path.exists(z):
        shutil.copy(q, z); subprocess.run(GT + ["dequantize", z, z + ".tmp.glb"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); os.replace(z + ".tmp.glb", z)
print("Skilling:", len(objekte), "Objekte,", len(modelle), "Modelle")
