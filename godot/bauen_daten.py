#!/usr/bin/env python3
"""Zieht aus den Weltdaten der Waldmark eine kleine Datei für die Godot-Probe (daten/welt.json).
Liest nur, ändert nichts an realtime/, img/ oder echtzeit/."""
import json, os, shutil, sys
import sys as _sys; _sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pfade import WURZEL
WELT3D = os.environ.get("WELT3D_DIR", os.path.join(os.path.dirname(os.path.abspath(__file__)), "daten", "welt3d"))   # gebackene 3D-Welt (node werkzeug/welt/drei.mjs), Kopie in daten/welt3d
P = lambda *a: os.path.join(WURZEL, *a)
idx = json.load(open(os.path.join(WELT3D, "index.json")))
typen = {t["id"]: t for t in idx["typen"]}
plaene = idx["bauplaene"]
objekte = json.load(open(P("realtime/welt/regionen/waldmark/objekte.json")))
gel = open(P("realtime/welt/regionen/waldmark/gelaende.txt")).read().split("\n")
gel = [z for z in gel if z]
spiel = json.load(open(P("realtime/welt/regionen/waldmark/spiel.json")))
gart = {a["zeichen"]: a["farbe"] for a in json.load(open(P("realtime/welt/bibliothek/gelaende.json")))["arten"]}
# Maße (Breite, Höhe, Tiefe in Metern) und Farbe für Kleinteile ohne eigenes 3D-Modell (Platzhalter-Quader)
PROPS = {
 "dorf_palisade_01": (2.0, 1.8, 0.35, "#7a5638"), "dorf_palisade_02": (2.0, 1.8, 0.35, "#7a5638"),
 "k_hecke": (2.4, 1.0, 0.8, "#3f5a2a"), "dorf_holzstapel_01": (1.6, 0.8, 0.6, "#8a6a42"),
 "k_faesser": (1.18, 0.9, 0.6, "#6b4a2c"), "dorf_fass_01": (0.7, 0.9, 0.7, "#6b4a2c"),
 "dorf_kiste_01": (0.9, 0.6, 0.55, "#8a6a42"), "k_kiste": (0.9, 0.6, 0.55, "#8a6a42"),
 "dorf_laterne_01": (0.2, 2.4, 0.2, "#3a3a3a"), "dorf_bank_01": (1.44, 0.5, 0.35, "#7a5638"),
 "dorf_marktstand_01": (3.0, 2.2, 1.0, "#9a3b2a"), "dorf_marktstand_02": (3.0, 2.2, 1.0, "#9a6a2a"),
 "dorf_marktstand_03": (3.0, 2.2, 1.0, "#3b5a9a"), "dorf_heuballen_01": (1.0, 0.8, 1.0, "#c8a850"),
 "dorf_brunnen_01": (2.3, 1.0, 2.3, "#8d8a84"), "dorf_tor_01": (4.0, 3.5, 0.4, "#7a5638"),
}
import stilobj
welt = {"b": len(gel[0]), "h": len(gel), "gelaende": gel, "farben": gart,
        "start": spiel["start"][0], "glb": {}, "props": {}, "gebaeude": []}
modelle = set()
# Die Szene wie im Live-Client: die gebackenen Chunks 200..202 x 200..201 (echtzeit/welt3d/*.json), Weltfelder 6400..6496 x 6400..6464
OX, OY = 6400, 6400
C = 32; W = C + 3
hoehe = [[0.0]*(welt["b"]+1) for _ in range(welt["h"]+1)]
dinge = []
for cx in (200, 201, 202):
    for cy in (200, 201):
        d = json.load(open(os.path.join(WELT3D, f"{cx}_{cy}.json")))
        for ly in range(C+1):
            for lx in range(C+1):
                gx, gy = (cx-200)*C+lx, (cy-200)*C+ly
                if gx <= welt["b"] and gy <= welt["h"]: hoehe[gy][gx] = d["hoehe"][(ly+1)*W+lx+1]/100
        dinge += d["dinge"]
welt["hoehe"] = [round(v, 2) for z in hoehe for v in z]
for t in dinge:
    typ = idx["typen"][t[0]]; id_ = typ["id"]
    eintrag = [t[1]-OX, t[2]-OY, t[3], (t[6] if len(t) > 6 and t[6] else 0), t[4] or 0]
    _nk = stilobj.schluessel(id_, t[1], t[2])   # Deko-Baum mit neuem Modell aus huellen.json (Design-Overhaul #433, wie im Web)
    if _nk:
        welt["glb"].setdefault(stilobj.glb_pfad(_nk), {"massstab": 1, "items": []})["items"].append(eintrag); modelle.add(stilobj.glb_pfad(_nk))
    elif typ.get("fluegel"):
        continue   # Tore mit Flügeln: über daten/welt/objekte.json (bauen_welt.py), dort dreht welt.gd die Flügel
    elif typ.get("glb") and "bankkiste" not in typ["glb"]:  # KHR_mesh_quantization-Reste: bankkiste -> Platzhalter
        welt["glb"].setdefault(typ["glb"], {"massstab": typ.get("massstab", 1), "items": []})["items"].append(eintrag); modelle.add(typ["glb"])
    elif id_ in plaene:
        pl = plaene[id_]
        welt["gebaeude"].append({"id": id_, "x": eintrag[0], "y": eintrag[1], "s": eintrag[2], "koerper": pl["koerper"], "tueren": pl.get("tueren", []), "fenster": pl.get("fenster", [])})
    elif id_ in PROPS or id_ == "steinhag_bankkiste":
        if id_ == "steinhag_bankkiste": PROPS[id_] = (1.4, 1.0, 0.7, "#6b4a2c")
        w, h, dd, f = PROPS[id_]
        welt["props"].setdefault(id_, {"w": w, "h": h, "d": dd, "farbe": f, "items": []})["items"].append(eintrag)
    else:
        print("UNBEKANNT", id_, file=sys.stderr)
os.makedirs("daten", exist_ok=True)
json.dump(welt, open("daten/welt.json", "w"), separators=(",", ":"))
# Modelle kopieren (Quelle bleibt unberührt)
NPC3D = ["npc.nia", "npc.buergermeister_waldmark", "npc.marktfrau", "npc.alter_bauer", "npc.junger_knecht", "npc.fischer", "stadtwache3d"]   # 3D-Bewohner der Waldmark (welt3d/npc3d.ts)
FIG = ["bandit_baukasten3d.mobil", "wildschwein3d.mobil", "mooshocker3d.mobil", "waldgolem3d.mobil", "fuchs3d.mobil", "wegelagerer_knueppel3d.mobil", "wegelagerer_schleuder3d.mobil"]
# WebView-Betrieb: die Seite schickt jede NPC-Datei (npc.<name>) – ALLE Baukasten-Modelle (npc.*.mobil.glb, 82 Stück, zusammen ~9 MB) kommen ins Paket,
# damit keine Figur auf die neutrale Ersatzfigur fällt (Godot-HUD-Fassung hatte sie schon)
import glob as _glob
for _p in sorted(_glob.glob(P("img/figuren-echt3d", "npc*.mobil.glb"))):
    _n = os.path.basename(_p)[:-len(".mobil.glb")]
    if _n not in NPC3D:
        NPC3D.append(_n)
TEILE = ["waffe.schwert.ritter.mobil", "schild.rund.mobil"]   # Startwaffe „schwert“ (shared/aussehen.ts STARTWAFFEN)
for g in sorted(modelle):
    ziel = os.path.join("modelle", g.replace("img/objekte3d/", "")); os.makedirs(os.path.dirname(ziel), exist_ok=True)
    shutil.copy(P(g), ziel)
for f in FIG:
    os.makedirs("modelle/figuren", exist_ok=True); shutil.copy(P("img/figuren-echt3d", f + ".glb"), "modelle/figuren/" + f.replace(".mobil", "") + ".glb")
# NPC v5 (Quaternius-Rig, Ordner img/figuren-echt3d/npc5, eigene Animationen ruhe/gehen im Modell) hat Vorrang; fehlt eins, bleibt die v4-Fassung
_h5 = {}
try:
    _h5 = json.load(open(P("img/figuren-echt3d/npc5", "hoehen.json")))
except Exception:
    pass
npc_hoehen = {}
HALB = os.environ.get("HELD_HALB", "") not in ("", "0")   # Handy-Fassung des v5-Helden: …halb.glb / …halb.webp unter den normalen Namen
def _held5_pfad(name, ext):   # halb bevorzugen, wenn gewünscht und vorhanden
    if HALB:
        q = P("img/figuren-echt3d/held5", name + ".halb." + ext)
        if os.path.exists(q): return q
    return P("img/figuren-echt3d/held5", name + "." + ext)
for _g in ("mann", "frau"):   # Held v5 (Quaternius-Rig, 65 Knochen, Grundkleidung als Körpernetze); liegt in img/figuren-echt3d/held5/
    os.makedirs("modelle/figuren", exist_ok=True); shutil.copy(_held5_pfad(f"held5{_g}", "glb"), f"modelle/figuren/held5{_g}.glb")
for f in NPC3D:
    _q5 = P("img/figuren-echt3d/npc5", f + ".glb")
    if os.path.exists(_q5):
        shutil.copy(_q5, "modelle/figuren/" + f.replace(".", "_") + ".glb")
        npc_hoehen[f.replace(".", "_")] = float(_h5.get(f, _h5.get("standard", {}).get("mann", 1.8)))
    else:
        shutil.copy(P("img/figuren-echt3d", f + ".mobil.glb"), "modelle/figuren/" + f.replace(".", "_") + ".glb")
json.dump(npc_hoehen, open("daten/npc_hoehen.json", "w"), indent=0)   # Zielhöhe in Metern je v5-NPC (figuren.gd liest sie; fehlt der Eintrag: 2,0 wie bei v4)
print("NPC v5:", len(npc_hoehen), "von", len(NPC3D))
# Bildfiguren (Streifen aus 8 Einzelbildern, wie im Live-Client) und Laufwege der Bewohner
os.makedirs("modelle/figuren/npc", exist_ok=True)
sprites = []
# Wie im Live-Client (welt3d/npc3d.ts, motor.ts): „keine 2D-Figuren in der Welt“ – gezeigt werden nur die Wache (3D) und die Wanderer.
# Bildfiguren der Weltdaten (Marktschreier, Schmied, Krämer …) kommen im Spiel nicht vor und bleiben deshalb weg.
for fg in []:
    shutil.copy(P("img/echtzeit", fg["figur"] + ".webp"), "modelle/figuren/npc/" + fg["figur"] + ".webp")
    sprites.append({"figur": fg["figur"], "x": fg["x"], "y": fg["y"], "links": bool(fg.get("links"))})
wache = next(fg for fg in spiel["figuren"] if fg["figur"] == "wache")
# Rechtecke (x0, z0, x1, z1 einschließlich, Weltfelder minus 6400) aus welt3d/npc3d.ts WANDERER
WANDERER = [
    # Nia nicht mehr als Wanderer: sie steht als echte Figur vom Server am Salon (netz/npcs.json salon_nia, #501/#503) – sonst gab es zwei Nias (Befund Build 112)
    {"datei": "npc_buergermeister_waldmark", "drinnen": [35, 14, 41, 18], "draussen": None},
    {"datei": "npc_marktfrau", "drinnen": [42, 28, 55, 37], "draussen": None},
    {"datei": "npc_alter_bauer", "drinnen": [42, 28, 55, 37], "draussen": None},
    {"datei": "npc_junger_knecht", "drinnen": [42, 28, 55, 37], "draussen": None},
    {"datei": "npc_fischer", "drinnen": [42, 28, 55, 37], "draussen": None},
]
json.dump({"sprites": sprites, "wache": {"x": wache["x"], "y": wache["y"], "links": bool(wache.get("links"))}, "wanderer": WANDERER}, open("daten/npcs.json", "w"), indent=1)
TEILE_ALLE = ["waffe.schwert.ritter.mobil", "schild.rund.mobil", "waffe.bogen.jagd.mobil", "waffe.stab.hirte.mobil"]   # alle drei Startwaffen (Mitspieler wählen frei)
for g in ("mann", "frau"):   # Waffen/Schilde kommen weiter aus held4<g>.teile (held5<g>.json: waffen_aus), liegen aber im Teile-Ordner des v5-Helden
    for f in TEILE_ALLE:
        os.makedirs(f"modelle/figuren/held5{g}_teile", exist_ok=True); shutil.copy(P(f"img/figuren-echt3d/held4{g}.teile", f + ".glb"), f"modelle/figuren/held5{g}_teile/" + f.replace(".mobil", "") + ".glb")
# Frisuren und Bärte mit Baufarbe (Heldeneditor, shared/aussehen.ts) -> daten/held_aussehen.json
_ha = {}
for g in ("mann", "frau"):
    _d = json.load(open(P(f"img/figuren-echt3d/held5/held5{g}.json")))
    _ha[g] = {"frisuren": {e["id"]: [e["teil"], e["gebaut"]] for e in _d["frisuren"]}, "baerte": {e["id"]: [e["teil"], e["gebaut"]] for e in _d["baerte"]},
              "frisur_alt": _d.get("frisur_ersetzt", {}), "bart_alt": _d.get("bart_ersetzt", {})}
for g in ("mann", "frau"):   # Oberteilfarbe (Held v5, Nutzer 15.12.): fertige Texturen für Hemd (grund) und Trainingsumhang (training), Handy = .halb
    _o = json.load(open(P(f"img/figuren-echt3d/held5/held5{g}.json"))).get("oberteil", {})
    _farben = list(_o.get("farben", {}).keys())
    _ha[g]["oberteil"] = {"standard": _o.get("standard", "leinen"), "farben": _farben}
    for teil in ("grund", "training"):
        for fa in _farben:
            q = _held5_pfad(f"held5{g}.oberteil.{teil}.{fa}", "webp")
            if os.path.exists(q):
                shutil.copy(q, f"modelle/figuren/held5{g}.oberteil.{teil}.{fa}.webp")
json.dump(_ha, open("daten/held_aussehen.json", "w"))
for g in ("mann", "frau"):   # Hautfarben: fertig gefärbte Körpertexturen (gleiche UV wie die Körpertextur im Modell)
    for f in ("hell", "mittel", "oliv", "braun", "dunkel"):
        shutil.copy(_held5_pfad(f"held5{g}.haut.{f}", "webp"), f"modelle/figuren/held5{g}.haut.{f}.webp")
print("OK", welt["b"], "x", welt["h"], "glb:", {k: len(v["items"]) for k, v in welt["glb"].items()}, "props:", {k: len(v["items"]) for k, v in welt["props"].items()}, "gebaeude:", len(welt["gebaeude"]))

# Bodentextur: Farben je Feld weich verlaufen lassen + Rauschen (24 px je Feld)
try:
    import numpy as np
    from PIL import Image, ImageFilter
    PX = 16
    b, h = welt["b"], welt["h"]
    def hexrgb(s): return tuple(int(s[i:i+2], 16) for i in (1, 3, 5))
    kl = Image.new("RGB", (b, h))
    for y, z in enumerate(gel):
        for x, c in enumerate(z): kl.putpixel((x, y), hexrgb(gart.get(c, "#5f8a3a")))
    gross = kl.resize((b*PX, h*PX), Image.BICUBIC)
    a = np.asarray(gross).astype(np.float32)
    rng = np.random.default_rng(7)
    def rausch(f, amp):
        r = rng.normal(0, 1, (h*PX//f+2, b*PX//f+2)).astype(np.float32)
        im = Image.fromarray(((r-r.min())/(r.max()-r.min())*255).astype(np.uint8)).resize((b*PX, h*PX), Image.BICUBIC)
        return (np.asarray(im).astype(np.float32)/255-0.5)*amp
    n = rausch(48, 26) + rausch(12, 14) + rausch(3, 8)
    a = np.clip(a + n[..., None], 0, 255).astype(np.uint8)
    Image.fromarray(a).save("daten/boden.png", optimize=True)
    print("boden.png", a.shape)
except ImportError:
    print("PIL/numpy fehlt – boden.png nicht neu gebaut", file=sys.stderr)

# Feste NPCs vom Server (netz/npcs.json): dieselben Mobil-Modelle wie im Web-Spiel
_npc = json.load(open("netz/npcs.json"))
for a in sorted({v["art"] for v in _npc.values()}):
    q = P("img/figuren-echt3d", a + ".mobil.glb"); z = "modelle/figuren/" + a.replace(".", "_") + ".glb"
    if os.path.exists(q) and not os.path.exists(z): shutil.copy(q, z)

# Die Spiel-Modelle sind mit meshopt + Quantisierung gepackt (three.js liest das); Godot nicht -> entpacken.
import subprocess, glob
GT = os.environ.get("GLTF_TRANSFORM", "npx --yes @gltf-transform/cli@4").split()
for f in glob.glob("modelle/**/*.glb", recursive=True):
    tmp = f + ".tmp.glb"
    subprocess.run(GT + ["dequantize", f, tmp], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    os.replace(tmp, f)
print("Modelle entpackt")
