"""Vorschaubilder aus den fertigen glb (prüft damit auch den Export).
Blender -b --python bild.py -- szene <variante> <out.png>
Blender -b --python bild.py -- teile <out.png>
Blender -b --python bild.py -- farben <ordner>      (je Variante ein Bild <ordner>/farbe_<v>.png)
"""
import bpy, sys, os, math, json
from mathutils import Vector, Matrix

D = os.path.dirname(os.path.abspath(__file__))
A = sys.argv[sys.argv.index('--') + 1:]
DREI = json.load(open(os.path.join(D, 'dreiecke.json')))

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
VORL = bpy.data.collections.new('vorlagen'); sc.collection.children.link(VORL)
sc.view_layers[0].layer_collection.children['vorlagen'].exclude = True
cache = {}

def vorlage(teil, var):
    k = (teil, var)
    if k in cache: return cache[k]
    vorher = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(D, 'varianten', var, teil + '.glb'))
    neu = [o for o in bpy.data.objects if o not in vorher]
    for o in neu:
        for c in list(o.users_collection): c.objects.unlink(o)
        VORL.objects.link(o)
        for m in (o.material_slots if o.type == 'MESH' else []):
            if m.material: m.material.use_backface_culling = True
    cache[k] = [(o, o.matrix_world.copy()) for o in neu if o.type == 'MESH']
    return cache[k]

platziert = []
def setzen(teil, var, x, y, rot=0, z=0):
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(rot), 4, 'Z')
    for o, mw in vorlage(teil, var):
        c = o.copy(); sc.collection.objects.link(c); c.parent = None; c.matrix_world = M @ mw; platziert.append(c)

def aufraeumen():
    for o in platziert: bpy.data.objects.remove(o)
    platziert.clear()

def welt(boden=(0.36, 0.44, 0.28)):
    sc.render.engine = 'BLENDER_EEVEE'; sc.view_settings.view_transform = 'Standard'
    try: sc.eevee.taa_render_samples = 32
    except Exception: pass
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.55, 0.62, 0.72, 1); bg.inputs[1].default_value = 0.8
    s = bpy.data.objects.new('sonne', bpy.data.lights.new('sonne', 'SUN')); s.data.energy = 3.4; s.data.color = (1, 0.95, 0.86)
    s.data.angle = math.radians(3); s.rotation_euler = (math.radians(48), 0, math.radians(-38)); sc.collection.objects.link(s)
    me = bpy.data.meshes.new('boden'); me.from_pydata([(-200, -200, 0), (200, -200, 0), (200, 200, 0), (-200, 200, 0)], [], [(0, 1, 2, 3)])
    g = bpy.data.objects.new('boden', me); sc.collection.objects.link(g)
    m = bpy.data.materials.new('boden'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*boden, 1)
    m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1; me.materials.append(m)

def kamera(ziel, az, el, d, lens=50, ortho=None):
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(c); sc.camera = c
    if ortho: c.data.type = 'ORTHO'; c.data.ortho_scale = ortho
    else: c.data.lens = lens
    c.data.clip_end = 1000
    a, e = math.radians(az), math.radians(el); z = Vector(ziel)
    c.location = z + Vector((math.sin(a) * math.cos(e) * d, -math.cos(a) * math.cos(e) * d, math.sin(e) * d))
    c.rotation_euler = (z - c.location).to_track_quat('-Z', 'Y').to_euler(); return c

def render(out, b, h):
    sc.render.resolution_x, sc.render.resolution_y = b, h; sc.render.resolution_percentage = 100
    sc.render.filepath = out; bpy.ops.render.render(write_still=True)

BURG = [('hofmauer_ecke', 0, 0, 0), ('pfeiler', 0, 0, 0), ('hofmauer_gerade', 2, 0, 0), ('tor_holz', 5, 0, 0), ('hofmauer_gerade', 8, 0, 0),
        ('pforte', 10, 0, 0), ('hofmauer_ecke', 12, 0, 90), ('pfeiler', 12, 0, 0),
        ('hofmauer_gerade', 0, 2, 90), ('kaputt', 0, 4, 90), ('hofmauer_gerade', 0, 6, 90), ('hofmauer_ecke', 0, 8, -90), ('pfeiler', 0, 8, 0),
        ('hofmauer_gerade', 12, 2, 90), ('hofmauer_gerade', 12, 4, 90), ('durchgang', 12, 6, 90), ('hofmauer_ecke', 12, 8, 180), ('pfeiler', 12, 8, 0),
        ('hofmauer_gerade', 2, 8, 180), ('hofmauer_t', 4, 8, 180), ('hofmauer_ende', 4, 6, -90), ('hofmauer_lang', 7, 8, 180), ('hofmauer_gerade', 10, 8, 180),
        ('niedrig', 8, 4, 0), ('zaun_aufsatz', 8, 4, 0), ('niedrig', 10, 4, 0), ('zaun_aufsatz', 10, 4, 0)]
FAHNEN = []

modus = A[0]
if modus == 'szene':
    var, out = A[1], A[2]; welt()
    for t, x, y, r in BURG: setzen(t, var, x, y, r)
    for t, x, y, r, z in FAHNEN: setzen(t, var, x, y, r, z)
    kamera((6, 3.6, 0.5), -28, 40, 30, lens=42); render(out, 1200, 900)
elif modus == 'nah':
    var, out = A[1], A[2]; zx, zy, zz, az, el, d = map(float, A[3:9]); welt()
    for t, x, y, r in BURG: setzen(t, var, x, y, r)
    for t, x, y, r, z in FAHNEN: setzen(t, var, x, y, r, z)
    kamera((zx, zy, zz), az, el, d, lens=40); render(out, 900, 700)
elif modus == 'teile':
    ordner = A[1]; welt((0.42, 0.46, 0.38)); var = 'grau'
    cam = kamera((0, 0, 0), -32, 26, 40, ortho=10); bpy.context.view_layer.update()
    R, U, F = [cam.matrix_world.to_3x3() @ Vector(v) for v in ((1, 0, 0), (0, 1, 0), (0, 0, -1))]
    for t in DREI:
        aufraeumen(); setzen(t, var, 0, 0, 0)
        pts = [o.matrix_world @ Vector(c) for o in platziert for c in o.bound_box]
        c = sum(pts, Vector()) / len(pts)
        rs = [(p - c).dot(R) for p in pts]; us = [(p - c).dot(U) for p in pts]
        mid = c + R * (max(rs) + min(rs)) / 2 + U * (max(us) + min(us)) / 2
        cam.data.ortho_scale = max(max(rs) - min(rs), max(us) - min(us)) * 1.22
        cam.location = mid - F * 60
        render(os.path.join(ordner, f'teil_{t}.png'), 520, 520)
elif modus == 'farben':
    ordner = A[1]; welt()
    GR = [('pfeiler', 0, 0, 0), ('hofmauer_gerade', 1, 0, 0), ('tor_holz', 4, 0, 0), ('pforte', 7, 0, 0), ('kaputt', 9, 0, 0), ('hofmauer_ende', 11, 0, 0)]
    kamera((5.5, 0.3, 1.2), -20, 24, 17, lens=45)
    for var in ('grau', 'sandstein', 'dunkelstein', 'rotziegel', 'moosig', 'verputzt', 'lehm'):
        for t, x, y, r in GR: setzen(t, var, x, y, r)
        render(os.path.join(ordner, f'farbe_{var}.png'), 900, 560); aufraeumen()
