"""Mythara Fabrik – Helden v4: die starren Teile von Helden v3 (Waffen, Schilde, Umhänge) auf das neue Skelett umsetzen.

  <blender-python> fabrik/v4_waffen.py -- <mann|frau> <held4<g>.glb> <v3-teile entpackt> <ziel-teile-ordner> [nur=<Anfang der id>] [bogen=<quelle.glb>:<id>[,<quelle.glb>:<id>.<stufe> …]]

v3-teile entpackt: die Dateien aus img/figuren-echt3d/base<g>3d.teile/ (waffe.*, schild.*, ruestung.umhang.*), vorher mit
  npx @gltf-transform/cli dequantize <datei> <entpackt>   entpackt (Blender liest Meshopt nicht).
Jede Datei enthält das alte Skelett in Ruhelage und das Teil an seinem Knochen. Daraus wird die Lage in der Welt genommen und umgerechnet:
  Hand rechts/links  ein fester Griff-Rahmen je Hand: Ursprung = Griffpunkt in der Faust, Achse = Waffe, Querrichtung = Handgelenk → Knöchel.
                     v3: aus dem Ritterschwert (rechts) und dem Jagdbogen (links) abgelesen; v4: aus der geschlossenen Faust der Grundfigur
                     (Griffpunkt zwischen erstem und zweitem Fingerglied, Waffenachse entlang der Knöchelreihe, 25° zur Unterarmlinie gekippt).
  Unterarm links     Schilde: Mitte am Handgelenk auf der Außenseite des Unterarms, ab 8,5 cm vom Knochen (so weit, dass Oberarm und Schulter frei bleiben), Buckel nach außen (Entscheidung des Nutzers).
  Brust              Umhänge: Oberkante hinten an den Halsansatz gelegt, auf die Schulterbreite der neuen Figur skaliert.
Ausgabe je Teil: <ziel>/<id>.glb mit einem Knoten, der wie der neue Knochen heißt (RightHand, LeftHand, LeftLowerArm, UpperChest), darunter das Netz –
das Spiel hängt es wie bisher über den Knochennamen an.
"""
import math, os, sys
import bpy
import numpy as np
from mathutils import Matrix, Vector

a_ = sys.argv[sys.argv.index("--") + 1:]; G, GRUND, QUELLE, ZIEL = a_[:4]; opt = dict(x.split("=", 1) for x in a_[4:] if "=" in x); NUR = opt.get("nur", "")
os.makedirs(ZIEL, exist_ok=True); NEIG = 25.0
KNOCHEN = {"hand.R": "RightHand", "hand.L": "LeftHand", "unterarm.L": "LeftLowerArm", "brust": "UpperChest"}

def rahmen(ursprung, x, y):
    """Rahmen aus Ursprung, Hauptachse x und ungefährer Querrichtung y"""
    x = x.normalized(); y = (y - x * y.dot(x)).normalized(); z = x.cross(y); m = Matrix((x, y, z)).transposed().to_4x4(); m.translation = ursprung; return m
def punkte(o): return np.array([tuple(o.matrix_world @ v.co) for v in o.data.vertices])

# ───────────── neue Figur: Knochen in Ruhe, Griff-Rahmen der geschlossenen Faust ─────────────
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=GRUND); arm = next(o for o in bpy.data.objects if o.type == "ARMATURE"); sc = bpy.context.scene
RUHE = {b.name: arm.matrix_world @ b.matrix_local for b in arm.data.bones}; KOPF4 = {b.name: arm.matrix_world @ b.head_local for b in arm.data.bones}
def faust(seite, aktion):
    arm.animation_data_create(); arm.animation_data.action = bpy.data.actions[aktion]; sc.frame_set(int(bpy.data.actions[aktion].frame_range[0])); bpy.context.view_layer.update()
    wk = lambda n: arm.matrix_world @ arm.pose.bones[seite + n].head; hand = arm.matrix_world @ arm.pose.bones[seite + "Hand"].matrix
    b1 = sum([wk(n) for n in ("Index1", "Middle1", "Ring1", "Little1")], Vector()) / 4; b2 = sum([wk(n) for n in ("Index2", "Middle2", "Ring2", "Little2")], Vector()) / 4
    reihe = (wk("Little1") - wk("Index1")).normalized(); laengs = (b1 - wk("Hand")).normalized(); knauf = Matrix.Rotation(math.radians(-NEIG), 3, reihe.cross(laengs).normalized()) @ reihe
    inv = hand.inverted(); r = inv.to_3x3()
    return RUHE[seite + "Hand"] @ rahmen(inv @ (b1 * 0.6 + b2 * 0.4), r @ (-knauf), r @ laengs), RUHE[seite + "Hand"].to_3x3() @ (r @ reihe.cross(laengs).normalized())   # Rahmen in Ruhelage der Welt; Handrücken-Richtung
F4 = {}; F4["hand.R"], _ = faust("Right", "stich"); F4["hand.L"], RUECKEN_L = faust("Left", "ruhe_bogen")
ARMPROBEN = []                                                                 # (Unterarm-Matrix, Schulter, Oberarm, Ellbogen) je Bild – Abstand der Schilde zum Arm
for name in ("ruhe", "gehen", "laufen", "schild_laufen", "block", "stich", "angriff"):
    ak = bpy.data.actions.get(name)
    if not ak: continue
    arm.animation_data.action = ak; f0, f1 = [int(x) for x in ak.frame_range]
    for f in range(f0, f1 + 1, max(1, (f1 - f0) // 12)):
        sc.frame_set(f); bpy.context.view_layer.update(); kp = lambda n: np.array(arm.matrix_world @ arm.pose.bones[n].head)
        ARMPROBEN.append((np.array(arm.matrix_world @ arm.pose.bones["LeftLowerArm"].matrix), kp("LeftShoulder"), kp("LeftUpperArm"), kp("LeftLowerArm")))
arm.animation_data.action = None
for pb in arm.pose.bones: pb.matrix_basis.identity()
def armabstand(Wm, L0):                                                        # kleinster Abstand der Punkte (Ruhelage, am Unterarm) zu Oberarm- und Schulterknochen über alle Bilder
    Lk = np.array(RUHE["LeftLowerArm"].inverted()) @ np.array(Wm) @ L0.T; d = 9.0
    for M, sh, oa, el in ARMPROBEN:
        P = (M @ Lk)[:3].T
        for a_, b_ in ((oa, el), (sh, oa)):
            ab_ = b_ - a_; t = np.clip(((P - a_) @ ab_) / (ab_ @ ab_), 0, 1); d = min(d, float(np.linalg.norm(P - (a_ + np.outer(t, ab_)), axis=1).min()))
    return d
UA4 = (KOPF4["LeftHand"] - KOPF4["LeftLowerArm"]).normalized(); AUSSEN4 = (RUECKEN_L - UA4 * RUECKEN_L.dot(UA4)).normalized()
if AUSSEN4.x < 0: AUSSEN4 = -AUSSEN4                                           # Handrücken-Seite zeigt vom Körper weg (links = +x)
SCHULTER4 = (KOPF4["LeftUpperArm"] - KOPF4["RightUpperArm"]).length
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

# ───────────── altes Teil laden ─────────────
def laden(datei):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    bpy.ops.import_scene.gltf(filepath=os.path.join(QUELLE, datei)); bpy.context.view_layer.update()
    netz = max((o for o in bpy.data.objects if o.type == "MESH"), key=lambda o: len(o.data.vertices)); k = netz.parent
    while k is not None and k.name not in KNOCHEN and (k.parent_bone or "") not in KNOCHEN: k = k.parent
    alt = netz.parent_bone if netz.parent_bone in KNOCHEN else (k.name if k is not None and k.name in KNOCHEN else (k.parent_bone if k is not None else None))
    return netz, alt
def ort(name):
    """Kopf eines alten Knochens in der Welt (Skelett kommt als Leerobjekte oder als Armatur)"""
    if name in bpy.data.objects: return bpy.data.objects[name].matrix_world.to_translation()
    a = next(o for o in bpy.data.objects if o.type == "ARMATURE"); return a.matrix_world @ a.data.bones[name].head_local
def waffenachse(P, bezug):
    """Hauptachse (längste Ausdehnung der Punktwolke), Mitte und Lage entlang der Achse; Vorzeichen: weg vom Bezugspunkt ist die Spitze"""
    c = (P.max(0) + P.min(0)) / 2; _, _, Vt = np.linalg.svd(P - P.mean(0)); ax = Vt[0]; t = (P - c) @ ax
    if abs((np.array(bezug) - c) @ ax - t.max()) < abs((np.array(bezug) - c) @ ax - t.min()): ax = -ax; t = -t
    return c, ax, t
# Der glTF-Export dreht die Achsen eines Leerobjekts anders als die eines Knochens (Objekt: C·M·C⁻¹, Knochen: C·M). Damit der Knoten in der Teil-Datei
# genau so liegt wie der Knochen der Grundfigur, bekommt er die Drehung C (−90° um x) mit – sonst hängt das Teil im Spiel um 90° verdreht an der Hand.
ACHSEN = Matrix.Rotation(math.radians(-90), 4, "X")
F3 = {}
def bezug_rechts():
    netz, _ = laden("waffe.schwert.ritter.glb"); P = punkte(netz); hand = ort("hand.R"); c, ax, t = waffenachse(P, hand)
    bins = np.linspace(t.min(), t.max(), 60); br = [np.ptp((P - c - np.outer(t, ax))[(t >= bins[i]) & (t < bins[i + 1])], axis=0).max() if ((t >= bins[i]) & (t < bins[i + 1])).sum() > 3 else 0 for i in range(59)]
    tp = (bins[int(np.argmax(br))] + bins[int(np.argmax(br)) + 1]) / 2; tk = t.min(); griff = c + ax * ((tp + tk) / 2 * 0.75 + tp * 0.25)   # Griffmitte zwischen Knauf und Parierstange
    F3["hand.R"] = rahmen(Vector(griff), Vector(ax), hand - ort("unterarm.R")); print("v4_waffen: Bezug rechts – Griff", np.round(griff, 3), "Achse", np.round(ax, 2), "Abstand zur alten Hand %.3f" % (Vector(griff) - hand).length)
def bezug_links():
    netz, _ = laden("waffe.bogen.jagd.glb"); P = punkte(netz); hand = ort("hand.L"); ax = np.eye(3)[int(np.argmax(np.ptp(P, axis=0)))]; c = (P.max(0) + P.min(0)) / 2; t = (P - c) @ ax
    if ax[2] < 0: ax = -ax
    mitte = P[np.abs(t) < 0.08 * np.abs(t).max()].mean(0)                    # Griff = Mitte des Bogens
    F3["hand.L"] = rahmen(Vector(mitte), Vector(ax), hand - ort("unterarm.L")); print("v4_waffen: Bezug links – Griff", np.round(mitte, 3), "Achse", np.round(ax, 2), "Abstand zur alten Hand %.3f" % (Vector(mitte) - hand).length)
bezug_rechts(); bezug_links()
F4L = F4["hand.L"].copy()
if (F4L.to_3x3() @ Vector((1, 0, 0))).dot(F3["hand.L"].to_3x3() @ Vector((1, 0, 0))) < 0: F4L = F4L @ Matrix.Rotation(math.pi, 4, "Y")   # Bogen nicht auf den Kopf stellen: gleiche Seite oben wie bisher
F4["hand.L"] = F4L

fertig = 0
for datei in sorted(os.listdir(QUELLE)):
    if not datei.endswith(".glb") or not datei.startswith(NUR) or not datei.startswith(("waffe.", "schild.", "ruestung.umhang.")): continue
    netz, alt = laden(datei); tid = datei[:-4]
    if alt not in KNOCHEN: print("v4_waffen: übersprungen (hängt an", alt, "):", datei); continue
    W3 = netz.matrix_world.copy()
    if alt in ("hand.R", "hand.L"): W4 = F4[alt] @ F3[alt].inverted() @ W3
    elif alt == "unterarm.L":
        P = punkte(netz); c = P.mean(0); _, _, Vt = np.linalg.svd(P - c); n = Vt[2]; h = (P - c) @ n; rad = np.linalg.norm(P - c - np.outer(h, n), axis=1)
        if h[rad < 0.2 * rad.max()].mean() < h[rad > 0.8 * rad.max()].mean(): n = -n   # Buckelseite ist vorn
        ua3 = (ort("hand.L") - ort("unterarm.L")).normalized()
        B3 = rahmen(Vector(c), Vector(n), ua3).inverted() @ W3; L0 = np.array([tuple(v.co) for v in netz.data.vertices])[::4]; L0 = np.c_[L0, np.ones(len(L0))]
        lage = lambda ab, vor: rahmen(KOPF4["LeftHand"] - UA4 * (0.02 - vor) + AUSSEN4 * ab, AUSSEN4, UA4) @ B3
        ziel = float(opt.get("schild_abstand", 0.12)); wahl = None                # Schild schneidet Oberarm und Schulter nicht: Abstand suchen (Nutzer 30.11.)
        for ab in np.arange(0.085, 0.30, 0.015):
            for vor in np.arange(0.0, 0.26, 0.02):
                d = armabstand(lage(ab, vor), L0)
                if d >= ziel and (wahl is None or ab + 0.7 * vor < wahl[0]): wahl = (ab + 0.7 * vor, ab, vor, d)
            if wahl: break
        if wahl is None: wahl = max(((0, ab, vor, armabstand(lage(ab, vor), L0)) for ab in (0.2, 0.25, 0.3) for vor in (0.1, 0.2)), key=lambda x: x[3])
        _, ab, vor, d = wahl; W4 = lage(ab, vor)
        print("v4_waffen: Schild %s – %.3f m vom Knochen, %.2f m zur Hand, Abstand zu Oberarm/Schulter %.3f m" % (tid, ab, vor, d))
    else:
        k = SCHULTER4 / (ort("oberarm.L") - ort("oberarm.R")).length; P = punkte(netz); oben = P[P[:, 2] > P[:, 2].max() - 0.12]   # oberer Rand des Umhangs
        anker = Vector((float((P[:, 0].min() + P[:, 0].max()) / 2), float(oben[:, 1].min()), float(P[:, 2].max())))                  # Mitte, körpernächste Kante, Oberkante
        W4 = Matrix.Translation(KOPF4["Neck"] + Vector((0, 0.085, -0.02))) @ Matrix.Scale(k, 4) @ Matrix.Translation(-anker) @ W3      # Oberkante an den Nacken (hinten am Halsansatz)
    netz.parent = None; netz.matrix_world = W4
    for o in [o for o in bpy.data.objects if o is not netz]: bpy.data.objects.remove(o)
    kn = bpy.data.objects.new(KNOCHEN[alt], None); sc.collection.objects.link(kn); kn.matrix_world = RUHE[KNOCHEN[alt]] @ ACHSEN; bpy.context.view_layer.update()
    netz.parent = kn; netz.matrix_world = W4; netz.name = tid.split(".mobil")[0]
    for st in ("training", "gewoehnlich", "selten", "episch", "legendaer", "mythisch"):
        if netz.name.endswith("." + st): netz.name = netz.name[:-len(st) - 1]
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=os.path.join(ZIEL, datei), export_format="GLB", use_selection=True, export_animations=False, export_image_format="WEBP", export_extras=True, export_yup=True)
    fertig += 1
# ───────────── neuer Bogen mit Spann-Form (ersetzt ein Teil aus v3) ─────────────
if opt.get("bogen"):                                                         # bogen=<quelle.glb>:<id> – Modell für Helden v4: steht aufrecht, Griff im Ursprung, Sehne zum Schützen hin, Form „Draw“ spannt sie
  for eintrag in opt["bogen"].split(","):                                      # mehrere mit Komma; <id> kann auf .<stufe> enden (Datei <id>.<stufe>.glb, Netz heißt <id>)
    quelle, tid = eintrag.rsplit(":", 1); netzname = tid
    for st in ("gewoehnlich", "selten", "episch", "legendaer", "mythisch"):
        if tid.endswith("." + st): netzname = tid[:-len(st) - 1]
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    bpy.ops.import_scene.gltf(filepath=quelle); bpy.context.view_layer.update(); netz = next(o for o in bpy.data.objects if o.type == "MESH")
    kb = netz.data.shape_keys.key_blocks; A_ = np.array([tuple(netz.matrix_world @ v.co) for v in kb[0].data]); B_ = np.array([tuple(netz.matrix_world @ v.co) for v in kb["Draw"].data])
    weg = B_ - A_; i = int(np.linalg.norm(weg, axis=1).argmax()); zug = Vector(weg[i]).normalized()        # Richtung, in die die Sehne gezogen wird (zum Schützen)
    fest = A_[np.linalg.norm(weg, axis=1) < 1e-4]; griff = Vector(fest[np.abs(fest[:, 2] - A_[i, 2]) < 0.06].mean(0)) if len(fest) else Vector((0, 0, A_[i, 2]))
    hoch = Vector(np.eye(3)[int(np.argmax(np.ptp(A_, axis=0)))])
    W4 = F4["hand.L"] @ rahmen(griff, hoch, -zug).inverted() @ netz.matrix_world                           # Griff in die Faust, Bogen entlang der Waffenachse, Sehne zum Unterarm hin
    netz.parent = None; netz.matrix_world = W4
    for o in [o for o in bpy.data.objects if o is not netz]: bpy.data.objects.remove(o)
    kn = bpy.data.objects.new("LeftHand", None); sc.collection.objects.link(kn); kn.matrix_world = RUHE["LeftHand"] @ ACHSEN; bpy.context.view_layer.update(); netz.parent = kn; netz.matrix_world = W4; netz.name = netzname
    netz["sehne"] = {"form": "Draw", "ruhe_m": round(float((Vector(A_[i]) - griff).dot(zug)), 3), "weg_m": round(float(np.linalg.norm(weg[i])), 3)}   # Draw = (Abstand Zughand–Bogenfaust − ruhe_m) / weg_m
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=os.path.join(ZIEL, tid + ".glb"), export_format="GLB", use_selection=True, export_animations=False, export_morph=True, export_image_format="WEBP", export_extras=True, export_yup=True)
    print("v4_waffen: Bogen", tid, "mit Spann-Form", dict(netz["sehne"]))
print("v4_waffen:", fertig, "Teile →", ZIEL)
