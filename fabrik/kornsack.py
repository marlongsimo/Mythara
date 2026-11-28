"""Mythara Fabrik – Kornsack (Übungsgegner im Kornspeicher, #193): bauchiger Jutesack (≈ 0,75 m), oben abgebunden mit Strick,
ein paar Körner am Boden. Steht fest (tempo 0), greift nicht an. Ersetzt das flache Bild img/echtzeit/kornsack.webp.

  <blender-python> fabrik/kornsack.py -- <ziel.blend>
Danach: fabrik/export3d.py <ziel.blend> <kornsack3d.glb> echtzeit=1
Bewegungen: ruhe (sackt leicht nach, Zipfel wippt) · treffer (wird eingedrückt und federt zurück) · tod (fällt um und läuft aus)
Knochen: wurzel – sack – zipfel. Gesicht nach -y, oben +z.
"""
import json, math, os, random, sys
import bpy, bmesh
from mathutils import Quaternion, Vector

ZIEL = sys.argv[sys.argv.index("--") + 1]; random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, c, r=0.9):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*[(x / 255) ** 2.2 for x in c], 1); b.inputs["Roughness"].default_value = r; return m
JUTE, STRICK, KORN, FLICKEN = mat("jute", (176, 128, 70)), mat("strick", (120, 92, 52)), mat("korn", (214, 178, 96)), mat("flicken", (140, 98, 52))
teile = []
def netz(bm, m, kn, ort=(0, 0, 0)):
    me = bpy.data.meshes.new(kn); bm.to_mesh(me); o = bpy.data.objects.new(kn, me); bpy.context.collection.objects.link(o)
    o.location = ort; o.data.materials.append(m); teile.append((o, kn)); return o
# Sack: Kugel, unten abgeflacht, oben zum Hals zusammengezogen, mit Falten
bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=14, radius=0.3)
for v in bm.verts:
    z = v.co.z / 0.3; w = math.atan2(v.co.y, v.co.x)
    eng = 1.0 - 0.72 * max(0.0, z - 0.35) / 0.65                                                   # Hals oben
    falte = 1.0 + 0.04 * math.sin(7 * w + 2 * z) * (1 - abs(z))
    v.co.x *= eng * falte * 1.05; v.co.y *= eng * falte * 0.92; v.co.z = max(-0.24, v.co.z) * 1.05 + 0.27
netz(bm, JUTE, "sack")
bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=0.075, radius2=0.11, depth=0.14)  # Zipfel über dem Strick
for v in bm.verts: v.co.x += 0.012 * math.sin(v.co.z * 40)
netz(bm, JUTE, "zipfel", (0, 0, 0.66))
bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=0.085, radius2=0.085, depth=0.035); netz(bm, STRICK, "zipfel", (0, 0, 0.6))  # Strick
bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
for v in bm.verts: v.co.x *= 0.16; v.co.y *= 0.01; v.co.z *= 0.13
o = netz(bm, FLICKEN, "sack", (0.05, -0.282, 0.3)); o.rotation_euler = (0.0, 0.1, 0.0)                # aufgenähter Flicken vorn
for i in range(14):                                                                               # Körner am Boden
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=5, v_segments=3, radius=0.012)
    a = random.uniform(0, 2 * math.pi); r = random.uniform(0.3, 0.42); o = netz(bm, KORN, "wurzel", (r * math.cos(a), r * math.sin(a), 0.008)); o.scale = (1, 1.6, 0.6)
# Skelett
arm = bpy.data.objects.new("skelett", bpy.data.armatures.new("skelett")); bpy.context.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT")
KN = {"wurzel": ((0, 0, 0), (0, 0, 0.1), None), "sack": ((0, 0, 0.02), (0, 0, 0.55), "wurzel"), "zipfel": ((0, 0, 0.55), (0, 0, 0.75), "sack")}
for n, (k, e, el) in KN.items(): b = arm.data.edit_bones.new(n); b.head = Vector(k); b.tail = Vector(e)
for n, (k, e, el) in KN.items():
    if el: arm.data.edit_bones[n].parent = arm.data.edit_bones[el]
bpy.ops.object.mode_set(mode="OBJECT")
for o, kn in teile:
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.select_set(False)
    o.vertex_groups.new(name=kn).add(list(range(len(o.data.vertices))), 1.0, "REPLACE")
bpy.ops.object.select_all(action="DESELECT")
for o, _ in teile: o.select_set(True)
bpy.context.view_layer.objects.active = teile[0][0]; bpy.ops.object.join(); k = bpy.context.object; k.name = "koerper"
k["ebene"] = "koerper"; k["art"] = "koerper"; k["bewegungen"] = "[]"; bpy.ops.object.shade_smooth()
k.parent = arm; mod = k.modifiers.new("skelett", "ARMATURE"); mod.object = arm
# Bewegungen
PB = arm.pose.bones
for b in PB: b.rotation_mode = "QUATERNION"
X, Y = Vector((1, 0, 0)), Vector((0, 1, 0))
def nullen():
    for b in PB: b.rotation_quaternion = (1, 0, 0, 0); b.scale = (1, 1, 1); b.location = (0, 0, 0)
def dreh(n, achse, g): PB[n].rotation_quaternion = Quaternion(achse, math.radians(g)) @ PB[n].rotation_quaternion
s_ = lambda t, f=1.0, ph=0.0: math.sin(2 * math.pi * (f * t + ph))
def ruhe(t): PB["sack"].scale = (1 + 0.015 * s_(t), 1 + 0.015 * s_(t), 1 - 0.02 * s_(t)); dreh("zipfel", Y, 6 * s_(t, 1, 0.2))
def treffer(t):
    w = math.sin(math.pi * t) * math.exp(-1.5 * t); PB["sack"].scale = (1 + 0.12 * w, 1 + 0.12 * w, 1 - 0.16 * w); dreh("sack", X, -10 * w); dreh("zipfel", X, 25 * w)
def tod(t):
    f = min(1.0, t / 0.6); g = f * f * (3 - 2 * f); dreh("sack", X, -80 * g); PB["sack"].scale = (1 + 0.25 * g, 1, 1 - 0.35 * g); dreh("zipfel", X, -30 * g)
BW = {"ruhe": (ruhe, 16, 8, True, {}), "treffer": (treffer, 8, 14, False, {}), "tod": (tod, 12, 12, False, {"halten": 11})}
arm.animation_data_create()
for name, (fn, n, rate, schleife, mehr) in BW.items():
    a = bpy.data.actions.new(name); a.use_fake_user = True; arm.animation_data.action = a; kk = n + 1 if schleife else n
    for i in range(kk):
        nullen(); fn(i / n if schleife else i / (n - 1))
        for b in PB: b.keyframe_insert("rotation_quaternion", frame=i + 1, group=b.name); b.keyframe_insert("scale", frame=i + 1, group=b.name)
    a["bilder"] = kk; a["rate"] = rate; a["schleife"] = schleife; a["mehr"] = json.dumps(mehr); print("Bewegung:", name, kk, "Bilder")
arm.animation_data.action = bpy.data.actions["ruhe"]; bpy.context.scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(ZIEL)); print("geschrieben:", ZIEL)
