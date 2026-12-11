import bpy, sys, math
a = sys.argv[sys.argv.index("--") + 1:]; KOERPER, RUESTUNG, OUT, BEW = a[0], a[1], a[2], a[3]
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=KOERPER); arm1 = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
for o in [o for o in bpy.data.objects if o.name.startswith("Icosphere")]: bpy.data.objects.remove(o)
vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=RUESTUNG)
neu = [o for o in bpy.data.objects if o not in vor]; arm2 = [o for o in neu if o.type == "ARMATURE"][0]
for o in neu:
    if o.type != "MESH": continue
    if o.name.startswith(("Hands_", "Feet_")): bpy.data.objects.remove(o); continue
    o.parent = arm1
    for m in o.modifiers:
        if m.type == "ARMATURE": m.object = arm1
for o in list(bpy.data.objects):
    if o.type == "MESH" and o.name.startswith(("Base_PlainMale_UpperBody", "Base_PlainMale_LowerBody")): bpy.data.objects.remove(o)
bpy.data.objects.remove(arm2)
vor2 = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=BEW)
for o in [o for o in bpy.data.objects if o not in vor2]: bpy.data.objects.remove(o)
for ac in bpy.data.actions: ac.use_fake_user = True
print("TEILE", sorted(o.name for o in bpy.data.objects if o.type == "MESH"))
arm1.animation_data_create(); acts = {x.name: x for x in bpy.data.actions}
s.render.engine = "CYCLES"; s.cycles.samples = 40; s.cycles.use_denoising = True; s.view_settings.view_transform = "AgX"
w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.8, 0.84, 0.88, 1)
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(50), 0, math.radians(-35))); bpy.context.object.data.energy = 3.4
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(60), 0, math.radians(160))); bpy.context.object.data.energy = 1.3
arm1.hide_render = True
bpy.ops.object.camera_add(); c = bpy.context.object; c.data.type = "ORTHO"; s.camera = c
from PIL import Image
T = []
DAUER = {"hieb2h": 1.0, "block": 0.33, "laufen": 0.67, "bogen_spannen": 1.2, "tod": 1.3, "hieb1h": 1.0, "stehlen": 1.5}
for (act, t, rz) in (("hieb2h", 0.40, 30), ("hieb2h", 0.55, 30), ("block", 0.2, 30), ("laufen", 0.20, 90), ("tod", 0.8, 30), ("stehlen", 0.7, 30)):
    ac = acts[act]; arm1.animation_data.action = ac; arm1.animation_data.action_slot = ac.slots[0]; f0, f1 = ac.frame_range; s.frame_set(int(f0 + t / DAUER[act] * (f1 - f0)))
    s.render.resolution_x, s.render.resolution_y = 460, 600; c.data.ortho_scale = 2.0; rz_ = math.radians(rz); c.location = (math.sin(rz_) * 8, -math.cos(rz_) * 8, 0.9); c.rotation_euler = (math.radians(90), 0, rz_)
    s.render.filepath = OUT + "_t.png"; bpy.ops.render.render(write_still=True); T.append(Image.open(OUT + "_t.png").convert("RGB").copy())
im = Image.new("RGB", (sum(t.width for t in T), 600), (205, 210, 216)); x = 0
for t in T: im.paste(t, (x, 0)); x += t.width
im.save(OUT + ".png"); bpy.ops.wm.save_as_mainfile(filepath=OUT + ".blend")
