"""Kröte (Meshy, ein Netz) als Schilfkröte oder Schlammkröte: skalieren, einfärben, eigenes Vierbeiner-Skelett, Gewichte, Bewegungen wie die alte Datei.
  <blender-python> kroete_bau.py -- <roh.glb> <ins.json> <schilf|schlamm> <ziel.blend>"""
import bpy, bmesh, sys, os, json, math, random
from mathutils import Vector, Quaternion, Matrix
A = sys.argv[sys.argv.index('--') + 1:]; ROH, KARTE, ART, ZIEL = A[0], A[1], A[2], os.path.abspath(A[3])
HOEHE = {'schilf': 0.70, 'schlamm': 1.00}[ART]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=ROH)
o = next(x for x in bpy.data.objects if x.type == 'MESH'); o.name = 'koerper'; o.parent = None
o.data.transform(o.matrix_world); o.matrix_world.identity(); me = o.data
# ---------- Inseln und Rollen (Rohkoordinaten, vor dem Skalieren) ----------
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
K = json.load(open(KARTE))
ROLLE = {0: 'koerper', 1: 'zunge', 6: 'auge', 9: 'auge', 10: 'bauchplatte'}
for k in (2, 3, 4, 5, 13, 14, 17, 20, 22, 27, 31): ROLLE[k] = 'schilf'
for k in (24, 26, 28, 30): ROLLE[k] = 'zahn'
VR = {}; INS = {}
for c in inselliste():
    m = sum((me.vertices[i].co for i in c), Vector()) / len(c)
    k = min(K, key=lambda r: (Vector(r[2:5]) - m).length + (0 if r[1] == len(c) else 1))
    assert (Vector(k[2:5]) - m).length < 0.01 and k[1] == len(c), ('Insel passt nicht', len(c), m)
    for i in c: VR[i] = ROLLE.get(k[0], 'warze'); INS[i] = k[0]
zmin = min(v.co.z for v in me.vertices); zmax = max(v.co.z for v in me.vertices); F = HOEHE / (zmax - zmin)
for v in me.vertices: v.co = (v.co - Vector((0, 0, zmin))) * F
def P(x, y, z): return Vector((x, y, z)) * F          # Rohmaß (Boden 0, Höhe 0.86) -> Meter
# ---------- Farben ----------
FARB = {'schilf': {'haut': ['#5f8a3a', '#527a30', '#6c9844'], 'bauch': ['#b4bc72', '#a4ac62', '#c4cc82'], 'warze': ['#40602a', '#365424', '#4a6c30'], 'auge': ['#e8b828', '#d8a420', '#f4c838'], 'pupille': ['#141010', '#100c0c', '#1c1616'],
                   'maul': ['#5a2224', '#4a1a1c', '#682a2c'], 'zunge': ['#d8607a', '#c8506a', '#e6708a'], 'zahn': ['#e8e0c8', '#d8d0b8', '#f4ecd8'], 'stiel': ['#6a8c3c', '#5c7c34', '#789a46'], 'kolben': ['#7a4e2a', '#6a4224', '#885a32'], 'platte': ['#3a3428', '#302a20', '#443e30']},
        'schlamm': {'haut': ['#6e5438', '#5e4830', '#7c6040'], 'bauch': ['#a08866', '#907858', '#b09874'], 'warze': ['#4e3a28', '#423020', '#5a4430'], 'auge': ['#e8b828', '#d8a420', '#f4c838'], 'pupille': ['#141010', '#100c0c', '#1c1616'],
                   'maul': ['#5a2224', '#4a1a1c', '#682a2c'], 'zunge': ['#d8607a', '#c8506a', '#e6708a'], 'zahn': ['#e8e0c8', '#d8d0b8', '#f4ecd8'], 'stiel': ['#5a4a36', '#4c3e2c', '#665440'], 'kolben': ['#4a3a2a', '#3e3022', '#564434'], 'platte': ['#3a3428', '#302a20', '#443e30']}}[ART]
KEY = list(FARB); SW = 128
def hexrgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
bild = bpy.data.images.new('pal_kroete_' + ART, SW, SW, alpha=False); PX = [0.0] * (SW * SW * 4)
for ki, k in enumerate(KEY):
    for si, c in enumerate(FARB[k]):
        r, g, b = hexrgb(c)
        for yy in range(8):
            for xx in range(8): X = ki * 8 + xx; Y = si * 8 + yy; PX[(Y * SW + X) * 4:(Y * SW + X) * 4 + 4] = (r, g, b, 1)
bild.pixels = PX; bild.pack(); bild.file_format = 'PNG'
mat = bpy.data.materials.new('farben'); mat.use_nodes = True; nt = mat.node_tree; bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
t = nt.nodes.new('ShaderNodeTexImage'); t.image = bild; t.interpolation = 'Closest'; nt.links.new(t.outputs[0], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = 1.0
me.materials.clear(); me.materials.append(mat); uv = me.uv_layers.new(name='UV'); rnd = random.Random(ART)
def farbe(pg):
    rl = VR[pg.vertices[0]]; c = pg.center / F; n = pg.normal
    if rl == 'schilf': return 'kolben' if INS[pg.vertices[0]] == 3 else 'stiel'
    if rl == 'bauchplatte': return 'platte'
    if rl == 'auge': return 'pupille' if (n.y < -0.55 and abs(n.z) < 0.6) else 'auge'      # dunkle Pupille vorn im goldenen Auge
    if rl in ('zunge', 'zahn', 'warze'): return rl
    if c.y < -0.2 and 0.23 < c.z < 0.37 and abs(n.z) > 0.45 and abs(c.x) < 0.3: return 'maul'      # Maulinneres (Gaumen, Unterkiefer innen)
    if n.z < -0.35 or (c.z < 0.2 and c.y < -0.15 and abs(c.x) < 0.2 and n.y < -0.4): return 'bauch'  # Kehle, Bauch
    return 'haut'
for pg in me.polygons:
    r = farbe(pg); ki = KEY.index(r); si = min(2, int(((pg.normal.z * 0.5 + 0.5) * 1.6 + rnd.random() * 0.5)) % 3)
    for li in pg.loop_indices: uv.data[li].uv = ((ki * 8 + 4) / SW, (si * 8 + 4) / SW)
    pg.use_smooth = False
# ---------- Skelett (Rohmaß) ----------
KN = [('wurzel', (0, 0, 0), (0, 0, 0.1), None), ('koerper', (0, 0.18, 0.33), (0, -0.08, 0.40), 'wurzel'),
      ('kopf', (0, -0.08, 0.40), (0, -0.40, 0.44), 'koerper'), ('kiefer', (0, -0.06, 0.26), (0, -0.44, 0.20), 'kopf'), ('zunge', (0, -0.14, 0.30), (0, -0.36, 0.31), 'kiefer'),
      ('schilf', (0, 0.30, 0.48), (0, 0.36, 0.84), 'koerper')]
for S, sx in (('L', 1), ('R', -1)):
    KN += [('bein_v.' + S, (0.22 * sx, -0.16, 0.26), (0.33 * sx, -0.26, 0.10), 'koerper'), ('fuss_v.' + S, (0.33 * sx, -0.26, 0.10), (0.39 * sx, -0.38, 0.02), 'bein_v.' + S),
           ('bein_h.' + S, (0.20 * sx, 0.22, 0.30), (0.36 * sx, 0.32, 0.12), 'koerper'), ('fuss_h.' + S, (0.36 * sx, 0.32, 0.12), (0.42 * sx, 0.10, 0.02), 'bein_h.' + S)]
ad = bpy.data.armatures.new('skelett'); arm = bpy.data.objects.new('skelett', ad); bpy.context.scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for n, h, tl, p in KN:
    e = ad.edit_bones.new(n); e.head = P(*h); e.tail = P(*tl); e.roll = 0
    if p: e.parent = ad.edit_bones[p]; e.use_connect = False
bpy.ops.object.mode_set(mode='OBJECT')
# ---------- Gewichte ----------
SEG = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in ad.bones}
def dist(p, a, b):
    d = b - a; t = max(0.0, min(1.0, (p - a).dot(d) / max(d.length_squared, 1e-9))); return (p - (a + d * t)).length
def kandidaten(c):     # c in Rohmaß
    k = ['koerper', 'kopf']
    if c.z < 0.27 and c.y < -0.12: k = ['kiefer', 'koerper']                 # unter der Maullinie: Unterkiefer
    elif c.y < -0.12 and c.z >= 0.27: k = ['kopf', 'koerper']
    if abs(c.x) > 0.17 and c.z < 0.3:
        S = 'L' if c.x > 0 else 'R'
        k = (['bein_v.' + S, 'fuss_v.' + S] if c.y < 0.02 else ['bein_h.' + S, 'fuss_h.' + S]) + ['koerper']
        if c.y < -0.12 and c.z < 0.27 and abs(c.x) < 0.24: k.append('kiefer')
    return k
def gewichte(p_m):
    c = p_m / F; ks = kandidaten(c); ds = sorted(((dist(p_m, *SEG[n]), n) for n in ks))[:2]
    ws = [(n, 1 / max(d, 0.01 * F) ** 4) for d, n in ds]; s = sum(w for _, w in ws); return [(n, w / s) for n, w in ws if w / s > 0.08]
for n, *_ in KN: o.vertex_groups.new(name=n)
mitte = {}
for i, k in INS.items(): mitte.setdefault(k, []).append(me.vertices[i].co)
for v in me.vertices:
    rl = VR[v.index]; k = INS[v.index]
    if rl == 'zunge': ws = [('zunge', 1.0)]
    elif rl == 'schilf': ws = [('schilf', 1.0)]
    elif rl == 'koerper': ws = gewichte(v.co)
    else:
        m = sum(mitte[k], Vector()) / len(mitte[k]); ws = gewichte(m)
        if rl == 'zahn': ws = [('kiefer' if m.z / F < 0.30 else 'kopf', 1.0)]
    for n, w in ws: o.vertex_groups[n].add([v.index], w, 'REPLACE')
o.parent = arm; md = o.modifiers.new('skelett', 'ARMATURE'); md.object = arm
# ---------- Bewegungen ----------
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
PB = arm.pose.bones; BN = ad.bones
def dreh(n, *schritte):
    R = BN[n].matrix_local.to_quaternion(); q = Quaternion()
    for achse, grad in schritte:
        if grad: q = Quaternion(achse, math.radians(grad)) @ q
    PB[n].rotation_mode = 'QUATERNION'; PB[n].rotation_quaternion = R.inverted() @ q @ R
def schieb(n, dx=0.0, dy=0.0, dz=0.0):
    R = BN[n].matrix_local.to_3x3(); PB[n].location = R.inverted() @ (P(dx, dy, dz))
def k1(pkt, u):
    for (a, va), (b, vb) in zip(pkt, pkt[1:]):
        if a <= u <= b: t = (u - a) / max(b - a, 1e-9); t = t * t * (3 - 2 * t); return va + (vb - va) * t
    return pkt[-1][1]
def null():
    for p in PB: p.rotation_mode = 'QUATERNION'; p.rotation_quaternion = Quaternion(); p.location = Vector()
def bein(S, v=0.0, h=0.0, hub_v=0.0, hub_h=0.0):     # v/h: Beinschwung vor(+)/zurück in Grad, hub: Fuß anheben
    sx = 1 if S == 'L' else -1
    dreh('bein_v.' + S, (X, -v), (Y, sx * hub_v)); dreh('fuss_v.' + S, (X, v * 0.6))
    dreh('bein_h.' + S, (X, -h), (Y, sx * hub_h)); dreh('fuss_h.' + S, (X, h * 0.5))
def ruhe(u):                         # atmen: Kehle/Körper heben, Kopf nickt leicht
    p = 2 * math.pi * u; a = math.sin(p)
    schieb('wurzel', dz=0.008 * a); dreh('koerper', (X, 1.5 * a)); dreh('kopf', (X, -2 * a)); dreh('kiefer', (X, -1.5 * max(0, a))); dreh('schilf', (X, 3 * math.sin(p + 1)), (Y, 2 * math.cos(p)))
def gehen(u):                        # Kriechgang: diagonale Beinpaare
    p = 2 * math.pi * u; s = math.sin(p); c = math.cos(p)
    schieb('wurzel', dz=0.015 * abs(c)); dreh('koerper', (Z, 5 * s), (Y, 3 * s)); dreh('kopf', (Z, -4 * s))
    bein('L', v=22 * s, h=-18 * s, hub_v=10 * max(0, c), hub_h=8 * max(0, -c)); bein('R', v=-22 * s, h=18 * s, hub_v=10 * max(0, -c), hub_h=8 * max(0, c)); dreh('schilf', (Y, 6 * s))
def kopfstoss(u):                    # Ausholen nach hinten, Kopf voran stoßen
    w = k1([(0, 0), (0.35, -1), (0.6, 1), (1, 0)], u)
    schieb('wurzel', dy=-0.20 * max(0, w) + 0.06 * max(0, -w), dz=0.04 * max(0, w)); dreh('koerper', (X, 10 * w)); dreh('kopf', (X, 22 * w)); dreh('schilf', (X, -14 * w))
    for S in 'LR': bein(S, v=-15 * w, h=20 * max(0, w))
def einrollen(u):                    # zusammenziehen: flach ducken, Beine einziehen, Kopf einziehen, verharrt
    f = k1([(0, 0), (0.6, 1), (1, 1)], u)
    schieb('wurzel', dz=-0.09 * f); dreh('kopf', (X, 22 * f)); dreh('koerper', (X, 4 * f)); dreh('schilf', (X, -8 * f))
    for S in 'LR': bein(S, v=-12 * f, h=10 * f, hub_v=8 * f, hub_h=6 * f)           # Beine leicht unter den Körper ziehen
def treffer(u):
    w = k1([(0, 0), (0.3, 1), (1, 0)], u); schieb('wurzel', dy=0.05 * w); dreh('koerper', (X, -10 * w)); dreh('kopf', (X, -12 * w)); dreh('schilf', (X, 12 * w))
def tod(u):                          # zur Seite kippen, Beine in die Luft
    f = k1([(0, 0), (0.7, 1), (1, 1)], u)
    schieb('wurzel', dz=0.08 * math.sin(math.pi * min(1, u / 0.7)) - 0.12 * f); dreh('koerper', (Y, -165 * f), (X, 5 * f)); dreh('kopf', (X, -10 * f)); dreh('kiefer', (X, -20 * f))
    for S in 'LR': bein(S, v=15 * f, h=-15 * f)
def springen(u):                     # Sprung auf der Stelle (Schleife): Ducken, Abstoßen, Flug, Landung
    z = math.sin(math.pi * k1([(0, 0), (0.15, 0), (0.75, 1), (1, 1)], u)); duck = k1([(0, 1), (0.15, 1), (0.3, 0), (0.75, 0), (0.88, 1), (1, 1)], u)
    schieb('wurzel', dz=0.22 * z - 0.05 * duck); dreh('koerper', (X, -12 * z + 4 * duck)); dreh('kopf', (X, -6 * z)); dreh('schilf', (X, 10 * z))
    for S in 'LR': bein(S, v=-20 * z, h=-50 * z, hub_v=0, hub_h=0)
def zunge(u):                        # Maul auf, Zunge schnellt vor und zurück
    m = k1([(0, 0), (0.25, 1), (0.75, 1), (1, 0)], u); z = k1([(0, 0), (0.2, 0), (0.45, 1), (0.6, 1), (0.85, 0), (1, 0)], u)
    dreh('kopf', (X, -12 * m)); dreh('kiefer', (X, 30 * m)); dreh('zunge', (X, -26 * m)); schieb('zunge', dy=-0.42 * z, dz=0.05 * z); dreh('koerper', (X, 4 * m))
    PB['zunge'].scale = Vector((1 - 0.45 * z, 1 + 1.8 * z, 1 - 0.3 * z))
BEW = {'schilf': {'einrollen': einrollen, 'gehen': gehen, 'kopfstoss': kopfstoss, 'ruhe': ruhe, 'tod': tod, 'treffer': treffer},
       'schlamm': {'gehen': gehen, 'ruhe': ruhe, 'springen': springen, 'tod': tod, 'zunge': zunge}}[ART]
ALT = json.load(open(os.path.join(os.path.dirname(os.path.abspath(KARTE)), 'alt_%skroete3d.json' % ART)))['aktionen']
bpy.context.scene.render.fps = 24; arm.animation_data_create()
for name, fn in BEW.items():
    n = ALT[name]['bilder']; schl = ALT[name]['schleife']; act = bpy.data.actions.new(name); arm.animation_data.action = act
    for f in range(n + 1):
        u = f / n; null(); fn(u if schl else min(1.0, f / max(1, n - 1)) if False else u)
        for p in PB:
            p.keyframe_insert('rotation_quaternion', frame=f); p.keyframe_insert('location', frame=f); p.keyframe_insert('scale', frame=f)
    act['bilder'] = n; act['rate'] = ALT[name]['rate']; act['schleife'] = schl; act.use_fake_user = True
null(); arm.animation_data.action = None
arm['hoehe'] = HOEHE
bpy.ops.wm.save_as_mainfile(filepath=ZIEL); print('gebaut', ART, len(me.polygons), 'Flaechen', 'Hoehe', HOEHE, list(BEW))
