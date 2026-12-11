"""Meshy/Mixamo-Bewegungen auf das v4-Skelett umlegen (Drehungen seit der Ruhepose), Waffen und Schild einhängen, Faust um den Griff rechnen, rendern. Aufruf: blender -b -P v4_bewegung_umlegen.py -- RIG.blend CLIPS.glb PROBE.glb AUSGABE Aktion=Waffe.glb. Umgebung: VERS, SCHILD, SCHILD_ROT, NOFAUST, NAH. Der Rig (RIG.blend) ist der Meshy-Rig des v4-Grundkörpers."""
import bpy, sys, math
from mathutils import Matrix, Vector, Quaternion
a = sys.argv[sys.argv.index("--") + 1:]; BL, CLIPS, PROBE, OUT = a[:4]; PAARE = [x.split("=") for x in a[4:]]
bpy.ops.wm.open_mainfile(filepath=BL); s = bpy.context.scene
src = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]; alte = set(bpy.data.objects)
vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=CLIPS)
for o in [o for o in bpy.data.objects if o not in vor]: bpy.data.objects.remove(o)
clips = {x.name: x for x in bpy.data.actions}
vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=PROBE); neu = [o for o in bpy.data.objects if o not in vor]
dst = [o for o in neu if o.type == "ARMATURE"][0]
for o in neu:
    if o.name.startswith("Icosphere"): bpy.data.objects.remove(o)
for o in alte: o.hide_render = True
for ac in list(bpy.data.actions):
    if ac.name in ("Idle", "Run", "Walk") and ac not in clips.values(): pass
M = {"Hips": "Hips", "Spine": "Spine", "Chest": "Spine1", "UpperChest": "Spine2", "Neck": "Neck", "Head": "Head"}
for sg, S in (("Left", "Left"), ("Right", "Right")):
    M.update({f"{sg}Shoulder": f"{S}Shoulder", f"{sg}UpperArm": f"{S}Arm", f"{sg}LowerArm": f"{S}ForeArm", f"{sg}Hand": f"{S}Hand",
              f"{sg}UpperLeg": f"{S}UpLeg", f"{sg}LowerLeg": f"{S}Leg", f"{sg}Foot": f"{S}Foot", f"{sg}Toes": f"{S}ToeBase",
              f"{sg}Index1": f"{S}HandIndex1", f"{sg}Index2": f"{S}HandIndex2", f"{sg}Middle1": f"{S}HandMiddle1", f"{sg}Middle2": f"{S}HandMiddle2",
              f"{sg}Ring1": f"{S}HandRing1", f"{sg}Ring2": f"{S}HandRing2", f"{sg}Little1": f"{S}HandPinky1", f"{sg}Little2": f"{S}HandPinky2",
              f"{sg}Thumb1": f"{S}HandThumb1", f"{sg}Thumb2": f"{S}HandThumb2"})
import os
M = {k: "mixamorig:" + v for k, v in M.items() if os.environ.get("NOFAUST") or not (k.startswith("Right") and any(x in k for x in ("Index", "Middle", "Ring", "Little", "Thumb")))}
fehlt = [k for k in M if k not in dst.data.bones] + [v for v in M.values() if v not in src.data.bones]; print("FEHLT", fehlt)

# --- Faust um den Griff (rechnerisch gesucht, Ruhepose) -------------------------------------------------------------------------------------------
dst.animation_data_create(); dst.animation_data.action = None
bpy.context.view_layer.update()
DB = dst.data.bones
Hh = DB["RightHand"].head_local; M1 = DB["RightMiddle1"].head_local; palm = Hh + (M1 - Hh) * 0.55
P0 = palm + Vector((0.72, -0.11, -0.69)).normalized() * 0.012
Wrot = Matrix(((-0.67, 0.72, 0.19), (-0.39, -0.11, -0.92), (-0.64, -0.69, 0.35)))
ZB = Vector((Wrot[0][2], Wrot[1][2], Wrot[2][2])).normalized(); import os; VERS = float(os.environ.get('VERS', '0.03')); P0 = P0 - ZB * VERS
RAD = 0.017
def tip(n): return (dst.matrix_world @ dst.pose.bones[n].tail)
def abst(n):
    d = tip(n) - P0; d = d - d.dot(ZB) * ZB; return d.length
def setze(n, ax, sgn, wd):
    pb = dst.pose.bones[n]; pb.rotation_mode = "XYZ"; e = [0, 0, 0]; e[ax] = math.radians(wd) * sgn; pb.rotation_euler = e
FAUST = {}
best_ax = (1e9, None, None)
for ax in (0, 2):
    for sgn in (1, -1):
        tot = 0.0; erg = {}
        for f in ("Index", "Middle", "Ring", "Little"):
            best = (1e9, None)
            for th in range(0, 111, 5):
                for r2 in (1.0, 1.25):
                    setze("Right" + f + "1", ax, sgn, th); setze("Right" + f + "2", ax, sgn, th * r2); bpy.context.view_layer.update()
                    d = abs(abst("Right" + f + "2") - RAD) + 0.0004 * th
                    if d < best[0]: best = (d, (ax, sgn, th, r2))
            tot += best[0]; erg[f] = best[1]; setze("Right" + f + "1", 0, 1, 0); setze("Right" + f + "2", 0, 1, 0)
        if tot < best_ax[0]: best_ax = (tot, (ax, sgn), erg)
for f, (ax, sgn, th, r2) in best_ax[2].items(): FAUST["Right" + f + "1"] = (ax, sgn, th); FAUST["Right" + f + "2"] = (ax, sgn, th * r2); setze("Right" + f + "1", ax, sgn, th); setze("Right" + f + "2", ax, sgn, th * r2)
bt = (1e9, None)
for ax in (0, 1, 2):
    for sgn in (1, -1):
        for th in range(0, 91, 5):
            setze("RightThumb1", ax, sgn, th); setze("RightThumb2", ax, sgn, th * 1.2); bpy.context.view_layer.update()
            d = abs(abst("RightThumb2") - (RAD + 0.004)) + 0.0004 * th
            if d < bt[0]: bt = (d, (ax, sgn, th))
ax, sgn, th = bt[1]; FAUST["RightThumb1"] = (ax, sgn, th); FAUST["RightThumb2"] = (ax, sgn, th * 1.2)
print("FAUST", {k: (v[0], v[1], round(v[2])) for k, v in FAUST.items()})
if os.environ.get("NOFAUST"): FAUST = {}
for n in list(FAUST): dst.pose.bones[n].rotation_euler = (0, 0, 0)

def rest_rot(arm, n): return arm.data.bones[n].matrix_local.to_3x3()
def reihenfolge():
    out = []
    def rec(b): out.append(b); [rec(c) for c in b.children]
    [rec(b) for b in dst.data.bones if b.parent is None]; return out
ORD = reihenfolge()
def pose_dst(frame_src):
    s.frame_set(int(frame_src), subframe=frame_src - int(frame_src)); bpy.context.view_layer.update()
    PR = {}
    for b in ORD:
        P = b.parent; RP = rest_rot(dst, P.name) if P else Matrix.Identity(3); PPr = PR[P.name] if P else Matrix.Identity(3)
        Rb = rest_rot(dst, b.name)
        if b.name in M:
            sn = M[b.name]; rd = src.pose.bones[sn].matrix.to_3x3().normalized() @ rest_rot(src, sn).inverted(); des = rd @ Rb
        else: des = PPr @ RP.inverted() @ Rb
        PR[b.name] = des
        basis = (PPr @ RP.inverted() @ Rb).inverted() @ des
        pb = dst.pose.bones[b.name]; pb.rotation_mode = "QUATERNION"; pb.rotation_quaternion = basis.to_quaternion()
        if b.name == "Hips":
            sh = src.pose.bones[M["Hips"]]; d = sh.head - src.data.bones[M["Hips"]].head_local; pb.location = Rb.inverted() @ d
    return
dst.animation_data_create(); neue = {}
for an, glb in PAARE:
    srcac = clips[an]; src.animation_data_create(); src.animation_data.action = srcac
    try: src.animation_data.action_slot = srcac.slots[0]
    except Exception: pass
    f0, f1 = [int(round(v)) for v in srcac.frame_range]; ac = bpy.data.actions.new(an + "_v4"); dst.animation_data.action = ac
    k = 0; STEP = s.render.fps / 30.0; fr = float(f0)
    while fr <= f1 + 1e-6:
        pose_dst(fr); fr += STEP
        for n, (ax_, sg_, wd_) in FAUST.items(): setze(n, ax_, sg_, wd_)
        for pb in dst.pose.bones:
            pb.keyframe_insert("rotation_quaternion" if pb.rotation_mode == "QUATERNION" else "rotation_euler", frame=k + 1)
            if pb.name == "Hips": pb.keyframe_insert("location", frame=k + 1)
        k += 1
    neue[an] = ac; print("UMGELEGT", an, k, "Bilder")
# --- Waffen -------------------------------------------------------------------------------------------------------------------------------------
Rw = Matrix(((0, -1, 0), (1, 0, 0), (0, 0, 1))).to_4x4(); versatz = Vector((0, 0.055, -0.01))
def haenge(glb):
    if glb == "-": return []
    v0 = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=glb); nw = [o for o in bpy.data.objects if o not in v0]; wz = [o for o in nw if o.parent is None][0]
    db = dst.data.bones["RightHand"]; W0 = Matrix.Translation(P0) @ Wrot.to_4x4()
    wz.parent = dst; wz.parent_type = "BONE"; wz.parent_bone = "RightHand"; wz.matrix_parent_inverse = Matrix.Identity(4)
    wz.matrix_basis = Matrix.Translation((0, -db.length, 0)) @ db.matrix_local.inverted() @ W0
    if os.environ.get("SCHILD"):
        v1 = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.environ["SCHILD"]); sn = [o for o in bpy.data.objects if o not in v1]; sw = [o for o in sn if o.parent is None][0]
        la = dst.data.bones["LeftLowerArm"]; hand = dst.data.bones["LeftHand"].head_local; elbow = la.head_local
        up = (elbow - hand).normalized(); nout = Vector((1, 0, 0)); nout = (nout - nout.dot(up) * up).normalized()
        Y = -nout * float(os.environ.get("SCHILD_VZ", "1")); Rs = Matrix((Y.cross(up), Y, up)).transposed() @ Matrix.Rotation(math.radians(float(os.environ.get("SCHILD_ROT", "0"))), 3, "Y")
        mitte = Vector((-0.08, -0.03, -0.14)); pos = hand + nout * 0.085 + up * float(os.environ.get("SCHILD_HOCH", "0.0"))
        S0 = Matrix.Translation(pos) @ Rs.to_4x4() @ Matrix.Translation(-mitte)
        sw.parent = dst; sw.parent_type = "BONE"; sw.parent_bone = "LeftLowerArm"; sw.matrix_parent_inverse = Matrix.Identity(4)
        sw.matrix_basis = Matrix.Translation((0, -la.length, 0)) @ la.matrix_local.inverted() @ S0; nw = nw + sn
    return nw
s.render.engine = "CYCLES"; s.cycles.samples = 14; s.cycles.use_denoising = True; s.view_settings.view_transform = "AgX"
w = bpy.data.worlds.new("w2"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.8, 0.84, 0.88, 1)
for L in [o for o in bpy.data.objects if o.type == "LIGHT"]: bpy.data.objects.remove(L)
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(50), 0, math.radians(-35))); bpy.context.object.data.energy = 3.4
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(60), 0, math.radians(160))); bpy.context.object.data.energy = 1.3
dst.hide_render = True
for c0 in [o for o in bpy.data.objects if o.type == "CAMERA"]: bpy.data.objects.remove(c0)
bpy.ops.object.camera_add(); c = bpy.context.object; c.data.type = "ORTHO"; s.camera = c; c.data.ortho_scale = 2.6
s.render.resolution_x, s.render.resolution_y = 380, 440
for an, glb in PAARE:
    ac = neue[an]; dst.animation_data.action = ac
    try: dst.animation_data.action_slot = ac.slots[0]
    except Exception: pass
    zu = haenge(glb); f0, f1 = [int(round(v)) for v in ac.frame_range]; N = 14; rz = math.radians(35)
    for i in range(N):
        s.frame_set(int(round(f0 + (f1 - f0) * i / (N - 1)))); bpy.context.view_layer.update()
        h = dst.matrix_world @ dst.pose.bones["Hips"].head
        c.location = (h.x + math.sin(rz) * 8, h.y - math.cos(rz) * 8, 1.0); c.rotation_euler = (math.radians(90), 0, rz)
        s.render.filepath = f"{OUT}_{an.replace(chr(124), chr(95))}_{i:02d}.png"; bpy.ops.render.render(write_still=True)
    for o in zu: bpy.data.objects.remove(o)
import os
if os.environ.get("NAH"):
    for an, glb in PAARE:
        ac = neue[an]; dst.animation_data.action = ac
        try: dst.animation_data.action_slot = ac.slots[0]
        except Exception: pass
        zu = haenge(glb); f0, f1 = [int(round(v)) for v in ac.frame_range]; c.data.ortho_scale = 0.7; s.render.resolution_x, s.render.resolution_y = 420, 420
        for j, tt in enumerate((0.0, 0.2, 0.4, 0.5, 0.6, 0.8)):
            s.frame_set(int(round(f0 + (f1 - f0) * tt))); bpy.context.view_layer.update(); h = dst.matrix_world @ dst.pose.bones["RightHand"].head
            for q, rzg in enumerate((35, -70)):
                rz = math.radians(rzg); c.location = (h.x + math.sin(rz) * 8, h.y - math.cos(rz) * 8, h.z); c.rotation_euler = (math.radians(90), 0, rz)
                s.render.filepath = f"{OUT}_nah_{j}_{q}.png"; bpy.ops.render.render(write_still=True)
        for o in zu: bpy.data.objects.remove(o)
for an, ac in neue.items():
    ac.use_fake_user = True; f0_, f1_ = [int(round(v)) for v in ac.frame_range]; dst.animation_data.action = ac
    try: dst.animation_data.action_slot = ac.slots[0]
    except Exception: pass
    s.frame_set(f0_); bpy.context.view_layer.update(); h0 = dst.pose.bones["Hips"].head.copy(); s.frame_set(f1_); bpy.context.view_layer.update(); h1 = dst.pose.bones["Hips"].head.copy()
    print("HUEFTE", an, "Dauer", round((f1_ - f0_ + 1) / 30, 2), "s  Verschiebung Anfang->Ende (cm)", [round(v * 100, 1) for v in (h1 - h0)])
bpy.ops.wm.save_as_mainfile(filepath=OUT + ".blend"); print("FERTIG")
