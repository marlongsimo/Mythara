import bpy, sys, math, bmesh
import numpy as np
from mathutils import Vector, kdtree
a = sys.argv[sys.argv.index("--") + 1:]; GEHEN, LAUFEN, ALT, RUEST, OUT = a[:5]; BEIN = len(a) > 5 and a[5] == "bein"
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=GEHEN); arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]; body = [o for o in bpy.data.objects if o.type == "MESH"][0]; body.name = "Base_Mixamo_Body"
act_gehen = bpy.data.actions[0]; print("ACT", act_gehen.name)
me = body.data; print("KOERPER Dreiecke", len(me.polygons), "Gruppen", len(body.vertex_groups))
# --- alter Körper nur als Vorlage der Teile (Schwerpunkte der Flächen) -------------------------------------------------------------------
vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=ALT)
alte = [o for o in bpy.data.objects if o not in vor and o.type == "MESH" and o.name.startswith("Base_PlainMale_")]
kd = kdtree.KDTree(sum(len(o.data.polygons) for o in alte)); lab = []
for o in alte:
    for p in o.data.polygons: kd.insert(o.matrix_world @ p.center, len(lab)); lab.append(o.name.replace("Base_PlainMale_", ""))
kd.balance()
mw = body.matrix_world; teil = {"Feet": 0, "Hands": 0, "Head": 0, "LowerBody": 0, "UpperBody": 0}; weg = []; maxd = 0
for p in me.polygons:
    co, i, d = kd.find(mw @ p.center); maxd = max(maxd, d); teil[lab[i]] += 1
    if lab[i] in ("UpperBody", "LowerBody"): weg.append(p.index)
print("TEILE", teil, "max Abstand zum Original (mm)", round(maxd * 1000, 2))
for o in [o for o in bpy.data.objects if o not in vor]:
    if o.type == "MESH" or o.type == "ARMATURE": bpy.data.objects.remove(o)
bpy.ops.object.select_all(action="DESELECT"); body.select_set(True); bpy.context.view_layer.objects.active = body
bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in weg], context="FACES_ONLY"); bm.to_mesh(me); bm.free()
# lose Punkte entfernen
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.delete_loose(use_verts=True, use_edges=True, use_faces=False); bpy.ops.object.mode_set(mode="OBJECT")
print("KOERPER nach Entfernen", len(me.polygons), "Flaechen")
if BEIN:                                           # Beingelenke auf die Stellen des v4-Skeletts setzen, damit die Rüstungsgewichte dort drehen, wofür sie gemacht sind
    bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT"); E = arm.data.edit_bones
    for sg, X in (("Left", 1), ("Right", -1)):
        hip = Vector((X * 0.095, 0.029, 0.905)); knie = Vector((X * 0.142, 0.03, 0.505)); kn = Vector((X * 0.175, 0.065, 0.105))
        E["mixamorig:" + sg + "UpLeg"].head = hip; E["mixamorig:" + sg + "UpLeg"].tail = knie; E["mixamorig:" + sg + "Leg"].head = knie; E["mixamorig:" + sg + "Leg"].tail = kn; E["mixamorig:" + sg + "Foot"].head = kn
    bpy.ops.object.mode_set(mode="OBJECT"); print("BEINE angepasst")
# --- Rüstung laden, Gewichte auf Mixamo-Namen umbenennen ----------------------------------------------------------------------------------
vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=RUEST)
neu = [o for o in bpy.data.objects if o not in vor]; arm2 = [o for o in neu if o.type == "ARMATURE"][0]
MAP = {"Hips": "Hips", "Root": "Hips", "Spine": "Spine", "Chest": "Spine1", "UpperChest": "Spine2", "Neck": "Neck", "Head": "Head"}
for sd, ms in (("Left", "Left"), ("Right", "Right")):
    MAP.update({sd + "Shoulder": ms + "Shoulder", sd + "UpperArm": ms + "Arm", sd + "LowerArm": ms + "ForeArm", sd + "Hand": ms + "Hand", sd + "UpperLeg": ms + "UpLeg", sd + "LowerLeg": ms + "Leg", sd + "Foot": ms + "Foot", sd + "Toes": ms + "ToeBase"})
    for f in ("Index", "Middle", "Ring", "Little", "Thumb"):
        for k in (1, 2, 3): MAP[f"{sd}{f}{k}"] = f"{ms}Hand{'Pinky' if f == 'Little' else f}{k}"
bonen = {b.name for b in arm.data.bones}; fehl = set(); ruest = []
for o in neu:
    if o.type != "MESH": continue
    if o.name.startswith(("Hands_", "Feet_", "Icosphere")): bpy.data.objects.remove(o); continue
    names = {g.index: g.name for g in o.vertex_groups}; gew = {}
    for v in o.data.vertices:
        for g in v.groups:
            ziel = MAP.get(names[g.group]); 
            if ziel is None or "mixamorig:" + ziel not in bonen: fehl.add(names[g.group]); continue
            gew.setdefault("mixamorig:" + ziel, {}); 
            gew["mixamorig:" + ziel][v.index] = gew["mixamorig:" + ziel].get(v.index, 0.0) + g.weight
    o.vertex_groups.clear()
    for n, d in gew.items():
        vg = o.vertex_groups.new(name=n)
        for vi, w in d.items(): vg.add([vi], min(w, 1.0), "REPLACE")
    o.parent = arm
    for m in o.modifiers:
        if m.type == "ARMATURE": m.object = arm
    ruest.append(o)
bpy.data.objects.remove(arm2)
print("RUESTUNG", [o.name for o in ruest], "nicht zugeordnet:", sorted(fehl))
# --- zweite Bewegung (Laufen) dazuholen ------------------------------------------------------------------------------------------------------
vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=LAUFEN)
for o in [o for o in bpy.data.objects if o not in vor]: bpy.data.objects.remove(o)
for ac in list(bpy.data.actions):
    if ac.name in ("Idle", "Run", "Walk"): bpy.data.actions.remove(ac)
for ac in bpy.data.actions: ac.use_fake_user = True
print("AKTIONEN", [x.name for x in bpy.data.actions])
bpy.ops.wm.save_as_mainfile(filepath=OUT + ".blend")
# --- Vorschau ---------------------------------------------------------------------------------------------------------------------------------
arm.animation_data_create(); acts = {x.name: x for x in bpy.data.actions}
s.render.engine = "CYCLES"; s.cycles.samples = 40; s.cycles.use_denoising = True; s.view_settings.view_transform = "AgX"
w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.8, 0.84, 0.88, 1)
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(50), 0, math.radians(-35))); bpy.context.object.data.energy = 3.4
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(60), 0, math.radians(160))); bpy.context.object.data.energy = 1.3
arm.hide_render = True; bpy.ops.object.camera_add(); c = bpy.context.object; c.data.type = "ORTHO"; s.camera = c
from PIL import Image
T = []
for an in acts:
    ac = acts[an]; f0, f1 = ac.frame_range
    for (t, rz, sc, z) in ((0.0, 90, 2.1, 0.95), (0.25, 90, 2.1, 0.95), (0.5, 90, 2.1, 0.95), (0.75, 90, 2.1, 0.95), (0.25, 30, 2.1, 0.95), (0.5, 30, 0.9, 1.3)):
        arm.animation_data.action = ac
        try: arm.animation_data.action_slot = ac.slots[0]
        except Exception: pass
        s.frame_set(int(f0 + t * (f1 - f0))); s.render.resolution_x, s.render.resolution_y = 440, 600; c.data.ortho_scale = sc; rz_ = math.radians(rz); c.location = (math.sin(rz_) * 8, -math.cos(rz_) * 8, z); c.rotation_euler = (math.radians(90), 0, rz_)
        s.render.filepath = OUT + "_t.png"; bpy.ops.render.render(write_still=True); T.append(Image.open(OUT + "_t.png").convert("RGB").copy())
n = len(T) // len(acts); im = Image.new("RGB", (440 * n, 600 * len(acts)), (205, 210, 216))
for i, t in enumerate(T): im.paste(t, ((i % n) * 440, (i // n) * 600))
im.save(OUT + ".png")
