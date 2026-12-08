"""Schnellansicht: Blender -b X.blend --python sicht.py -- out.png [az1,az2,..] [z] [hoehe_bild]"""
import bpy, sys, os, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; OUT = a[0]; AZ = [float(x) for x in (a[1] if len(a) > 1 else '0,-35,90,180').split(',')]
ZZ = float(a[2]) if len(a) > 2 else 0.9; SPAN = float(a[3]) if len(a) > 3 else 2.0
sc = bpy.context.scene
for o in list(bpy.data.objects):
    if o.type in ('CAMERA', 'LIGHT'): bpy.data.objects.remove(o)
sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x, sc.render.resolution_y = 600, 900; sc.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.32, 0.36, 0.42, 1); bg.inputs[1].default_value = 0.9
def licht(e, rot, f):
    l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'SUN')); l.data.energy = e; l.data.color = f; l.rotation_euler = [math.radians(r) for r in rot]; sc.collection.objects.link(l)
licht(3.0, (50, 0, -35), (1, 0.95, 0.88)); licht(1.0, (-55, 0, 160), (0.8, 0.7, 1))
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = SPAN
bilder = []
for i, az in enumerate(AZ):
    r = math.radians(az); z = Vector((0, 0, ZZ)); d = 6
    cam.location = z + Vector((math.sin(r) * d, -math.cos(r) * d, 0)); cam.rotation_euler = (z - cam.location).to_track_quat('-Z', 'Y').to_euler()
    p = f'{OUT}_{i}.png'; sc.render.filepath = p; bpy.ops.render.render(write_still=True); bilder.append(p)
open(OUT + '.liste', 'w').write('\n'.join(bilder))
