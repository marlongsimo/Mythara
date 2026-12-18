#!/usr/bin/env python3
"""Banditen V2 übernehmen: fünf Modelle aus dem Lieferpaket (Riftmere_Banditen_V2.zip, Ordner Godot/*.glb) nach img/figuren-echt3d/.

Je Modell passiert genau eins: die Bewegungen werden auf die Namen des Spiels umbenannt (Idle→ruhe, Walk→gehen, Attack→angriff,
Hit→treffer, Death→tod). Dadurch braucht die App keinen neuen Code, die Modelle gehen per Nachladen (Paket „banditen_v2“, ci/pakete.json).
Alles andere (Geometrie, Knochen, Materialien) bleibt Byte für Byte wie geliefert.
Zusätzlich gibt das Skript Höhe und Bewegungslängen aus; die Werte stehen in godot/figuren/gegner3d.json (modellHoehe, kampf).

Aufruf: python3 fabrik/banditen_v2.py <Riftmere_Banditen_V2.zip oder entpackter Ordner mit Godot/*.glb>"""
import json, os, struct, sys, zipfile, tempfile, glob

WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ZIEL = os.path.join(WURZEL, "img", "figuren-echt3d")
# Dateiname im Paket → Name im Spiel
MODELLE = {"Bandit_Dolch": "bandit_v2_dolch", "Bandit_Schwert": "bandit_v2_schwert", "Bandit_Knueppel": "bandit_v2_knueppel",
           "Bandit_Bogen": "bandit_v2_bogen", "Bandit_Armbrust": "bandit_v2_armbrust"}
BEWEGUNGEN = {"Idle": "ruhe", "Walk": "gehen", "Attack": "angriff", "Hit": "treffer", "Death": "tod"}
KOERPER_OHNE = ("Weapon", "Arrow", "Draw", "String", "Zauber", "Stone")   # Waffenteile zählen nicht zur Körperhöhe


def lesen(pfad):
    b = open(pfad, "rb").read()
    assert b[:4] == b"glTF", pfad
    n = struct.unpack("<I", b[12:16])[0]
    assert b[16:20] == b"JSON"
    return json.loads(b[20:20 + n]), b[20 + n:]   # JSON, Rest (BIN-Block samt Kopf)


def schreiben(pfad, j, rest):
    t = json.dumps(j, separators=(",", ":"), ensure_ascii=False).encode("utf8")
    t += b" " * (-len(t) % 4)
    gesamt = 12 + 8 + len(t) + len(rest)
    open(pfad, "wb").write(b"glTF" + struct.pack("<II", 2, gesamt) + struct.pack("<I", len(t)) + b"JSON" + t + rest)


def hoehe(j):
    """Höhe des Körpers (höchster Punkt ohne Waffenteile) in Metern – Ruhehaltung, Wurzelknoten ohne Skalierung vorausgesetzt."""
    oben = 0.0
    namen = {}
    for n in j["nodes"]:
        if "mesh" in n:
            namen[n["mesh"]] = n.get("name", "")
    for i, m in enumerate(j["meshes"]):
        if m.get("name", "") in KOERPER_OHNE or namen.get(i, "") in KOERPER_OHNE:
            continue
        for p in m["primitives"]:
            oben = max(oben, j["accessors"][p["attributes"]["POSITION"]]["max"][1])
    return round(oben, 3)


def laengen(j):
    return {a["name"]: round(max(j["accessors"][s["input"]]["max"][0] for s in a["samplers"]), 3) for a in j.get("animations", [])}


def main(quelle, modelle=MODELLE):
    if os.path.isdir(quelle):
        ordner = quelle
    else:
        ordner = tempfile.mkdtemp(prefix="banditen_v2_")
        zipfile.ZipFile(quelle).extractall(ordner)
    ausgabe = {}
    for alt, neu in modelle.items():
        treffer = glob.glob(os.path.join(ordner, "**", alt + ".glb"), recursive=True)
        assert treffer, "fehlt im Paket: %s.glb" % alt
        j, rest = lesen(treffer[0])
        lang = laengen(j)
        for a in j["animations"]:
            assert a["name"] in BEWEGUNGEN, "unbekannte Bewegung %s in %s" % (a["name"], alt)
            a["name"] = BEWEGUNGEN[a["name"]]
        assert set(a["name"] for a in j["animations"]) == set(BEWEGUNGEN.values()), alt
        schreiben(os.path.join(ZIEL, neu + ".glb"), j, rest)
        ausgabe[neu] = {"hoehe": hoehe(j), "laenge": {BEWEGUNGEN[k]: v for k, v in lang.items()}}
    print(json.dumps(ausgabe, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
