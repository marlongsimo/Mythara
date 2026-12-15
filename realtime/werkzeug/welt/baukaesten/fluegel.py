"""Welt – Tore und Pforten öffnen sich (Wunsch des Nutzers 15.12., vor Build 2.0): Flügel der Baukasten-Tore in die Bibliothek.

  python3 -I werkzeug/welt/baukaesten/fluegel.py      (im Ordner realtime)

Die Tor-Modelle aus dem Mauer- und Zaunbaukasten des Nutzers (img/objekte3d/mauern, eigenes Werk) haben schon getrennte Flügel-Knoten
(„<Modell>.fluegel_l“, „…fluegel_r“, bei Pforten und kleinen Zauntoren „…fluegel“). Dieses Skript liest je Modell die Angel aus
(äußere Kante des Flügels auf Bodenhöhe, Modellkoordinaten in Metern: x entlang des Tors, y hoch, z quer) und schreibt in
welt/bibliothek/objekte.json je Torart:

  "fluegel": [{"knoten": "<Knotenname>", "angel": [x, 0, z], "auf": Grad}, …], "oeffnen": {"weit": 3.5}

auf: Drehung um die senkrechte Achse (y, Godot-Sinn: positiv dreht +x nach −z), mit der der Flügel nach −z aufschwingt
(linker Flügel +100, rechter −100; ein einzelner Flügel hängt links). Das Spiel (Godot) hängt den Knoten unter einen Drehpunkt an
„angel“ und dreht ihn beim Nähern auf und hinter dem Spieler wieder zu. Wiederholbar: vorhandene Einträge werden ersetzt.
"""
import glob, json, os, struct

HIER = os.path.dirname(os.path.abspath(__file__))
RT = os.path.normpath(os.path.join(HIER, "..", "..", ".."))
WURZEL = os.path.normpath(os.path.join(RT, ".."))
BIB = os.path.join(RT, "welt", "bibliothek", "objekte.json")
AUF = 100
WEIT = 3.5
TEILER = {5120: 127.0, 5121: 255.0, 5122: 32767.0, 5123: 65535.0}


def gltf(pfad):
    b = open(pfad, "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    return json.loads(b[20:20 + n])


def grenzen(j, mesh):
    """x-Grenzen und z-Mitte eines Netzes (Knotenraum, ohne Knotentransform); quantisierte Werte entnormalisiert"""
    lo, hi = [1e9] * 3, [-1e9] * 3
    for p in j["meshes"][mesh]["primitives"]:
        a = j["accessors"][p["attributes"]["POSITION"]]
        t = TEILER.get(a["componentType"], 1.0) if a.get("normalized") else 1.0
        for i in range(3):
            lo[i] = min(lo[i], a["min"][i] / t)
            hi[i] = max(hi[i], a["max"][i] / t)
    return lo, hi


def fluegel(pfad):
    j = gltf(pfad)
    aus = []
    for k in j.get("nodes", []):
        name = k.get("name") or ""
        teil = name.rsplit(".", 1)[-1]
        if not teil.startswith("fluegel") or k.get("mesh") is None or k.get("rotation"):
            continue
        t = k.get("translation", [0, 0, 0])
        s = k.get("scale", [1, 1, 1])
        lo, hi = grenzen(j, k["mesh"])
        rechts = teil == "fluegel_r"
        x = t[0] + (hi[0] if rechts else lo[0]) * s[0]
        z = t[2] + (lo[2] + hi[2]) / 2 * s[2]
        aus.append({"knoten": name, "angel": [round(x, 3), 0, round(z, 3)], "auf": -AUF if rechts else AUF})
    return aus


if __name__ == "__main__":
    roh = open(BIB, encoding="utf-8").read()
    d = json.loads(roh)
    n = 0
    for o in d["objekte"]:
        url = ((o.get("modell3d") or {}).get("url") or "")
        if not url.startswith("img/objekte3d/mauern/"):
            continue
        pfad = os.path.join(WURZEL, url)
        if not os.path.exists(pfad):
            continue
        f = fluegel(pfad)
        if not f:
            o.pop("fluegel", None)
            o.pop("oeffnen", None)
            continue
        o["fluegel"] = f
        o["oeffnen"] = {"weit": WEIT}
        n += 1
        print(f"{o['id']:28s} " + ", ".join(f"{e['knoten'].rsplit('.', 1)[-1]} Angel {e['angel'][0]:+.2f}|{e['angel'][2]:+.2f}" for e in f))
    open(BIB, "w", encoding="utf-8").write(json.dumps(d, indent=1, ensure_ascii=False) + "\n")
    print(n, "Torarten mit Flügeln in", os.path.relpath(BIB, RT))
