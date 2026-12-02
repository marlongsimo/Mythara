"""Mythara Fabrik – Pets auf Hüfthöhe eines Spielers bringen (Regel des Nutzers 1.12.: jedes Pet reicht einem Spieler bis zur Hüfte).

  python3 fabrik/pet_groesse.py <pet.glb> <gemessene höhe> [<pet.mobil.glb> …]

Regel: Ein Pet ist im Stand (Bewegung „ruhe“) so hoch wie die Hüfte eines v4-Helden, also 1,05 m am Modell des Helden.
Im Spiel wird der Held mit 2,0 / 1,8 vergrößert (spielwelt.ts HOEHE, held3d.ts), ein Pet mit 1,8 / 1,8 = 1 (npc3d.ts PetFigur).
Die Höhe eines Pets in seiner eigenen Datei ist deshalb ZIEL = 1,05 × 2,0 / 1,8 ≈ 1,17.
<gemessene höhe> ist die heutige Höhe im Stand (Hüllquader der verformten Figur in „ruhe“, z. B. three.js Box3.setFromObject(…, true)).
Das Werkzeug ändert nur die Skalierung der Wurzelknoten der Szene (die Wurzel trägt keine Bewegungsspuren) – Netze, Skelett,
Bewegungen und die Meshopt-Kompression bleiben unberührt. Für jede übergebene Datei derselbe Faktor (volle und .mobil-Fassung).
"""
import json, struct, sys

HUEFTE_V4, HELD_SKALA, PET_SKALA = 1.05, 2.0 / 1.8, 1.8 / 1.8
ZIEL = HUEFTE_V4 * HELD_SKALA / PET_SKALA

a = sys.argv[1:]; dateien = [a[0]] + a[2:]; faktor = ZIEL / float(a[1])
for pfad in dateien:
    d = open(pfad, "rb").read(); assert d[:4] == b"glTF"
    n = struct.unpack("<I", d[12:16])[0]; j = json.loads(d[20:20 + n]); rest = d[20 + n:]
    for i in {k for s in j["scenes"] for k in s["nodes"]}:
        knoten = j["nodes"][i]; assert not any(c["target"].get("node") == i and c["target"]["path"] == "scale" for an in j.get("animations", []) for c in an["channels"]), "Wurzel ist animiert"
        knoten["scale"] = [v * faktor for v in knoten.get("scale", [1, 1, 1])]
    t = json.dumps(j, separators=(",", ":")).encode(); t += b" " * ((4 - len(t) % 4) % 4)
    open(pfad, "wb").write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(t) + len(rest)) + struct.pack("<I", len(t)) + b"JSON" + t + rest)
    print("pet_groesse: %s × %.3f (Ziel %.3f)" % (pfad, faktor, ZIEL))
