"""Mythara Fabrik – Helden v4: die neuen Waffenmodelle des Nutzers (Basis + Prunk) einfärben und an die Hand setzen.

  <blender-python> fabrik/v4_waffen_neu.py -- <mann|frau> <held4<g>.glb> <quellordner> <ziel-teile-ordner> [nur=<id-Anfang>] [einzel=<ordner der Einzelstücke>]

quellordner: enthält Weapon_<Art>_Basis.glb (Training bis legendär) und Weapon_<Art>_Ureisen.glb / _Weltenbaum.glb (mythisch).
Jedes Modell hat ein eigenes Material „…_Tint“ (graue Farbtextur + Leuchtmaske) nur für die Stufenfarbe. Die Stufe wird gesetzt, indem dessen
Grundfarbe und Leuchtfarbe auf die Farbe der Seltenheit im Spiel gestellt werden (realtime/shared/gegenstaende.ts SELTENHEITEN; Entscheidung des Nutzers):
  Training grau · gewöhnlich hell · selten grün · episch blau · legendär orange · mythisch magenta; Leuchten ab episch.
Lage: Modelle stehen aufrecht (glTF +Y), Griff im Ursprung, Klingenbreite entlang X.
  rechte Hand  Klinge/Schaft aus der Daumenseite der Faust, Schneide in Richtung der Knöchel (wie fabrik/v4_waffen.py)
  Armbrust     Schaft nach vorn in Verlängerung der Hand, Oberseite zur Daumenseite
  Bögen        linke Hand, wie der Trainingsbogen (Griff in der Faust, Sehne zum Schützen, Spann-Form „Draw“, extras.sehne)
  Schild       außen am linken Unterarm, Vorderseite nach außen, breite Seite oben; Lage gesucht (fabrik/schild_lage.py): liegt am Unterarm an und schneidet Oberarm und Schulter nicht (#211)
Pfeil und Bolzen der Bögen/Armbrust werden (noch) nicht übernommen: das Spiel kann sie noch nicht ein- und ausblenden.
Dateinamen wie bisher (Kennungen der Gegenstände bleiben): <id>.glb (Grundstufe) und <id>.<stufe>.glb.
"""
import json, math, os, struct, sys
import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import schild_lage
import numpy as np
from mathutils import Matrix, Vector

a_ = sys.argv[sys.argv.index("--") + 1:]; G, GRUND, QUELLE, ZIEL = a_[:4]; opt = dict(x.split("=", 1) for x in a_[4:] if "=" in x); NUR = opt.get("nur", "")
os.makedirs(ZIEL, exist_ok=True); NEIG = 25.0
FARBE = {"training": "#8e8a82", "gewoehnlich": "#b9b4a8", "selten": "#5fcf6a", "episch": "#6f8cff", "legendaer": "#ff9a2e", "mythisch": "#ff4fd8"}
LEUCHT = {"training": 0.0, "gewoehnlich": 0.0, "selten": 0.0, "episch": 0.35, "legendaer": 0.6, "mythisch": 0.9}
STUFEN = ("training", "gewoehnlich", "selten", "episch", "legendaer", "mythisch")
# Kennung → (Modell, Stufe der Datei ohne Zusatz, Art der Befestigung)
FAMILIEN = {
    "waffe.eidschwert": ("Sword", "selten", "hand"), "waffe.schwert.ritter": ("Sword", "training", "hand"),
    "waffe.eiddolch": ("Dagger", "selten", "hand"), "waffe.eidzweihaender": ("Greatsword", "selten", "hand"),
    "waffe.sternbrecher": ("Mace", "selten", "hand"), "waffe.sterndorn": ("Spear", "selten", "hand"),
    "waffe.sternenszepter": ("Staff", "selten", "hand"), "waffe.stab.hirte": ("Staff", "training", "hand"),
    "waffe.holzbeil": ("Axe", "selten", "hand"), "waffe.spitzhacke": ("Pickaxe", "selten", "hand"),
    "waffe.sternarmbrust": ("Crossbow", "selten", "armbrust"),
    "waffe.mondbogen.kurz": ("Shortbow", "selten", "bogen"), "waffe.mondbogen.lang": ("Longbow", "selten", "bogen"),
    "schild.sternen": ("Shield", "selten", "schild"), "schild.rund": ("Shield", "training", "schild"),
}
# Einzelstücke (Modelle des Nutzers 30.11., ohne Stufen, eigene Farben): Kennung → (Modell in einzel=<ordner>, Befestigung)
EINZEL = {
    "waffe.waldsaebel": ("Weapon_Saber_Waldsegen", "hand"), "waffe.echoschneide": ("Weapon_Sword_Echoschneide", "hand"),
    "waffe.klinge_hauptmann": ("Weapon_Sword_GrauerHauptmann", "hand"), "schild.glutstein": ("Weapon_Shield_Glutstein", "schild"),
    "waffe.bogen.hartwig": ("Weapon_Longbow_Hartwig", "bogen"), "waffe.seelenbogen": ("Weapon_Shortbow_Seelenbogen", "bogen"),
    "waffe.lindenstab": ("Weapon_Staff_Lindenstab", "hand"), "waffe.seelenfokus": ("Weapon_Staff_Seelenfokus", "hand"),
    "waffe.rabenfokus": ("Weapon_Staff_Rabenfokus", "fokus"),
    "waffe.waldgottstab": ("Weapon_Staff_Waldgott", "hand"), "waffe.steingolembogen": ("Weapon_Longbow_Steingolem", "bogen"),   # Beute Etappe 2 (03.12.)
    # Nischenwaffen 40–65 (Modelle des Nutzers 3.12., Konzept doku/konzepte/waffen-spezial.md)
    "waffe.speer.wuestenwind": ("Weapon_Spear_Wuestenwind", "hand"), "waffe.steingolemhammer": ("Weapon_Warhammer_Steingolem", "hand"),
    "waffe.sense.mondsichel": ("Weapon_Scythe_Mondsichel", "hand"), "waffe.seelenschnitter": ("Weapon_Glaive_Seelenschnitter", "hand"),
    "waffe.donnerrad": ("Weapon_Chakram_Donnerrad", "ring"), "waffe.buch.arkanum": ("Weapon_Grimoire_Arkanum", "buch"),
    "waffe.bogen.eisenwacht": ("Weapon_Shieldbow_Eisenwacht", "bogen"),                # Schildbogen: Bogen mit Schild am Griffstück, Spann-Form „Draw“ wie die Bögen
    "waffe.messer": ("Weapon_Knife_Messer", "hand"),                         # #221 Schnitzmesser (fabrik/messer_bauen.py)
    # Gaunerei (Big Update 09.12.): Dietrich in vier Stufen, rechte Hand (fabrik/dietrich_bauen.py); „selten“ ohne Zusatz wie beim Holzbeil
    "waffe.dietrich.training": ("Weapon_Lockpick_Training", "hand"), "waffe.dietrich.gewoehnlich": ("Weapon_Lockpick_Gewoehnlich", "hand"),
    "waffe.dietrich": ("Weapon_Lockpick_Selten", "hand"), "waffe.dietrich.episch": ("Weapon_Lockpick_Episch", "hand"),
    "werkstueck.stamm": ("Werkstueck_Stamm", "links"),                       # #221 Stück Stamm zum Schnitzen, linke Hand (fabrik/werkstueck_bauen.py; immer dasselbe, Nutzer 1.12.)               # Nebenhand-Fokus: auf 50 cm verkleinert (Entscheidung des Nutzers), linke Hand
}
FOKUS_LAENGE = 0.50
BUCH_GROESSE = 0.8                                                            # Zauberbuch auf 80 % (offen gut 40 cm breit)
BUCH_VOR = -0.10                                                               # Buch zur Mitte der Handfläche (Richtung Finger) verschoben
BUCH_ABSTAND = 0.09                                                           # Buchrücken so weit über der Handfläche – das Buch schwebt (Nutzer 7.12.)
PRUNK = {"Sword": "Ureisen", "Dagger": "Ureisen", "Greatsword": "Ureisen", "Mace": "Ureisen", "Spear": "Ureisen", "Axe": "Ureisen", "Pickaxe": "Ureisen", "Shield": "Ureisen",
         "Staff": "Weltenbaum", "Crossbow": "Weltenbaum", "Shortbow": "Weltenbaum", "Longbow": "Weltenbaum"}

def lin(h): return [((int(h[i:i + 2], 16) / 255) / 12.92 if int(h[i:i + 2], 16) / 255 <= 0.04045 else ((int(h[i:i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4) for i in (1, 3, 5)]
def rahmen(ursprung, x, y):
    x = x.normalized(); y = (y - x * y.dot(x)).normalized(); z = x.cross(y); m = Matrix((x, y, z)).transposed().to_4x4(); m.translation = ursprung; return m
def punkte(objs): return np.concatenate([np.array([tuple(o.matrix_world @ v.co) for v in o.data.vertices]) for o in objs])

# ───────────── Figur: Knochen in Ruhe, Griff-Rahmen der Faust (wie v4_waffen.py) ─────────────
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=GRUND); arm = next(o for o in bpy.data.objects if o.type == "ARMATURE"); sc = bpy.context.scene
RUHE = {b.name: arm.matrix_world @ b.matrix_local for b in arm.data.bones}; KOPF4 = {b.name: arm.matrix_world @ b.head_local for b in arm.data.bones}
def faust(seite, aktion):
    arm.animation_data_create(); arm.animation_data.action = bpy.data.actions[aktion]; sc.frame_set(int(bpy.data.actions[aktion].frame_range[0])); bpy.context.view_layer.update()
    wk = lambda n: arm.matrix_world @ arm.pose.bones[seite + n].head; hand = arm.matrix_world @ arm.pose.bones[seite + "Hand"].matrix
    b1 = sum([wk(n) for n in ("Index1", "Middle1", "Ring1", "Little1")], Vector()) / 4; b2 = sum([wk(n) for n in ("Index2", "Middle2", "Ring2", "Little2")], Vector()) / 4
    reihe = (wk("Little1") - wk("Index1")).normalized(); laengs = (b1 - wk("Hand")).normalized(); knauf = Matrix.Rotation(math.radians(-NEIG), 3, reihe.cross(laengs).normalized()) @ reihe
    inv = hand.inverted(); r = inv.to_3x3()
    return RUHE[seite + "Hand"] @ rahmen(inv @ (b1 * 0.6 + b2 * 0.4), r @ (-knauf), r @ laengs), RUHE[seite + "Hand"].to_3x3() @ (r @ reihe.cross(laengs).normalized())
F4R, _ = faust("Right", "stich"); F4L, RUECKEN_L = faust("Left", "ruhe_bogen")
arm.animation_data.action = None
for pb in arm.pose.bones: pb.matrix_basis.identity()
UA4 = (KOPF4["LeftHand"] - KOPF4["LeftLowerArm"]).normalized(); AUSSEN4 = (RUECKEN_L - UA4 * RUECKEN_L.dot(UA4)).normalized()
if AUSSEN4.x < 0: AUSSEN4 = -AUSSEN4
# Längsachse des Schilds (breite Seite) in der Schildebene so drehen, dass die breite Seite in allen Schild-Bewegungen möglichst nach oben zeigt
# (Entscheidung des Nutzers: breite Seite nach oben). Geprüft wird die Höhe der Achse über viele Bilder dieser Bewegungen; der schlechteste Fall zählt.
UA_L = RUHE["LeftLowerArm"].to_3x3().inverted()
proben = []; ARMPROBEN = []                                                 # (Unterarm-Matrix, Schulter, Oberarm, Ellbogen) je Bild – für den Abstand des Schilds zum Arm
for name in ("ruhe", "gehen", "laufen", "schild_laufen", "block", "stich", "angriff", "hieb1h", "hieb_kolben", "zauber_stab", "trinken"):
    ak = bpy.data.actions.get(name)
    if not ak: continue
    arm.animation_data.action = ak; f0, f1 = [int(x) for x in ak.frame_range]
    for f in range(f0, f1 + 1, max(1, (f1 - f0) // 12)):
        sc.frame_set(f); bpy.context.view_layer.update(); kp = lambda n: np.array(arm.matrix_world @ arm.pose.bones[n].head)
        M = arm.matrix_world @ arm.pose.bones["LeftLowerArm"].matrix; proben.append(M.to_3x3())
        if name != "trinken": ARMPROBEN.append((np.array(M), kp("LeftShoulder"), kp("LeftUpperArm"), kp("LeftLowerArm"), *schild_lage.hand(arm)))
q0 = AUSSEN4.cross(UA4).normalized()
def hoehe(w):
    v = (q0 * math.cos(math.radians(w)) + UA4 * math.sin(math.radians(w))).normalized(); lv = UA_L @ v
    return min((M @ lv).normalized().z for M in proben)
WINKEL_OK = [w for w in range(0, 360, 4) if hoehe(w) > 0.1]                    # breite Seite in jedem Bild sichtbar oben
WINKEL = max(range(0, 360, 2), key=hoehe)
if not WINKEL_OK: WINKEL_OK = [WINKEL]
SCHILD_OBEN = (q0 * math.cos(math.radians(WINKEL)) + UA4 * math.sin(math.radians(WINKEL))).normalized()
arm.animation_data.action = None
for pb in arm.pose.bones: pb.matrix_basis.identity()
ACHSEN = Matrix.Rotation(math.radians(-90), 4, "X")                            # Knoten wie der Knochen ausrichten (siehe v4_waffen.py)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

def bauen(quelle, tid, stufe, befestigung):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for b in list(bpy.data.images): bpy.data.images.remove(b)
    bpy.ops.import_scene.gltf(filepath=quelle); bpy.context.view_layer.update()
    netze = [o for o in bpy.data.objects if o.type == "MESH" and not o.name.endswith(("_Arrow", "_Bolt"))]
    for o in [o for o in bpy.data.objects if o.type == "MESH" and o not in netze]: bpy.data.objects.remove(o)   # Pfeil/Bolzen vorerst weg
    for b in bpy.data.images:                                                  # Texturen fürs Spiel verkleinern
        g = 1024 if b.size[0] >= 2048 else 512
        if b.size[0] > g: b.scale(g, g)
    bpy.ops.object.select_all(action="DESELECT")
    for o in netze: o.select_set(True)
    bpy.context.view_layer.objects.active = netze[0]
    if len(netze) > 1: bpy.ops.object.join()
    netz = bpy.context.view_layer.objects.active; netz.parent = None; bpy.context.view_layer.update(); W0 = netz.matrix_world.copy()
    if befestigung == "fokus":
        P = punkte([netz]); k = FOKUS_LAENGE / float(np.ptp(P[:, 2])); W0 = Matrix.Scale(k, 4) @ W0   # um den Griff (Ursprung) verkleinern
        W4 = F4L @ rahmen(Vector(), Vector((0, 0, -1)), Vector((1, 0, 0))).inverted() @ W0; knochen = "LeftHand"   # Kopf nach oben (die x-Achse der Bogenfaust zeigt zum kleinen Finger)
    elif befestigung == "links":                                              # Gegenstand in der linken Faust, Längsachse wie der Bogen (waffeL-Richtung), z. B. Werkstück beim Schnitzen
        W4 = F4L @ rahmen(Vector(), Vector((0, 0, 1)), Vector((1, 0, 0))).inverted() @ W0; knochen = "LeftHand"
    elif befestigung == "ring":                                               # Wurfring: Faust am Mittelsteg (Steg entlang X), Ring quer zum Unterarm
        W4 = F4R @ rahmen(Vector(), Vector((1, 0, 0)), Vector((0, 1, 0))).inverted() @ W0; knochen = "RightHand"
    elif befestigung == "buch":                                               # Zauberbuch offen auf der rechten Handfläche (Nutzer 3.12.: der Zauber kommt aus dem Buch): Buchrücken (Y) in Fingerrichtung, Seiten (+Z) weg von der Handfläche
        W4 = F4R @ Matrix.Translation((0, BUCH_VOR, BUCH_ABSTAND)) @ Matrix.Scale(BUCH_GROESSE, 4) @ W0; knochen = "RightHand"
    elif befestigung == "hand":
        W4 = F4R @ rahmen(Vector(), Vector((0, 0, 1)), Vector((1, 0, 0))).inverted() @ W0; knochen = "RightHand"
    elif befestigung == "armbrust":
        P = punkte([netz]); ys = P[:, 1]; lo, hi = ys.min(), ys.max(); vorn_minus = np.ptp(P[ys < lo + 0.2 * (hi - lo), 0]) > np.ptp(P[ys > hi - 0.2 * (hi - lo), 0])
        vorn = Vector((0, -1, 0)) if vorn_minus else Vector((0, 1, 0))       # vorn ist, wo die Bogenarme sitzen (größte Breite)
        x4 = F4R.to_3x3() @ Vector((1, 0, 0)); y4 = F4R.to_3x3() @ Vector((0, 1, 0))
        W4 = rahmen(F4R.translation, y4, x4) @ rahmen(Vector(), vorn, Vector((0, 0, 1))).inverted() @ W0; knochen = "RightHand"
    elif befestigung == "bogen":
        kb = netz.data.shape_keys.key_blocks; A_ = np.array([tuple(netz.matrix_world @ v.co) for v in kb[0].data]); B_ = np.array([tuple(netz.matrix_world @ v.co) for v in kb["Draw"].data])
        weg = B_ - A_; i = int(np.linalg.norm(weg, axis=1).argmax()); zug = Vector(weg[i]).normalized()
        griff = Vector((0, 0, 0)); hoch = Vector(np.eye(3)[int(np.argmax(np.ptp(A_, axis=0)))])
        W4 = F4L @ rahmen(griff, hoch, -zug).inverted() @ W0; knochen = "LeftHand"
        netz["sehne"] = {"form": "Draw", "ruhe_m": round(float((Vector(A_[i]) - griff).dot(zug)), 3), "weg_m": round(float(np.linalg.norm(weg[i])), 3)}
    else:
        P = punkte([netz]); c0 = P.mean(0); _, _, Vt = np.linalg.svd(P - c0); n = Vt[2]; h = (P - c0) @ n; rad = np.linalg.norm(P - c0 - np.outer(h, n), axis=1)
        if h[rad < 0.2 * rad.max()].mean() < h[rad > 0.8 * rad.max()].mean(): n = -n   # Buckel/Wölbung ist vorn
        oben = Vector((0, 0, 1)); B0 = rahmen(Vector(c0), Vector(n), oben).inverted() @ W0; knochen = "LeftLowerArm"
        L0 = np.array([tuple(v.co) for v in netz.data.vertices]); L0 = np.c_[L0, np.ones(len(L0))]
        basis = lambda w: ((q0 * math.cos(math.radians(w)) + UA4 * math.sin(math.radians(w))).normalized(), B0)
        W4, werte = schild_lage.suchen(rahmen, L0, basis, RUHE["LeftLowerArm"], KOPF4, UA4, AUSSEN4, ARMPROBEN, winkel=WINKEL_OK[::2], hoehe=hoehe, bvh=schild_lage.flaeche(netz))
        print("v4_waffen_neu: Schild", tid, stufe or "", werte); netz["schild_lage"] = werte
    netz.matrix_world = W4
    kn = bpy.data.objects.new(knochen, None); sc.collection.objects.link(kn); kn.matrix_world = RUHE[knochen] @ ACHSEN; bpy.context.view_layer.update()
    netz.parent = kn; netz.matrix_world = W4; netz.name = tid
    bpy.ops.object.select_all(action="SELECT")
    datei = tid + ("" if stufe is None or stufe == FAMILIEN[tid][1] else "." + stufe) + ".glb"
    bpy.ops.export_scene.gltf(filepath=os.path.join(ZIEL, datei), export_format="GLB", use_selection=True, export_animations=False, export_morph=True, export_image_format="WEBP", export_extras=True, export_yup=True)
    if stufe: faerben(os.path.join(ZIEL, datei), stufe)
    return datei

def faerben(pfad, stufe):
    """Stufenfarbe direkt im glTF setzen (der Exporter übernimmt Farb-Knoten nicht): Tint-Material baseColorFactor = Farbe, emissiveFactor = Farbe × Leuchtstärke"""
    b = open(pfad, "rb").read(); n = struct.unpack("<I", b[12:16])[0]; j = json.loads(b[20:20 + n]); c, k = lin(FARBE[stufe]), LEUCHT[stufe]
    for m in j["materials"]:
        if "_Tint" not in m["name"]: continue
        m.setdefault("pbrMetallicRoughness", {})["baseColorFactor"] = [*c, 1.0]; m["emissiveFactor"] = [x * k for x in c]
        m.setdefault("extensions", {})["KHR_materials_emissive_strength"] = {"emissiveStrength": 3.0}
    j["extensionsUsed"] = sorted(set(j.get("extensionsUsed", [])) | {"KHR_materials_emissive_strength"})
    t = json.dumps(j, ensure_ascii=False, separators=(",", ":")).encode(); t += b" " * ((4 - len(t) % 4) % 4); neu = b[:12] + struct.pack("<I", len(t)) + b"JSON" + t + b[20 + n:]
    open(pfad, "wb").write(neu[:8] + struct.pack("<I", len(neu)) + neu[12:])

fertig = []
for tid, (modell, grund, bef) in FAMILIEN.items():
    if not tid.startswith(NUR): continue
    stufen = {grund} | {s for s in STUFEN if os.path.exists(os.path.join(ZIEL, f"{tid}.{s}.glb"))} | ({"gewoehnlich", "episch", "legendaer", "mythisch"} if grund == "selten" else set())
    for st in sorted(stufen, key=STUFEN.index):
        q = os.path.join(QUELLE, f"Weapon_{modell}_{PRUNK[modell] if st == 'mythisch' else 'Basis'}.glb")
        fertig.append(bauen(q, tid, st, bef))
if opt.get("einzel"):
    for tid, (modell, bef) in EINZEL.items():
        if tid.startswith(NUR): fertig.append(bauen(os.path.join(opt["einzel"], modell + ".glb"), tid, None, bef))
print("v4_waffen_neu:", len(fertig), "Dateien →", ZIEL); print("v4_waffen_neu:", " ".join(fertig))
