"""Vierbeiner-Gegner (Meshy, ein Netz) einfärben, eigenes Skelett, Gewichte, Bewegungen: Eisfang oder Donnereber.
  <blender-python> vier_bau.py -- <roh.glb> <ins.json> <eisfang|donnereber> <ziel.blend>
Koordinaten in KN/Regeln sind Rohmaße (Meshy-Netz nach Import, Mitte 0, vorn = -y)."""
import bpy, bmesh, sys, os, json, math, random
from mathutils import Vector, Quaternion
A = sys.argv[sys.argv.index('--') + 1:]; ROH, KARTE, ART, ZIEL = A[0], A[1], A[2], os.path.abspath(A[3])
HOEHE = {'eisfang': 1.4, 'donnereber': 1.2}[ART]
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
K = json.load(open(KARTE)); INS = {}
for c in inselliste():
    m = sum((me.vertices[i].co for i in c), Vector()) / len(c)
    k = min(K, key=lambda r: (Vector(r[2:5]) - m).length + (0 if r[1] == len(c) else 1))
    assert (Vector(k[2:5]) - m).length < 0.01 and k[1] == len(c), ('Insel passt nicht', len(c), m)
    for i in c: INS[i] = k[0]
zmin = min(v.co.z for v in me.vertices); zmax = max(v.co.z for v in me.vertices); F = HOEHE / (zmax - zmin); Z0 = zmin
ROHV = {v.index: v.co.copy() for v in me.vertices}
for v in me.vertices: v.co = (v.co - Vector((0, 0, Z0))) * F
def P(x, y, z): return (Vector((x, y, z)) - Vector((0, 0, Z0))) * F
def roh(p_m): return p_m / F + Vector((0, 0, Z0))
# ---------------- Art-Daten ----------------
if ART == 'eisfang':
    FARB = {'fell': ['#e4eef6', '#cddbe8', '#f2f8fc'], 'fell2': ['#9fb6cc', '#8aa2ba', '#b0c6da'], 'eis': ['#9fe4f4', '#7fd2ea', '#c4f2fa'], 'eis2': ['#4ec6d8', '#38b2c8', '#6ad6e6'],
            'kralle': ['#cfe6f0', '#b8d4e2', '#e2f2f8'], 'maul': ['#3a2a3a', '#2e2030', '#463446'], 'zahn': ['#f4f6f8', '#e4e8ec', '#ffffff'], 'auge': ['#7ffcff', '#5ff0ff', '#b8ffff'], 'nase': ['#2a3442', '#222a36', '#343e4e']}
    KN = [('wurzel', (0, 0, -0.42), (0, 0, -0.32), None), ('koerper', (0, 0.25, 0.0), (0, -0.12, 0.05), 'wurzel'), ('hals', (0, -0.12, 0.05), (0, -0.28, 0.08), 'koerper'),
          ('kopf', (0, -0.28, 0.08), (0, -0.5, 0.06), 'hals'), ('kiefer', (0, -0.30, -0.02), (0, -0.50, -0.04), 'kopf'), ('schweif', (0, 0.25, 0.0), (0, 0.5, 0.02), 'koerper')]
    VB = dict(sch=(0.20, -0.12, -0.02), knie=(0.25, -0.18, -0.25), fuss=(0.29, -0.27, -0.37), zeh=(0.30, -0.43, -0.40))
    HB = dict(sch=(0.12, 0.25, -0.02), knie=(0.17, 0.33, -0.22), fuss=(0.23, 0.27, -0.37), zeh=(0.24, 0.13, -0.41))
    KOPF_Y, KIEFER_Z = -0.30, -0.015
else:
    FARB = {'fell': ['#3a2a22', '#30221c', '#46342a'], 'fell2': ['#24180f', '#1c120c', '#2e2016'], 'borste': ['#4e3a2c', '#423024', '#5a4434'], 'blitz': ['#ffd83a', '#f4c020', '#fff07a'], 'blitz2': ['#5ab8ff', '#3aa0f0', '#8ad0ff'],
            'huf': ['#1a1614', '#141010', '#221c1a'], 'hauer': ['#ece2c8', '#dcd0b4', '#f8f0dc'], 'ruessel': ['#6a4a42', '#5a3e38', '#78564c'], 'auge': ['#ffe040', '#ffd020', '#fff080'], 'schatten': ['#140c0a', '#100808', '#1c1210']}
    KN = [('wurzel', (0, 0, -0.34), (0, 0, -0.24), None), ('koerper', (0, 0.20, 0.0), (0, -0.18, 0.04), 'wurzel'), ('hals', (0, -0.18, 0.04), (0, -0.30, 0.04), 'koerper'),
          ('kopf', (0, -0.30, 0.04), (0, -0.50, 0.0), 'hals'), ('kiefer', (0, -0.32, -0.06), (0, -0.48, -0.07), 'kopf'), ('schweif', (0, 0.30, 0.05), (0, 0.5, 0.0), 'koerper')]
    VB = dict(sch=(0.12, -0.20, -0.02), knie=(0.15, -0.14, -0.17), fuss=(0.17, -0.21, -0.28), zeh=(0.18, -0.29, -0.33))
    HB = dict(sch=(0.10, 0.20, -0.02), knie=(0.10, 0.22, -0.17), fuss=(0.12, 0.25, -0.28), zeh=(0.13, 0.17, -0.33))
    KOPF_Y, KIEFER_Z = -0.32, -0.06
for S, sx in (('L', 1), ('R', -1)):
    for vh, B in (('v', VB), ('h', HB)):
        m = lambda p: (p[0] * sx, p[1], p[2])
        KN += [('ober_%s.%s' % (vh, S), m(B['sch']), m(B['knie']), 'koerper'), ('unter_%s.%s' % (vh, S), m(B['knie']), m(B['fuss']), 'ober_%s.%s' % (vh, S)), ('pfote_%s.%s' % (vh, S), m(B['fuss']), m(B['zeh']), 'unter_%s.%s' % (vh, S))]
# ---------------- Farben ----------------
KEY = list(FARB); SW = 128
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
REGEL = json.load(open(os.path.join(os.path.dirname(os.path.abspath(KARTE)), 'regeln_%s.json' % ART))) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(KARTE)), 'regeln_%s.json' % ART)) else {}
def farbe(pg):
    k = INS[pg.vertices[0]]; c = sum((ROHV[i] for i in pg.vertices), Vector()) / len(pg.vertices); n = pg.normal; ax = abs(c.x)
    if ART == 'eisfang':
        if k in (2,) or k >= 3 and k != 6: return 'eis2' if k in (10, 12, 2) else 'eis'
        if c.y < -0.36 and -0.12 < c.z < 0.16:                                     # Kopf vorn
            if -0.445 < c.y < -0.385 and 0.02 < c.z < 0.065 and 0.03 < ax < 0.125 and n.y < -0.6 and n.z < -0.35: return 'auge'   # leuchtende Augen unter dem Brauenwulst
            if c.y < -0.47 and c.z > 0.03 and ax < 0.05: return 'nase'
            for (x0, y0, z0, r) in REGEL.get('augen', []):
                if (Vector((ax, c.y, c.z)) - Vector((x0, y0, z0))).length < r: return 'auge'
            if KIEFER_Z - 0.05 < c.z < KIEFER_Z + 0.06 and ax < 0.09 and (abs(n.z) > 0.5 or n.y > 0.2): return 'maul'
            if len(pg.vertices) == 3 and pg.area / F / F < 0.0009 and c.y < -0.42: return 'zahn'
        if k == 1: return 'eis' if (c.y > -0.30 and c.z > 0.08) or c.z > 0.22 else 'fell'
        if k == 6: return 'fell2'
        if c.z < -0.36: return 'kralle' if c.y < -0.40 or (c.y < 0.16 and c.y > 0.08) else 'fell2'
        if n.z < -0.45: return 'fell2'
        return 'fell'
    else:
        if k in (2, 3): return 'huf'
        if k in (4, 5): return 'schatten'
        if k == 6: return 'auge'
        if k == 1: return 'blitz' if (n.z > 0.35 and rnd.random() < 0.55) else ('blitz2' if rnd.random() < 0.35 else 'borste')
        for (x0, y0, z0, r) in REGEL.get('augen', []):
            if (Vector((ax, c.y, c.z)) - Vector((x0, y0, z0))).length < r: return 'auge'
        for (x0, y0, z0, r) in REGEL.get('hauer', []):
            if (Vector((ax, c.y, c.z)) - Vector((x0, y0, z0))).length < r: return 'hauer'
        if -0.47 < c.y < -0.385 and 0.045 < ax < 0.12 and -0.095 < c.z < 0.06 and not (0.03 < c.z and c.y > -0.40): return 'hauer'   # gebogene Hauer neben dem Rüssel
        if 0.06 < ax < 0.135 and -0.475 < c.y < -0.395 and 0.0 <= c.z < 0.15: return 'hauer'                                         # Hauerspitzen
        if c.y < -0.46: return 'ruessel'
        if c.z < -0.27: return 'huf'
        if c.z > 0.12 and c.y > -0.3: return 'borste'
        if n.z < -0.45: return 'fell2'
        return 'fell'
for pg in me.polygons:
    r = farbe(pg); ki = KEY.index(r); si = min(2, int(((pg.normal.z * 0.5 + 0.5) * 1.6 + rnd.random() * 0.5)) % 3)
    for li in pg.loop_indices: uv.data[li].uv = ((ki * 8 + 4) / SW, (si * 8 + 4) / SW)
    pg.use_smooth = False
# ---------------- Skelett ----------------
ad = bpy.data.armatures.new('skelett'); arm = bpy.data.objects.new('skelett', ad); bpy.context.scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for n, h, tl, p in KN:
    e = ad.edit_bones.new(n); e.head = P(*h); e.tail = P(*tl); e.roll = 0
    if p: e.parent = ad.edit_bones[p]; e.use_connect = False
bpy.ops.object.mode_set(mode='OBJECT')
SEG = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in ad.bones}
def dist(p, a, b):
    d = b - a; t = max(0.0, min(1.0, (p - a).dot(d) / max(d.length_squared, 1e-9))); return (p - (a + d * t)).length
def kandidaten(c):
    ks = ['koerper', 'hals']
    if c.y < KOPF_Y: ks = ['kiefer', 'kopf'] if (c.z < KIEFER_Z and abs(c.x) < 0.14) else ['kopf', 'hals']
    elif c.y < KOPF_Y + 0.12 and c.z > -0.05: ks = ['hals', 'kopf', 'koerper']
    elif c.y > 0.36 and c.z > -0.15 and abs(c.x) < 0.12: ks = ['schweif', 'koerper']
    S = 'L' if c.x > 0 else 'R'
    vorn = c.y < 0.04; B = VB if vorn else HB; vh = 'v' if vorn else 'h'
    if c.z < B['sch'][2] - 0.04 and abs(c.x) > 0.07 and not (c.y < KOPF_Y and c.z > -0.15):
        ks = ['ober_%s.%s' % (vh, S), 'unter_%s.%s' % (vh, S), 'pfote_%s.%s' % (vh, S)] + (['koerper'] if c.z > B['knie'][2] else [])
    return ks
def gewichte(p_m):
    c = roh(p_m); ks = kandidaten(c); ds = sorted(((dist(p_m, *SEG[n]), n) for n in ks))[:2]
    ws = [(n, 1 / max(d, 0.01 * F) ** 4) for d, n in ds]; s = sum(w for _, w in ws); return [(n, w / s) for n, w in ws if w / s > 0.08]
for n, *_ in KN: o.vertex_groups.new(name=n)
mitte = {}
for i, k in INS.items(): mitte.setdefault(k, []).append(me.vertices[i].co)
for v in me.vertices:
    k = INS[v.index]
    if k == 0 or (ART == 'eisfang' and k == 1): ws = gewichte(v.co)
    else:
        m = sum(mitte[k], Vector()) / len(mitte[k]); c = roh(m)
        ws = gewichte(m)
        if len(ws) > 1: ws = [max(ws, key=lambda t: t[1])[:1] + (1.0,)][0:1]; ws = [(ws[0][0], 1.0)]
    for n, w in ws: o.vertex_groups[n].add([v.index], w, 'REPLACE')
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
    R = BN[n].matrix_local.to_3x3(); PB[n].location = R.inverted() @ (Vector((dx, dy, dz)) * F)
def k1(pkt, u):
    for (a, va), (b, vb) in zip(pkt, pkt[1:]):
        if a <= u <= b: t = (u - a) / max(b - a, 1e-9); t = t * t * (3 - 2 * t); return va + (vb - va) * t
    return pkt[-1][1]
def ss(t): t = min(1.0, max(0.0, t)); return t * t * (3 - 2 * t)
def null():
    for p in PB: p.rotation_mode = 'QUATERNION'; p.rotation_quaternion = Quaternion(); p.location = Vector(); p.scale = Vector((1, 1, 1))
def bein(vh, S, schw=0.0, beug=0.0, seit=0.0):     # schw: Bein nach vorn (+) in Grad; beug: Knie/Pfote anwinkeln (Fuß heben)
    sx = 1 if S == 'L' else -1; kn = -1 if vh == 'v' else 1
    dreh('ober_%s.%s' % (vh, S), (X, -schw), (Y, sx * seit)); dreh('unter_%s.%s' % (vh, S), (X, kn * beug)); dreh('pfote_%s.%s' % (vh, S), (X, schw * 0.6 - kn * beug * 0.7))
def gang(p, w=24, hub=30):
    for S, ph in (('L', 0.0), ('R', math.pi)):
        for vh, ph2 in (('v', 0.0), ('h', math.pi)):
            a = p + ph + ph2; bein(vh, S, schw=w * math.sin(a), beug=hub * max(0.0, math.cos(a)))
def ruhe(u):
    p = 2 * math.pi * u; a = math.sin(p)
    schieb('wurzel', dz=0.006 * a); dreh('koerper', (X, 1.5 * a)); dreh('hals', (X, -2 * a)); dreh('kopf', (Z, k1([(0, 0), (0.3, 0), (0.4, 16), (0.55, 16), (0.65, -12), (0.8, -12), (0.9, 0), (1, 0)], u)), (X, -2 * a))
    dreh('kiefer', (X, -3 - 3 * max(0, a) if ART == 'eisfang' else 0)); dreh('schweif', (Z, 10 * math.sin(p)), (X, 4 * math.cos(2 * p)))
def gehen(u):
    p = 2 * math.pi * u; s = math.sin(2 * p)
    schieb('wurzel', dz=0.012 * abs(math.cos(p))); dreh('koerper', (Y, 2.5 * math.sin(p)), (X, 1.5 * s)); dreh('hals', (X, -2 * s)); dreh('kopf', (Z, -3 * math.sin(p))); dreh('schweif', (Z, 14 * math.sin(p)))
    gang(p, w=26 if ART == 'eisfang' else 22, hub=34)
def angriff(u):
    if ART == 'eisfang':                   # Sprung-Biss: ducken, abspringen, Maul auf, zuschnappen bei 0.55, zurück
        duck = k1([(0, 0), (0.3, 1), (0.42, 0), (0.62, 0), (0.75, 0.4), (1, 0)], u); fl = math.sin(math.pi * ss((u - 0.36) / 0.26)) if 0.36 <= u <= 0.62 else 0.0
        vor = k1([(0, 0), (0.3, 0.04), (0.55, -0.22), (0.7, -0.22), (1, 0)], u)
        schieb('wurzel', dy=vor, dz=-0.07 * duck + 0.18 * fl); dreh('koerper', (X, 6 * duck - 12 * fl)); dreh('hals', (X, -10 * duck + 8 * fl)); dreh('kopf', (X, -8 * fl))
        dreh('kiefer', (X, k1([(0, 0), (0.35, 6), (0.5, 38), (0.56, 0), (0.7, 0), (1, 0)], u)))
        for S in 'LR': bein('v', S, schw=-22 * duck + 55 * fl, beug=30 * duck); bein('h', S, schw=18 * duck - 45 * fl, beug=40 * duck + 20 * fl)
        dreh('schweif', (X, 20 * fl - 6 * duck))
    else:                                  # Anlauf-Stoß: scharren, Kopf senken und vorstürmen, Hauer hochreißen bei 0.58, zurück
        sch = k1([(0, 0), (0.08, 1), (0.16, 0), (0.24, 1), (0.32, 0), (1, 0)], u); senk = k1([(0, 0), (0.3, 0.3), (0.45, 1), (0.55, 1), (0.62, -0.8), (0.78, -0.4), (1, 0)], u)
        vor = k1([(0, 0), (0.32, 0.04), (0.58, -0.22), (0.75, -0.22), (1, 0)], u); lauf = 1.0 if 0.32 < u < 0.6 else 0.0
        schieb('wurzel', dy=vor, dz=-0.02 * max(0, senk)); dreh('koerper', (X, 4 * max(0, senk) - 6 * max(0, -senk))); dreh('hals', (X, 12 * senk)); dreh('kopf', (X, 14 * senk))
        bein('v', 'L', schw=-12 * sch, beug=30 * sch)
        if lauf: gang(2 * math.pi * ((u - 0.32) / 0.28) * 2, w=30, hub=36)
        dreh('schweif', (X, -20 * lauf), (Z, 10 * sch))
def treffer(u):
    w = k1([(0, 0), (0.3, 1), (1, 0)], u)
    schieb('wurzel', dy=0.04 * w); dreh('koerper', (X, -6 * w)); dreh('hals', (X, -10 * w)); dreh('kopf', (X, -8 * w), (Z, 10 * w)); dreh('kiefer', (X, 14 * w if ART == 'eisfang' else 0))
    for S in 'LR': bein('v', S, schw=-8 * w, beug=10 * w)
def tod(u):                                # einknicken und zur Seite kippen, liegen bleiben
    f = ss(u / 0.6); g = ss((u - 0.25) / 0.35)
    schieb('wurzel', dz=-0.06 * f + (0.44 if ART == 'eisfang' else 0.28) * g, dx=0.10 * g); dreh('wurzel', (Y, -78 * g)); dreh('hals', (X, -10 * f)); dreh('kopf', (X, 12 * f), (Y, -10 * f)); dreh('kiefer', (X, 18 * f if ART == 'eisfang' else 4 * f))
    for S in 'LR': bein('v', S, schw=10 * f, beug=25 * f); bein('h', S, schw=-14 * f, beug=20 * f)
    dreh('schweif', (X, -10 * f))
BEW = {'ruhe': (ruhe, 72, True, None), 'gehen': (gehen, 24 if ART == 'eisfang' else 20, True, None), 'angriff': (angriff, 30, False, {'treffer': 16 if ART == 'eisfang' else 17}),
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
bpy.ops.wm.save_as_mainfile(filepath=ZIEL); print('gebaut', ART, len(me.polygons), 'Flaechen', 'Hoehe', HOEHE)
