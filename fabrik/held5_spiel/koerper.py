"""Held v5 fürs Spiel: Körper + Grundkleidung (als koerper.rumpf/hose/fuesse, verschwindet unter Rüstung über 'verdeckt')
+ Frisuren/Bärte (kopf.haar.*/kopf.bart.*, im Spiel ein-/ausgeblendet) + 50 Bewegungen, ein Skelett. Texturen 1024."""
import bpy, sys, os, glob
A = sys.argv[sys.argv.index("--") + 1:]; G, H5, AUS = A[0], A[1], A[2]
FARBE = A[3] if len(A) > 3 else "leinen"

HALB = bool(os.environ.get("HALB"))
SCHONEN = {"koerper.kopf": 0.7, "koerper.haende": 0.7, "koerper.augen": 1.0}
def halbieren(o, r=None):
    r = SCHONEN.get(o.name, 0.5) if r is None else r
    if r >= 1.0: return
    m = o.modifiers.new("halb", "DECIMATE"); m.ratio = r; m.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = o
    while o.modifiers[0].name != "halb": bpy.ops.object.modifier_move_up(modifier="halb")
    bpy.ops.object.modifier_apply(modifier="halb")
bpy.ops.wm.read_factory_settings(use_empty=True)
def imp(f):
    vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f)
    neu = [o for o in bpy.data.objects if o not in vor]
    weg = [o for o in neu if o.name.startswith("Icosphere") or (o.type == "MESH" and not any(m.type == "ARMATURE" for m in o.modifiers))]
    for o in weg: bpy.data.objects.remove(o)
    return [o for o in bpy.data.objects if o not in vor]
neu = imp(f"{H5}/animationen/animationen_{G}.glb")
arm = [o for o in neu if o.type == "ARMATURE"][0]; arm.name = "held5" + G
def binden(objs, umbenennen):
    namen = [o.name for o in objs]
    for o in [o for o in objs if o.type == "MESH"]:
        n = umbenennen(o)
        if n is None: bpy.data.objects.remove(o); continue
        mw = o.matrix_world.copy(); o.parent = arm; o.matrix_world = mw
        for m in o.modifiers:
            if m.type == "ARMATURE": m.object = arm
        o.name = n; o.data.name = n
    for n in namen:
        o = bpy.data.objects.get(n)
        if o is not None and o.type != "MESH" and o is not arm: bpy.data.objects.remove(o)
# Körper: Rumpf/Hose/Füße fallen weg (Grundkleidung liegt immer darüber)
K = {"augen": "koerper.augen", "augenbrauen": "koerper.brauen", "koerper.kopf": "koerper.kopf", "koerper.hals": "koerper.hals", "koerper.haende": "koerper.haende"}
binden(imp(f"{H5}/koerper/koerper_{G}.glb"), lambda o: K.get(o.name))
for o in bpy.data.objects:
    if o.type == "MESH":
        for ms in o.material_slots:
            if ms.material and ms.material.name.startswith("MI_Regular"): ms.material.name = "Body"
# Grundkleidung
GK = {"oberkoerper": "koerper.rumpf", "unterkoerper": "koerper.hose", "schuhe": "koerper.fuesse"}
binden(imp(f"{H5}/grundkleidung/{G}/ruestung_grundkleidung_{G}.glb"), lambda o: GK.get(o.name.split(".")[0]))
alb = bpy.data.images.load(f"{H5}/grundkleidung/{G}/farben/albedo_{FARBE}.jpg")
for o in bpy.data.objects:
    if o.name in GK.values():
        for ms in o.material_slots:
            for nd in ms.material.node_tree.nodes:
                if nd.type == "TEX_IMAGE" and nd.image and "albedo" in nd.image.name: nd.image = alb
        o.material_slots[0].material.name = "grundkleidung"
# Frisuren und Bärte
for f in sorted(glob.glob(f"{H5}/haare/{G}/frisur_*.glb")) + sorted(glob.glob(f"{H5}/haare/{G}/bart_*.glb")):
    b = os.path.basename(f)[:-4]; art, nm = b.split("_", 1)
    binden(imp(f), lambda o, art=art, nm=nm: ("kopf.haar." if art == "frisur" else "kopf.bart.") + nm)
for o in list(bpy.data.objects):
    if o.type == "ARMATURE" and o is not arm: bpy.data.objects.remove(o)
GROESSE = 512 if HALB else 1024
if HALB:
    for o in [o for o in bpy.data.objects if o.type == "MESH"]: halbieren(o)
for im in bpy.data.images:
    if im.size[0] > GROESSE: im.scale(GROESSE, GROESSE)
bpy.ops.object.select_all(action="DESELECT")
for o in bpy.data.objects: o.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.export_scene.gltf(filepath=AUS, export_format="GLB", use_selection=True, export_skins=True, export_animations=True,
    export_animation_mode="ACTIONS", export_apply=False, export_image_format="JPEG", export_jpeg_quality=88, export_def_bones=False)
tris = {}
for o in bpy.data.objects:
    if o.type == "MESH": o.data.calc_loop_triangles(); tris[o.name] = len(o.data.loop_triangles)
print("TEILE", tris); print("AKTIONEN", len(bpy.data.actions)); print("FERTIG", os.path.getsize(AUS) // 1024, "KB")
