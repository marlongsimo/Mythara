"""Mythara Fabrik – Halsansatz an eine Baukasten-Grundfigur setzen: unter dem Hals (koerper.hals) ein Kegel bis in die Schultern.

  <blender-python> fabrik/halsansatz.py -- <grundfigur.glb> <ziel.glb> [tiefe=0.08] [breit=1.6] [tief_y=1.35]

Unter Oberteilen ist der Rumpf ausgeblendet. Der Hals des Kopfmoduls endet kurz unter dem Kinn, darunter sah man bei weiten Kragen
(Kapuzen, Roben) ins leere Innere der Rüstung. Der Kegel setzt den Hals nach unten fort und wird breiter (breit× in x, tief_y× in y),
damit er die Öffnung füllt. Er gehört zu koerper.hals (wird nie ausgeblendet), nimmt die Hautfarbe des Halses
(UV eines Hautpunkts vorn am Hals) und hängt oben am Halsknochen, unten an der Brust. Unter dem eigenen Hemd des Körpers liegt er verdeckt.
"""
import math, os, sys
import bpy, bmesh
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

a = sys.argv[sys.argv.index("--") + 1:]; Q, Z = a[0], a[1]; opt = dict(x.split("=", 1) for x in a[2:] if "=" in x)
TIEFE, BREIT, TIEF_Y = float(opt.get("tiefe", 0.08)), float(opt.get("breit", 1.6)), float(opt.get("tief_y", 1.35))
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=Q)
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE"); h = bpy.data.objects["koerper.hals"]
P = np.array([tuple(h.matrix_world @ v.co) for v in h.data.vertices]); z0 = P[:, 2].min()
ring = P[(P[:, 2] > z0 + 0.03) & (P[:, 2] < z0 + 0.06)]   # Hals oberhalb des flachen Ansatzes: rund
cx, cy = ring[:, 0].mean(), (ring[:, 1].min() + ring[:, 1].max()) / 2
rx, ry = (ring[:, 0].max() - ring[:, 0].min()) / 2, (ring[:, 1].max() - ring[:, 1].min()) / 2
print("halsansatz: Halsunterkante z %.3f, Mitte (%.3f, %.3f), Radien %.3f × %.3f" % (z0, cx, cy, rx, ry))
N_U = 20; RINGE = [(z0 + 0.02, 0.92, 0.92), (z0 - TIEFE * 0.35, 1 + (BREIT - 1) * 0.45, 1 + (TIEF_Y - 1) * 0.45), (z0 - TIEFE, BREIT, TIEF_Y)]
bm = bmesh.new(); vs = []
for z, fx, fy in RINGE:
    vs.append([bm.verts.new((cx + rx * fx * math.cos(2 * math.pi * i / N_U), cy + ry * fy * math.sin(2 * math.pi * i / N_U), z)) for i in range(N_U)])
for r in range(len(RINGE) - 1):
    for i in range(N_U):
        j = (i + 1) % N_U; bm.faces.new((vs[r][i], vs[r + 1][i], vs[r + 1][j], vs[r][j]))
bm.normal_update()
for f in bm.faces:                                                                                   # Normalen nach außen
    if (f.calc_center_median() - Vector((cx, cy, f.calc_center_median().z))).dot(f.normal) < 0: f.normal_flip()
me = bpy.data.meshes.new("halsansatz"); bm.to_mesh(me); bm.free()
k = bpy.data.objects.new("halsansatz", me); bpy.context.scene.collection.objects.link(k)
# UV vom nächsten Halspunkt (Haut des Halses), Material des Halses
hu = h.data.uv_layers.active.data; uvp = {}
for p in h.data.polygons:
    for li in p.loop_indices: uvp[h.data.loops[li].vertex_index] = tuple(hu[li].uv)
band = [v for v in h.data.vertices if z0 + 0.03 < (h.matrix_world @ v.co).z < z0 + 0.06]          # nur Haut weiter oben am Hals (ganz unten liegt beim Mann schon der Hemdkragen)
kd = KDTree(len(band))
for v in band: w_ = h.matrix_world @ v.co; kd.insert(Vector((w_.x, w_.y, 0)), v.index)
kd.balance(); uv = me.uv_layers.new(name=h.data.uv_layers.active.name).data
_, idx0, _ = kd.find(Vector((cx, cy - ry, 0)))                                                     # ein Hautpunkt vorn am Hals: glatt, ohne gestreckte Textur
for p in me.polygons:
    for li in p.loop_indices: uv[li].uv = uvp.get(idx0, (0.5, 0.5))
for m in h.data.materials: me.materials.append(m)
# Gewichte: oben Hals, unten Brust
g_hals, g_brust = k.vertex_groups.new(name="hals"), k.vertex_groups.new(name="brust")
for v in me.vertices:
    t = min(1.0, max(0.0, (z0 + 0.02 - v.co.z) / (TIEFE + 0.02))); g_hals.add([v.index], 1 - t, "REPLACE")
    if t > 0: g_brust.add([v.index], t, "REPLACE")
for g in h.vertex_groups:
    if g.name not in k.vertex_groups: k.vertex_groups.new(name=g.name)
k.matrix_world = h.matrix_world.copy(); k.data.transform(h.matrix_world.inverted())               # gleiche Lage wie der Hals, dann zusammenfügen
bpy.ops.object.select_all(action="DESELECT"); h.select_set(True); k.select_set(True); bpy.context.view_layer.objects.active = h; bpy.ops.object.join()
print("halsansatz: %d Flächen an koerper.hals" % (N_U * (len(RINGE) - 1)))
for x in bpy.data.actions: x.use_fake_user = True
arm.animation_data_create(); arm.animation_data.action = bpy.data.actions.get("ruhe")
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=os.path.abspath(Z), export_format="GLB", use_selection=True, export_animations=True, export_animation_mode="ACTIONS",
                          export_force_sampling=True, export_frame_range=False, export_skins=True, export_yup=True, export_image_format="WEBP", export_extras=True)
print("halsansatz:", Z)
