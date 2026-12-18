"""Rucksackbild eines Pets ohne GPU (Cycles, durchsichtig, Ruhelage Bild 0; Teile unter dem Boden werden ausgeblendet). lauf.py pet_symbol.py -- <pet.glb ungepackt> <bild.png>  → danach auf 256 × 256 webp zuschneiden"""
import bpy, sys, math
from mathutils import Vector
a = sys.argv[sys.argv.index("--") + 1:]; IN, OUT = a[0], a[1]
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
s.render.engine = "CYCLES"; s.cycles.samples = 48; s.cycles.use_denoising = True; s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = 512
w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[1].default_value = 0.9
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(40), 0, math.radians(-30))); bpy.context.object.data.energy = 3.5
bpy.ops.import_scene.gltf(filepath=IN)
bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, -0.003)); hp = bpy.context.object; hm = bpy.data.materials.new("aus"); hm.use_nodes = True
nt = hm.node_tree; nt.nodes.clear(); ho = nt.nodes.new("ShaderNodeHoldout"); out = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(ho.outputs[0], out.inputs[0]); hp.data.materials.append(hm)
for o in bpy.data.objects:
    if o.type == "ARMATURE" and o.animation_data:
        for t in list(o.animation_data.nla_tracks): o.animation_data.nla_tracks.remove(t)
        o.animation_data.action = bpy.data.actions.get("ruhe")
s.frame_set(0); dg = bpy.context.evaluated_depsgraph_get()
pts = [o.matrix_world @ v.co for o in bpy.data.objects if o.type == "MESH" and o != hp for v in o.evaluated_get(dg).to_mesh().vertices]
pts = [p for p in pts if p.z > -0.02]
lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)]); m = (lo + hi) / 2; r = (hi - lo).length / 2
az = math.radians(-35); d = Vector((math.sin(az), -math.cos(az), 0.45)).normalized()
bpy.ops.object.camera_add(location=m + d * r * 3.2); c = bpy.context.object; c.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler(); s.camera = c; c.data.lens = 50
s.render.filepath = OUT; bpy.ops.render.render(write_still=True)
