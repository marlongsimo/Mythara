import bpy, sys, math, json
from mathutils import Vector
A = sys.argv[sys.argv.index("--") + 1:]; G, OUT = A[0], A[1]
S = "/tmp/claude-0/s/744156721948/scratchpad/h5s/"
M = json.load(open(S + f"k/held5{G}.json"))
FIG = [("Grundkleidung", [], "simpleparted" if G == "mann" else "long"),
       ("Training", ["ruestung.brust.training", "ruestung.beine.trainingshose"], None),
       ("Nahkampf gewöhnlich", ["kopf.helm.embersteel.gewoehnlich", "ruestung.brust.embersteel.gewoehnlich", "ruestung.beine.embersteel.gewoehnlich"], None),
       ("Fernkampf episch", ["kopf.helm.pirscher.episch", "ruestung.brust.pirscher.episch", "ruestung.beine.pirscher.episch"], None),
       ("Magie legendär", ["kopf.helm.magier.legendaer", "ruestung.brust.magier.legendaer", "ruestung.beine.magier.legendaer"], None),
       ("Brust allein (Beine Grundkleidung)", ["ruestung.brust.embersteel.mythisch"], "mohawk" if G == "mann" else "bob"),
       ("Bergwächter", ["kopf.helm.bergwaechter", "ruestung.brust.bergwaechter", "ruestung.beine.bergwaechter"], None)]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def imp(f):
    vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f)
    neu = [o for o in bpy.data.objects if o not in vor]
    for o in [o for o in neu if o.name.startswith("Icosphere")]: bpy.data.objects.remove(o)
    return [o for o in bpy.data.objects if o not in vor]
for i, (titel, teile, frisur) in enumerate(FIG):
    neu = imp(S + f"aus/held5{G}_g.glb"); arm = [o for o in neu if o.type == "ARMATURE"][0]
    ac = [a for a in bpy.data.actions if a.name.split("_")[0].split(".")[0] == "ruhe"][0]
    arm.animation_data_create()
    for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
    arm.animation_data.action = ac
    try: arm.animation_data.action_slot = ac.slots[0]
    except Exception: pass
    verdeckt = set(); haar = bart = True
    for t in teile:
        basis = t.rsplit(".", 1)[0] if t.rsplit(".", 1)[-1] in ("gewoehnlich", "selten", "episch", "legendaer", "mythisch") else t
        e = M["teile"][basis]; verdeckt |= set(e["verdeckt"]); haar &= e["haar"]; bart &= e["bart"]
        tn = imp(S + f"teile/{G}/{t}.glb")
        for o in tn:
            if o.type == "MESH":
                mw = o.matrix_world.copy(); o.parent = arm; o.matrix_world = mw
                for md in o.modifiers:
                    if md.type == "ARMATURE": md.object = arm
        for o in tn:
            if o.type == "ARMATURE": bpy.data.objects.remove(o)
    for o in neu:
        if o.type != "MESH": continue
        n = o.name.rsplit(".", 1)[0] if o.name.rsplit(".", 1)[-1].isdigit() else o.name
        if n.startswith("koerper.") and n.split(".")[1] in verdeckt: o.hide_render = True
        if n.startswith("kopf.haar."): o.hide_render = not (haar and frisur and n == "kopf.haar." + frisur)
        if n.startswith("kopf.bart."): o.hide_render = not (bart and G == "mann" and i in (0, 5) and n == "kopf.bart.beard")
        if n.startswith("kopf.") and not o.hide_render:
            for ms in o.material_slots:
                for nd in ms.material.node_tree.nodes:
                    if nd.type == "BSDF_PRINCIPLED":
                        nd.inputs["Base Color"].default_value = (0.09, 0.05, 0.03, 1)
                        for l in list(ms.material.node_tree.links):
                            if l.to_socket == nd.inputs["Base Color"]:
                                mix = ms.material.node_tree.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs[0].default_value = 1
                                ms.material.node_tree.links.new(l.from_socket, mix.inputs[6]); mix.inputs[7].default_value = (0.26, 0.16, 0.1, 1)
                                ms.material.node_tree.links.remove(l); ms.material.node_tree.links.new(mix.outputs[2], nd.inputs["Base Color"])
    arm.location.x = i * 1.1
sc.frame_set(1)
sc.render.engine = "CYCLES"; sc.cycles.samples = 24; sc.cycles.use_denoising = True; sc.view_settings.view_transform = "AgX"
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.78, 0.82, 0.86, 1)
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(50), 0, math.radians(-25))); bpy.context.object.data.energy = 3.2
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(65), 0, math.radians(160))); bpy.context.object.data.energy = 1.0
cam = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co; cam.type = "ORTHO"; cam.ortho_scale = 1.1 * len(FIG) + 0.3
co.location = Vector((0.55 * (len(FIG) - 1), -8, 0.98)); co.rotation_euler = (math.radians(90), 0, 0)
sc.render.resolution_x, sc.render.resolution_y = 330 * len(FIG), 620
sc.render.filepath = OUT; bpy.ops.render.render(write_still=True); print("FERTIG", [f[0] for f in FIG])
