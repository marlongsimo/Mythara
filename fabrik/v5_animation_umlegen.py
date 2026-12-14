"""Held-v4-Bewegungen (43 Knochen) auf das v5-Skelett (Quaternius, 65 Knochen) übertragen.
Ruhe-Haltungen werden zuerst über Knochenrichtungen angeglichen (T/A-Pose egal), dann je Bild die Weltdrehung übertragen. -- QUELLE ZIEL_KOERPER AUS.glb [clips]"""
import bpy, sys, os
from mathutils import Matrix, Quaternion, Vector
A = sys.argv[sys.argv.index("--") + 1:]; QUELLE, ZIEL, AUS = A[:3]; NUR = A[3].split(",") if len(A) > 3 and A[3] else None
bpy.ops.wm.read_factory_settings(use_empty=True)
def imp(p):
    vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=p); return [o for o in bpy.data.objects if o not in vor]
S_ = imp(QUELLE); src = [o for o in S_ if o.type == "ARMATURE"][0]
for o in [o for o in S_ if o.type != "ARMATURE"]: bpy.data.objects.remove(o)
aktionen = [a for a in bpy.data.actions if (NUR is None or a.name in NUR)]
T_ = imp(ZIEL); dst = [o for o in T_ if o.type == "ARMATURE"][0]
for o in [o for o in T_ if o.type != "ARMATURE"]: bpy.data.objects.remove(o)
for a in list(bpy.data.actions):
    if a not in aktionen: bpy.data.actions.remove(a)
K = {"Root": "root", "Hips": "pelvis", "Spine": "spine_01", "Chest": "spine_02", "UpperChest": "spine_03", "Neck": "neck_01", "Head": "Head"}
for s, q in (("Left", "l"), ("Right", "r")):
    K.update({f"{s}Shoulder": f"clavicle_{q}", f"{s}UpperArm": f"upperarm_{q}", f"{s}LowerArm": f"lowerarm_{q}", f"{s}Hand": f"hand_{q}",
              f"{s}UpperLeg": f"thigh_{q}", f"{s}LowerLeg": f"calf_{q}", f"{s}Foot": f"foot_{q}", f"{s}Toes": f"ball_{q}"})
    for f4, fq in (("Index", "index"), ("Middle", "middle"), ("Ring", "ring"), ("Little", "pinky"), ("Thumb", "thumb")):
        K[f"{s}{f4}1"] = f"{fq}_01_{q}"; K[f"{s}{f4}2"] = f"{fq}_02_{q}"
INV = {v: k for k, v in K.items()}
for s, q in (("Left", "l"), ("Right", "r")):   # dritte Fingerglieder folgen dem zweiten
    for f4, fq in (("Index", "index"), ("Middle", "middle"), ("Ring", "ring"), ("Little", "pinky"), ("Thumb", "thumb")):
        INV[f"{fq}_03_{q}"] = f"{s}{f4}2"
sw = src.matrix_world.to_quaternion(); dw = dst.matrix_world.to_quaternion()
SR = {b.name: sw @ b.matrix_local.to_quaternion() for b in src.data.bones}
DR = {b.name: dw @ b.matrix_local.to_quaternion() for b in dst.data.bones}
ordnung = []
def lauf(b):
    ordnung.append(b)
    for c in b.children: lauf(c)
for b in dst.data.bones:
    if b.parent is None: lauf(b)
# 1) Angleich-Haltung: Ziel-Knochenrichtung = Quell-Ruherichtung
M = {}
for b in ordnung:
    p = b.parent
    base = (M[p.name] @ DR[p.name].inverted() @ DR[b.name]) if p else DR[b.name]
    s = INV.get(b.name)
    if s and s in SR and b.name not in ("root",):
        d_cur = base @ Vector((0, 1, 0)); d_src = SR[s] @ Vector((0, 1, 0))
        base = d_cur.rotation_difference(d_src) @ base
    M[b.name] = base
# Höhe für die Hüftverschiebung
hs = (src.matrix_world @ src.data.bones["Hips"].head_local).z; ht = (dst.matrix_world @ dst.data.bones["pelvis"].head_local).z; skal = ht / hs
print("SKALA", round(skal, 3))
sc = bpy.context.scene; neue = []
for ac in aktionen:
    src.animation_data_create(); src.animation_data.action = ac
    try: src.animation_data.action_slot = ac.slots[0]
    except Exception: pass
    f0, f1 = int(ac.frame_range[0]), int(ac.frame_range[1])
    neu = bpy.data.actions.new(ac.name + "_v5"); dst.animation_data_create(); dst.animation_data.action = neu
    for pb in dst.pose.bones: pb.rotation_mode = "QUATERNION"
    for fr in range(f0, f1 + 1):
        sc.frame_set(fr); bpy.context.view_layer.update()
        W = {}
        for b in ordnung:
            p = b.parent; s = INV.get(b.name)
            if s and s in SR:
                ps = src.pose.bones[s]; Rs = sw @ ps.matrix.to_quaternion()
                W[b.name] = (Rs @ SR[s].inverted()) @ M[b.name]
            else:
                W[b.name] = (W[p.name] @ M[p.name].inverted() @ M[b.name]) if p else M[b.name]
            pr = (W[p.name] @ DR[p.name].inverted() @ DR[b.name]) if p else DR[b.name]
            q = pr.inverted() @ W[b.name]
            pb = dst.pose.bones[b.name]; pb.rotation_quaternion = q
            pb.keyframe_insert("rotation_quaternion", frame=fr)
        hp = src.pose.bones["Hips"]; dh = (src.matrix_world @ hp.head) - (src.matrix_world @ src.data.bones["Hips"].head_local)
        pel = dst.data.bones["pelvis"]; rmat = (dst.matrix_world.to_3x3() @ pel.matrix_local.to_3x3())
        pbp = dst.pose.bones["pelvis"]; pbp.location = rmat.inverted() @ (dh * skal); pbp.keyframe_insert("location", frame=fr)
    neue.append((ac.name, neu)); print("CLIP", ac.name, f1 - f0 + 1)
# Export: nur Skelett mit allen Clips als NLA-Spuren
for a in bpy.data.objects: a.select_set(a == dst)
dst.animation_data.action = None
for name, neu in neue:
    neu.name = name if name not in [x.name for x in bpy.data.actions if x is not neu] else name
    tr = dst.animation_data.nla_tracks.new(); tr.name = name; st = tr.strips.new(name, int(neu.frame_range[0]), neu); st.name = name
for ac in aktionen: bpy.data.actions.remove(ac)
for name, neu in neue: neu.name = name
bpy.ops.export_scene.gltf(filepath=AUS, export_format="GLB", use_selection=True, export_skins=True, export_animations=True, export_animation_mode="NLA_TRACKS", export_force_sampling=True)
print("FERTIG", len(neue), os.path.getsize(AUS) // 1024, "KB")
