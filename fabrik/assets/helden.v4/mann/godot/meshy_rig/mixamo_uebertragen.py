import bpy, sys, math
from mathutils import Matrix, Vector, Quaternion
a = sys.argv[sys.argv.index("--") + 1:]; BL, OUT = a[0], a[1]; CLIPS = [x.split("=") for x in a[2:]]      # name=pfad.fbx
bpy.ops.wm.open_mainfile(filepath=BL); s = bpy.context.scene
tgt = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]; tgt.animation_data_create()
for t in list(tgt.animation_data.nla_tracks): tgt.animation_data.nla_tracks.remove(t)
for ac in list(bpy.data.actions): bpy.data.actions.remove(ac)
for pb in tgt.pose.bones: pb.rotation_mode = "QUATERNION"
tmw = tgt.matrix_world.copy()
def tief(b): return 0 if b.parent is None else 1 + tief(b.parent)
order = sorted([b for b in tgt.data.bones if not b.name.endswith("_End")], key=tief)
def m3(M): return M.to_3x3().normalized()
def pose_word(arm, pb): return m3(arm.matrix_world @ pb.matrix)
results = []
for name, pfad in CLIPS:
    vor = set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=pfad)
    src = [o for o in bpy.data.objects if o not in vor and o.type == "ARMATURE"][0]; sact = src.animation_data.action
    pre = [b.name.split(":")[0] for b in src.data.bones][0]
    f0, f1 = [int(v) for v in sact.frame_range]; fps_q = 60; ziel_fps = 30; schritt = fps_q // ziel_fps
    sm = {b.name.split(":")[-1]: b for b in src.data.bones}
    # Ruheorientierungen (Welt)
    srest = {k: m3(src.matrix_world @ b.matrix_local) for k, b in sm.items()}
    trest = {b.name.split(":")[-1]: m3(tmw @ b.matrix_local) for b in tgt.data.bones}
    hs0 = src.matrix_world @ sm["Hips"].head_local; ht0 = tmw @ tgt.data.bones["mixamorig:Hips"].head_local; ratio = ht0.z / hs0.z
    print("KLIPP", name, "Bilder", f0, f1, "Hueftenverhaeltnis", round(ratio, 3))
    act = bpy.data.actions.new(name); tgt.animation_data.action = act
    try: tgt.animation_data.action_slot = act.slots[0] if act.slots else act.slots.new("OBJECT", tgt.name)
    except Exception as e: print("slot", e)
    src.animation_data.action = sact
    for pb in tgt.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
    ofs = 0
    for fr in range(f0, f1 + 1, schritt):
        s.frame_set(fr); bpy.context.view_layer.update()
        spo = {k: (pose_word(src, src.pose.bones[b.name])) for k, b in sm.items()}; shead = (src.matrix_world @ src.pose.bones["mixamorig9:Hips"].head)
        for pb in tgt.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
        bpy.context.view_layer.update()
        for b in order:
            k = b.name.split(":")[-1]
            if k not in spo: continue
            pb = tgt.pose.bones[b.name]; cur = pose_word(tgt, pb); d = spo[k].col[1]
            # Roll der Quelle um die Knochenachse (zusätzlich zur kürzesten Drehung der Ruhelage)
            qs = srest[k].col[1].rotation_difference(d); rs = qs.to_matrix() @ srest[k]; xs, xp = rs.col[0], spo[k].col[0]
            ang = math.atan2(d.dot(xs.cross(xp)), xs.dot(xp))
            qt = cur.col[1].rotation_difference(d); new = Matrix.Rotation(ang, 3, d) @ qt.to_matrix() @ cur
            M = tgt.matrix_world @ pb.matrix
            if k == "Hips": tr = ht0 + (shead - hs0) * ratio
            else: tr = M.translation
            pb.matrix = tmw.inverted() @ Matrix.LocRotScale(tr, new.to_quaternion(), None); bpy.context.view_layer.update()
        fz = 1 + ofs; ofs += 1
        for b in order:
            pb = tgt.pose.bones[b.name]; pb.keyframe_insert("rotation_quaternion", frame=fz)
            if b.name.endswith("Hips"): pb.keyframe_insert("location", frame=fz)
    act.use_fake_user = True; results.append((name, act.name, 1 + ofs - 1))
    for o in [o for o in bpy.data.objects if o not in vor]: bpy.data.objects.remove(o)
    for ac in list(bpy.data.actions):
        if ac.name.startswith("Armature|"): bpy.data.actions.remove(ac)
print("ERGEBNIS", results)
tgt.animation_data.action = None
bpy.ops.wm.save_as_mainfile(filepath=OUT + ".blend")
