#!/usr/bin/env python3
"""Zieht aus den Weltdaten der Waldmark eine kleine Datei für die Godot-Probe (daten/welt.json).
Liest nur, ändert nichts an realtime/, img/ oder echtzeit/."""
import json, os, shutil, sys
WURZEL = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
P = lambda *a: os.path.join(WURZEL, *a)
idx = json.load(open(P("echtzeit/welt3d/index.json")))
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
welt = {"b": len(gel[0]), "h": len(gel), "gelaende": gel, "farben": gart,
        "start": spiel["start"][0], "glb": {}, "props": {}, "gebaeude": []}
modelle = set()
for o in objekte:
    t = typen.get(o["objekt"]); id_ = o["objekt"]
    eintrag = [o["x"], o["y"], o.get("s", 1), o.get("dreh", 0), 1 if o.get("spiegeln") else 0]
    if t and t.get("glb") and "bankkiste" not in t["glb"]:  # KHR_mesh_quantization kann Godot nicht lesen -> Platzhalter
        welt["glb"].setdefault(t["glb"], []).append(eintrag); modelle.add(t["glb"])
    elif id_ in plaene:
        welt["gebaeude"].append({"id": id_, "x": o["x"], "y": o["y"], "s": o.get("s", 1), "koerper": plaene[id_]["koerper"]})
    elif id_ in PROPS or id_ == "steinhag_bankkiste":
        if id_ == "steinhag_bankkiste": PROPS[id_] = (1.4, 1.0, 0.7, "#6b4a2c")
        w, h, d, f = PROPS[id_]
        welt["props"].setdefault(id_, {"w": w, "h": h, "d": d, "farbe": f, "items": []})["items"].append(eintrag)
    else:
        print("UNBEKANNT", id_, file=sys.stderr)
os.makedirs("daten", exist_ok=True)
json.dump(welt, open("daten/welt.json", "w"), separators=(",", ":"))
# Modelle kopieren (Quelle bleibt unberührt)
FIG = ["held4mann.mobil", "heidewolf3d.mobil", "wildschwein3d.mobil", "bandit3d.mobil"]
for g in sorted(modelle):
    ziel = os.path.join("modelle", g.replace("img/objekte3d/", "")); os.makedirs(os.path.dirname(ziel), exist_ok=True)
    shutil.copy(P(g), ziel)
for f in FIG:
    os.makedirs("modelle/figuren", exist_ok=True); shutil.copy(P("img/figuren-echt3d", f + ".glb"), "modelle/figuren/" + f.replace(".mobil", "") + ".glb")
print("OK", welt["b"], "x", welt["h"], "glb:", {k: len(v) for k, v in welt["glb"].items()}, "props:", {k: len(v["items"]) for k, v in welt["props"].items()}, "gebaeude:", len(welt["gebaeude"]))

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

# Die Spiel-Modelle sind mit meshopt + Quantisierung gepackt (three.js liest das); Godot nicht -> entpacken.
import subprocess, glob
GT = os.environ.get("GLTF_TRANSFORM", "npx --yes @gltf-transform/cli@4").split()
for f in glob.glob("modelle/**/*.glb", recursive=True):
    tmp = f + ".tmp.glb"
    subprocess.run(GT + ["dequantize", f, tmp], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    os.replace(tmp, f)
print("Modelle entpackt")
