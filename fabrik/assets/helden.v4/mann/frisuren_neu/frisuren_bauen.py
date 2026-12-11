"""Vier neue Frisuren (low-poly Hüllen) für den v4-Mann: auf den Kopf gesetzt, an Kopf und obere Brust verwogen, Wurzelfarbe als Eckpunktfarbe, grauer Grundton zum Einfärben."""
import bpy, sys, math, bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import json
import numpy as np
a = sys.argv[sys.argv.index("--") + 1:]; SKEL, KOERPER, OUT, FIT = a[:4]; FITD = json.load(open(FIT)); HAARE = [(k, v["datei"]) for k, v in FITD.items()]
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=SKEL); arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
for o in [o for o in bpy.data.objects if o.type == "MESH"]: bpy.data.objects.remove(o)
vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=KOERPER)
kopf = [o for o in bpy.data.objects if o not in vor and o.type == "MESH" and o.name.endswith("Head")][0]
bvh = BVHTree.FromPolygons([kopf.matrix_world @ v.co for v in kopf.data.vertices], [tuple(p.vertices) for p in kopf.data.polygons])
for o in [o for o in bpy.data.objects if o not in vor]: 
    if o.type in ("MESH", "ARMATURE"): bpy.data.objects.remove(o)
mat = bpy.data.materials.new("Hair"); mat.use_nodes = True; nt = mat.node_tree; B = nt.nodes["Principled BSDF"]
ca = nt.nodes.new("ShaderNodeVertexColor"); ca.layer_name = "Wurzel"; mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs["Factor"].default_value = 1.0
mx.inputs["A"].default_value = (0.78, 0.78, 0.78, 1); nt.links.new(ca.outputs["Color"], mx.inputs["B"]); nt.links.new(mx.outputs["Result"], B.inputs["Base Color"]); B.inputs["Roughness"].default_value = 0.75
mat.use_backface_culling = False
haare = []
for name, pf in HAARE:
    pfad = pf; sx, sy, sz, rx, tx, ty, tz = FITD[name]["param"]
    vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=pfad); h = [o for o in bpy.data.objects if o not in vor and o.type == "MESH"][0]
    for o in [o for o in bpy.data.objects if o not in vor and o is not h]: bpy.data.objects.remove(o)
    h.parent = None; h.name = "Hair_" + name; h.data.name = "Hair_" + name; me0 = h.data
    V = np.array([v.co[:] for v in me0.vertices], float); c, s_ = math.cos(rx), math.sin(rx); W = V * np.array([sx, sy, sz]); W = W @ np.array([[1, 0, 0], [0, c, -s_], [0, s_, c]]).T + np.array([tx, ty, tz])
    me0.vertices.foreach_set("co", W.astype(np.float32).ravel()); me0.update(); h.location = (0, 0, 0); h.rotation_euler = (0, 0, 0); h.scale = (1, 1, 1); bpy.context.view_layer.update()
    me = h.data; me.materials.clear(); me.materials.append(mat)
    # Verwiegung: oben Kopf, unter 1,50 m obere Brust (Zopf folgt den Schultern)
    vgH = h.vertex_groups.new(name="Head"); vgU = h.vertex_groups.new(name="UpperChest"); cols = []
    for v in me.vertices:
        z = (h.matrix_world @ v.co).z; t = min(1, max(0, (z - 1.50) / 0.12)); t = t * t * (3 - 2 * t)
        vgH.add([v.index], t, "REPLACE")
        if t < 1: vgU.add([v.index], 1 - t, "REPLACE")
        r = bvh.find_nearest(v.co); d = r[3] if r[0] is not None else 0.05; g = 0.60 + 0.40 * min(1, d / 0.035); cols.append(g)
    ca_ = me.color_attributes.new(name="Wurzel", type="FLOAT_COLOR", domain="POINT")
    for i, g in enumerate(cols): ca_.data[i].color = (g, g, g, 1)
    for p in me.polygons: p.use_smooth = True
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="DESELECT"); bpy.ops.mesh.edges_select_sharp(sharpness=0.95); bpy.ops.mesh.mark_sharp(); bpy.ops.object.mode_set(mode="OBJECT")
    h.parent = arm; md = h.modifiers.new("Armature", "ARMATURE"); md.object = arm
    me.calc_loop_triangles(); print("HAAR", h.name, "Dreiecke", len(me.loop_triangles), "Punkte", len(me.vertices)); haare.append(h)
for o in [o for o in bpy.data.objects if o.name.startswith('Icosphere')]: bpy.data.objects.remove(o)
for ac in bpy.data.actions: ac.use_fake_user = True
bpy.ops.wm.save_as_mainfile(filepath=OUT + ".blend")
bpy.ops.object.select_all(action="DESELECT")
for h in haare + [arm]: h.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT + ".glb", export_format="GLB", use_selection=True, export_animations=False, export_skins=True)
print("BAU OK")
