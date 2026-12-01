"""Mythara Fabrik – starre Teile (Waffen, Schilde) am Knochen verschieben, ohne Blender (nur das glTF-JSON, die Netze bleiben komprimiert).

  python3 fabrik/griff_versetzen.py <versatz.json> <figur> [umdrehen=<x>,<z>] <datei.glb> …

umdrehen: vorher um 180° um die Längsachse des Knochens (y) durch den Punkt (x, z) im Knochenraum drehen (Armbrust mit dem Abzug nach unten).

versatz.json: { "<figur>": { "<knochen>": [dx, dy, dz] } } in Metern, im Raum des Knochens (glTF-Knoten, wie three.js ihn lädt).
Hintergrund: Die Tripo-Grundfiguren (Baukasten) halten die Hände woanders als die alten Körper, an denen die Waffen ausgerichtet
wurden. Der Versatz ist der Unterschied der Handmitte (Punkte mit Gewicht > 0,6 auf dem Knochen) zwischen alter und neuer Figur.
Jedes Netz, das (über Zwischenknoten) an einem Knochen hängt, wird beim Kind dieses Knochens um den Versatz verschoben.
Die Datei bekommt in asset.extras.griff_versetzt den angewandten Versatz, damit sie nicht zweimal verschoben wird.
"""
import json, struct, sys

def lesen(p):
    b = open(p, "rb").read(); n = struct.unpack("<I", b[12:16])[0]; return b, json.loads(b[20:20 + n]), 20 + n
def schreiben(p, b, j, ende):
    t = json.dumps(j, ensure_ascii=False, separators=(",", ":")).encode(); t += b" " * ((4 - len(t) % 4) % 4)
    neu = b[:12] + struct.pack("<I", len(t)) + b"JSON" + t + b[ende:]
    open(p, "wb").write(neu[:8] + struct.pack("<I", len(neu)) + neu[12:])

versatz = json.load(open(sys.argv[1]))[sys.argv[2]]; dateien = sys.argv[3:]; um = None
if dateien and dateien[0].startswith("umdrehen="): um = [float(x) for x in dateien.pop(0).split("=", 1)[1].split(",")]
def qmul(a, b):  # glTF-Quaternionen [x, y, z, w]
    ax, ay, az, aw = a; bx, by, bz, bw = b
    return [aw*bx + ax*bw + ay*bz - az*by, aw*by - ax*bz + ay*bw + az*bx, aw*bz + ax*by - ay*bx + az*bw, aw*bw - ax*bx - ay*by - az*bz]
for p in dateien:
    b, j, ende = lesen(p); N = j["nodes"]; eltern = {}
    asset = j.setdefault("asset", {}); ex = asset.setdefault("extras", {})
    if ex.get("griff_versetzt"): print("griff_versetzen: schon versetzt –", p); continue
    for i, nd in enumerate(N):
        for k in nd.get("children", []): eltern[k] = i
    erledigt = set(); angewandt = {}
    for i, nd in enumerate(N):
        if "mesh" not in nd or "skin" in nd: continue
        kind, e = i, eltern.get(i)
        while e is not None and N[e].get("name", "") not in versatz: kind, e = e, eltern.get(e)
        if e is None or kind in erledigt: continue
        d = versatz[N[e]["name"]]; t = N[kind].get("translation", [0, 0, 0])
        if um:  # 180° um y durch (x, z): x → 2x0 − x, z → 2z0 − z; Drehung davor setzen
            t = [2 * um[0] - t[0], t[1], 2 * um[1] - t[2]]; N[kind]["rotation"] = qmul([0, 1, 0, 0], N[kind].get("rotation", [0, 0, 0, 1])); angewandt["umgedreht"] = um
        N[kind]["translation"] = [t[0] + d[0], t[1] + d[1], t[2] + d[2]]; erledigt.add(kind); angewandt[N[e]["name"]] = d
    if angewandt:
        ex["griff_versetzt"] = angewandt; schreiben(p, b, j, ende)
    print("griff_versetzen:", p.split("/")[-1], angewandt or "kein Knochen aus der Liste")
