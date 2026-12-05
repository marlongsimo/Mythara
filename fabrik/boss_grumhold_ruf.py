"""Mythara Fabrik – Grumhold v002: Bewegung „ruf“ ergänzen (Brüllen, dann beide Fäuste auf den Boden; Wächter-Ruf bei halbem Leben).

  <blender-python> fabrik/boss_grumhold_ruf.py -- <quelle.glb> <ziel.glb> [<vorschau.png>]

Die sieben vorhandenen Bewegungen bleiben unverändert; „ruf“ (56 Bilder bei 24/s, ≈ 2,3 s) kommt als achte dazu. Das Modell schaut nach −Y (Blender), Z oben.
Drehungen sind in Weltachsen angegeben (rx = Vorbeugen bei aufrechten Knochen, ry = Arme zur Seite) und werden mit der Ruhelage des Knochens in dessen Achsen umgerechnet.
"""
import bpy, sys, math
from mathutils import Euler, Matrix
A = sys.argv[sys.argv.index("--") + 1:]; QUELLE, ZIEL = A[0], A[1]; VOR = A[2] if len(A) > 2 else None
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=QUELLE)
ar = next(o for o in bpy.data.objects if o.type == "ARMATURE"); sc = bpy.context.scene; sc.render.fps = 24
for o in bpy.data.objects:
    if o.type == "MESH": o.hide_render = False
# Schlüsselbilder: Bild → {Knochen: (rx, ry, rz) in Grad, Weltachsen}
D = math.radians
SCHLAG = [
 (1,  {}),
 (11, {"brust": (-20, 0, 0), "bauch": (-8, 0, 0), "hals": (-14, 0, 0), "kiefer": (38, 0, 0),
       "oberarm.L": (-35, -115, 0), "oberarm.R": (-35, 115, 0), "unterarm.L": (-25, 0, 0), "unterarm.R": (-25, 0, 0), "wurzel": (-4, 0, 0)}),
 (17, {"brust": (-22, 0, 3), "bauch": (-9, 0, 0), "hals": (-16, 0, -2), "kiefer": (42, 0, 0),
       "oberarm.L": (-38, -118, 0), "oberarm.R": (-38, 118, 0), "unterarm.L": (-28, 0, 0), "unterarm.R": (-28, 0, 0), "wurzel": (-4, 0, 0)}),
 (23, {"brust": (-20, 0, -3), "bauch": (-8, 0, 0), "hals": (-14, 0, 2), "kiefer": (36, 0, 0),
       "oberarm.L": (-35, -115, 0), "oberarm.R": (-35, 115, 0), "unterarm.L": (-25, 0, 0), "unterarm.R": (-25, 0, 0), "wurzel": (-4, 0, 0)}),
 (29, {"brust": (-22, 0, 2), "bauch": (-9, 0, 0), "hals": (-16, 0, -1), "kiefer": (42, 0, 0),
       "oberarm.L": (-38, -118, 0), "oberarm.R": (-38, 118, 0), "unterarm.L": (-28, 0, 0), "unterarm.R": (-28, 0, 0), "wurzel": (-4, 0, 0)}),
 (35, {"brust": (28, 0, 0), "bauch": (14, 0, 0), "hals": (12, 0, 0), "kiefer": (6, 0, 0),
       "oberarm.L": (-20, -12, 0), "oberarm.R": (-20, 12, 0), "unterarm.L": (-18, 0, 0), "unterarm.R": (-18, 0, 0), "wurzel": (8, 0, 0)}),     # Faustschlag auf den Boden
 (41, {"brust": (24, 0, 0), "bauch": (12, 0, 0), "hals": (10, 0, 0), "kiefer": (4, 0, 0),
       "oberarm.L": (-18, -10, 0), "oberarm.R": (-18, 10, 0), "unterarm.L": (-14, 0, 0), "unterarm.R": (-14, 0, 0), "wurzel": (7, 0, 0)}),
 (56, {}),
]
ALLE = sorted({k for _, d in SCHLAG for k in d})
akt = bpy.data.actions.new("ruf"); akt.use_fake_user = True
ar.animation_data_create(); ar.animation_data.action = akt
for pb in ar.pose.bones: pb.rotation_mode = "QUATERNION"
Rz = lambda g: Euler((D(g[0]), D(g[1]), D(g[2])), "XYZ").to_matrix()
for bild, d in SCHLAG:
    for n in ALLE:
        pb = ar.pose.bones[n]; Bm = pb.bone.matrix_local.to_3x3(); g = d.get(n, (0, 0, 0))
        Rl = Bm.inverted() @ Rz(g) @ Bm; pb.rotation_quaternion = Rl.to_quaternion(); pb.keyframe_insert("rotation_quaternion", frame=bild)
sc.frame_start, sc.frame_end = 1, 56
# Glättung: weiche Kurven für Anlauf, scharfer Aufschlag (35) durch kurze Strecke dorthin
if VOR:
    sc.render.engine = "BLENDER_EEVEE"; sc.render.resolution_x = 300; sc.render.resolution_y = 380
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.6, 0.65, 0.7, 1)
    ls = bpy.data.lights.new("s", "SUN"); ls.energy = 3; lo = bpy.data.objects.new("s", ls); sc.collection.objects.link(lo); lo.rotation_euler = (math.radians(55), 0, math.radians(-40))
    cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; cam.ortho_scale = 7.2; co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co
    co.location = (7, -7, 2.2); co.rotation_euler = (math.radians(86), 0, math.radians(45)); ps = []
    for i, f in enumerate((1, 11, 23, 35, 41)):
        sc.frame_set(f); sc.render.filepath = VOR + f"_{i}.png"; bpy.ops.render.render(write_still=True)
# Alle Bewegungen exportieren (die vorhandenen sieben bleiben, ruf kommt dazu)
ar.animation_data.action = None
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=ZIEL, export_format="GLB", export_animations=True, export_animation_mode="ACTIONS", export_image_format="WEBP", use_selection=True)
print("grumhold_ruf: fertig", ZIEL, sorted(a.name for a in bpy.data.actions))
