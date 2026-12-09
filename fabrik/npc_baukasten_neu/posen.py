import bpy, sys, os, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; OUT = a[0]; liste = [x.split(':') for x in a[1].split(',')]; az = math.radians(float(a[2]) if len(a) > 2 else -30)
sc = bpy.context.scene; arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x, sc.render.resolution_y = 500, 620; sc.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.3, 0.33, 0.38, 1)
for n, e, r in (('k', 3.2, (50, 0, -35)), ('r', 1.5, (-55, 0, 160))):
    l = bpy.data.objects.new(n, bpy.data.lights.new(n, 'SUN')); l.data.energy = e; l.rotation_euler = [math.radians(x) for x in r]; sc.collection.objects.link(l)
bpy.ops.mesh.primitive_plane_add(size=8); 
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); cam.data.lens = 35; sc.camera = cam
z = Vector((0, 0, 0.9)); el = math.radians(8); d = 2.9
cam.location = z + Vector((math.sin(az) * math.cos(el) * d, -math.cos(az) * math.cos(el) * d, math.sin(el) * d)); cam.rotation_euler = (z - cam.location).to_track_quat('-Z', 'Y').to_euler()
os.makedirs(OUT, exist_ok=True)
for i, (act, f) in enumerate(liste):
    arm.animation_data.action = bpy.data.actions[act]
    try: arm.animation_data.action_slot = bpy.data.actions[act].slots[0]
    except Exception: pass
    sc.frame_set(int(f)); sc.render.filepath = os.path.join(OUT, f'{i:02d}.png'); bpy.ops.render.render(write_still=True)
