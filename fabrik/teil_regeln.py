"""Mythara Fabrik – Baukasten-Regeln als glTF-extras in die Spieldateien schreiben (three.js: object.userData). Ohne Blender.

  python3 fabrik/teil_regeln.py <figur.teile-ordner> <regeln.json> [<grundfigur.glb> haut_bezug=<wert>]

regeln.json: { "<id>": {"verdeckt": [Körperstellen], "haar": bool, "bart": bool} } (fabrik/teil_verdeckt.py, Regeln je Platz).
Jede Datei <id>.glb und <id>.<stufe>.glb im Ordner bekommt am Netz-Knoten extras {"verdeckt", "haar", "bart"}: das Spiel blendet die
verdeckten Körperstellen (Knoten koerper.<stelle> der Grundfigur) aus, solange das Teil angelegt ist; haar/bart false: Frisur bzw. Bart aus.
Alle Materialien dieser Teile werden doppelseitig (offene Schalen wären von innen unsichtbar → Löcher).
haut_fest=1: eine feste Hautfarbe – extras haut_fest true, das Spiel färbt die Haut dann nicht um (Textur wie gebaut).
Mit Grundfigur: deren Knoten koerper.<stelle> bekommen extras {"stelle": "<stelle>", "haut": bool, "haut_bezug": <wert>} (Bezugshelligkeit der Hautfärbung).
"""
import json, os, struct, sys

HAUT = {"schaedel", "gesicht", "hals", "ausschnitt", "arme", "haende"}                                         # Stellen aus Haut; Hemd (rumpf), Hose (becken, beine), Schuhe (fuesse): haut false → nicht umfärben
STUFEN = ("training", "gewoehnlich", "selten", "episch", "legendaer", "mythisch")
def lesen(p):
    b = open(p, "rb").read(); n = struct.unpack("<I", b[12:16])[0]; return b, json.loads(b[20:20 + n]), 20 + n
def schreiben(p, b, j, ende):
    t = json.dumps(j, ensure_ascii=False, separators=(",", ":")).encode(); t += b" " * ((4 - len(t) % 4) % 4)
    rest = b[ende:]; neu = b[:12] + struct.pack("<I", len(t)) + b"JSON" + t + rest
    open(p, "wb").write(neu[:8] + struct.pack("<I", len(neu)) + neu[12:])
ordner, regeln = sys.argv[1], json.load(open(sys.argv[2])); n_ = 0
for f in sorted(os.listdir(ordner)):
    if not f.endswith(".glb"): continue
    tid = f[:-4]; tid = tid[:-6] if tid.endswith(".mobil") else tid
    teile = tid.split("."); tid = ".".join(teile[:-1]) if teile[-1] in STUFEN else tid
    if tid not in regeln: continue
    p = os.path.join(ordner, f); b, j, ende = lesen(p); r = regeln[tid]
    for nd in j.get("nodes", []):
        ver = list(r["verdeckt"]) + (["ausschnitt"] if "rumpf" in r["verdeckt"] and "ausschnitt" not in r["verdeckt"] else [])   # Ausschnitt-Haut liegt unter jedem Oberteil
        if "mesh" in nd: nd["extras"] = {**nd.get("extras", {}), "verdeckt": ver, "haar": r["haar"], "bart": r["bart"]}
    for m in j.get("materials", []): m["doubleSided"] = True                                      # Rüstungsschalen sind offen: von innen sichtbar (Ärmel, Kragen), sonst Löcher
    schreiben(p, b, j, ende); n_ += 1
print(f"teil_regeln: {n_} Dateien in {ordner}")
if len(sys.argv) > 3:
    o_ = dict(x.split("=", 1) for x in sys.argv[4:]); p = sys.argv[3]; hb = float(o_.get("haut_bezug", 0)); FEST = o_.get("haut_fest") == "1"; b, j, ende = lesen(p); k = 0
    for nd in j.get("nodes", []):
        if "mesh" in nd and nd.get("name", "").startswith("koerper."):
            st = nd["name"].split(".", 1)[1]
            nd["extras"] = {**nd.get("extras", {}), "stelle": st, "haut": st in HAUT, **({"haut_bezug": hb} if hb else {}), **({"haut_fest": True} if FEST else {})}; k += 1
    schreiben(p, b, j, ende); print(f"teil_regeln: {k} Körperstellen in {p} (haut_bezug {hb})")
