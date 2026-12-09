"""Vierbeiner (Meshy, Einzelteile) als neuer Gegner: skalieren, einfärben, eigenes Vierbeiner-Skelett (Rumpf, Hals, Kopf, Geweih, Schweif, vier Beine),
Einzelteile starr, Rumpf weich gewichtet, Bewegungen ruhe/gehen/angriff/treffer/tod.
  <blender-python> vier_bau.py -- <roh.glb> <ins.json> <blattgehoern|mondgeist> <ziel.blend>"""
import bpy, bmesh, sys, os, json, math, random
from mathutils import Vector, Quaternion
A = sys.argv[sys.argv.index('--') + 1:]; ROH, KARTE, ART, ZIEL = A[0], A[1], A[2], os.path.abspath(A[3])
CFG = {
 'blattgehoern': dict(hoehe=2.2, ymitte=-0.05, hals_y=-0.2,
   knochen=[('koerper', (0, 0.14, 0.0), (0, -0.2, 0.04), 'wurzel'), ('hals', (0, -0.2, 0.04), (0, -0.3, 0.25), 'koerper'), ('kopf', (0, -0.3, 0.25), (0, -0.45, 0.21), 'hals'),
            ('geweih', (0, -0.3, 0.32), (0, -0.3, 0.48), 'kopf'), ('schweif', (0, 0.25, 0.05), (0, 0.42, -0.08), 'koerper'),
            ('bein_v.L', (0.08, -0.21, -0.04), (0.10, -0.18, -0.25), 'koerper'), ('fuss_v.L', (0.10, -0.18, -0.25), (0.18, -0.17, -0.48), 'bein_v.L'),
            ('bein_v.R', (-0.08, -0.2, -0.04), (-0.07, -0.19, -0.25), 'koerper'), ('fuss_v.R', (-0.07, -0.19, -0.25), (-0.09, -0.2, -0.48), 'bein_v.R'),
            ('bein_h.L', (0.08, 0.1, -0.04), (0.08, 0.18, -0.25), 'koerper'), ('fuss_h.L', (0.08, 0.18, -0.25), (0.14, 0.17, -0.48), 'bein_h.L'),
            ('bein_h.R', (-0.08, 0.1, -0.04), (-0.13, 0.24, -0.25), 'koerper'), ('fuss_h.R', (-0.13, 0.24, -0.25), (-0.18, 0.26, -0.48), 'bein_h.R')],
   # Insel -> (Rolle, Knochen); None = nächster Knochen zur Inselmitte
   inseln={0: ('rumpf', 'weich'), 1: ('kopf', 'kopfgeweih'), 2: ('moos', 'koerper'), 3: ('moos', 'hals'), 4: ('blatt', 'schweif'), 9: ('huf', None), 10: ('huf', None), 11: ('huf', None), 12: ('huf', None),
           14: ('herbst', 'geweih'), 22: ('herbst', 'geweih'), 13: ('blatt', 'geweih'), 16: ('blatt', 'geweih'), 20: ('blatt', 'geweih'), 21: ('blatt', 'geweih'), 24: ('blatt', 'geweih')},
   rest=('blatt', None),
   farben={'fell': ['#8a4a2e', '#7a4028', '#9a5636'], 'bauch': ['#d4b48a', '#c4a47a', '#e2c49a'], 'bein': ['#5e3424', '#502c1e', '#6c3e2c'], 'huf': ['#2e2420', '#26201c', '#383028'],
           'geweih': ['#7a6248', '#6a543c', '#8a7058'], 'blatt': ['#5a9a3a', '#4e8a32', '#6aaa44'], 'herbst': ['#c8a040', '#b89034', '#d8b050'], 'moos': ['#4e7a34', '#426a2c', '#5a8a3e'],
           'nase': ['#2a1e1a', '#221814', '#342620'], 'auge': ['#1a1410', '#140f0c', '#241c16']}),
 'mondgeist': dict(hoehe=1.8, ymitte=-0.12, hals_y=-0.28,
   knochen=[('koerper', (0, 0.06, -0.02), (0, -0.28, 0.0), 'wurzel'), ('hals', (0, -0.28, 0.0), (0, -0.34, 0.13), 'koerper'), ('kopf', (0, -0.34, 0.13), (0, -0.5, 0.15), 'hals'),
            ('geweih', (0, -0.32, 0.25), (0, -0.32, 0.45), 'kopf'), ('schweif', (0, 0.1, 0.05), (0, 0.2, 0.4), 'koerper'),
            ('schweif.L', (0.1, 0.12, 0.0), (0.25, 0.28, 0.08), 'koerper'), ('schweif.R', (-0.1, 0.12, 0.0), (-0.25, 0.28, 0.08), 'koerper'),
            ('bein_v.L', (0.09, -0.28, -0.08), (0.10, -0.31, -0.3), 'koerper'), ('fuss_v.L', (0.10, -0.31, -0.3), (0.12, -0.38, -0.47), 'bein_v.L'),
            ('bein_v.R', (-0.09, -0.28, -0.08), (-0.09, -0.30, -0.3), 'koerper'), ('fuss_v.R', (-0.09, -0.30, -0.3), (-0.12, -0.38, -0.47), 'bein_v.R'),
            ('bein_h.L', (0.07, 0.05, -0.08), (0.12, 0.12, -0.3), 'koerper'), ('fuss_h.L', (0.12, 0.12, -0.3), (0.18, 0.05, -0.47), 'bein_h.L'),
            ('bein_h.R', (-0.07, 0.05, -0.08), (-0.11, 0.12, -0.3), 'koerper'), ('fuss_h.R', (-0.11, 0.12, -0.3), (-0.18, 0.05, -0.47), 'bein_h.R')],
   inseln={0: ('rumpf', 'weich'), 1: ('kopf', 'kopf'), 2: ('schweif', 'schweif.R'), 3: ('mond', 'schweif'), 4: ('schweif', 'schweif.L'), 5: ('schweif', 'schweif.L'),
           6: ('maehne', 'hals'), 10: ('maehne', 'hals'), 11: ('maehne', 'koerper'), 7: ('splitter', 'geweih'), 8: ('splitter', 'geweih')},
   rest=('splitter', None),
   farben={'fell': ['#c8d0e8', '#b4bcd8', '#d8def2'], 'bauch': ['#e6eaf8', '#d8dcf0', '#f2f4fc'], 'bein': ['#a4acd0', '#9098c0', '#b0b8da'], 'huf': ['#4a4468', '#3e385a', '#565076'],
           'schweif': ['#6a5aa8', '#5c4c98', '#7868b8'], 'spitze': ['#b8f0ff', '#a0e4f8', '#d0f8ff'], 'mond': ['#f4ecc0', '#e8dcaa', '#fcf6d8'], 'splitter': ['#a8e8ff', '#90d8f8', '#c4f2ff'],
           'maehne': ['#e0e8ff', '#ccd6f4', '#eef2ff'], 'nase': ['#3a3450', '#302a44', '#463e5e'], 'auge': ['#7ff5ff', '#5fe8f8', '#b0fcff']})}[ART]
HOEHE = CFG['hoehe']
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=ROH)
o = next(x for x in bpy.data.objects if x.type == 'MESH'); o.name = 'koerper'; o.parent = None
o.data.transform(o.matrix_world); o.matrix_world.identity(); me = o.data
def inselliste():
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); seen = set(); out = []
    for v in bm.verts:
        if v.index in seen: continue
        st = [v]; c = []; seen.add(v.index)
        while st:
            a = st.pop(); c.append(a.index)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b.index not in seen: seen.add(b.index); st.append(b)
        out.append(c)
    bm.free(); return out
K = json.load(open(KARTE)); INS = {}; MITTE = {}
for c in inselliste():
    m = sum((me.vertices[i].co for i in c), Vector()) / len(c)
    k = min(K, key=lambda r: (Vector(r[2:5]) - m).length + (0 if r[1] == len(c) else 1))
    assert (Vector(k[2:5]) - m).length < 0.01 and k[1] == len(c), ('Insel passt nicht', len(c), m)
    for i in c: INS[i] = k[0]
    MITTE[k[0]] = m.copy()
zmin = min(v.co.z for v in me.vertices); zmax = max(v.co.z for v in me.vertices); F = HOEHE / (zmax - zmin)
ROHCO = {v.index: v.co.copy() for v in me.vertices}
for v in me.vertices: v.co = (v.co - Vector((0, 0, zmin))) * F
def P(x, y, z): return Vector((x, y, z - zmin)) * F
def rolle(k): return CFG['inseln'].get(k, CFG['rest'])
# ---------- Farben ----------
FARB = CFG['farben']; KEY = list(FARB); SW = 256
def hexrgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
bild = bpy.data.images.new('pal_' + ART, SW, SW, alpha=False); PX = [0.0] * (SW * SW * 4)
for ki, k in enumerate(KEY):
    for si, c in enumerate(FARB[k]):
        r, g, b = hexrgb(c)
        for yy in range(8):
            for xx in range(8): X_ = ki * 8 + xx; Y_ = si * 8 + yy; PX[(Y_ * SW + X_) * 4:(Y_ * SW + X_) * 4 + 4] = (r, g, b, 1)
bild.pixels = PX; bild.pack(); bild.file_format = 'PNG'
mat = bpy.data.materials.new('farben'); mat.use_nodes = True; nt = mat.node_tree; bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
t = nt.nodes.new('ShaderNodeTexImage'); t.image = bild; t.interpolation = 'Closest'; nt.links.new(t.outputs[0], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = 1.0
me.materials.clear(); me.materials.append(mat); uv = me.uv_layers.new(name='UV'); rnd = random.Random(ART)
AUGEN = {'blattgehoern': [[0.04, -0.315, 0.222, 0.024]], 'mondgeist': [[0.058, -0.378, 0.15, 0.026]]}[ART]     # [[x, y, z, r], …] in Rohmaß: Flächen in diesem Umkreis = Auge
def farbe(pg):
    k = INS[pg.vertices[0]]; rl = rolle(k)[0]; c = sum((ROHCO[i] for i in pg.vertices), Vector()) / len(pg.vertices); n = pg.normal
    for ax_, ay_, az_, ar_ in AUGEN:
        if rl == 'kopf' and (Vector((abs(c.x), c.y, c.z)) - Vector((ax_, ay_, az_))).length < ar_: return 'auge'
    if ART == 'blattgehoern':
        if rl == 'kopf':
            if c.z > 0.33: return 'geweih'
            if c.y < -0.43: return 'nase'
            return 'fell'
        if rl == 'rumpf':
            if c.z < -0.3: return 'bein'
            if n.z < -0.45 and c.z < 0.0: return 'bauch'
            return 'fell'
        return rl
    else:
        if rl == 'kopf':
            if c.y < -0.48: return 'nase'
            if c.z > 0.3: return 'splitter' if c.z > 0.36 else 'fell'      # Ohrenspitzen leuchten
            return 'fell'
        if rl == 'rumpf':
            if c.z < -0.33: return 'bein' if c.z > -0.44 else 'huf'
            if n.z < -0.45 and c.z < -0.02: return 'bauch'
            return 'fell'
        if rl == 'schweif':
            m = MITTE[k]; return 'spitze' if (c - m).length > 0.17 else 'schweif'   # Schweifenden hell
        return rl
for pg in me.polygons:
    r = farbe(pg); ki = KEY.index(r); si = min(2, int(((pg.normal.z * 0.5 + 0.5) * 1.6 + rnd.random() * 0.5)) % 3)
    for li in pg.loop_indices: uv.data[li].uv = ((ki * 8 + 4) / SW, (si * 8 + 4) / SW)
    pg.use_smooth = False
# ---------- Skelett ----------
KN = [('wurzel', (0, 0, zmin), (0, 0, zmin + 0.1), None)] + CFG['knochen']
ad = bpy.data.armatures.new('skelett'); arm = bpy.data.objects.new('skelett', ad); bpy.context.scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for n, h, tl, p in KN:
    e = ad.edit_bones.new(n); e.head = P(*h); e.tail = P(*tl); e.roll = 0
    if p: e.parent = ad.edit_bones[p]; e.use_connect = False
bpy.ops.object.mode_set(mode='OBJECT')
SEG = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in ad.bones if b.name != 'wurzel'}
def dist(p, a, b):
    d = b - a; t = max(0.0, min(1.0, (p - a).dot(d) / max(d.length_squared, 1e-9))); return (p - (a + d * t)).length
def kandidaten(c):      # c in Rohmaß
    if c.z < -0.08:
        S = 'L' if c.x > 0 else 'R'; fr = 'v' if c.y < CFG['ymitte'] else 'h'
        k = ['bein_%s.%s' % (fr, S), 'fuss_%s.%s' % (fr, S)]
        if c.z > -0.16: k.append('koerper')
        return k
    if c.y < CFG['hals_y'] and c.z > -0.02: return ['hals', 'koerper', 'kopf']
    return ['koerper', 'hals']
def gewichte(p_m, ks):
    ds = sorted(((dist(p_m, *SEG[n]), n) for n in ks))[:2]
    ws = [(n, 1 / max(d, 0.01 * F) ** 4) for d, n in ds]; s = sum(w for _, w in ws); return [(n, w / s) for n, w in ws if w / s > 0.08]
def naechster(p_m, ohne=('geweih',)): return min((dist(p_m, *SEG[n]), n) for n in SEG if n not in ohne)[1]
for n, *_ in KN: o.vertex_groups.new(name=n)
for v in me.vertices:
    k = INS[v.index]; rl, kn = rolle(k); c = ROHCO[v.index]
    if kn == 'weich': ws = gewichte(v.co, kandidaten(c))
    elif kn == 'kopfgeweih': ws = [('geweih' if c.z > 0.33 else 'kopf', 1.0)]
    elif kn is None: ws = [(naechster(P(*MITTE[k])), 1.0)]
    else: ws = [(kn, 1.0)]
    for n, w in ws: o.vertex_groups[n].add([v.index], w, 'REPLACE')
o.parent = arm; md = o.modifiers.new('skelett', 'ARMATURE'); md.object = arm
# ---------- Bewegungen ----------
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
PB = arm.pose.bones; BN = ad.bones
def dreh(n, *schritte):
    if n not in PB: return
    R = BN[n].matrix_local.to_quaternion(); q = Quaternion()
    for achse, grad in schritte:
        if grad: q = Quaternion(achse, math.radians(grad)) @ q
    PB[n].rotation_mode = 'QUATERNION'; PB[n].rotation_quaternion = R.inverted() @ q @ R
def schieb(n, dx=0.0, dy=0.0, dz=0.0):
    R = BN[n].matrix_local.to_3x3(); PB[n].location = R.inverted() @ (Vector((dx, dy, dz)) * F)
def k1(pkt, u):
    for (a, va), (b, vb) in zip(pkt, pkt[1:]):
        if a <= u <= b: t = (u - a) / max(b - a, 1e-9); t = t * t * (3 - 2 * t); return va + (vb - va) * t
    return pkt[-1][1]
def null():
    for p in PB: p.rotation_mode = 'QUATERNION'; p.rotation_quaternion = Quaternion(); p.location = Vector(); p.scale = Vector((1, 1, 1))
def bein(S, fr, w=0.0, knick=0.0, seit=0.0):      # w: Schwung nach vorn (+), knick: Fuß anwinkeln
    sx = 1 if S == 'L' else -1
    dreh('bein_%s.%s' % (fr, S), (X, -w), (Y, sx * seit)); dreh('fuss_%s.%s' % (fr, S), (X, knick if fr == 'v' else -knick))
def schweife(a):
    dreh('schweif', (X, 6 * a), (Z, 4 * a)); dreh('schweif.L', (Z, 8 * a), (X, 4 * a)); dreh('schweif.R', (Z, -8 * a), (X, -4 * a))
def ruhe(u):
    p = 2 * math.pi * u; a = math.sin(p)
    schieb('wurzel', dz=0.004 * a); dreh('koerper', (X, 1.0 * a)); dreh('hals', (X, -2 * a)); dreh('kopf', (X, k1([(0, 0), (0.4, 0), (0.5, 8), (0.65, 8), (0.75, 0), (1, 0)], u)), (Z, k1([(0, 0), (0.15, 0), (0.25, 12), (0.4, 12), (0.5, 0), (1, 0)], u)))
    dreh('geweih', (Y, 2 * a)); schweife(math.sin(p + 1))
    if ART == 'mondgeist': schieb('wurzel', dz=0.012 * math.sin(2 * p))       # Geist schwebt leicht
def gehen(u):
    p = 2 * math.pi * u; s = math.sin(p); c = math.cos(p)
    schieb('wurzel', dz=0.008 * abs(c)); dreh('koerper', (Z, 2 * s), (Y, 1.5 * s)); dreh('hals', (X, 3 * c)); dreh('kopf', (X, -2 * c))
    for S, ph in (('L', 0.0), ('R', math.pi)):
        sv = math.sin(p + ph); sh = math.sin(p + ph + math.pi * 0.5)
        bein(S, 'v', w=20 * sv, knick=28 * max(0.0, math.cos(p + ph))); bein(S, 'h', w=18 * sh, knick=26 * max(0.0, math.cos(p + ph + math.pi * 0.5)))
    schweife(s)
def angriff_geweih(u):              # Kopf senken, zurückweichen, vorstoßen, zurück
    w = k1([(0, 0), (0.35, -1), (0.55, 1), (0.75, 0.6), (1, 0)], u); d = k1([(0, 0), (0.3, 1), (0.75, 1), (1, 0)], u)
    schieb('wurzel', dy=-0.10 * max(0, w) + 0.06 * max(0, -w)); dreh('koerper', (X, -6 * max(0, -w) + 8 * max(0, w)))
    dreh('hals', (X, 28 * d + 10 * max(0, w))); dreh('kopf', (X, 18 * d - 6 * max(0, w))); dreh('geweih', (X, 6 * w))
    for S in 'LR': bein(S, 'v', w=-14 * max(0, -w) + 18 * max(0, w), knick=10 * d); bein(S, 'h', w=-10 * max(0, w) + 8 * max(0, -w), knick=12 * max(0, -w))
    schweife(w)
def angriff_sprung(u):              # ducken, nach vorn springen, Vorderpfoten schlagen, landen
    duck = k1([(0, 0), (0.25, 1), (0.38, 0), (0.62, 0), (0.75, 0.5), (1, 0)], u); z = math.sin(math.pi * k1([(0, 0), (0.3, 0), (0.62, 1), (1, 1)], u))
    y = k1([(0, 0), (0.3, 0.04), (0.6, -0.22), (0.8, -0.16), (1, 0)], u); hieb = k1([(0, 0), (0.4, -1), (0.6, 1), (0.75, 0.2), (1, 0)], u)
    schieb('wurzel', dy=y, dz=0.14 * z - 0.05 * duck); dreh('koerper', (X, -18 * z + 8 * duck + 12 * max(0, hieb))); dreh('hals', (X, -8 * duck + 6 * z)); dreh('kopf', (X, -6 * z))
    for S in 'LR': bein(S, 'v', w=60 * max(0, -hieb) - 40 * max(0, hieb) + 10 * duck, knick=40 * max(0, -hieb) + 10 * duck); bein(S, 'h', w=-40 * z, knick=30 * duck)
    schweife(-z * 2)
def treffer(u):
    w = k1([(0, 0), (0.3, 1), (1, 0)], u); schieb('wurzel', dy=0.04 * w); dreh('koerper', (X, 5 * w)); dreh('hals', (X, 14 * w)); dreh('kopf', (X, 10 * w)); schweife(2 * w)
    for S in 'LR': bein(S, 'v', w=-8 * w)
def tod(u):                          # einknicken, auf die Seite fallen, liegen bleiben
    f = k1([(0, 0), (0.55, 1), (1, 1)], u); g = k1([(0, 0), (0.3, 1), (1, 1)], u)
    schieb('wurzel', dz=-0.12 * g * (1 - f) + 0.13 * f); dreh('wurzel', (Y, 82 * f))
    dreh('hals', (X, -10 * g), (Z, 10 * f)); dreh('kopf', (X, 14 * f))
    for S in 'LR': bein(S, 'v', w=10 * f, knick=30 * g); bein(S, 'h', w=-10 * f, knick=30 * g)
    schweife(-f)
ANGRIFF = angriff_geweih if ART == 'blattgehoern' else angriff_sprung
BEW = [('ruhe', ruhe, 48, True, None), ('gehen', gehen, 24, True, None), ('angriff', ANGRIFF, 28 if ART == 'blattgehoern' else 30, False, {'treffer': 15 if ART == 'blattgehoern' else 18}),
       ('treffer', treffer, 12, False, None), ('tod', tod, 60, False, {'halten': 60})]
bpy.context.scene.render.fps = 24; arm.animation_data_create(); INFO = {}
for name, fn, n, schl, mehr in BEW:
    act = bpy.data.actions.new(name); arm.animation_data.action = act
    for f in range(n + 1):
        null(); fn(f / n)
        for p in PB: p.keyframe_insert('rotation_quaternion', frame=f); p.keyframe_insert('location', frame=f); p.keyframe_insert('scale', frame=f)
    act.use_fake_user = True; INFO[name] = dict(bilder=n + 1, rate=24, schleife=schl, **({'mehr': mehr} if mehr else {}))
null(); arm.animation_data.action = None
arm['info'] = json.dumps(INFO); arm['hoehe'] = HOEHE
bpy.ops.wm.save_as_mainfile(filepath=ZIEL); print('gebaut', ART, len(me.polygons), 'Flaechen', 'Hoehe', HOEHE)
