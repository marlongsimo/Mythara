"""Mythara Fabrik – fehlende Bewegung für die neuen Boss-Fassungen v003 (Hände über IK, eingebacken).

  <blender-python> fabrik/boss_bewegung_v3.py -- <boss> <quelle.glb> <ziel.glb> [<vorschau-prefix>]
  boss: frostwitwe (ruf) | rabenpriester (trinken) | sturmschwinge (abheben + sturmboe)

Die Hände hängen an den Zielknochen handziel.L/R; hier bekommt unterarm eine IK-Beschränkung auf handziel, die Zielknochen werden in Weltmetern verschoben und die Pose
anschließend für alle Knochen eingebacken (Spiel kennt keine IK). Rumpf/Kopf/Flügel: Weltachsen-Drehungen, umgerechnet auf die Ruhelage der Knochen. Modell schaut nach −Y, Z oben, 24/s.
Vorhandene Bewegungen bleiben unverändert; Anfang und Ende = erstes Bild von „ruhe“ bzw. „fliegen“.
"""
import bpy, sys, math
from mathutils import Euler, Vector
A = sys.argv[sys.argv.index("--") + 1:]; BOSS, QUELLE, ZIEL = A[0], A[1], A[2]; VOR = A[3] if len(A) > 3 else None
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=QUELLE)
ar = next(o for o in bpy.data.objects if o.type == "ARMATURE"); sc = bpy.context.scene; sc.render.fps = 24; D = math.radians
for pb in ar.pose.bones: pb.rotation_mode = "QUATERNION"
def lesen(akt, f=1):
    ar.animation_data_create(); ar.animation_data.action = bpy.data.actions[akt]; sc.frame_set(f)
    return {pb.name: (pb.location.copy(), pb.rotation_quaternion.copy()) for pb in ar.pose.bones}
RUHE = lesen("ruhe") if "ruhe" in bpy.data.actions else None
HAENDE = BOSS in ("frostwitwe", "rabenpriester")
def weltrot(pb, g): Bm = pb.bone.matrix_local.to_3x3(); return (Bm.inverted() @ Euler(tuple(D(x) for x in g), "XYZ").to_matrix() @ Bm).to_quaternion()
def arm_loesen(s, ziel):
    """zweigliedriger Arm (oberarm → unterarm) so drehen, dass das Ende des Unterarms bei ziel (Armaturraum) liegt; Ellbogen bleibt auf der Seite der Ruhelage"""
    o, u = ar.pose.bones[f"oberarm.{s}"], ar.pose.bones[f"unterarm.{s}"]; bpy.context.view_layer.update()
    L1, L2 = o.bone.length, u.bone.length; S = o.head.copy(); d = ziel - S; dist = min(d.length, (L1 + L2) * 0.995); dirn = d.normalized()
    a = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist); h = math.sqrt(max(L1 * L1 - a * a, 0.0))
    ruhe_e = (o.bone.tail_local - o.bone.head_local); pol = ruhe_e - dirn * ruhe_e.dot(dirn)
    pol = pol.normalized() if pol.length > 1e-4 else Vector((0, 0, -1)); E = S + dirn * a + pol * h
    for pb, p0, p1 in ((o, S, E), (u, E, S + dirn * dist)):
        bpy.context.view_layer.update(); cur = (pb.matrix.to_3x3() @ Vector((0, 1, 0))).normalized(); q = cur.rotation_difference((p1 - p0).normalized())
        m = q.to_matrix() @ pb.matrix.to_3x3(); M = m.to_4x4(); M.translation = pb.head; pb.matrix = M
    return S + dirn * dist
def setze(akt, bild, basis, rot=None, hand=None, boden=None):
    """rot {Knochen: (rx,ry,rz)°}, hand {"L"/"R": (dx,dy,dz) m zur Ruheposition}, boden: Ort-y des Knochens boden"""
    for pb in ar.pose.bones:
        loc, q = basis[pb.name]; pb.location = loc; pb.rotation_quaternion = q
        if rot and pb.name in rot: pb.rotation_quaternion = weltrot(pb, rot[pb.name])
        if boden is not None and pb.name == "boden": pb.location = (loc[0], boden, loc[2])
    if hand:
        for sd, d in hand.items():
            pb = ar.pose.bones["handziel." + sd]; ende = arm_loesen(sd, pb.bone.head_local + Vector(d))      # die Hand sitzt dort, wo der Arm hinreicht
            pb.location = basis[pb.name][0] + pb.bone.matrix_local.to_3x3().inverted() @ (ende - pb.bone.head_local)
    for pb in ar.pose.bones: pb.keyframe_insert("location", frame=bild); pb.keyframe_insert("rotation_quaternion", frame=bild)
def neu(name):
    a = bpy.data.actions.new(name); a.use_fake_user = True; ar.animation_data.action = a; return a
def koerper(brust=0, hals=0, kopf=0): return {"brust": (brust, 0, 0), "bauch": (brust * 0.4, 0, 0), "hals": (hals, 0, 0), "kopf": (kopf, 0, 0)}
def ik_an():
    for s in ("L", "R"):
        c = ar.pose.bones[f"unterarm.{s}"].constraints.new("IK"); c.target = ar; c.subtarget = f"handziel.{s}"; c.chain_count = 2
def einbacken(name, n):
    bpy.ops.object.select_all(action="DESELECT"); ar.select_set(True); bpy.context.view_layer.objects.active = ar; bpy.ops.object.mode_set(mode="POSE")
    bpy.ops.pose.select_all(action="SELECT")
    bpy.ops.nla.bake(frame_start=1, frame_end=n, only_selected=False, visual_keying=True, clear_constraints=True, use_current_action=True, bake_types={"POSE"})
    bpy.ops.object.mode_set(mode="OBJECT"); ar.animation_data.action.name = name
ANZ = []
if BOSS == "frostwitwe":
    a = neu("ruf"); N = 40
    K = [(1, {}, {}), (9, koerper(-12, -10, -8), {"L": (0.25, 0.15, 0.95), "R": (-0.2, 0.1, 0.8)}), (16, koerper(-14, -12, -10), {"L": (0.3, 0.2, 1.05), "R": (-0.25, 0.15, 0.9)}),
         (24, koerper(-14, -12, -10), {"L": (0.3, 0.2, 1.05), "R": (-0.25, 0.15, 0.9)}), (31, koerper(22, 10, 8), {"L": (0.0, -0.45, -0.55), "R": (0.0, -0.4, -0.7)}), (36, koerper(18, 8, 6), {"L": (0.0, -0.4, -0.5), "R": (0.0, -0.35, -0.6)}), (40, {}, {})]
    for f, r, h in K: setze("ruf", f, RUHE, r, h)
    ANZ.append(("ruf", N))
elif BOSS == "rabenpriester":
    a = neu("trinken"); N = 44
    mund = lambda s: {"L": (-0.55, -0.4, 0.55), "R": (0.55, -0.4, 0.55)}[s]
    K = [(1, {}, {}), (10, koerper(30, 12, 14), {"L": mund("L"), "R": mund("R")}), (16, koerper(34, 14, 16), {"L": mund("L"), "R": mund("R")}),
         (24, koerper(32, 14, 18), {"L": mund("L"), "R": mund("R")}), (30, koerper(10, -12, -14), {"L": (-0.3, -0.2, 0.3), "R": (0.3, -0.2, 0.3)}), (36, koerper(-6, -14, -10), {"L": (-0.1, -0.1, 0.1), "R": (0.1, -0.1, 0.1)}), (44, {}, {})]
    for f, r, h in K: setze("trinken", f, RUHE, r, h)
    ANZ.append(("trinken", N))
else:
    FLUG = lesen("fliegen"); BOD = lesen("am_boden"); H = FLUG["boden"][0][1]
    def fl(a, b):
        d = {}
        for s, vz in ((".L", 1), (".R", -1)): d["fluegel_ober" + s] = (0, vz * a, 0); d["fluegel_unter" + s] = (0, vz * b, 0)
        return d
    neu("abheben")
    setze("abheben", 1, BOD, None, None, 0.0); setze("abheben", 6, BOD, {**fl(-55, -20), "rumpf": (12, 0, 0)}, None, 0.0); setze("abheben", 10, BOD, {**fl(-75, -40)}, None, 0.2 * H)
    setze("abheben", 15, FLUG, fl(40, 25), None, 0.5 * H); setze("abheben", 20, FLUG, fl(-60, -30), None, 0.75 * H); setze("abheben", 25, FLUG, fl(32, 18), None, 0.92 * H); setze("abheben", 30, FLUG, None, None, H)
    ANZ.append(("abheben", 30))
    neu("sturmboe"); setze("sturmboe", 1, FLUG, None, None, H); setze("sturmboe", 8, FLUG, {**fl(-80, -55), "brust": (-14, 0, 0)}, None, H * 1.04)
    for i, f in enumerate((12, 16, 20, 24)):
        setze("sturmboe", f, FLUG, {**fl(55 if i % 2 == 0 else 20, 35 if i % 2 == 0 else 10), "brust": (14, 0, 0)}, None, H * (0.97 if i % 2 == 0 else 1.0))
    setze("sturmboe", 28, FLUG, fl(-10, -5), None, H); setze("sturmboe", 36, FLUG, None, None, H); ANZ.append(("sturmboe", 36))
if not HAENDE:      # Drehung der Sturmböe: boden um die Hochachse (nach dem Keyen der Flügel, ohne IK)
    ar.animation_data.action = bpy.data.actions["sturmboe"]
    bd = ar.pose.bones["boden"]
    for f, g in ((8, 0), (12, 80), (16, 160), (20, 240), (24, 320), (28, 360), (36, 360)):
        sc.frame_set(f); bd.rotation_quaternion = weltrot(bd, (0, 0, g)); bd.keyframe_insert("rotation_quaternion", frame=f)
sc.frame_start, sc.frame_end = 1, max(n for _, n in ANZ)
if VOR:
    sc.render.engine = "BLENDER_EEVEE"; sc.render.resolution_x = 280; sc.render.resolution_y = 330
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.6, 0.65, 0.7, 1)
    ls = bpy.data.lights.new("s", "SUN"); ls.energy = 3; lo = bpy.data.objects.new("s", ls); sc.collection.objects.link(lo); lo.rotation_euler = (math.radians(55), 0, math.radians(-40))
    cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; cam.ortho_scale = 11.5 if not HAENDE else 6.2; co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co
    co.location = (6, -9, 2.4); co.rotation_euler = (math.radians(86), 0, math.radians(35)); i = 0
    for nm, n in ANZ:
        ar.animation_data.action = bpy.data.actions[nm]
        for f in (int(n * .2), int(n * .45), int(n * .75)): sc.frame_set(f); sc.render.filepath = f"{VOR}_{nm}_{i}.png"; bpy.ops.render.render(write_still=True); i += 1
ar.animation_data.action = None
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=ZIEL, export_format="GLB", export_animations=True, export_animation_mode="ACTIONS", export_image_format="WEBP", use_selection=True)
print("boss_bewegung_v3:", BOSS, sorted(a.name for a in bpy.data.actions))
