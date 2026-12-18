"""Mythara Fabrik – Sturmschwinge v002: Bewegungen „abheben“ und „sturmboe“ ergänzen.

  <blender-python> fabrik/boss_sturmschwinge_neu.py -- <quelle.glb> <ziel.glb> [<vorschau-prefix>]

abheben (30 Bilder, 24/s): Start aus am_boden, Flügel hoch, drei kräftige Schläge, der Körper steigt (Knochen „boden“ von 0 auf Flughöhe), endet in der Pose von „fliegen“.
sturmboe (36 Bilder): aus der Flugpose große Flügelwindung mit Rundumdrehung (360° um die Hochachse), dann zurück in die Flugpose.
Alle vorhandenen Bewegungen bleiben unverändert. Das Modell schaut nach −Y (Blender), Z oben; Drehungen sind Weltachsen (ry: Flügel heben/senken, rz: Drehung), umgerechnet auf die Ruhelage der Knochen.
"""
import bpy, sys, math
from mathutils import Euler, Quaternion
A = sys.argv[sys.argv.index("--") + 1:]; QUELLE, ZIEL = A[0], A[1]; VOR = A[2] if len(A) > 2 else None
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=QUELLE)
ar = next(o for o in bpy.data.objects if o.type == "ARMATURE"); sc = bpy.context.scene; sc.render.fps = 24
D = math.radians
for pb in ar.pose.bones: pb.rotation_mode = "QUATERNION"

def lesen(akt, f):
    ar.animation_data_create(); ar.animation_data.action = bpy.data.actions[akt]; sc.frame_set(f)
    return {pb.name: (pb.location.copy(), pb.rotation_quaternion.copy()) for pb in ar.pose.bones}
P_BODEN, P_FLUG = lesen("am_boden", 1), lesen("fliegen", 1)
FLUEGEL = ("fluegel_ober", "fluegel_unter")

def flaps(a, b, c=None):
    """Flügelwinkel: ober a°, unter b° (Weltachse Y; links hebt mit negativ, rechts gespiegelt)"""
    d = {}
    for s, vz in ((".L", 1), (".R", -1)):
        d["fluegel_ober" + s] = (0, vz * a, 0); d["fluegel_unter" + s] = (0, vz * b, 0)
        if c is not None: d["fluegel_hand" + s] = (0, vz * c, 0)
    return d

def setze(akt, bild, basis, ueber=None, hoehe=None, gier=None):
    """Bild keyen: alle Knochen aus basis (Pose), darüber: ueber {Knochen: (rx,ry,rz) Weltachsen°}, hoehe = Ort des Knochens boden (y lokal), gier = Quaternion für boden"""
    for pb in ar.pose.bones:
        loc, q = basis[pb.name]; pb.location = loc; pb.rotation_quaternion = q
        if ueber and pb.name in ueber:
            Bm = pb.bone.matrix_local.to_3x3(); pb.rotation_quaternion = (Bm.inverted() @ Euler(tuple(D(x) for x in ueber[pb.name]), "XYZ").to_matrix() @ Bm).to_quaternion()
        if pb.name == "boden":
            if hoehe is not None: pb.location = (loc[0], hoehe, loc[2])
            if gier is not None:
                Bm = pb.bone.matrix_local.to_3x3(); pb.rotation_quaternion = (Bm.inverted() @ Euler((0, 0, D(gier)), "XYZ").to_matrix() @ Bm).to_quaternion()
        pb.keyframe_insert("location", frame=bild); pb.keyframe_insert("rotation_quaternion", frame=bild)

def neu(name):
    a = bpy.data.actions.new(name); a.use_fake_user = True; ar.animation_data.action = a; return a

H = P_FLUG["boden"][0][1]       # Flughöhe (Ort y des Knochens boden in „fliegen“)
# ── abheben ──
neu("abheben")
setze("abheben", 1, P_BODEN)
setze("abheben", 6, P_BODEN, {**flaps(-55, -20), "rumpf": (12, 0, 0), "brust": (8, 0, 0)}, hoehe=0.0)
setze("abheben", 10, P_BODEN, {**flaps(-75, -40), "rumpf": (6, 0, 0)}, hoehe=0.2 * H)
setze("abheben", 15, P_FLUG, flaps(40, 25), hoehe=0.5 * H)
setze("abheben", 20, P_FLUG, flaps(-60, -30), hoehe=0.75 * H)
setze("abheben", 25, P_FLUG, flaps(32, 18), hoehe=0.92 * H)
setze("abheben", 30, P_FLUG, None, hoehe=H)
# ── sturmboe ──
neu("sturmboe")
setze("sturmboe", 1, P_FLUG, None, hoehe=H, gier=0)
setze("sturmboe", 8, P_FLUG, {**flaps(-80, -55), "brust": (-14, 0, 0), "hals": (-10, 0, 0)}, hoehe=H * 1.04, gier=0)
for i, (f, g) in enumerate(((12, 80), (16, 160), (20, 240), (24, 320))):
    setze("sturmboe", f, P_FLUG, {**flaps(55 if i % 2 == 0 else 20, 35 if i % 2 == 0 else 10), "brust": (14, 0, 0)}, hoehe=H * (0.97 if i % 2 == 0 else 1.0), gier=g)
setze("sturmboe", 28, P_FLUG, {**flaps(-10, -5), "brust": (4, 0, 0)}, hoehe=H, gier=360)
setze("sturmboe", 36, P_FLUG, None, hoehe=H, gier=360)
sc.frame_start, sc.frame_end = 1, 36
if VOR:
    sc.render.engine = "BLENDER_EEVEE"; sc.render.resolution_x = 340; sc.render.resolution_y = 300
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.6, 0.65, 0.7, 1)
    ls = bpy.data.lights.new("s", "SUN"); ls.energy = 3; lo = bpy.data.objects.new("s", ls); sc.collection.objects.link(lo); lo.rotation_euler = (math.radians(55), 0, math.radians(-40))
    cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; cam.ortho_scale = 11.5; co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co
    co.location = (7, -10, 3.2); co.rotation_euler = (math.radians(84), 0, math.radians(35))
    for akt, fr in (("abheben", (1, 6, 10, 15, 25, 30)), ("sturmboe", (1, 8, 14, 22, 28, 36))):
        ar.animation_data.action = bpy.data.actions[akt]
        for i, f in enumerate(fr): sc.frame_set(f); sc.render.filepath = f"{VOR}_{akt}_{i}.png"; bpy.ops.render.render(write_still=True)
ar.animation_data.action = None
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=ZIEL, export_format="GLB", export_animations=True, export_animation_mode="ACTIONS", export_image_format="WEBP", use_selection=True)
print("sturmschwinge_neu: fertig", sorted(a.name for a in bpy.data.actions), "Flughöhe", H)
