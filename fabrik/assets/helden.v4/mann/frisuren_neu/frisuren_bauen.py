"""Vier neue Frisuren (low-poly Hüllen) für den v4-Mann: auf den Kopf gesetzt, an Kopf und obere Brust verwogen, Wurzelfarbe als Eckpunktfarbe, grauer Grundton zum Einfärben."""
import bpy, sys, math, bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index("--") + 1:]; SKEL, KOERPER, OUT = a[:3]; HAARE = [x.split("=") for x in a[3:]]            # name=pfad@skala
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
    pfad, skala = pf.split("@")
    vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=pfad); h = [o for o in bpy.data.objects if o not in vor and o.type == "MESH"][0]
    for o in [o for o in bpy.data.objects if o not in vor and o is not h]: bpy.data.objects.remove(o)
    h.parent = None; h.name = "Hair_" + name; h.data.name = "Hair_" + name; viking = False; sc = float(skala)
    h.scale = (sc, sc, sc); bpy.context.view_layer.update(); hv = np.array([h.matrix_world @ v.co for v in h.data.vertices]); kap = hv[hv[:, 2] > hv[:, 2].max() - 0.12] if viking else hv
    h.location = (-(kap[:, 0].max() + kap[:, 0].min()) / 2, -0.01 - (kap[:, 1].max() + kap[:, 1].min()) / 2, 1.845 - hv[:, 2].max())
    bpy.ops.object.select_all(action="DESELECT"); h.select_set(True); bpy.context.view_layer.objects.active = h; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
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
