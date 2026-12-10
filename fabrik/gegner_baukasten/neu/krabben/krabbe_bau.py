"""Krabben nach Stil-Leitfaden: Meshy-T2-Netz ohne Textur -> Palette, Skelett (Körper, 2 Scheren, 8 Beine, Augen), Bewegungen.
  <blender-python> krabbe_bau.py -- <roh.glb> <art> <ziel.blend>
Roh: Scheren nach -y, Beine seitlich (x). Bewegungen: ruhe, gehen, angriff, treffer, tod (wie die alten Krabben)."""
import bpy, bmesh, sys, os, json, math, random
from mathutils import Vector, Quaternion, Matrix
A = sys.argv[sys.argv.index('--') + 1:]; ROH, ART, ZIEL = A[0], A[1], os.path.abspath(A[2])
ARTEN = {
 'strandkrabbe': dict(hoehe=0.60, farben={'panzer': ['#9a3a24', '#8c3420', '#a6442c'], 'hell': ['#c0683c', '#b46036', '#cc7444'], 'bein': ['#a24a2c', '#964428', '#ae5232'],
     'schere': ['#8c3420', '#7e2e1c', '#9a3a24'], 'spitze': ['#2e2622', '#26201c', '#3a302a'], 'seepocke': ['#c8bea8', '#bcb29c', '#d6ccb4'], 'auge': ['#1e1a18', '#181514', '#26201d']}),
 'riesenkrabbe': dict(hoehe=1.19, farben={'panzer': ['#5e2a1e', '#52241a', '#6a3022'], 'hell': ['#8a4a30', '#7e442c', '#965236'], 'bein': ['#6a3424', '#5e2e20', '#763a28'],
     'schere': ['#52241a', '#481f16', '#5e2a1e'], 'spitze': ['#1e1a18', '#181514', '#26201d'], 'seepocke': ['#c8bea8', '#bcb29c', '#d6ccb4'], 'auge': ['#1e1a18', '#181514', '#26201d'], 'tang': ['#3e5a2e', '#344e26', '#4a6a36']}),
 'schlickkrebs': dict(hoehe=0.60, farben={'panzer': ['#5a5a48', '#4e4e3e', '#666652'], 'hell': ['#8a8468', '#7e785e', '#969072'], 'bein': ['#5e5644', '#524c3c', '#6a624e'],
     'schere': ['#4e4e3e', '#444436', '#5a5a48'], 'spitze': ['#2e2a24', '#26221e', '#3a342c'], 'seepocke': ['#a89a7a', '#9a8e70', '#b6a886'], 'auge': ['#1e1a18', '#181514', '#26201d']}),
}
P_ = ARTEN[ART]; HOEHE = P_['hoehe']
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=ROH)
o = next(x for x in bpy.data.objects if x.type == 'MESH'); o.name = 'koerper'; o.parent = None
for x in list(bpy.data.objects):
    if x != o: bpy.data.objects.remove(x)
o.data.transform(o.matrix_world); o.matrix_world.identity(); me = o.data
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(me); bm.free()
vs = [v.co for v in me.vertices]; lo = min(v.z for v in vs); hi = max(v.z for v in vs); s = HOEHE / (hi - lo)
cx = (min(v.x for v in vs) + max(v.x for v in vs)) / 2; cy = (min(v.y for v in vs) + max(v.y for v in vs)) / 2
me.transform(Matrix.Scale(s, 4) @ Matrix.Translation((-cx, -cy, -lo))); vs = [v.co for v in me.vertices]
XM = max(abs(v.x) for v in vs); YM = max(abs(v.y) for v in vs); H = HOEHE
# Körper (Panzer): Ellipse in der Mitte; Rand für Beine/Scheren
BX, BY, BZ = 0.45 * XM, 0.62 * YM, 0.5 * H
def bereich(c):
    if c.z > 0.8 * H and c.y < 0: return 'augen'
    innen = (c.x / BX) ** 2 + (c.y / BY) ** 2 < 1.0
    if innen and c.z > 0.32 * H: return 'koerper'
    if c.y < -0.35 * YM and c.z > 0.15 * H: return 'schere_' + ('L' if c.x > 0 else 'R')
    if innen: return 'koerper'
    S = 'L' if c.x > 0 else 'R'; k = min(3, max(0, int((c.y + 0.3 * YM) / (1.3 * YM) * 4)))
    return 'bein%d_%s' % (k, S)
GR = {}
for v in me.vertices: GR.setdefault(bereich(v.co), []).append(v.index)
print('BEREICHE', {k: len(v) for k, v in sorted(GR.items())})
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
bs.inputs['Roughness'].default_value = 0.85; bs.inputs['Metallic'].default_value = 0.0
me.materials.clear(); me.materials.append(mat)
for u in list(me.uv_layers): me.uv_layers.remove(u)
for a in list(me.color_attributes): me.color_attributes.remove(a)
uv = me.uv_layers.new(name='UV'); rnd = random.Random(ART)
ZONE = {i: k for k, ids in GR.items() for i in ids}
def farbe(pg):
    c = pg.center; n = pg.normal; z = ZONE[pg.vertices[0]]
    if z == 'augen': return 'auge' if c.z > 0.9 * H else 'bein'
    if z.startswith('schere'): return 'spitze' if c.y < -0.85 * YM else 'schere'
    if z.startswith('bein'): return 'spitze' if c.z < 0.08 * H else 'bein'
    if n.z > 0.6 and rnd.random() < 0.05: return 'seepocke'
    if 'tang' in FARB and n.z > 0.5 and rnd.random() < 0.06: return 'tang'
    return 'panzer' if n.z > -0.2 else 'hell'
for pg in me.polygons:
    r = farbe(pg); ki = KEY.index(r); si = rnd.randrange(3)
    for li in pg.loop_indices: uv.data[li].uv = ((ki * 8 + 4) / SW, (si * 8 + 4) / SW)
    pg.use_smooth = False
# ---------------- Skelett ----------------
def mitte(ids): return sum((me.vertices[i].co for i in ids), Vector()) / len(ids)
def weit(ids, richt): return max((me.vertices[i].co for i in ids), key=lambda p: p.dot(richt))
KN = [('wurzel', (0, 0, 0.2 * H), (0, 0, 0.35 * H), None), ('koerper', (0, 0.1 * YM, 0.4 * H), (0, -0.2 * YM, 0.42 * H), 'wurzel')]
if 'augen' in GR: m = mitte(GR['augen']); KN.append(('augen', (0, m.y, 0.6 * H), (0, m.y, m.z + 0.05 * H), 'koerper'))
for S, sx in (('L', 1), ('R', -1)):
    n = 'schere_' + S
    if n in GR:
        sp = weit(GR[n], Vector((0, -1, 0.2))); w = (sx * 0.3 * XM, -0.45 * YM, 0.35 * H); mi = ((w[0] + sp.x) / 2, (w[1] + sp.y) / 2, max(w[2], sp.z) + 0.05 * H)
        KN += [(n, w, mi, 'koerper'), ('zange_' + S, mi, tuple(sp), n)]
    for k in range(4):
        n = 'bein%d_%s' % (k, S)
        if n not in GR: continue
        sp = weit(GR[n], Vector((sx, 0, -0.6))); hp = Vector((sx * 0.4 * XM, sp.y * 0.6, 0.35 * H)); kn = (hp + sp) / 2 + Vector((0, 0, 0.18 * H))
        KN += [(n, tuple(hp), tuple(kn), 'koerper'), (n + '_u', tuple(kn), tuple(sp), n)]
ad = bpy.data.armatures.new('skelett'); arm = bpy.data.objects.new('skelett', ad); bpy.context.scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for n, h, tl, p in KN:
    e = ad.edit_bones.new(n); e.head = h; e.tail = tl; e.roll = 0
    if (Vector(tl) - Vector(h)).length < 0.01: e.tail = (h[0], h[1], h[2] + 0.03)
    if p: e.parent = ad.edit_bones[p]; e.use_connect = False
bpy.ops.object.mode_set(mode='OBJECT')
SEG = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in ad.bones}
def dist(p, a, b):
    d = b - a; t = max(0.0, min(1.0, (p - a).dot(d) / max(d.length_squared, 1e-9))); return (p - (a + d * t)).length
for n, *_ in KN: o.vertex_groups.new(name=n)
for z, ids in GR.items():
    ks = [z, z + '_u'] if z.startswith('bein') else (['schere_' + z[-1], 'zange_' + z[-1]] if z.startswith('schere') else [z])
    ks = [k for k in ks if k in SEG] or ['koerper']
    for i in ids:
        p = me.vertices[i].co; ds = sorted(((dist(p, *SEG[k]), k) for k in ks))[:2]
        ws = [(k, 1 / max(d, 0.01) ** 4) for d, k in ds]; sm = sum(w for _, w in ws)
        for k, w in ws: o.vertex_groups[k].add([i], w / sm, 'REPLACE')
bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='WEIGHT_PAINT')
bpy.ops.object.vertex_group_smooth(group_select_mode='ALL', factor=0.5, repeat=2); bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=3)
bpy.ops.object.vertex_group_normalize_all(lock_active=False); bpy.ops.object.mode_set(mode='OBJECT')
o.parent = arm; md = o.modifiers.new('skelett', 'ARMATURE'); md.object = arm
# ---------------- Bewegungen ----------------
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
PB = arm.pose.bones; BN = ad.bones
def dreh(n, *schritte):
    if n not in PB: return
    R = BN[n].matrix_local.to_quaternion(); q = Quaternion()
    for achse, grad in schritte:
        if grad: q = Quaternion(achse, math.radians(grad)) @ q
    PB[n].rotation_mode = 'QUATERNION'; PB[n].rotation_quaternion = R.inverted() @ q @ R
def schieb(n, dx=0.0, dy=0.0, dz=0.0):
    R = BN[n].matrix_local.to_3x3(); PB[n].location = R.inverted() @ (Vector((dx, dy, dz)) * H)
def k1(pkt, u):
    for (a, va), (b, vb) in zip(pkt, pkt[1:]):
        if a <= u <= b: t = (u - a) / max(b - a, 1e-9); t = t * t * (3 - 2 * t); return va + (vb - va) * t
    return pkt[-1][1]
def ss(t): t = min(1.0, max(0.0, t)); return t * t * (3 - 2 * t)
def null():
    for p in PB: p.rotation_mode = 'QUATERNION'; p.rotation_quaternion = Quaternion(); p.location = Vector(); p.scale = Vector((1, 1, 1))
def bein(k, S, heb=0.0, schw=0.0, krumm=0.0):   # heb: Bein anheben (Grad), schw: nach vorn/hinten, krumm: einziehen
    sx = 1 if S == 'L' else -1
    dreh('bein%d_%s' % (k, S), (Y, -sx * heb), (Z, schw)); dreh('bein%d_%s_u' % (k, S), (Y, -sx * krumm))
def schere(S, hoch=0.0, auf=0.0, ein=0.0):
    sx = 1 if S == 'L' else -1
    dreh('schere_' + S, (X, -hoch), (Z, sx * ein)); dreh('zange_' + S, (X, -auf * 0.5), (Z, -sx * auf))
def ruhe(u):
    p = 2 * math.pi * u; a = math.sin(p)
    schieb('wurzel', dz=0.01 * a); dreh('augen', (Z, 12 * math.sin(2 * p)))
    for S, ph in (('L', 0), ('R', 1.3)): schere(S, hoch=4 * math.sin(p + ph), auf=k1([(0, 0), (0.3, 0), (0.38, 14), (0.46, 0), (0.7, 0), (0.78, 14), (0.86, 0), (1, 0)], (u + ph / 6) % 1))
    for k in range(4):
        for S in 'LR': bein(k, S, heb=2 * math.sin(p + k))
def gehen(u):    # seitwärts trippeln
    p = 2 * math.pi * u
    schieb('wurzel', dx=0.04 * math.sin(p), dz=0.012 * abs(math.sin(2 * p))); dreh('koerper', (Y, 3 * math.sin(p)))
    for k in range(4):
        for S, ph in (('L', 0), ('R', math.pi)):
            a = p * 2 + ph + k * math.pi / 2; bein(k, S, heb=14 * max(0, math.sin(a)), schw=10 * math.cos(a))
    for S in 'LR': schere(S, hoch=6, auf=6 * max(0, math.sin(p * 2)))
def angriff(u):  # beide Scheren hoch, zuschnappen bei 0.55
    hoch = k1([(0, 0), (0.35, 1), (0.55, 0.6), (0.75, 0.4), (1, 0)], u); auf = k1([(0, 0), (0.35, 1), (0.5, 1), (0.56, 0), (1, 0)], u)
    vor = k1([(0, 0), (0.35, 0.02), (0.55, -0.08), (0.75, -0.06), (1, 0)], u)
    schieb('wurzel', dy=vor, dz=0.03 * hoch); dreh('koerper', (X, 8 * hoch))
    for S in 'LR': schere(S, hoch=40 * hoch, auf=30 * auf, ein=-12 * hoch)
    for k in range(4):
        for S in 'LR': bein(k, S, heb=4 * hoch)
def treffer(u):
    w = k1([(0, 0), (0.3, 1), (1, 0)], u)
    schieb('wurzel', dy=0.05 * w, dz=0.03 * w); dreh('koerper', (X, -8 * w))
    for S in 'LR': schere(S, hoch=-10 * w, auf=10 * w, ein=12 * w)
    for k in range(4):
        for S in 'LR': bein(k, S, heb=8 * w)
def tod(u):      # Beine einziehen, absacken
    f = ss(u / 0.7)
    schieb('wurzel', dz=-0.06 * f); dreh('koerper', (Y, 12 * f), (X, -6 * f)); dreh('augen', (X, 40 * f))
    for S in 'LR': schere(S, hoch=-15 * f, ein=25 * f)
    for k in range(4):
        for S in 'LR': bein(k, S, heb=25 * f, krumm=40 * f)
BEW = {'ruhe': (ruhe, 48, True, None), 'gehen': (gehen, 24, True, None), 'angriff': (angriff, 24, False, {'treffer': 13}), 'treffer': (treffer, 12, False, None), 'tod': (tod, 36, False, {'halten': 36})}
bpy.context.scene.render.fps = 24; arm.animation_data_create()
for name, (fn, n, schl, mehr) in BEW.items():
    act = bpy.data.actions.new(name); arm.animation_data.action = act
    for f in range(n + 1):
        null(); fn(f / n)
        for p in PB:
            p.keyframe_insert('rotation_quaternion', frame=f); p.keyframe_insert('location', frame=f); p.keyframe_insert('scale', frame=f)
    act['bilder'] = n + 1; act['rate'] = 24; act['schleife'] = schl; act['mehr'] = json.dumps(mehr or {}); act.use_fake_user = True
null(); arm.animation_data.action = None; arm['hoehe'] = HOEHE
bpy.ops.wm.save_as_mainfile(filepath=ZIEL); print('gebaut', ART, len(me.polygons), 'Flaechen', len(KN), 'Knochen')
