"""Einzelbild einer NPC-.blend:  Blender -b x.blend --python bild.py -- <out.png> [az=-25] [d=3.0] [z=0.9] [el=8] [b=500] [h=800]"""
import bpy, sys, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; OUT = a[0]; opt = dict(x.split('=', 1) for x in a[1:] if '=' in x)
az = float(opt.get('az', -25)); d = float(opt.get('d', 3.0)); zz = float(opt.get('z', 0.9)); el = math.radians(float(opt.get('el', 8)))
sc = bpy.context.scene
for o in list(bpy.data.objects):
    if o.type in ('CAMERA', 'LIGHT'): bpy.data.objects.remove(o)
sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x, sc.render.resolution_y = int(opt.get('b', 500)), int(opt.get('h', 800)); sc.view_settings.view_transform = 'Standard'
try: sc.eevee.taa_render_samples = 16
except Exception: pass
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.32, 0.36, 0.42, 1); bg.inputs[1].default_value = 0.9
def licht(e, rot, f):
    l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = e; l.data.color = f; l.rotation_euler = [math.radians(r) for r in rot]; sc.collection.objects.link(l)
licht(3.2, (50, 0, -35), (1, 0.95, 0.88)); licht(1.2, (-55, 0, 160), (0.8, 0.7, 1))
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); cam.data.lens = 50
z = Vector((0, 0, zz)); r = math.radians(az)
cam.location = z + Vector((math.sin(r) * math.cos(el) * d, -math.cos(r) * math.cos(el) * d, math.sin(el) * d)); cam.rotation_euler = (z - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.camera = cam
sc.frame_set(1); sc.render.filepath = OUT; bpy.ops.render.render(write_still=True)
