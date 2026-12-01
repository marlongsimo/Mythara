"""Mythara Fabrik – Frisuren und Bärte von einer Grundfigur auf eine andere übertragen (z. B. auf einen neuen Grundkörper).

  <blender-python> fabrik/haar_anpassen.py -- <alt.glb> <neu.glb> <ziel.glb> [teile=kopf.haar.,kopf.bart.] [glatt=0.03] [abstand=0.003]

alt.glb   Figur mit den Teilen (Skelett, Körper „koerper“, Teilnetze kopf.haar.* / kopf.bart.*), z. B. basemann3d
neu.glb   neue Figur mit gleichen Knochennamen (Körper „koerper“)
1. Grob: Kopfrahmen (Scheitel, Nasenspitze, Kinn, Breite – aus den Punkten am Kopfknochen) der alten Figur auf den der neuen abbilden.
2. Fein: zu jedem Punkt die nächste Stelle der alten Kopfhaut; derselbe Strahl aus der Kopfmitte trifft die neue Kopfhaut.
   Der Unterschied beider Stellen (über „glatt“ m gemittelt, damit Strähnen ihre Form behalten) verschiebt den Punkt –
   so liegt das Haar auf der neuen Kopfform und behält seinen Abstand zur Haut (mindestens „abstand“ m über der Haut).
3. Gewichte bleiben (gleiche Knochennamen); die Teile hängen am Skelett der neuen Figur.
Ausgabe: Skelett, neuer Körper und alle angepassten Teile als eine glb (wie export3d: Teile heißen wie ihre Ebene).
"""
import math, os, sys
import numpy as np
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

a = sys.argv[sys.argv.index("--") + 1:]; ALT, NEU, ZIEL = a[0], a[1], a[2]; opt = dict(x.split("=", 1) for x in a[3:] if "=" in x)
PRAEFIX = tuple(opt.get("teile", "kopf.haar.,kopf.bart.").split(",")); GLATT = float(opt.get("glatt", 0.03)); ABST = float(opt.get("abstand", 0.003))

def laden(pfad):
    vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=pfad); neu = [o for o in bpy.data.objects if o not in vor]
    return neu, next(o for o in neu if o.type == "ARMATURE"), next(o for o in neu if o.type == "MESH" and o.name.startswith("koerper"))
def kopfhaut(k):
    """Punkte und Flächen des Körpers, die am Kopf hängen (Gewicht > 0,5), in Weltkoordinaten"""
    nm = {g.index: g.name for g in k.vertex_groups}; kg = {i for i, n in nm.items() if n in ("kopf",)}
    am = {v.index for v in k.data.vertices if any(g.group in kg and g.weight > 0.5 for g in v.groups)}
    vs = [k.matrix_world @ v.co for v in k.data.vertices]; fl = [p.vertices[:] for p in k.data.polygons if sum(1 for i in p.vertices if i in am) >= len(p.vertices) - 1]
    return vs, fl, [vs[i] for i in am]
def rahmen(ps):
    top = max(p.z for p in ps); vorn = [p for p in ps if abs(p.x) < 0.02]; nase = min(vorn, key=lambda p: p.y)
    unter = [p for p in vorn if p.z < nase.z - 0.02]; kinn = min(unter, key=lambda p: p.z + 3 * (p.y - nase.y)) if unter else nase
    brx = max(abs(p.x) for p in ps); return Vector((-brx, nase.y, kinn.z)), Vector((brx, max(p.y for p in ps), top))

bpy.ops.wm.read_factory_settings(use_empty=True)
neu_obj, arm_n, k_n = laden(NEU)
for o in [o for o in neu_obj if o.type == "MESH" and o is not k_n]: bpy.data.objects.remove(o)
alt_obj, arm_a, k_a = laden(ALT)
va, fa, pa = kopfhaut(k_a); vn, fn, pn = kopfhaut(k_n)
a0, a1 = rahmen(pa); n0, n1 = rahmen(pn); sk = Vector(((n1 - n0)[i] / max(1e-6, (a1 - a0)[i]) for i in range(3)))
grob = lambda p: Vector(((p[i] - a0[i]) * sk[i] + n0[i] for i in range(3)))
# alte Kopfhaut grob abgebildet; neue Kopfhaut; Kopfmitte der neuen Figur
bva = BVHTree.FromPolygons([grob(p) for p in va], fa); bvn = BVHTree.FromPolygons(vn, fn)
mitte = (n0 + n1) / 2; mitte.y = (n0.y + n1.y) / 2; mitte.z = n0.z + (n1.z - n0.z) * 0.55
teile = [o for o in alt_obj if o.type == "MESH" and o.name.startswith(PRAEFIX)]
for o in teile:
    mw = o.matrix_world.copy(); P = [grob(mw @ v.co) for v in o.data.vertices]; D = []
    for p in P:
        loc, nrm, _, _ = bva.find_nearest(p)
        if loc is None: D.append(Vector()); continue
        r = (loc - mitte); r.normalize(); hit = bvn.ray_cast(mitte, r, 0.5)
        if hit[0] is None: D.append(Vector()); continue
        D.append(hit[0] - loc)
    kd = KDTree(len(P))
    for i, p in enumerate(P): kd.insert(p, i)
    kd.balance()
    neu = []
    for i, p in enumerate(P):
        nb = kd.find_range(p, GLATT); w = [max(1e-3, 1 - d / GLATT) for (_, _, d) in nb]
        d_ = sum((D[j] * wi for (_, j, _), wi in zip(nb, w)), Vector()) / sum(w); q = p + d_
        loc, nrm, _, dist = bvn.find_nearest(q)                                                # nicht in die Haut: mindestens ABST darüber
        if loc is not None and (q - loc).dot(nrm) < ABST: q = loc + nrm * ABST
        neu.append(q)
    mi = mw.inverted()
    for v, q in zip(o.data.vertices, neu): v.co = mi @ q
    for m in o.modifiers:
        if m.type == "ARMATURE": m.object = arm_n
    o.parent = arm_n; o.matrix_parent_inverse.identity(); o.matrix_world = mw
    print(f"haar_anpassen: {o.name} · {len(P)} Punkte")
for o in [o for o in alt_obj if o not in teile]: bpy.data.objects.remove(o)
for x in bpy.data.actions: x.use_fake_user = True
bpy.ops.object.select_all(action="DESELECT"); arm_n.select_set(True); k_n.select_set(True)
for o in teile: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(ZIEL), export_format="GLB", use_selection=True, export_animations=True, export_animation_mode="ACTIONS",
                          export_force_sampling=True, export_skins=True, export_image_format="WEBP")
print(f"haar_anpassen: Maßstab {tuple(round(x, 2) for x in sk)} · {len(teile)} Teile → {ZIEL}")
