"""Heidewolf (Stil-Leitfaden): Meshy-T2-Netz ohne Textur -> Palette nach Körperzonen, Skelett, Gewichte, Bewegungen.
  <blender-python> wolf_bau.py -- <roh.glb> <ziel.blend>
Roh: Meshy text-to-3d, ai_model meshy-t2, should_texture false, 1500 Flächen (Prompt in LIESMICH.md).
Maße in Metern nach dem Normieren: Boden z=0, Höhe 0.95 m, Kopf nach -y, Mitte x=0."""
import bpy, bmesh, sys, os, json, math, random
from mathutils import Vector, Quaternion, Matrix
A = sys.argv[sys.argv.index('--') + 1:]; ROH, ZIEL = A[0], os.path.abspath(A[1])
HOEHE = 0.95
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=ROH)
o = next(x for x in bpy.data.objects if x.type == 'MESH'); o.name = 'koerper'; o.parent = None
for x in list(bpy.data.objects):
    if x != o: bpy.data.objects.remove(x)
o.data.transform(o.matrix_world); o.matrix_world.identity(); me = o.data
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(me); bm.free()
# ---------------- normieren: Höhe, Mitte, Kopf nach -y ----------------
vs = [v.co for v in me.vertices]
lo = min(v.z for v in vs); hi = max(v.z for v in vs); s = HOEHE / (hi - lo)
cx = sum(v.x for v in vs) / len(vs); cy = sum(v.y for v in vs) / len(vs)
me.transform(Matrix.Scale(s, 4) @ Matrix.Translation((-cx, -cy, -lo)))
vs = [v.co for v in me.vertices]
ex = max(v.x for v in vs) - min(v.x for v in vs); ey = max(v.y for v in vs) - min(v.y for v in vs); ax = 0 if ex > ey else 1
lmin = min(v[ax] for v in vs); L = max(v[ax] for v in vs) - lmin
ende = lambda a, b: max(v.z for v in vs if a <= (v[ax] - lmin) / L <= b)
kopf = 1 if ende(0.8, 1) > ende(0, 0.2) else -1
me.transform(Matrix.Rotation({(0, 1): 1.5708, (0, -1): -1.5708, (1, 1): math.pi, (1, -1): 0.0}[(ax, kopf)], 4, 'Z'))
vs = [v.co for v in me.vertices]; ymin = min(v.y for v in vs); ymax = max(v.y for v in vs)
# ---------------- Farben (Palette 128 px, je Farbe 3 Töne) ----------------
FARB = {'fell': ['#6e5e4c', '#625342', '#7a6a56'], 'ruecken': ['#463b30', '#3e342a', '#50443a'], 'bauch': ['#bcae90', '#ad9f82', '#c8bb9e'],
        'bein': ['#54483a', '#4a3e32', '#5e5042'], 'pfote': ['#332a24', '#2c241f', '#3a302a'], 'nase': ['#1e1a18', '#181514', '#26201d'],
        'spitze': ['#7a6878', '#6e5e6c', '#867484'], 'auge': ['#c8902c', '#b88024', '#d8a03a'], 'maul': ['#3a2422', '#30201e', '#46302c']}
KEY = list(FARB); SW = 128
hexrgb = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
bild = bpy.data.images.new('pal_heidewolf', SW, SW, alpha=False); PX = [0.0] * (SW * SW * 4)
for ki, k in enumerate(KEY):
    for si, c in enumerate(FARB[k]):
        r, g, b = hexrgb(c)
        for yy in range(8):
            for xx in range(8): X_ = ki * 8 + xx; Y_ = si * 8 + yy; PX[(Y_ * SW + X_) * 4:(Y_ * SW + X_) * 4 + 4] = (r, g, b, 1)
bild.pixels = PX; bild.pack(); bild.file_format = 'PNG'
mat = bpy.data.materials.new('farben'); mat.use_nodes = True; nt = mat.node_tree; bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
t = nt.nodes.new('ShaderNodeTexImage'); t.image = bild; t.interpolation = 'Closest'; nt.links.new(t.outputs[0], bs.inputs['Base Color'])
bs.inputs['Roughness'].default_value = 0.9; bs.inputs['Metallic'].default_value = 0.0
me.materials.clear(); me.materials.append(mat)
for u in list(me.uv_layers): me.uv_layers.remove(u)
uv = me.uv_layers.new(name='UV'); rnd = random.Random('heidewolf')
for a in list(me.color_attributes): me.color_attributes.remove(a)
def vorne(c): return (ymax - c.y) / (ymax - ymin)      # 0 Schwanzspitze, 1 Schnauze
def farbe(pg):
    c = pg.center; n = pg.normal; f = vorne(c); hz = c.z / HOEHE; ax_ = abs(c.x)
    if f > 0.965: return 'nase'
    if f > 0.86 and 0.62 < hz < 0.72 and ax_ < 0.06 and n.z < -0.2: return 'maul'
    for (x0, y0, z0, r) in AUGEN:
        if (Vector((ax_, c.y, c.z)) - Vector((x0, y0, z0))).length < r: return 'auge'
    col = 'fell'
    if hz < 0.06: col = 'pfote'
    elif hz < 0.32 and ax_ > 0.02 and f > 0.12: col = 'bein'
    if n.z < -0.35 and hz > 0.2: col = 'bauch'
    if f > 0.62 and n.z < 0.1 and 0.3 < hz < 0.72 and n.y < 0.2: col = 'bauch'
    if n.z > 0.5 and hz > 0.55: col = 'ruecken'
    if hz > 0.78 and f < 0.75 and n.z > 0.2: col = 'spitze' if rnd.random() < 0.15 else 'ruecken'
    return col
AUGEN = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'augen.json'))) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'augen.json')) else []
for pg in me.polygons:
    r = farbe(pg); ki = KEY.index(r); si = rnd.randrange(3)
    for li in pg.loop_indices: uv.data[li].uv = ((ki * 8 + 4) / SW, (si * 8 + 4) / SW)
    pg.use_smooth = False
# ---------------- Skelett ----------------
VB = dict(sch=(0.12, -0.02, 0.50), knie=(0.14, 0.00, 0.30), fuss=(0.155, -0.06, 0.08), zeh=(0.155, -0.16, 0.02))
HB = dict(sch=(0.12, 0.45, 0.52), knie=(0.14, 0.36, 0.32), fuss=(0.15, 0.50, 0.13), zeh=(0.155, 0.37, 0.02))
KN = [('wurzel', (0, 0.2, 0.40), (0, 0.2, 0.50), None), ('koerper', (0, 0.45, 0.55), (0, -0.05, 0.60), 'wurzel'), ('hals', (0, -0.05, 0.60), (0, -0.20, 0.72), 'koerper'),
      ('kopf', (0, -0.20, 0.72), (0, -0.46, 0.68), 'hals'), ('kiefer', (0, -0.24, 0.66), (0, -0.44, 0.63), 'kopf'),
      ('schweif', (0, 0.55, 0.52), (0, 0.78, 0.30), 'koerper'), ('schweif2', (0, 0.78, 0.30), (0, 0.98, 0.03), 'schweif')]
for S, sx in (('L', 1), ('R', -1)):
    for vh, B in (('v', VB), ('h', HB)):
        m = lambda p: (p[0] * sx, p[1], p[2])
        KN += [('ober_%s.%s' % (vh, S), m(B['sch']), m(B['knie']), 'koerper'), ('unter_%s.%s' % (vh, S), m(B['knie']), m(B['fuss']), 'ober_%s.%s' % (vh, S)),
               ('pfote_%s.%s' % (vh, S), m(B['fuss']), m(B['zeh']), 'unter_%s.%s' % (vh, S))]
ad = bpy.data.armatures.new('skelett'); arm = bpy.data.objects.new('skelett', ad); bpy.context.scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for n, h, tl, p in KN:
    e = ad.edit_bones.new(n); e.head = h; e.tail = tl; e.roll = 0
    if p: e.parent = ad.edit_bones[p]; e.use_connect = False
bpy.ops.object.mode_set(mode='OBJECT')
SEG = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in ad.bones}
def dist(p, a, b):
    d = b - a; t = max(0.0, min(1.0, (p - a).dot(d) / max(d.length_squared, 1e-9))); return (p - (a + d * t)).length
def kandidaten(c):
    ks = ['koerper', 'hals', 'wurzel']
    if c.y < -0.22: ks = ['kiefer', 'kopf'] if (c.z < 0.655 and abs(c.x) < 0.08 and c.y < -0.27) else ['kopf', 'hals']
    elif c.y < -0.05 and c.z > 0.6: ks = ['hals', 'kopf', 'koerper']
    elif c.y > 0.56 and abs(c.x) < 0.11 and c.z < 0.56 and not (c.z < 0.3 and abs(c.x) > 0.06): ks = ['schweif', 'schweif2', 'koerper']
    S = 'L' if c.x > 0 else 'R'; vorn = c.y < 0.2; B = VB if vorn else HB; vh = 'v' if vorn else 'h'
    if c.z < 0.42 and abs(c.x) > 0.045 and not (c.y > 0.62):
        ks = ['ober_%s.%s' % (vh, S), 'unter_%s.%s' % (vh, S), 'pfote_%s.%s' % (vh, S)] + (['koerper'] if c.z > 0.36 else [])
    return ks
def gewichte(p):
    ks = kandidaten(p); ds = sorted(((dist(p, *SEG[n]), n) for n in ks))[:2]
    ws = [(n, 1 / max(d, 0.01) ** 4) for d, n in ds]; s = sum(w for _, w in ws); return [(n, w / s) for n, w in ws if w / s > 0.08]
for n, *_ in KN: o.vertex_groups.new(name=n)
for v in me.vertices:
    for n, w in gewichte(v.co): o.vertex_groups[n].add([v.index], w, 'REPLACE')
o.parent = arm; md = o.modifiers.new('skelett', 'ARMATURE'); md.object = arm
# ---------------- Bewegungen ----------------
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
PB = arm.pose.bones; BN = ad.bones
def dreh(n, *schritte):
    R = BN[n].matrix_local.to_quaternion(); q = Quaternion()
    for achse, grad in schritte:
        if grad: q = Quaternion(achse, math.radians(grad)) @ q
    PB[n].rotation_mode = 'QUATERNION'; PB[n].rotation_quaternion = R.inverted() @ q @ R
def schieb(n, dx=0.0, dy=0.0, dz=0.0):
    R = BN[n].matrix_local.to_3x3(); PB[n].location = R.inverted() @ Vector((dx, dy, dz))
def k1(pkt, u):
    for (a, va), (b, vb) in zip(pkt, pkt[1:]):
        if a <= u <= b: t = (u - a) / max(b - a, 1e-9); t = t * t * (3 - 2 * t); return va + (vb - va) * t
    return pkt[-1][1]
def ss(t): t = min(1.0, max(0.0, t)); return t * t * (3 - 2 * t)
def null():
    for p in PB: p.rotation_mode = 'QUATERNION'; p.rotation_quaternion = Quaternion(); p.location = Vector(); p.scale = Vector((1, 1, 1))
def bein(vh, S, schw=0.0, beug=0.0):   # schw: Bein nach vorn (+) in Grad; beug: Fuß heben
    kn = -1 if vh == 'v' else 1
    dreh('ober_%s.%s' % (vh, S), (X, -schw)); dreh('unter_%s.%s' % (vh, S), (X, kn * beug)); dreh('pfote_%s.%s' % (vh, S), (X, schw * 0.6 - kn * beug * 0.7))
def gang(p, w=24, hub=30, galopp=False):
    for S, ph in (('L', 0.0), ('R', 0.6 if galopp else math.pi)):
        for vh, ph2 in (('v', 0.0), ('h', math.pi)):
            a = p + ph + ph2; bein(vh, S, schw=w * math.sin(a), beug=hub * max(0.0, math.cos(a)))
def schwanz(z=0.0, x=0.0):
    dreh('schweif', (Z, z), (X, x)); dreh('schweif2', (Z, z * 0.8), (X, x * 0.6))
def ruhe(u):
    p = 2 * math.pi * u; a = math.sin(p)
    schieb('wurzel', dz=0.005 * a); dreh('koerper', (X, 1.2 * a)); dreh('hals', (X, -2 * a))
    dreh('kopf', (Z, k1([(0, 0), (0.3, 0), (0.4, 18), (0.55, 18), (0.65, -14), (0.8, -14), (0.9, 0), (1, 0)], u)), (X, -2 * a))
    dreh('kiefer', (X, 4 + 3 * max(0, a))); schwanz(z=8 * math.sin(p), x=3 * math.cos(2 * p))
def gehen(u):
    p = 2 * math.pi * u; s = math.sin(2 * p)
    schieb('wurzel', dz=0.01 * abs(math.cos(p))); dreh('koerper', (Y, 2 * math.sin(p)), (X, 1.2 * s)); dreh('hals', (X, -2 * s)); dreh('kopf', (Z, -3 * math.sin(p)))
    schwanz(z=12 * math.sin(p)); gang(p, w=22, hub=32)
def laufen(u):
    p = 2 * math.pi * u; s = math.sin(p)
    schieb('wurzel', dz=0.03 * max(0, math.sin(p + 0.8)) - 0.01); dreh('koerper', (X, 5 * s)); dreh('hals', (X, -6 * s)); dreh('kopf', (X, -4 * s))
    dreh('kiefer', (X, 10)); schwanz(x=14 + 6 * s); gang(p, w=34, hub=46, galopp=True)
def angriff(u):   # Sprung-Biss: ducken, abspringen, zuschnappen bei 0.55, zurück
    duck = k1([(0, 0), (0.3, 1), (0.42, 0), (0.62, 0), (0.75, 0.4), (1, 0)], u); fl = math.sin(math.pi * ss((u - 0.36) / 0.26)) if 0.36 <= u <= 0.62 else 0.0
    vor = k1([(0, 0), (0.3, 0.04), (0.55, -0.2), (0.7, -0.2), (1, 0)], u)
    schieb('wurzel', dy=vor, dz=-0.06 * duck + 0.14 * fl); dreh('koerper', (X, 6 * duck - 12 * fl)); dreh('hals', (X, -10 * duck + 8 * fl)); dreh('kopf', (X, -8 * fl))
    dreh('kiefer', (X, k1([(0, 0), (0.35, 8), (0.5, 34), (0.56, 0), (0.7, 0), (1, 0)], u)))
    for S in 'LR': bein('v', S, schw=-22 * duck + 50 * fl, beug=30 * duck); bein('h', S, schw=18 * duck - 40 * fl, beug=40 * duck + 20 * fl)
    schwanz(x=18 * fl - 6 * duck)
def treffer(u):
    w = k1([(0, 0), (0.3, 1), (1, 0)], u)
    schieb('wurzel', dy=0.04 * w, dz=0.045 * w); dreh('koerper', (X, -6 * w)); dreh('hals', (X, -10 * w)); dreh('kopf', (X, -8 * w), (Z, 10 * w)); dreh('kiefer', (X, 14 * w))
    for S in 'LR': bein('v', S, schw=-8 * w, beug=10 * w)
def tod(u):       # einknicken und zur Seite kippen, liegen bleiben
    f = ss(u / 0.6); g = ss((u - 0.25) / 0.35)
    schieb('wurzel', dz=-0.05 * f - 0.05 * g, dx=0.08 * g); dreh('wurzel', (Y, -78 * g)); dreh('hals', (X, -10 * f)); dreh('kopf', (X, 12 * f), (Y, -10 * f)); dreh('kiefer', (X, 16 * f))
    for S in 'LR': bein('v', S, schw=10 * f, beug=25 * f); bein('h', S, schw=-14 * f, beug=20 * f)
    schwanz(x=-10 * f)
BEW = {'ruhe': (ruhe, 72, True, None), 'gehen': (gehen, 22, True, None), 'laufen': (laufen, 14, True, None), 'angriff': (angriff, 30, False, {'treffer': 16}),
       'treffer': (treffer, 12, False, None), 'tod': (tod, 60, False, {'halten': 60})}
bpy.context.scene.render.fps = 24; arm.animation_data_create()
for name, (fn, n, schl, mehr) in BEW.items():
    act = bpy.data.actions.new(name); arm.animation_data.action = act
    for f in range(n + 1):
        null(); fn(f / n)
        for p in PB:
            p.keyframe_insert('rotation_quaternion', frame=f); p.keyframe_insert('location', frame=f); p.keyframe_insert('scale', frame=f)
    act['bilder'] = n + 1; act['rate'] = 24; act['schleife'] = schl; act['mehr'] = json.dumps(mehr or {}); act.use_fake_user = True
null(); arm.animation_data.action = None; arm['hoehe'] = HOEHE
bpy.ops.wm.save_as_mainfile(filepath=ZIEL); print('gebaut heidewolf', len(me.polygons), 'Flaechen', len(me.vertices), 'Punkte')
