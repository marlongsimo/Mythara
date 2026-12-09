"""Mythara Fabrik – Boss-Modelle v002 ins Spiel tauschen (img/figuren-echt3d/<name>3d.glb + .json + .mobil.glb).

  python3 fabrik/boss_einbauen.py [boss …]      (ohne Angabe: alle)

Nimmt je Boss die Datei mit den ergänzten Bewegungen (…_mit_…glb), sonst die Quelle des Nutzers. Schreibt glb, mobil.glb (gleiche Datei, unter 4.000 Dreiecke)
und die json mit den Bewegungen (Bilderzahl bei 24/s, Schleife für Dauerbewegungen). Danach in realtime: npx @gltf-transform/cli meshopt <datei> <datei>.
"""
import glob, json, os, shutil, struct, sys
W = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
BOSSE = {"grumhold": "grumhold3d", "sturmschwinge": "sturmschwinge3d", "frostwitwe": "frostwitwe3d", "oberster_rabenpriester": "oberster_rabenpriester3d", "wrackkapitaen": "wrackkapitaen3d",
         "federmutter": "rabenpriester_federmutter3d", "grauer_hauptmann": "grauer_hauptmann3d", "sandmutter": "sandmutter3d", "tjark": "tjark3d"}
SCHLEIFE = {"ruhe", "gehen", "laufen", "am_boden", "fliegen", "kreisen", "schweben", "wechsel_stab"}
def lesen(p):
    d = open(p, "rb").read(); n = struct.unpack("<I", d[12:16])[0]; return json.loads(d[20:20 + n])
for b in (sys.argv[1:] or BOSSE):
    q = sorted(glob.glob(os.path.join(W, "fabrik/assets", f"gegner.{b}", "v002", "Gegner_*_mit_*.glb"))) or sorted(glob.glob(os.path.join(W, "fabrik/assets", f"gegner.{b}", "v002", "quelle", "Gegner_*.glb")))
    z = os.path.join(W, "img/figuren-echt3d", BOSSE[b]); j = lesen(q[0])
    akt = {a["name"]: max(j["accessors"][s["input"]]["max"][0] for s in a["samplers"]) for a in j["animations"]}
    alt = json.load(open(z + ".json")) if os.path.exists(z + ".json") else {"teile": {"koerper": {"art": "koerper", "platz": None, "bewegungen": []}}}
    alt["aktionen"] = {k: {"bilder": round(v * 24) + 1, "rate": 24, "schleife": k in SCHLEIFE} for k, v in sorted(akt.items())}
    shutil.copy(q[0], z + ".glb"); shutil.copy(q[0], z + ".mobil.glb"); json.dump(alt, open(z + ".json", "w"), ensure_ascii=False)
    print(b, "←", os.path.basename(q[0]), sorted(akt))
