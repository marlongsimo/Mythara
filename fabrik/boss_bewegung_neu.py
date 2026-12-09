"""Mythara Fabrik – fehlende Boss-Bewegung für einen v002-Boss ergänzen (Humanoide mit Knochen der Spielnamen).

  <blender-python> fabrik/boss_bewegung_neu.py -- <boss> <quelle.glb> <ziel.glb> [<vorschau-prefix>]
  boss: frostwitwe (ruf) | rabenpriester (trinken) | wrackkapitaen (geisterflut)

Alle vorhandenen Bewegungen bleiben, die neue kommt dazu (24/s). Start und Ende = erstes Bild von „ruhe“. Modell schaut nach −Y, Z oben.
Drehungen in Weltachsen (rx: Vorbeugen bei aufrechten Knochen; bei hängenden Armen schwingt −rx nach vorn; ry: Arme zur Seite, links −, rechts +), umgerechnet auf die Ruhelage jedes Knochens.
"""
import bpy, sys, math
from mathutils import Euler
A = sys.argv[sys.argv.index("--") + 1:]; BOSS, QUELLE, ZIEL = A[0], A[1], A[2]; VOR = A[3] if len(A) > 3 else None
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=QUELLE)
ar = next(o for o in bpy.data.objects if o.type == "ARMATURE"); sc = bpy.context.scene; sc.render.fps = 24; D = math.radians
for pb in ar.pose.bones: pb.rotation_mode = "QUATERNION"
ar.animation_data_create(); ar.animation_data.action = bpy.data.actions["ruhe"]; sc.frame_set(1)
RUHE = {pb.name: (pb.location.copy(), pb.rotation_quaternion.copy(), pb.scale.copy()) for pb in ar.pose.bones}

def arme(vorn, seit, unter=0):
    """beide Arme: vorn = nach vorn schwingen (°), seit = zur Seite heben (°), unter = Unterarm anwinkeln (°, nach vorn)"""
    return {"oberarm.L": (-vorn, -seit, 0), "oberarm.R": (-vorn, seit, 0), "unterarm.L": (-unter, 0, 0), "unterarm.R": (-unter, 0, 0)}
def pose(brust=0, hals=0, kopf=0, **mehr):
    d = {"brust": (brust, 0, 0), "bauch": (brust * 0.4, 0, 0), "hals": (hals, 0, 0), "kopf": (kopf, 0, 0)}; d.update(mehr); return d

if BOSS == "frostwitwe":
    NAME, N = "ruf", 40; SKALA = {"scherbe_a": 1.7, "scherbe_b": 1.7, "scherbe_c": 1.7}
    K = [(1, {}, 1.0), (9, {**pose(-12, -10, -8), **arme(30, 105, 20)}, 1.0), (15, {**pose(-14, -12, -10), **arme(32, 112, 25)}, 1.35), (24, {**pose(-14, -12, -10), **arme(30, 110, 22)}, 1.7),
         (31, {**pose(22, 10, 8), **arme(55, 10, 25)}, 1.7), (36, {**pose(18, 8, 6), **arme(48, 8, 22)}, 1.35), (40, {}, 1.0)]
elif BOSS == "rabenpriester":
    NAME, N = "trinken", 44; SKALA = {}
    K = [(1, {}, 1.0), (10, {**pose(30, 12, 14), **arme(42, 6, 70), "wurzel": (6, 0, 0)}, 1.0), (16, {**pose(34, 14, 16), **arme(48, 6, 78), "wurzel": (8, 0, 0)}, 1.0),
         (24, {**pose(32, 14, 18), **arme(46, 6, 80), "wurzel": (8, 0, 0)}, 1.0), (30, {**pose(10, -12, -14), **arme(20, 10, 40)}, 1.0), (36, {**pose(-6, -14, -10), **arme(12, 12, 25)}, 1.0), (44, {}, 1.0)]
else:
    NAME, N = "geisterflut", 52; SKALA = {}
    K = [(1, {}, 1.0), (10, {**pose(-14, -12, -10), **arme(10, 150, 10), "laterne": (-70, 0, 0)}, 1.0), (16, {**pose(-18, -16, -12), **arme(12, 158, 12), "laterne": (-80, 0, 0)}, 1.0),
         (22, {**pose(-16, -12, -8, kiefer=(30, 0, 0)), **arme(10, 154, 10), "laterne": (-76, 0, 0)}, 1.0), (28, {**pose(-18, -14, -10, kiefer=(32, 0, 0)), **arme(12, 158, 12), "laterne": (-80, 0, 0)}, 1.0),
         (36, {**pose(24, 12, 8), **arme(60, 6, 26)}, 1.0), (42, {**pose(18, 8, 6), **arme(46, 6, 20)}, 1.0), (52, {}, 1.0)]
akt = bpy.data.actions.new(NAME); akt.use_fake_user = True; ar.animation_data.action = akt
ALLE = sorted({k for _, d, _ in K for k in d}) + list(SKALA)
for bild, d, s in K:
    for pb in ar.pose.bones:
        if pb.name not in ALLE: continue
        loc, q, sk = RUHE[pb.name]; pb.location = loc; pb.rotation_quaternion = q; pb.scale = sk
        if pb.name in d:
            Bm = pb.bone.matrix_local.to_3x3(); pb.rotation_quaternion = (Bm.inverted() @ Euler(tuple(D(x) for x in d[pb.name]), "XYZ").to_matrix() @ Bm).to_quaternion()
        if pb.name in SKALA: pb.scale = (s, s, s)
        pb.keyframe_insert("location", frame=bild); pb.keyframe_insert("rotation_quaternion", frame=bild); pb.keyframe_insert("scale", frame=bild)
sc.frame_start, sc.frame_end = 1, N
if VOR:
    sc.render.engine = "BLENDER_EEVEE"; sc.render.resolution_x = 260; sc.render.resolution_y = 330
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.6, 0.65, 0.7, 1)
    ls = bpy.data.lights.new("s", "SUN"); ls.energy = 3; lo = bpy.data.objects.new("s", ls); sc.collection.objects.link(lo); lo.rotation_euler = (math.radians(55), 0, math.radians(-40))
    cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; cam.ortho_scale = 6.2; co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co
    co.location = (6, -8, 2.0); co.rotation_euler = (math.radians(86), 0, math.radians(37))
    for i, (f, _, _) in enumerate(K[1:-1:2][:3]): sc.frame_set(f); sc.render.filepath = f"{VOR}_{i}.png"; bpy.ops.render.render(write_still=True)
ar.animation_data.action = None
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=ZIEL, export_format="GLB", export_animations=True, export_animation_mode="ACTIONS", export_image_format="WEBP", use_selection=True)
print("boss_bewegung_neu:", BOSS, NAME, sorted(a.name for a in bpy.data.actions))
