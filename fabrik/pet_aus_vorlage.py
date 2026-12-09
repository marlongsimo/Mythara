"""Mythara Fabrik – ein gerigtes Tier des Nutzers (glb mit eigenen Bewegungen) als Pet einrichten: Bewegungen auf die Namen des Spiels abbilden.

  python3 fabrik/pet_aus_vorlage.py <vorlage.glb> <ziel.glb> <ruhe>=<clip>[@tempo] <gehen>=… <laufen>=… <freude>=…

Das Spiel spielt bei Pets „ruhe“, „gehen“, „laufen“, „freude“ (npc3d.ts PetFigur). Jede Zuordnung kopiert einen Clip der Vorlage unter dem
Spielnamen; „@tempo“ ändert die Abspielgeschwindigkeit (1,3 = 1,3× schneller), dafür bekommt die Kopie eigene Zeitspuren. Die Originalclips
bleiben in der Datei. Danach wie gewohnt: pet_groesse.py (Hüfthöhe), mobil_figuren.py, modelle_komprimieren.mjs.
"""
import json, struct, sys, copy, array

quelle, ziel, *zuordnung = sys.argv[1:]
d = open(quelle, "rb").read(); assert d[:4] == b"glTF"
n = struct.unpack("<I", d[12:16])[0]; j = json.loads(d[20:20 + n]); rest = d[20 + n:]
bn = struct.unpack("<I", rest[:4])[0]; assert rest[4:8] == b"BIN\x00"; bin_ = bytearray(rest[8:8 + bn])
clips = {a["name"]: a for a in j["animations"]}

def zeiten(acc_i, f):
    """neue Zeitspur: Werte / f (f > 1 = schneller)"""
    a = j["accessors"][acc_i]; bv = j["bufferViews"][a["bufferView"]]; off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    werte = array.array("f"); werte.frombytes(bytes(bin_[off:off + 4 * a["count"]])); neu = array.array("f", [w / f for w in werte])
    while len(bin_) % 4: bin_.append(0)
    start = len(bin_); bin_.extend(neu.tobytes())
    j["bufferViews"].append({"buffer": 0, "byteOffset": start, "byteLength": 4 * len(neu)})
    na = {"bufferView": len(j["bufferViews"]) - 1, "componentType": 5126, "count": len(neu), "type": "SCALAR", "min": [min(neu)], "max": [max(neu)]}
    j["accessors"].append(na); return len(j["accessors"]) - 1

for z in zuordnung:
    spiel, rest_ = z.split("="); clip, _, tempo = rest_.partition("@"); f = float(tempo) if tempo else 1.0
    a = copy.deepcopy(clips[clip]); a["name"] = spiel
    if f != 1.0:
        cache = {}
        for s in a["samplers"]:
            if s["input"] not in cache: cache[s["input"]] = zeiten(s["input"], f)
            s["input"] = cache[s["input"]]
    j["animations"].append(a); print("pet_aus_vorlage:", spiel, "=", clip, "× %.2f" % f)

j["buffers"][0]["byteLength"] = len(bin_)
while len(bin_) % 4: bin_.append(0)
t = json.dumps(j, separators=(",", ":")).encode(); t += b" " * ((4 - len(t) % 4) % 4)
gesamt = 12 + 8 + len(t) + 8 + len(bin_)
open(ziel, "wb").write(struct.pack("<III", 0x46546C67, 2, gesamt) + struct.pack("<I", len(t)) + b"JSON" + t + struct.pack("<I", len(bin_)) + b"BIN\x00" + bin_)
