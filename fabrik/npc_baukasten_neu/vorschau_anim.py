"""Animierte Vorschau aller Bewegungen: feste Kamera schräg von vorn, Boden, Drei-Punkt-Licht. Bilder nach <ordner>/%04d.png
  Blender -b rabenkoenig.blend --python vorschau_anim.py -- <ordner> [b=720] [h=900]
"""
import bpy, sys, os, math
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; OUT = os.path.abspath(a[0]); opt = dict(x.split('=', 1) for x in a[1:] if '=' in x)
sc = bpy.context.scene
for o in list(bpy.data.objects):
    if o.type in ('CAMERA', 'LIGHT'): bpy.data.objects.remove(o)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
sc.render.engine = 'BLENDER_EEVEE'; sc.render.resolution_x = int(opt.get('b', 720)); sc.render.resolution_y = int(opt.get('h', 900))
sc.render.image_settings.file_format = 'PNG'; sc.render.fps = 24
sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
try: sc.eevee.taa_render_samples = 16
except Exception: pass
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.05, 0.055, 0.08, 1); bg.inputs[1].default_value = 1.0
bpy.ops.mesh.primitive_circle_add(vertices=48, radius=7, fill_type='NGON', location=(0, 0, 0)); boden = bpy.context.object
mb = bpy.data.materials.new('boden'); mb.use_nodes = True; mb.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.05, 0.07, 0.04, 1); boden.data.materials.append(mb)
def licht(name, art, energie, rot, farbe):
    l = bpy.data.objects.new(name, bpy.data.lights.new(name, art)); l.data.energy = energie; l.data.color = farbe; l.rotation_euler = [math.radians(r) for r in rot]; sc.collection.objects.link(l)
licht('key', 'SUN', 3.5, (55, 0, -30), (1.0, 0.92, 0.82)); licht('rim', 'SUN', 4.0, (-60, 0, 160), (0.65, 0.45, 1.0)); licht('fill', 'SUN', 0.8, (70, 0, 60), (0.7, 0.8, 1.0))
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); cam.data.lens = 35
ziel = Vector((0, 0, float(opt.get('z', 1.6)))); az, el, d = math.radians(-26), math.radians(12), float(opt.get('d', 9.0))
cam.location = ziel + Vector((math.sin(az) * math.cos(el) * d, -math.cos(az) * math.cos(el) * d, math.sin(el) * d))
cam.rotation_euler = (ziel - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.camera = cam
folge = opt.get('folge', 'ruhe,gehen,angriff,fluegelsturm,schrei,treffer,ruhe,tod').split(',')
os.makedirs(OUT, exist_ok=True); n = 0
import json as _j
aktiv = 'waffe.' + opt.get('start', 'stab')
def waffen_zeigen():
    for o in bpy.data.objects:
        if o.name.startswith('waffe.'): o.hide_render = (o.name != aktiv)
for name in folge:
    act = bpy.data.actions[name]; arm.animation_data.action = act
    try: arm.animation_data.action_slot = act.slots[0]
    except Exception: pass
    f0, f1 = int(act.frame_range[0]), int(act.frame_range[1])
    extra = 18 if name == 'tod' else 0
    mehr = _j.loads(act.get('mehr', '{}'))
    for f in range(f0, f1 + 1 + extra):
        if 'wechsel' in mehr and f >= f0 + mehr['wechsel']: aktiv = mehr['waffe']
        waffen_zeigen(); sc.frame_set(min(f, f1)); sc.render.filepath = os.path.join(OUT, f'{n:04d}.png'); bpy.ops.render.render(write_still=True); n += 1
    print('Bewegung', name, f1 - f0 + 1)
print('Bilder', n)
