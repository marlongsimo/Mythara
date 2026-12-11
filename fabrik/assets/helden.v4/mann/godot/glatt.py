import bpy, sys, math, bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index("--") + 1:]; SRC, OUT, STUFE = a[0], a[1], int(a[2]); UVM = a[3] if len(a) > 3 else "NONE"
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC)
for o in [o for o in bpy.data.objects if o.name.startswith("Icosphere")]: bpy.data.objects.remove(o)
arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
if arm.animation_data: arm.animation_data.action = None
for pb in arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
bpy.context.view_layer.update()
teile = [o for o in bpy.data.objects if o.type == "MESH"]; tri0 = tri1 = 0; maxabw = 0.0; summe = 0
for o in teile:
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.remove_doubles(threshold=0.00002); bpy.ops.object.mode_set(mode="OBJECT")      # glTF trennt Punkte an UV-Nähten: erst verschweißen, sonst reißt die Unterteilung dort auf
    me = o.data; me.calc_loop_triangles(); tri0 += len(me.loop_triangles)
    bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons]); orig = list(range(len(me.vertices)))
    bm = bmesh.new(); bm.from_mesh(o.data); cl = bm.edges.layers.float.get("crease_edge") or bm.edges.layers.float.new("crease_edge"); nk = 0
    for e in bm.edges:
        if not e.is_boundary and len(e.link_faces) == 2 and e.link_faces[0].normal.angle(e.link_faces[1].normal) > 1.1: e[cl] = 1.0; nk += 1      # harte Kanten (Saum, Kragen, Gürtel) bleiben scharf
    bm.to_mesh(o.data); bm.free(); print("KANTEN", o.name, nk)
    bm = bmesh.new(); bm.from_mesh(o.data); SA = np.array([e.verts[0].co[:] for e in bm.edges if e.is_boundary]); SB = np.array([e.verts[1].co[:] for e in bm.edges if e.is_boundary]); bm.free()
    sub = o.modifiers.new("Subdivision", "SUBSURF"); sub.levels = STUFE; sub.render_levels = STUFE; sub.subdivision_type = "CATMULL_CLARK"; sub.uv_smooth = UVM
    bpy.ops.object.modifier_move_to_index(modifier="Subdivision", index=0); bpy.ops.object.modifier_apply(modifier="Subdivision")
    if len(SA):                                  # Raender (Hals, Handgelenk, Saum ...) auf die alte Kante zurücksetzen: keine Lücken zu anderen Teilen und zur Rüstung
        bm = bmesh.new(); bm.from_mesh(o.data); n_snap = 0; AB = SB - SA; L2 = np.maximum((AB * AB).sum(1), 1e-12)
        for v in bm.verts:
            if v.is_boundary:
                pt = np.array(v.co[:]); t = np.clip(((pt - SA) * AB).sum(1) / L2, 0, 1); q = SA + t[:, None] * AB; d = ((q - pt) ** 2).sum(1); k = int(d.argmin()); v.co = q[k]; n_snap += 1
        bm.to_mesh(o.data); bm.free()
    me = o.data; me.calc_loop_triangles(); tri1 += len(me.loop_triangles)
    for p in me.polygons: p.use_smooth = True
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="DESELECT"); bpy.ops.mesh.edges_select_sharp(sharpness=1.0); bpy.ops.mesh.mark_sharp(); bpy.ops.object.mode_set(mode="OBJECT")
    ohne = sum(1 for v in me.vertices if not any(g.weight > 0 for g in v.groups))
    # Abweichung zur Ausgangsflaeche (naechster Ausgangspunkt, grob)
    ds = []
    for v in me.vertices:
        r = bvh.find_nearest(v.co); ds.append(r[3] if r[0] is not None else 0)
    mx = max(ds); mw = sum(ds) / len(ds)
    print("TEIL", o.name, len(orig), "->", len(me.vertices), "ohne Gewicht", ohne, "UV", len(me.uv_layers), "Abstand zur Ausgangsflaeche max/mittel (mm)", round(mx * 1000, 1), round(mw * 1000, 2))
print("DREIECKE", tri0, "->", tri1)
for m in bpy.data.materials:                      # Godot: ohne Angabe wäre die Haut völlig matt (Rauheit 1)
    if m.use_nodes:
        b = m.node_tree.nodes.get("Principled BSDF")
        if b: b.inputs["Roughness"].default_value = 0.68; b.inputs["Metallic"].default_value = 0.0
for ac in bpy.data.actions: ac.use_fake_user = True
bpy.ops.wm.save_as_mainfile(filepath=OUT + ".blend")
bpy.ops.object.select_all(action="DESELECT")
for o in teile + [arm]: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT + ".glb", export_format="GLB", use_selection=True, export_animations=True, export_animation_mode="ACTIONS", export_skins=True, export_image_format="AUTO")
print("GLATT OK")
