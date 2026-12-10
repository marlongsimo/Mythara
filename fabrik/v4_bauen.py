"""Mythara Fabrik – Helden v4: Spieldateien bauen (gleiches Format wie die Grundfiguren v3: Grunddatei + <figur>.teile/ + <figur>.json).

  <blender-python> fabrik/v4_bauen.py -- <mann|frau> <bewegungen.glb> <ziel-ordner> [stufen=<ordner>] [textur=1024] [nur=grund|teile] [set=<nur dieses Set>]

bewegungen.glb: Grundkörper mit allen Bewegungen (fabrik/v4_bewegungen.py).   stufen: Ordner von fabrik/v4_stufen.sh (<g>/<set>/<stufe>.glb).
Es entstehen:
  <ziel>/held4<g>.glb            Grundfigur: Körperstellen koerper.schaedel/gesicht/hals/rumpf/hose/beine/haende/fuesse, Frisuren kopf.haar.<id>, Bärte kopf.bart.<id>, alle Bewegungen
  <ziel>/held4<g>.teile/<id>.glb Rüstungsteile, je Platz eine Datei mit Skelett: kopf.helm.<set>, ruestung.brust.<set>, ruestung.beine.<set>;
                                 Grundsets je Stufe als <id>.<stufe>.glb. Hände und Füße der Sets werden nicht ausgegeben (kommen vom Grundkörper).
  <ziel>/held4<g>.json           Verzeichnis: Teile (Platz, Datei, was sie verdecken, Stufen), Bewegungen (Dauer, Schleife), Frisuren, Bärte, Farbe der Haartextur
Danach: fabrik/hautfarben.py (Hauttexturen), fabrik/teil_regeln.py (Regeln in die Dateien), fabrik/mobil_figuren.py, realtime/werkzeug/modelle_komprimieren.mjs.
"""
import json, os, sys
import bpy
import numpy as np

a_ = sys.argv[sys.argv.index("--") + 1:]; G, BEW, ZIEL = a_[:3]; opt = dict(x.split("=", 1) for x in a_[3:] if "=" in x)
TEX = int(opt.get("textur", 1024)); STUFEN_ORDNER = opt.get("stufen"); NUR = opt.get("nur")
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "helden.v4"); FIGUR = "held4" + G; TEILE = os.path.join(ZIEL, FIGUR + ".teile"); os.makedirs(TEILE, exist_ok=True)
STUFEN = ("gewoehnlich", "selten", "episch", "legendaer", "mythisch")
SETS = [("nahkampf", "plattenpanzer", True), ("nahkampf", "gladiator", False), ("nahkampf", "rabenmoor", False), ("fernkampf", "waldlaeufer", True), ("fernkampf", "goldadler", False),
        ("fernkampf", "trainingsleder", False), ("fernkampf", "fellhaube", False), ("magie", "magier", True), ("magie", "frostmagier", False), ("magie", "trainingsrobe", False)]   # (Weg, Set, in Stufen)
PLATZ = {"Helmet": ("helm", "kopf.helm."), "UpperBody": ("brust", "ruestung.brust."), "LowerBody": ("beine", "ruestung.beine."),
         "Hands": ("haende", "ruestung.haende."), "Feet": ("fuesse", "ruestung.fuesse.")}
VERDECKT = {"helm": (["schaedel", "gesicht", "hals"], False, False), "brust": (["rumpf"], True, True), "beine": (["beine"], True, True),
            "haende": (["haende"], True, True), "fuesse": (["fuesse"], True, True)}
SET_ARTEN = ("Helmet", "UpperBody", "LowerBody")                              # aus den Sets: Hände und Füße kommen vom Grundkörper
# Einzelteile des Nutzers (03.12., Etappe 2): je Datei ein Teil – Handschuhe, Schuhe, Hüte. <g>/einzelteile/<datei>.glb (Frau: die PlainFemale-Fassung)
EINZEL = [("Hands", "staerke", "StaerkeHand"), ("Hands", "waldlaeufer", "Waldlaeufer"), ("Hands", "magie", "MagieHand"),
          ("Feet", "abwehr", "Abwehr"), ("Feet", "fernkampf", "Fernkampf"), ("Feet", "leichtigkeit", "Leichtigkeit"), ("Feet", "magie", "Magie"), ("Feet", "staerke", "Staerke"),
          ("Helmet", "fernkampfhut", "FernkampfHut"), ("Helmet", "magiehut", "MagieHut"), ("Helmet", "staerkehelm", "StaerkeHelm"),
          ("UpperBody LowerBody", "waldmagier", "Waldmagier"), ("UpperBody LowerBody", "bergmann", "Bergmann")]   # Zweier-Sets der Beute Etappe 2 (Nutzer 03.12.: nur Brust und Beine, Hände und Füße der Datei gehören nicht dazu)   # (Art, Name im Spiel, Datei)     # Körperstellen, Frisur sichtbar, Bart sichtbar
KOERPER = {"Head": "schaedel", "UpperBody": "rumpf", "LowerBody": "beine", "Hands": "haende", "Feet": "fuesse"}
FRISUR = {"Flow": ("offen", "Schulterlang"), "LongBraid": ("langzopf", "Langer Zopf"), "Spiky": ("stachel", "Stachelig"), "TopKnot": ("knoten", "Haarknoten"), "Undercut": ("undercut", "Undercut"),
          "Bob": ("bob", "Bob"), "Bun": ("dutt", "Dutt"), "Ponytail": ("pferdeschwanz", "Pferdeschwanz"), "SideBraid": ("seitenzopf", "Seitenzopf"), "Wavy": ("wellen", "Gewellt")}
BART = {"Short": ("kurz", "Kurzer Bart"), "Goatee": ("spitzbart", "Spitzbart"), "Full": ("vollbart", "Vollbart"), "Long": ("lang", "Langer Bart"), "Braided": ("zoepfe", "Bartzöpfe")}
SCHLEIFE = ("schnitzen", "bogen_spannen", "ruhe_aufrecht", "gehen_aufrecht", "laufen_aufrecht", "ruhe", "gehen", "laufen", "ruhe_2h", "gehen_2h", "laufen_2h", "schild_laufen", "ruhe_bogen", "gehen_bogen", "laufen_bogen", "angeln_warten", "angeln_einholen",
            "werk_hammer", "werk_ofen", "werk_schnitzen", "werk_weben", "werk_fuegen", "werk_naehen")

def bilder_verkleinern(groesse):
    for b in bpy.data.images:
        if b.size[0] > groesse or b.size[1] > groesse: b.scale(min(groesse, b.size[0]), min(groesse, b.size[1])); b.pack()
def ausgeben(datei, objekte, bewegungen=False):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objekte: o.hide_set(False); o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=datei, export_format="GLB", use_selection=True, export_skins=True, export_animations=bewegungen, export_animation_mode="ACTIONS",
                              export_force_sampling=True, export_frame_range=False, export_image_format="WEBP", export_extras=True, export_yup=True)

def gesicht_mitten(g, weg="magie", setname="magier", netz="Helmet"):
    """Mitten der Flächen des Grundkörpers (Material „Body“), die eine Kapuze in ihrer Öffnung mitbringt: Magierkapuze = Gesicht, Fellhaube = Gesicht mit Kinn und Hals"""
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(A, g, "ruestung", weg, setname, "quelle.glb"))
    o = next(o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith(netz)); slot = next(i for i, m in enumerate(o.data.materials) if m and m.name.startswith("Body"))
    return [tuple(o.matrix_world @ p.center) for p in o.data.polygons if p.material_index == slot]
def flaechen_weg(o, auswahl):
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if auswahl(f)], context="FACES"); bm.to_mesh(o.data); bm.free()
GESICHT = gesicht_mitten(G)
HOSE = gesicht_mitten(G, "nahkampf", "rabenmoor", "LowerBody")                 # Rabenmoor-Beine lassen einen Teil der Hose des Grundkörpers sichtbar: Körperstelle „hose“
WEIT = gesicht_mitten(G, "fernkampf", "fellhaube")                           # größere Öffnung: was darüber hinausgeht, ist die Körperstelle „hals“
verzeichnis = {"figur": FIGUR, "teile": {}, "aktionen": {}, "frisuren": [], "baerte": [], "hautfarben": ["hell", "mittel", "oliv", "braun", "dunkel"], "haut_textur": FIGUR + ".haut.<farbe>.webp"}

# ───────────── Rüstungsteile ─────────────
def teile_aus(quelle, setname, stufe=None, arten=SET_ARTEN):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=quelle); arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    bilder_verkleinern(TEX)
    for pb in arm.pose.bones: pb.custom_shape = None                          # Knochenformen (Hilfsnetz „Icosphere“) gehören nicht ins Spiel
    for o in [o for o in bpy.data.objects if o.type == "MESH" and o.name.split("_")[0] not in arten]: bpy.data.objects.remove(o)
    for o in [o for o in bpy.data.objects if o.type == "MESH"]:
        art = o.name.split("_")[0]
        if art not in arten: continue
        platz, vor = PLATZ[art]; tid = vor + setname; o.name = tid; o.data.name = tid
        offen = False; weit = False
        for i, m in enumerate(o.data.materials):
            if m and m.name.startswith("Body"): offen = True; weit = sum(1 for p in o.data.polygons if p.material_index == i) > len(GESICHT) * 1.1; flaechen_weg(o, lambda f, i=i: f.material_index == i)   # Gesichtsstück des Grundkörpers: raus, das echte Gesicht (mit Hautfarbe) bleibt sichtbar
        for m in o.data.materials:
            if m: m.use_backface_culling = False                              # offene Schalen wären von innen unsichtbar
        datei = tid + ("." + stufe if stufe else "") + ".glb"; ausgeben(os.path.join(TEILE, datei), [arm, o])
        v, haar, bart = VERDECKT[platz]
        if platz == "beine": v = ["beine"] if offen else ["beine", "hose"]      # alle Beinteile verdecken Beine und Hose; Rabenmoor lässt die Hose sichtbar
        offen = offen and platz == "helm"
        if offen and arten != SET_ARTEN: weit = True                             # Hüte und Helme der Einzelteile (03.12.): Gesicht, Kinn und Hals schauen ganz heraus – nur der Schädel ist bedeckt
        if offen and weit: bart = True                                          # ganzes Gesicht sichtbar (Fellhaube): Bart bleibt (Entscheidung des Nutzers); Magierkapuzen haben ein Tuch vor dem Mund
        if offen: v = ["schaedel"] if weit else ["schaedel", "hals"]            # enge Kapuzen (Magier) verdecken auch Kinn und Hals, die Fellhaube nur den Schädel
        e = verzeichnis["teile"].setdefault(tid, {"art": "huelle", "platz": platz, "verdeckt": v, "haar": haar, "bart": bart, "bewegungen": []})
        if stufe: e.setdefault("stufen", []).append(stufe); e["datei"] = f"{FIGUR}.teile/{tid}.<stufe>.glb"
        else: e["datei"] = f"{FIGUR}.teile/{datei}"
        print("v4_bauen: Teil", datei, len(o.data.polygons), "Flächen")
if NUR != "grund":
    for weg, s, gestuft in SETS:
        if opt.get("set") and opt["set"] != s or opt.get("einzel"): continue    # einzel=1: nur die Einzelteile bauen
        if gestuft and STUFEN_ORDNER:
            for st in STUFEN: teile_aus(os.path.join(STUFEN_ORDNER, G, s, st + ".glb"), s, st)
        else: teile_aus(os.path.join(A, G, "ruestung", weg, s, "quelle.glb"), s)
    for art, s, datei in EINZEL:
        arten = tuple(art.split())                                            # eine Datei kann mehrere Plätze bringen (Sets ohne Kopf)
        if opt.get("set") and opt["set"] not in [PLATZ[x][1] + s for x in arten]: continue   # set=<Kennung eines Teils>, z. B. set=ruestung.haende.staerke
        teile_aus(os.path.join(A, G, "einzelteile", datei + ".glb"), s, arten=arten)

# ───────────── Grundfigur ─────────────
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=BEW); arm = next(o for o in bpy.data.objects if o.type == "ARMATURE"); sc = bpy.context.scene
eigene = set(bpy.data.actions)
for pb in arm.pose.bones: pb.custom_shape = None
for o in [o for o in bpy.data.objects if o.type == "MESH"]:
    if o.name.split("_")[-1] not in KOERPER: bpy.data.objects.remove(o); continue   # Hilfsnetze (Knochenform)
    st = KOERPER[o.name.split("_")[-1]]; o.name = "koerper." + st; o.data.name = o.name; o["stelle"] = st
from mathutils.kdtree import KDTree                                          # Kopf teilen: Gesicht (bleibt unter Kapuzen sichtbar) und Schädel
kd = KDTree(len(GESICHT))
for i, c in enumerate(GESICHT): kd.insert(c, i)
kd.balance(); kopf = bpy.data.objects["koerper.schaedel"]; ist_gesicht = lambda f: kd.find(kopf.matrix_world @ f.calc_center_median())[2] < 0.002
bpy.ops.object.select_all(action="DESELECT"); kopf.select_set(True); bpy.context.view_layer.objects.active = kopf; bpy.ops.object.duplicate(); ges = bpy.context.view_layer.objects.active
ges.name = "koerper.gesicht"; ges.data.name = ges.name; ges["stelle"] = "gesicht"; n0 = len(kopf.data.polygons)
flaechen_weg(ges, lambda f: not ist_gesicht(f)); flaechen_weg(kopf, ist_gesicht)
kd2 = KDTree(len(WEIT))                                                        # Hals: was die weite Öffnung der Fellhaube zusätzlich zeigt (Kinn, Hals)
for i, c in enumerate(WEIT): kd2.insert(c, i)
kd2.balance(); ist_hals = lambda f: kd2.find(kopf.matrix_world @ f.calc_center_median())[2] < 0.002
bpy.ops.object.select_all(action="DESELECT"); kopf.select_set(True); bpy.context.view_layer.objects.active = kopf; bpy.ops.object.duplicate(); hals = bpy.context.view_layer.objects.active
hals.name = "koerper.hals"; hals.data.name = hals.name; hals["stelle"] = "hals"; flaechen_weg(hals, lambda f: not ist_hals(f)); flaechen_weg(kopf, ist_hals)
kd3 = KDTree(len(HOSE))                                                        # Hose: der Teil der Beine, den die Rabenmoor-Beine sichtbar lassen
for i, c in enumerate(HOSE): kd3.insert(c, i)
kd3.balance(); bein = bpy.data.objects["koerper.beine"]; ist_hose = lambda f: kd3.find(bein.matrix_world @ f.calc_center_median())[2] < 0.002
bpy.ops.object.select_all(action="DESELECT"); bein.select_set(True); bpy.context.view_layer.objects.active = bein; bpy.ops.object.duplicate(); hose = bpy.context.view_layer.objects.active
hose.name = "koerper.hose"; hose.data.name = hose.name; hose["stelle"] = "hose"; nb = len(bein.data.polygons); flaechen_weg(hose, lambda f: not ist_hose(f)); flaechen_weg(bein, ist_hose)
print("v4_bauen: Hose", len(hose.data.polygons), "Flächen, Beine", len(bein.data.polygons), "(vorher", nb, ", Stück der Rabenmoor-Beine", len(HOSE), ")")
print("v4_bauen: Hals", len(hals.data.polygons), "Flächen, Schädel", len(kopf.data.polygons), "(Öffnung der Fellhaube", len(WEIT), ")")
print("v4_bauen: Kopf geteilt –", len(ges.data.polygons), "Flächen Gesicht,", len(kopf.data.polygons), "Schädel (vorher", n0, ", Gesichtsstück der Kapuze", len(GESICHT), ")")
fps = sc.render.fps / sc.render.fps_base
for ak in sorted(eigene, key=lambda x: x.name):
    ak.use_fake_user = True; f0, f1 = ak.frame_range; verzeichnis["aktionen"][ak.name] = {"dauer": round((f1 - f0) / fps, 3), "schleife": ak.name in SCHLEIFE}
def anhaengen(quelle, namen, vor, liste):
    davor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=quelle); neu = [o for o in bpy.data.objects if o not in davor]
    for ak in [x for x in bpy.data.actions if x not in eigene]: bpy.data.actions.remove(ak)
    rest = [o.name for o in neu if o.type != "MESH"]                           # fremde Skelette und Hilfsknoten: am Ende weg (Namen merken – entfernte Objekte darf man nicht mehr anfassen)
    for o in [o for o in neu if o.type == "MESH"]:
        kurz = o.name.split("_", 1)[-1]
        if kurz not in namen: bpy.data.objects.remove(o); continue
        tid, anzeige = namen[kurz]; mw = o.matrix_world.copy(); o.parent = arm; o.matrix_world = mw; o.name = vor + tid; o.data.name = o.name
        for m in o.modifiers:
            if m.type == "ARMATURE": m.object = arm
        px = np.array(next(n.image for n in o.data.materials[0].node_tree.nodes if n.type == "TEX_IMAGE" and "BaseColor" in n.image.name).pixels[:], np.float32).reshape(-1, 4)
        farbe = [int(round(float(x) ** (1 / 2.2) * 255)) for x in px[px[:, :3].max(1) > 0.02, :3].mean(0)]   # mittlere Farbe der (grauen) Haartextur: Bezug zum Einfärben im Spiel
        liste.append({"id": tid, "name": anzeige, "teil": o.name, "gebaut": farbe}); verzeichnis["teile"][o.name] = {"art": "huelle", "platz": "haar" if "haar" in vor else "bart", "bewegungen": []}
    for nm in rest:
        if nm in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[nm])
anhaengen(os.path.join(A, G, "frisuren", "quelle.glb"), FRISUR, "kopf.haar.", verzeichnis["frisuren"])
if G == "mann": anhaengen(os.path.join(A, G, "baerte", "quelle.glb"), BART, "kopf.bart.", verzeichnis["baerte"])
for b in bpy.data.images:                                                    # Körper in voller Spielgröße, Haare und Bärte kleiner
    g = TEX if b.name.startswith("Body") else 512
    if b.size[0] > g: b.scale(g, g); b.pack()
for st in list(KOERPER.values()) + ["gesicht", "hals", "hose"]: verzeichnis["teile"]["koerper." + st] = {"art": "koerper", "platz": None, "bewegungen": []}
if NUR != "teile":
    arm.animation_data.action = bpy.data.actions.get("ruhe")
    ausgeben(os.path.join(ZIEL, FIGUR + ".glb"), [arm] + [o for o in bpy.data.objects if o.type == "MESH"], bewegungen=True)
# Vorschlag, welches Teil von Helden v3 durch welches v4-Teil ersetzt wird (Gegenstände zuordnen: Integration)
verzeichnis["ersetzt"] = {"kopf.helm.eisenwacht": "kopf.helm.plattenpanzer", "ruestung.brust.eisenwacht": "ruestung.brust.plattenpanzer", "ruestung.beine.eisenschienen": "ruestung.beine.plattenpanzer",
    "kopf.helm.jaegerkapuze": "kopf.helm.waldlaeufer", "ruestung.brust.jaeger": "ruestung.brust.waldlaeufer", "ruestung.beine.jaeger": "ruestung.beine.waldlaeufer",
    "kopf.helm.magierkapuze": "kopf.helm.magier", "ruestung.brust.magier": "ruestung.brust.magier", "ruestung.beine.magierrock": "ruestung.beine.magier",
    "kopf.helm.rabe": "kopf.helm.rabenmoor", "ruestung.brust.rabe": "ruestung.brust.rabenmoor", "ruestung.beine.rabe": "ruestung.beine.rabenmoor",
    "kopf.helm.steinvogt": "kopf.helm.gladiator", "ruestung.brust.steinvogt": "ruestung.brust.gladiator", "ruestung.beine.steinvogt": "ruestung.beine.gladiator",
    "kopf.helm.sturmfeder": "kopf.helm.goldadler", "ruestung.brust.sturmfeder": "ruestung.brust.goldadler", "ruestung.beine.sturmfeder": "ruestung.beine.goldadler",
    "kopf.helm.frostschleier": "kopf.helm.frostmagier", "ruestung.brust.frostschleier": "ruestung.brust.frostmagier", "ruestung.beine.frostschleier": "ruestung.beine.frostmagier",
    "ruestung.brust.lederpanzer": "ruestung.brust.trainingsleder", "ruestung.brust.magiepanzer": "ruestung.brust.trainingsrobe", "kopf.helm.fellhaube": "kopf.helm.fellhaube"}
# Vorschlag für gespeicherte Helden: alte Frisur/alter Bart (shared/aussehen.ts) → neue Kennung. Nicht in der Datenbank ändern, sondern beim Laden im Client übersetzen.
verzeichnis["frisur_ersetzt"] = {"mann": {"glatze": "glatze", "militaer": "undercut", "undercut_bun": "knoten", "zerzaust": "stachel", "zopf_eng": "langzopf", "scheitel": "offen"},
                                 "frau": {"glatze": "glatze", "dutt_hoch": "dutt", "wuschel_hoch": "wellen", "pixie": "bob", "zopf_wild": "seitenzopf", "seitenbob": "bob"}}[G]
if G == "mann": verzeichnis["bart_ersetzt"] = {"ohne": "ohne", "stoppeln": "kurz", "vollbart": "vollbart", "hufeisen": "spitzbart", "schnurrbart": "spitzbart", "wikinger": "lang"}
alt = {}
if NUR and os.path.exists(os.path.join(ZIEL, FIGUR + ".json")): alt = json.load(open(os.path.join(ZIEL, FIGUR + ".json")))
if opt.get("set") or opt.get("einzel"): alt = json.load(open(os.path.join(ZIEL, FIGUR + ".json"))); alt["teile"].update({k: v for k, v in verzeichnis["teile"].items() if v.get("datei")}); alt["ersetzt"] = verzeichnis["ersetzt"]; verzeichnis = alt
if NUR == "grund": verzeichnis["teile"] = {**{k: v for k, v in alt.get("teile", {}).items() if v.get("datei")}, **verzeichnis["teile"]}
json.dump(verzeichnis, open(os.path.join(ZIEL, FIGUR + ".json"), "w"), ensure_ascii=False, indent=1)
print("v4_bauen:", FIGUR, len(verzeichnis["teile"]), "Teile,", len(verzeichnis["aktionen"]), "Bewegungen →", ZIEL)
