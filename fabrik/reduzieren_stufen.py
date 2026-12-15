import bpy, sys, math, os
from mathutils import Vector
A = sys.argv[sys.argv.index("--") + 1:]; EIN, OUT = A[0], A[1]; ZIELE = [int(x) for x in A[2].split(",")]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
if EIN.lower().endswith(".fbx"):
    bpy.ops.import_scene.fbx(filepath=EIN)
    basis = EIN[:-4]; ob_ = [o for o in bpy.data.objects if o.type == "MESH"][0]
    mt = bpy.data.materials.new("mat"); mt.use_nodes = True; nt = mt.node_tree; bs = nt.nodes["Principled BSDF"]
    def tex(pfad, farbe=True):
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(pfad)
        if not farbe: t.image.colorspace_settings.name = "Non-Color"
        return t
    import os as _o
    nt.links.new(tex(basis + ".png").outputs[0], bs.inputs["Base Color"])
    if _o.path.exists(basis + "_roughness.png"): nt.links.new(tex(basis + "_roughness.png", False).outputs[0], bs.inputs["Roughness"])
    if _o.path.exists(basis + "_metallic.png"): nt.links.new(tex(basis + "_metallic.png", False).outputs[0], bs.inputs["Metallic"])
    for _e in ("_emission.png", "_emit.png"):
        if _o.path.exists(basis + _e):
            nt.links.new(tex(basis + _e).outputs[0], bs.inputs["Emission Color"]); bs.inputs["Emission Strength"].default_value = 1.0; break
    if _o.path.exists(basis + "_normal.png"):
        nm = nt.nodes.new("ShaderNodeNormalMap"); nt.links.new(tex(basis + "_normal.png", False).outputs[0], nm.inputs["Color"]); nt.links.new(nm.outputs[0], bs.inputs["Normal"])
    ob_.data.materials.clear(); ob_.data.materials.append(mt)
    for o in [o for o in bpy.data.objects if o.type != "MESH"]: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action="DESELECT"); ob_.select_set(True); bpy.context.view_layer.objects.active = ob_; bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
else:
    bpy.ops.import_scene.gltf(filepath=EIN)
ob = [o for o in bpy.data.objects if o.type == "MESH"][0]
for o in [o for o in bpy.data.objects if o.type == "MESH" and o != ob]: bpy.data.objects.remove(o)
bb = [ob.matrix_world @ Vector(c) for c in ob.bound_box]; lo = Vector([min(v[i] for v in bb) for i in range(3)]); hi = Vector([max(v[i] for v in bb) for i in range(3)])
gr = hi - lo; print("GROESSE", [round(x, 2) for x in gr])
import bmesh
bm = bmesh.new(); bm.from_mesh(ob.data); vor_ = len(bm.verts); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0002); bm.to_mesh(ob.data); print("VERTS", vor_, "->", len(bm.verts)); bm.free()
ob.data.calc_loop_triangles(); voll = len(ob.data.loop_triangles); print("VOLL", voll)
kopien = [(voll, ob)]
for i, z in enumerate(ZIELE):
    k = ob.copy(); k.data = ob.data.copy(); bpy.context.collection.objects.link(k)
    m = k.modifiers.new("d", "DECIMATE"); m.ratio = z / voll; m.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = k; [x.select_set(False) for x in bpy.context.selected_objects]; k.select_set(True)
    bpy.ops.object.modifier_apply(modifier="d"); k.data.calc_loop_triangles(); kopien.append((len(k.data.loop_triangles), k))
    print("STUFE", z, len(k.data.loop_triangles))
    if os.environ.get("EXPORT"):
        for im in bpy.data.images:
            if im.size[0] > 1024: im.scale(1024, 1024)
        for x in bpy.data.objects: x.select_set(x == k)
        bpy.ops.export_scene.gltf(filepath=f"{OUT}_{z}.glb", export_format="GLB", use_selection=True, export_image_format="AUTO")
abst = max(gr.x, gr.y) * 1.25
for i, (n, k) in enumerate(kopien): k.location.x += i * abst
sc.render.engine = "CYCLES"; sc.cycles.samples = 16; sc.cycles.use_denoising = True; sc.view_settings.view_transform = "AgX"
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.8, 0.84, 0.88, 1)
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(50), 0, math.radians(-35))); bpy.context.object.data.energy = 3.2
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(60), 0, math.radians(160))); bpy.context.object.data.energy = 1.2
cam = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", cam); bpy.context.collection.objects.link(co); sc.camera = co; cam.type = "ORTHO"
breite = abst * len(kopien); cam.ortho_scale = max(breite, gr.z * 1.2 * len(kopien) / 3.2)
c = Vector(((len(kopien) - 1) * abst / 2 + (lo.x + hi.x) / 2, (lo.y + hi.y) / 2, (lo.z + hi.z) / 2))
richt = Vector((0.35, -1, 0.15)).normalized(); co.location = c + Vector((0, -10, 1.5)); co.rotation_euler = (math.radians(82), 0, 0)
sc.render.resolution_x, sc.render.resolution_y = 1600 * len(kopien) // 5 + 1, 520
sc.render.filepath = OUT + ".png"; bpy.ops.render.render(write_still=True)
print("FERTIG")
