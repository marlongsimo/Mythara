"""Mythara Fabrik – Die alte Unke (Boss am alten Wehr, #193) aus der geriggten Riesenkröte (gegner.riesenkroete v001):
größer, dunkler und olivbraun, mit Hornstacheln über Rücken und Kopf und kleinen Pilzen auf dem Rücken (wie auf dem alten Bild img/echtzeit/unke.webp).
Stacheln und Pilze werden mit dem Körper verschmolzen und hängen fest am Rumpf- bzw. Kopfknochen – sie bewegen sich mit.

  <blender-python> fabrik/alte_unke.py -- <figur.blend der Riesenkröte> <ziel.blend> [gross=1.35] [flaechen=16000]
Danach: fabrik/export3d.py <ziel.blend> <alte_unke3d.glb> flaechen=12000 textur=1024 webp
Bewegungen wie die Riesenkröte: ruhe, gehen (= springen), springen, zunge (Angriff), tod.
"""
import math, random, sys
import bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

a_ = sys.argv[sys.argv.index("--") + 1:]; quelle, ziel = a_[0], a_[1]; opt = dict(x.split("=", 1) for x in a_[2:] if "=" in x)
GROSS = float(opt.get("gross", 1.35)); random.seed(11)
bpy.ops.wm.open_mainfile(filepath=quelle)
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE"); k = bpy.data.objects["koerper"]
n = len(k.data.polygons); z = int(opt.get("flaechen", 16000))                                     # erst verkleinern (wie alte_figur_export.py)
if n > z:
    bpy.context.view_layer.objects.active = k; m = k.modifiers.new("weniger", "DECIMATE"); m.ratio = z / n
    bpy.ops.object.modifier_move_to_index(modifier="weniger", index=0); bpy.ops.object.modifier_apply(modifier="weniger")
farbe = k.data.color_attributes.active_color; FN = farbe.name; DOM = farbe.domain
# Farben: die der Riesenkröte, etwas dunkler und wärmer (älter)
for i, c in enumerate(farbe.data):
    r, g, b, a = c.color; c.color = (r * 0.8, g * 0.76, b * 0.55, a)
bvh = BVHTree.FromObject(k, bpy.context.evaluated_depsgraph_get())
def oberflaeche(x, y):
    t = bvh.ray_cast(Vector((x, y, 3)), Vector((0, 0, -1)))
    return (t[0], t[1]) if t[0] else (None, None)
teile = []
def kegel(ort, normale, r, h, col, kn):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=r, radius2=0, depth=h)
    me = bpy.data.meshes.new("s"); bm.to_mesh(me); o = bpy.data.objects.new("s", me); bpy.context.collection.objects.link(o)
    rich = (normale * 0.7 + Vector((0, 0.25, 0.6))).normalized(); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(rich)
    o.location = ort + rich * (h * 0.4); teile.append((o, col, kn))
def pilz(ort, r, col_hut, col_stiel, kn):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=r * 0.35, radius2=r * 0.3, depth=r * 1.2)
    me = bpy.data.meshes.new("p"); bm.to_mesh(me); o = bpy.data.objects.new("p", me); bpy.context.collection.objects.link(o); o.location = ort + Vector((0, 0, r * 0.5)); teile.append((o, col_stiel, kn))
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=r)
    for v in bm.verts: v.co.z = max(v.co.z, -0.1 * r) * 0.6
    me = bpy.data.meshes.new("h"); bm.to_mesh(me); o = bpy.data.objects.new("h", me); bpy.context.collection.objects.link(o); o.location = ort + Vector((0, 0, r * 1.15)); teile.append((o, col_hut, kn))
HORN, HUT, STIEL = (0.16, 0.11, 0.06, 1), (0.5, 0.22, 0.06, 1), (0.62, 0.56, 0.42, 1)
for i in range(26):                                                                              # Stacheln: Rücken (rumpf) und Kopf
    x = random.uniform(-0.45, 0.45); y = random.uniform(-0.6, 0.45)
    p, nrm = oberflaeche(x, y)
    if p is None or p.z < 0.55: continue
    kegel(p, nrm, random.uniform(0.025, 0.045), random.uniform(0.09, 0.2), HORN, "kopf" if y < -0.35 else "rumpf")
for x, y, r in ((0.18, 0.1, 0.09), (-0.12, 0.2, 0.075), (0.05, 0.32, 0.1), (-0.25, -0.05, 0.065), (0.3, 0.25, 0.06)):  # Pilze auf dem Rücken
    p, nrm = oberflaeche(x, y)
    if p is not None: pilz(p, r, HUT, STIEL, "rumpf")
for o, col, kn in teile:                                                                          # Farbe, Gewicht 1 am Knochen, mit dem Körper verschmelzen
    ca = o.data.color_attributes.new(FN, "BYTE_COLOR" if farbe.data_type == "BYTE_COLOR" else "FLOAT_COLOR", DOM)
    for c in ca.data: c.color = col
    vg = o.vertex_groups.new(name=kn); vg.add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
    o.data.materials.append(k.data.materials[0])
bpy.ops.object.select_all(action="DESELECT")
for o, _, _ in teile: o.select_set(True)
k.select_set(True); bpy.context.view_layer.objects.active = k; bpy.ops.object.join()
print(f"alte_unke: {len(teile)} Stacheln/Pilzteile, Körper {len(k.data.polygons)} Flächen")
arm.scale = (GROSS, GROSS, GROSS); bpy.context.view_layer.objects.active = arm                  # größer: Skelett samt Körper skalieren und anwenden
bpy.ops.object.select_all(action="DESELECT"); arm.select_set(True); k.select_set(True); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
s = bpy.data.actions["springen"].copy(); s.name = "gehen"; s.use_fake_user = True; s["schleife"] = True
bpy.ops.wm.save_as_mainfile(filepath=ziel); print("alte_unke:", ziel)
