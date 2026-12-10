"""Vierbeiner nach Stil-Leitfaden (wie der Heidewolf, aber allgemein): Meshy-T2-Netz ohne Textur -> Palette nach Zonen,
Skelett mit automatisch gesetzten Knochen (Füße, Rücken, Kopf gemessen), Gewichte, Bewegungen.
  <blender-python> vier_neu.py -- <roh.glb> <art> <ziel.blend>
Arten in ARTEN unten (Höhe, Farben, Zonen, Gangart, Bewegungen). Kopf nach -y, Boden z=0."""
import bpy, bmesh, sys, os, json, math, random
from mathutils import Vector, Quaternion, Matrix
A = sys.argv[sys.argv.index('--') + 1:]; ROH, ART, ZIEL = A[0], A[1], os.path.abspath(A[2])
ARTEN = {
 'schaf': dict(hoehe=0.80, tod_dz=-0.25, bew=['ruhe', 'gehen', 'laufen', 'fressen', 'treffer', 'tod'],
     farben={'wolle': ['#d8d0bc', '#ccc3ae', '#e2dac8'], 'wolle2': ['#bcb29c', '#b0a690', '#c8bea8'], 'gesicht': ['#3a322c', '#2e2824', '#463c34'], 'bein': ['#3a322c', '#2e2824', '#463c34'], 'huf': ['#1e1a18', '#181514', '#26201d']},
     zonen=lambda c, n, f, hz: 'huf' if hz < 0.05 else ('bein' if hz < 0.34 else ('gesicht' if f > 0.82 else ('wolle2' if n.z < -0.3 else 'wolle')))),
 'feldhase': dict(hoehe=0.50, tod_dz=-0.23, bew=['ruhe', 'gehen', 'laufen', 'angriff', 'treffer', 'tod'], hoppeln=True,
     farben={'fell': ['#8a6a48', '#7e6040', '#967452'], 'ruecken': ['#6a5038', '#5e4632', '#765a40'], 'bauch': ['#cfc2a4', '#c2b596', '#dacdb0'], 'ohr': ['#3a2e26', '#2e2620', '#46382e'], 'pfote': ['#5a4634', '#4e3c2c', '#66503c']},
     zonen=lambda c, n, f, hz: 'ohr' if hz > 0.88 else ('pfote' if hz < 0.06 else ('bauch' if (n.z < -0.3 or (f > 0.7 and n.y < -0.3 and hz < 0.6)) else ('ruecken' if n.z > 0.55 else 'fell')))),
 'fuchs': dict(hoehe=0.58, sprung_bein=0.45, amp=0.7, glatt=4, tod_dz=-0.21, bew=['ruhe', 'gehen', 'laufen', 'angriff', 'treffer', 'tod'],
     farben={'fell': ['#a65a2a', '#9a5226', '#b26430'], 'ruecken': ['#8a4a24', '#7e4220', '#96522a'], 'hell': ['#d8d0bc', '#ccc3ae', '#e2dac8'], 'bein': ['#2e2622', '#26201c', '#3a302a'], 'nase': ['#1e1a18', '#181514', '#26201d']},
     zonen=lambda c, n, f, hz: 'nase' if f > 0.97 else ('hell' if f < 0.06 else ('bein' if hz < 0.3 else ('hell' if (n.z < -0.3 or (f > 0.72 and n.z < 0.0 and hz < 0.75)) else ('ruecken' if n.z > 0.55 else 'fell'))))),
 'wildschwein': dict(hoehe=0.86, tod_dz=-0.32, bew=['ruhe', 'gehen', 'laufen', 'angriff', 'treffer', 'tod'], stoss=True,
     farben={'fell': ['#4a3a2e', '#403226', '#544236'], 'borste': ['#2e2622', '#26201c', '#3a302a'], 'schnauze': ['#6a5048', '#5e463e', '#765a50'], 'hauer': ['#d8d0bc', '#ccc3ae', '#e2dac8'], 'huf': ['#1e1a18', '#181514', '#26201d']},
     zonen=lambda c, n, f, hz: 'huf' if hz < 0.06 else ('schnauze' if f > 0.93 else ('borste' if (n.z > 0.5 and hz > 0.6) else 'fell'))),
 'graupelz': dict(hoehe=1.09, glatt=2, tod_dz=-0.18, augen=[[0.046, -0.335, 0.800, 0.022]], bew=['ruhe', 'gehen', 'laufen', 'angriff', 'heulen', 'treffer', 'tod'],
     farben={'fell': ['#94918a', '#8a8780', '#9e9b94'], 'ruecken': ['#5e5c56', '#54524c', '#686660'], 'bauch': ['#c8c4ba', '#bcb8ae', '#d4d0c6'], 'bein': ['#6e6c66', '#64625c', '#7a7872'], 'pfote': ['#2e2c2a', '#262422', '#363432'], 'nase': ['#1e1a18', '#181514', '#26201d'], 'narbe': ['#7a3a2c', '#6e3428', '#864432'], 'auge': ['#c8902c', '#b88024', '#d8a03a']},
     zonen=lambda c, n, f, hz: 'nase' if f > 0.965 else ('narbe' if (f > 0.8 and 0.72 < hz < 0.8 and c.x > 0.03 and c.x < 0.06) else ('pfote' if hz < 0.06 else ('bein' if hz < 0.32 and abs(c.x) > 0.02 and f > 0.12 else ('bauch' if (n.z < -0.35 and hz > 0.2) or (f > 0.62 and n.z < 0.1 and 0.3 < hz < 0.72 and n.y < 0.2) else ('ruecken' if (n.z > 0.5 and hz > 0.55) or (hz > 0.7 and f < 0.75 and n.z > 0.2) else 'fell')))))),
 'rudelfuehrer': dict(hoehe=0.98, glatt=2, tod_dz=-0.18, augen=[[0.046, -0.335, 0.800, 0.022]], bew=['ruhe', 'gehen', 'laufen', 'angriff', 'heulen', 'treffer', 'tod'],
     farben={'fell': ['#34302a', '#2c2824', '#3e3a32'], 'ruecken': ['#1e1c1a', '#181614', '#262422'], 'bauch': ['#5a544a', '#4e4840', '#665e54'], 'bein': ['#26221e', '#201c18', '#2e2a24'], 'pfote': ['#181614', '#141210', '#1e1c1a'], 'nase': ['#121010', '#0e0c0c', '#181414'], 'auge': ['#d89a2c', '#c88a24', '#e8aa3a']},
     zonen=lambda c, n, f, hz: 'nase' if f > 0.965 else ('pfote' if hz < 0.06 else ('bein' if hz < 0.32 and abs(c.x) > 0.02 and f > 0.12 else ('bauch' if (n.z < -0.35 and hz > 0.2) or (f > 0.62 and n.z < 0.1 and 0.3 < hz < 0.72 and n.y < 0.2) else ('ruecken' if (n.z > 0.5 and hz > 0.55) or (hz > 0.7 and f < 0.75 and n.z > 0.2) else 'fell'))))),
}
P_ = ARTEN[ART]; HOEHE = P_['hoehe']
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=ROH)
o = next(x for x in bpy.data.objects if x.type == 'MESH'); o.name = 'koerper'; o.parent = None
for x in list(bpy.data.objects):
    if x != o: bpy.data.objects.remove(x)
o.data.transform(o.matrix_world); o.matrix_world.identity(); me = o.data
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(me); bm.free()
vs = [v.co for v in me.vertices]; lo = min(v.z for v in vs); hi = max(v.z for v in vs); s = HOEHE / (hi - lo)
cx = sum(v.x for v in vs) / len(vs); cy = sum(v.y for v in vs) / len(vs)
me.transform(Matrix.Scale(s, 4) @ Matrix.Translation((-cx, -cy, -lo))); vs = [v.co for v in me.vertices]
ex = max(v.x for v in vs) - min(v.x for v in vs); ey = max(v.y for v in vs) - min(v.y for v in vs); ax = 0 if ex > ey else 1
lmin = min(v[ax] for v in vs); L = max(v[ax] for v in vs) - lmin
ende = lambda a, b: max(v.z for v in vs if a <= (v[ax] - lmin) / L <= b)
kopf = 1 if ende(0.8, 1) > ende(0, 0.2) else -1
if ART == 'feldhase': kopf = 1 if ende(0.7, 1) > ende(0, 0.3) else -1
me.transform(Matrix.Rotation({(0, 1): 1.5708, (0, -1): -1.5708, (1, 1): math.pi, (1, -1): 0.0}[(ax, kopf)], 4, 'Z'))
vs = [v.co for v in me.vertices]; ymin = min(v.y for v in vs); ymax = max(v.y for v in vs); LY = ymax - ymin
# ---------------- messen: Füße, Rücken, Kopf ----------------
bo = [v.copy() for v in vs if v.z < 0.07 * HOEHE]
def cluster(pts, r):
    cl = []
    for p in pts:
        for c in cl:
            if (c[0] - p).length < r: c[1].append(p); c[0] = sum(c[1], Vector()) / len(c[1]); break
        else: cl.append([p.copy(), [p]])
    return sorted(cl, key=lambda c: -len(c[1]))
bo = [p for p in bo if p.y < ymax - 0.2 * LY]
fuesse = [c[0] for c in cluster([p for p in bo if p.x > 0.005], 0.1 * LY)][:2] + [c[0] for c in cluster([p for p in bo if p.x < -0.005], 0.1 * LY)][:2]
print('FUESSE', [tuple(round(x, 2) for x in f) for f in fuesse])
vorn_y = min(f.y for f in fuesse); hinten_y = max(f.y for f in fuesse)
FV = [f for f in fuesse if f.y < (vorn_y + hinten_y) / 2] or [Vector((0.1, vorn_y, 0))]; FH = [f for f in fuesse if f.y >= (vorn_y + hinten_y) / 2] or [Vector((0.1, hinten_y, 0))]
xv = max(0.04, sum(abs(f.x) for f in FV) / len(FV)); xh = max(0.04, sum(abs(f.x) for f in FH) / len(FH))
yv = sum(f.y for f in FV) / len(FV); yh = sum(f.y for f in FH) / len(FH)
def ruecken(y): z = [v.z for v in vs if abs(v.y - y) < 0.05 * LY and abs(v.x) < 0.5 * max(xv, xh)]; return max(z) if z else HOEHE * 0.6
rv, rh = ruecken(yv), ruecken(yh); rv = min(rv, rh * 1.15)   # Kopf/Mähne über den Vorderbeinen nicht als Rücken zählen
kopfpkt = [v for v in vs if v.y < ymin + 0.2 * LY and 0.4 * HOEHE < v.z < 0.85 * HOEHE] or [v for v in vs if v.y < ymin + 0.18 * LY]; kz = sum(v.z for v in kopfpkt) / len(kopfpkt)
schw = [v for v in vs if v.y > ymax - 0.12 * LY]; sz = sum(v.z for v in schw) / len(schw)
print('MESS', ART, 'vorn', round(xv, 3), round(yv, 3), 'hinten', round(xh, 3), round(yh, 3), 'ruecken', round(rv, 3), round(rh, 3), 'kopf z', round(kz, 3), 'schweif z', round(sz, 3))
# ---------------- Farben ----------------
FARB = P_['farben']; KEY = list(FARB); SW = 128
hexrgb = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
bild = bpy.data.images.new('pal_' + ART, SW, SW, alpha=False); PX = [0.0] * (SW * SW * 4)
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
for a in list(me.color_attributes): me.color_attributes.remove(a)
uv = me.uv_layers.new(name='UV'); rnd = random.Random(ART)
for pg in me.polygons:
    c = pg.center; f = (ymax - c.y) / LY; r = P_['zonen'](c, pg.normal, f, c.z / HOEHE)
    sc = HOEHE / 0.95
    if any((Vector((abs(c.x), c.y, c.z)) - Vector((a[0], a[1], a[2])) * sc).length < a[3] * sc for a in P_.get('augen', [])): r = 'auge'
    ki = KEY.index(r); si = rnd.randrange(3)
    for li in pg.loop_indices: uv.data[li].uv = ((ki * 8 + 4) / SW, (si * 8 + 4) / SW)
    pg.use_smooth = False
# ---------------- Skelett ----------------
def bein(x, y, rz, hinten):
    sch = (x * 0.8, y + (0.02 if hinten else -0.01) * LY, rz * 0.82); knie = (x * 0.92, y + (-0.06 if hinten else 0.02) * LY, rz * 0.48)
    fuss = (x, y + (0.04 if hinten else -0.01) * LY, max(0.06 * HOEHE, rz * 0.14)); zeh = (x, y - 0.07 * LY, 0.02 * HOEHE); return dict(sch=sch, knie=knie, fuss=fuss, zeh=zeh)
VB = bein(xv, yv, rv, False); HB = bein(xh, yh, rh, True)
yk = ymin + 0.22 * LY; zk = kz
KN = [('wurzel', (0, (yv + yh) / 2, rv * 0.7), (0, (yv + yh) / 2, rv * 0.85), None), ('koerper', (0, yh, rh * 0.85), (0, yv, rv * 0.88), 'wurzel'),
      ('hals', (0, yv, rv * 0.88), (0, yk, zk), 'koerper'), ('kopf', (0, yk, zk), (0, ymin, zk - 0.03 * HOEHE), 'hals'), ('kiefer', (0, yk + 0.02 * LY, zk - 0.05 * HOEHE), (0, ymin + 0.03 * LY, zk - 0.08 * HOEHE), 'kopf'),
      ('schweif', (0, yh + 0.06 * LY, rh * 0.85), (0, (yh + ymax) / 2 + 0.05 * LY, (rh * 0.85 + sz) / 2), 'koerper'), ('schweif2', (0, (yh + ymax) / 2 + 0.05 * LY, (rh * 0.85 + sz) / 2), (0, ymax, sz), 'schweif')]
for S, sx in (('L', 1), ('R', -1)):
    for vh, B in (('v', VB), ('h', HB)):
        m = lambda p: (p[0] * sx, p[1], p[2])
        KN += [('ober_%s.%s' % (vh, S), m(B['sch']), m(B['knie']), 'koerper'), ('unter_%s.%s' % (vh, S), m(B['knie']), m(B['fuss']), 'ober_%s.%s' % (vh, S)), ('pfote_%s.%s' % (vh, S), m(B['fuss']), m(B['zeh']), 'unter_%s.%s' % (vh, S))]
ad = bpy.data.armatures.new('skelett'); arm = bpy.data.objects.new('skelett', ad); bpy.context.scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for n, h, tl, p in KN:
    e = ad.edit_bones.new(n); e.head = h; e.tail = tl; e.roll = 0
    if (Vector(tl) - Vector(h)).length < 0.01: e.tail = (h[0], h[1] - 0.02, h[2])
    if p: e.parent = ad.edit_bones[p]; e.use_connect = False
bpy.ops.object.mode_set(mode='OBJECT')
SEG = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in ad.bones}
def dist(p, a, b):
    d = b - a; t = max(0.0, min(1.0, (p - a).dot(d) / max(d.length_squared, 1e-9))); return (p - (a + d * t)).length
def kandidaten(c):
    ks = ['koerper', 'hals', 'wurzel']
    if c.y < yk: ks = ['kiefer', 'kopf'] if (c.z < zk - 0.05 * HOEHE and abs(c.x) < 0.5 * xv and c.y < yk - 0.04 * LY) else ['kopf', 'hals']
    elif c.y < yv and c.z > rv * 0.8: ks = ['hals', 'kopf', 'koerper']
    elif c.y > yh + 0.05 * LY and abs(c.x) < 0.7 * xh and c.z > 0.25 * HOEHE: ks = ['schweif', 'schweif2', 'koerper']
    S = 'L' if c.x > 0 else 'R'; vorn = c.y < (yv + yh) / 2; B = VB if vorn else HB; vh = 'v' if vorn else 'h'; xr = xv if vorn else xh
    bein_ks = ['ober_%s.%s' % (vh, S), 'unter_%s.%s' % (vh, S), 'pfote_%s.%s' % (vh, S)]
    if c.y > yh + 0.12 * LY or c.y < yk: return ks
    if c.z < B['knie'][2] * 1.05 and abs(c.x) > 0.3 * xr: return bein_ks
    if c.z < B['sch'][2] * 0.95 and 0.7 * xr < abs(c.x) < 1.6 * xr and abs(c.y - B['knie'][1]) < 0.1 * LY: return bein_ks + ['koerper']
    return ks
def gewichte(p):
    ks = kandidaten(p); ds = sorted(((dist(p, *SEG[n]), n) for n in ks))[:2]
    ws = [(n, 1 / max(d, 0.01) ** 4) for d, n in ds]; s = sum(w for _, w in ws); return [(n, w / s) for n, w in ws if w / s > 0.08]
for n, *_ in KN: o.vertex_groups.new(name=n)
for v in me.vertices:
    for n, w in gewichte(v.co): o.vertex_groups[n].add([v.index], w, 'REPLACE')
if P_.get('glatt'):   # Gewichte glätten (Übergänge Bein/Brust weicher), dann je Punkt höchstens 3 Knochen
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='WEIGHT_PAINT')
    bpy.ops.object.vertex_group_smooth(group_select_mode='ALL', factor=0.5, repeat=P_['glatt'])
    bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=3); bpy.ops.object.vertex_group_normalize_all(lock_active=False)
    bpy.ops.object.mode_set(mode='OBJECT')
o.parent = arm; md = o.modifiers.new('skelett', 'ARMATURE'); md.object = arm
# ---------------- Bewegungen ----------------
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
PB = arm.pose.bones; BN = ad.bones; H_ = HOEHE / 0.95
def dreh(n, *schritte):
    R = BN[n].matrix_local.to_quaternion(); q = Quaternion()
    for achse, grad in schritte:
        if grad: q = Quaternion(achse, math.radians(grad)) @ q
    PB[n].rotation_mode = 'QUATERNION'; PB[n].rotation_quaternion = R.inverted() @ q @ R
def schieb(n, dx=0.0, dy=0.0, dz=0.0):
    R = BN[n].matrix_local.to_3x3(); PB[n].location = R.inverted() @ (Vector((dx, dy, dz)) * H_)
def k1(pkt, u):
    for (a, va), (b, vb) in zip(pkt, pkt[1:]):
        if a <= u <= b: t = (u - a) / max(b - a, 1e-9); t = t * t * (3 - 2 * t); return va + (vb - va) * t
    return pkt[-1][1]
def ss(t): t = min(1.0, max(0.0, t)); return t * t * (3 - 2 * t)
def null():
    for p in PB: p.rotation_mode = 'QUATERNION'; p.rotation_quaternion = Quaternion(); p.location = Vector(); p.scale = Vector((1, 1, 1))
def bein_(vh, S, schw=0.0, beug=0.0):
    kn = -1 if vh == 'v' else 1
    dreh('ober_%s.%s' % (vh, S), (X, -schw)); dreh('unter_%s.%s' % (vh, S), (X, kn * beug)); dreh('pfote_%s.%s' % (vh, S), (X, schw * 0.6 - kn * beug * 0.7))
def gang(p, w=24, hub=30, galopp=False):
    for S, ph in (('L', 0.0), ('R', 0.6 if galopp else math.pi)):
        for vh, ph2 in (('v', 0.0), ('h', math.pi)):
            a = p + ph + ph2; bein_(vh, S, schw=w * math.sin(a), beug=hub * max(0.0, math.cos(a)))
def hoppel(p, w=30):
    a = math.sin(p)
    for S in 'LR': bein_('v', S, schw=w * a, beug=25 * max(0, -a)); bein_('h', S, schw=-w * 1.2 * a, beug=35 * max(0, a))
def schwanz(z=0.0, x=0.0): dreh('schweif', (Z, z), (X, x)); dreh('schweif2', (Z, z * 0.8), (X, x * 0.6))
def ruhe(u):
    p = 2 * math.pi * u; a = math.sin(p)
    schieb('wurzel', dz=0.005 * a); dreh('koerper', (X, 1.2 * a)); dreh('hals', (X, -2 * a))
    dreh('kopf', (Z, k1([(0, 0), (0.3, 0), (0.4, 16), (0.55, 16), (0.65, -12), (0.8, -12), (0.9, 0), (1, 0)], u)), (X, -2 * a)); schwanz(z=8 * math.sin(p))
def gehen(u):
    p = 2 * math.pi * u; s = math.sin(2 * p)
    schieb('wurzel', dz=0.01 * abs(math.cos(p))); dreh('koerper', (Y, 2 * math.sin(p)), (X, 1.2 * s)); dreh('hals', (X, -2 * s)); dreh('kopf', (Z, -3 * math.sin(p))); schwanz(z=10 * math.sin(p))
    if P_.get('hoppeln'): schieb('wurzel', dz=0.03 * max(0, math.sin(p))); hoppel(p, 18)
    else: gang(p, w=20 * P_.get('amp', 1), hub=30 * P_.get('amp', 1))
def laufen(u):
    p = 2 * math.pi * u; s = math.sin(p)
    schieb('wurzel', dz=0.03 * max(0, math.sin(p + 0.8)) - 0.01); dreh('koerper', (X, 5 * s)); dreh('hals', (X, -6 * s)); dreh('kopf', (X, -4 * s)); schwanz(x=10 + 6 * s)
    if P_.get('hoppeln'): schieb('wurzel', dz=0.07 * max(0, math.sin(p))); hoppel(p, 34)
    else: gang(p, w=32 * P_.get('amp', 1), hub=44 * P_.get('amp', 1), galopp=True)
def fressen(u):
    w = k1([(0, 0), (0.2, 1), (0.85, 1), (1, 0)], u); c = math.sin(2 * math.pi * u * 4)
    dreh('hals', (X, 40 * w)); dreh('kopf', (X, 20 * w)); dreh('kiefer', (X, 6 * w * max(0, c))); schwanz(z=6 * math.sin(2 * math.pi * u))
    for S in 'LR': bein_('v', S, schw=-6 * w)
def angriff(u):
    if P_.get('stoss'):
        sch = k1([(0, 0), (0.08, 1), (0.16, 0), (0.24, 1), (0.32, 0), (1, 0)], u); senk = k1([(0, 0), (0.3, 0.3), (0.45, 1), (0.55, 1), (0.62, -0.8), (0.78, -0.4), (1, 0)], u)
        vor = k1([(0, 0), (0.32, 0.04), (0.58, -0.2), (0.75, -0.2), (1, 0)], u); lauf = 1.0 if 0.32 < u < 0.6 else 0.0
        schieb('wurzel', dy=vor, dz=-0.02 * max(0, senk)); dreh('koerper', (X, 4 * max(0, senk) - 6 * max(0, -senk))); dreh('hals', (X, 12 * senk)); dreh('kopf', (X, 14 * senk))
        bein_('v', 'L', schw=-12 * sch, beug=30 * sch)
        if lauf: gang(2 * math.pi * ((u - 0.32) / 0.28) * 2, w=30, hub=36)
        schwanz(x=-20 * lauf, z=10 * sch); return
    duck = k1([(0, 0), (0.3, 1), (0.42, 0), (0.62, 0), (0.75, 0.4), (1, 0)], u); fl = math.sin(math.pi * ss((u - 0.36) / 0.26)) if 0.36 <= u <= 0.62 else 0.0
    vor = k1([(0, 0), (0.3, 0.04), (0.55, -0.18), (0.7, -0.18), (1, 0)], u)
    schieb('wurzel', dy=vor, dz=-0.05 * duck + 0.12 * fl); dreh('koerper', (X, 6 * duck - 12 * fl)); dreh('hals', (X, -10 * duck + 8 * fl)); dreh('kopf', (X, -8 * fl))
    dreh('kiefer', (X, k1([(0, 0), (0.35, 8), (0.5, 30), (0.56, 0), (0.7, 0), (1, 0)], u)))
    bf = P_.get('sprung_bein', 0.4 if P_.get('hoppeln') else 1.0)
    for S in 'LR': bein_('v', S, schw=(-22 * duck + 45 * fl) * bf, beug=30 * duck * bf); bein_('h', S, schw=(18 * duck - 38 * fl) * bf, beug=(40 * duck + 20 * fl) * bf)
    schwanz(x=16 * fl - 6 * duck)
def heulen(u):    # hinsetzen, Kopf in den Nacken, Maul auf
    w = k1([(0, 0), (0.2, 1), (0.85, 1), (1, 0)], u); z = math.sin(2 * math.pi * u * 3) * w
    dreh('koerper', (X, -8 * w)); dreh('hals', (X, -38 * w)); dreh('kopf', (X, -22 * w + 3 * z)); dreh('kiefer', (X, 22 * w)); schwanz(z=6 * z)
    for S in 'LR': bein_('h', S, schw=-4 * w, beug=10 * w)
def treffer(u):
    w = k1([(0, 0), (0.3, 1), (1, 0)], u)
    schieb('wurzel', dy=0.04 * w, dz=0.045 * w); dreh('koerper', (X, -6 * w)); dreh('hals', (X, -10 * w)); dreh('kopf', (X, -8 * w), (Z, 10 * w)); dreh('kiefer', (X, 12 * w))
    for S in 'LR': bein_('v', S, schw=-8 * w, beug=10 * w)
def tod(u):
    f = ss(u / 0.6); g = ss((u - 0.25) / 0.35)
    schieb('wurzel', dz=-0.05 * f + P_.get('tod_dz', -0.05) * g, dx=0.08 * g); dreh('wurzel', (Y, -78 * g)); dreh('hals', (X, -10 * f)); dreh('kopf', (X, 12 * f), (Y, -10 * f)); dreh('kiefer', (X, 14 * f))
    for S in 'LR': bein_('v', S, schw=10 * f, beug=25 * f); bein_('h', S, schw=-14 * f, beug=20 * f)
    schwanz(x=-10 * f)
ALLE = {'ruhe': (ruhe, 72, True, None), 'gehen': (gehen, 22, True, None), 'laufen': (laufen, 14, True, None), 'angriff': (angriff, 30, False, {'treffer': 16}),
        'treffer': (treffer, 12, False, None), 'tod': (tod, 60, False, {'halten': 60}), 'fressen': (fressen, 72, True, None), 'heulen': (heulen, 48, False, None)}
bpy.context.scene.render.fps = 24; arm.animation_data_create()
for name in P_['bew']:
    fn, n, schl, mehr = ALLE[name]; act = bpy.data.actions.new(name); arm.animation_data.action = act
    for f in range(n + 1):
        null(); fn(f / n)
        for p in PB:
            p.keyframe_insert('rotation_quaternion', frame=f); p.keyframe_insert('location', frame=f); p.keyframe_insert('scale', frame=f)
    act['bilder'] = n + 1; act['rate'] = 24; act['schleife'] = schl; act['mehr'] = json.dumps(mehr or {}); act.use_fake_user = True
null(); arm.animation_data.action = None; arm['hoehe'] = HOEHE
bpy.ops.wm.save_as_mainfile(filepath=ZIEL); print('gebaut', ART, len(me.polygons), 'Flaechen')
