"""Gegner aus einem rohen Meshy-Netz (nur Form, keine Farben, Bewegungen fehlen): skalieren, einfärben (Palette je Fläche nach Lage und Neigung), Gelenke setzen, automatische Gewichte.
  <blender-python> lauf.py gegner_bau.py -- <roh.glb> <name> <hoehe_m> <ziel.blend>
name: grabwaechter_neu | moosgrabwaechter. Die Gelenke stehen als Anteile der Gesamthöhe in SPEC (z = 0 Füße, x = Seite, − y = vorn).
Braucht die NPC-Baukasten-Skripte _skelett.py und _koerper.py (Ordner NPCZ, nur in der ZIP des Nutzers) für Skelett und automatische Gewichte."""
import bpy, sys, os, json, math, random
from mathutils import Vector
import random
A = sys.argv[sys.argv.index('--') + 1:]; ROH, NAME, HOEHE, ZIEL = A[0], A[1], float(A[2]), os.path.abspath(A[3]); NPCZ = os.environ.get('NPCZ', '/tmp/claude-0/s/744156721948/scratchpad/npcz')
exec(open(os.path.join(NPCZ, '_skelett.py')).read()); exec(open(os.path.join(NPCZ, '_koerper.py')).read())
SPEC = {'strandraeuber': dict(h=1.0, huefte=(0.09, 0.0, 0.47), knie=(0.12, -0.01, 0.27), knoechel=(0.15, 0.02, 0.07), zehen=(0.16, -0.06, 0.025), zehenspitze=(0.16, -0.11, 0.01),
    schulter0=(0.05, 0.0, 0.79), schulter=(0.18, 0.0, 0.79), ellbogen=(0.31, 0.02, 0.60), handgelenk=(0.345, 0.0, 0.525), hand=(0.355, -0.01, 0.47), kopf=(0, -0.01, 0.90), hals_oben=(0, 0.0, 0.835))}
ARM_R = {}
WAFFE = os.environ.get('WAFFE', 'saebel')
S = SPEC[NAME]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=ROH)
o = [x for x in bpy.data.objects if x.type == 'MESH'][0]; o.name = 'koerper'; o.parent = None
mw = o.matrix_world.copy(); o.data.transform(mw); o.matrix_world.identity()
zs = [v.co.z for v in o.data.vertices]; zmin, zmax = min(zs), max(zs); f = HOEHE / (zmax - zmin)
# Inseln (Einzelteile) vor dem Spiegeln bestimmen und den Rollen aus der Inselkarte zuordnen
import bmesh
def inselliste(me_):
    bm_ = bmesh.new(); bm_.from_mesh(me_); bm_.verts.ensure_lookup_table(); seen = set(); out = []
    for v in bm_.verts:
        if v.index in seen: continue
        st = [v]; c = []; seen.add(v.index)
        while st:
            a = st.pop(); c.append(a.index)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b.index not in seen: seen.add(b.index); st.append(b)
        out.append(c)
    bm_.free(); return out
KARTE = json.load(open(os.path.join(os.path.dirname(os.path.abspath(ROH)), 'ins.json')))
ROLLE = {0: ('oben', None), 1: ('hose', None), 2: ('guertel', 'becken'), 3: ('haut', 'hand.R'), 4: ('haut', 'hand.L'), 5: ('stiefel', 'fuss.R'), 6: ('stiefel', 'fuss.L'),
    7: ('tuch', 'kopf'), 11: ('tuch', 'kopf'), 8: ('hose2', None), 9: ('hose2', None), 10: ('leder', 'unterschenkel.R'), 12: ('leder', 'unterschenkel.L'), 13: ('tuch', None), 14: ('tuch', None)}
VROLLE = {}
for c in inselliste(o.data):
    m = sum((o.data.vertices[i].co for i in c), Vector()) / len(c)
    k = min(KARTE, key=lambda r: (Vector(r[2:5]) - m).length + (0 if r[1] == len(c) else 1))
    assert (Vector(k[2:5]) - m).length < 0.01 and k[1] == len(c), ('Insel passt nicht', len(c), m)
    for i in c: VROLLE[i] = ROLLE[k[0]]
for v in o.data.vertices: v.co = (v.co - Vector((0, 0, zmin))) * f
bm = bpy.data.meshes[o.data.name]; 
# Gelenke in Metern
def J(p): return Vector((p[0] * HOEHE, p[1] * HOEHE, p[2] * HOEHE))
G = {'L': {}, 'R': {}, 'X': {}}
for k in ('huefte', 'knie', 'knoechel', 'zehen', 'zehenspitze', 'schulter0', 'schulter', 'ellbogen', 'handgelenk', 'hand'):
    p = J(S[k]); G['L'][k] = Vector(p); G['R'][k] = Vector((-p.x, p.y, p.z))
for k_, p_ in ARM_R.items(): G['R'][k_] = J(p_)
G['X'] = dict(kopf=J(S['kopf']), hals_oben=J(S['hals_oben']), hoehe=Vector((0, 0, HOEHE)), auge=J((0, -0.07, S['kopf'][2] + 0.01)), mund=J((0, -0.07, S['kopf'][2] - 0.04)), kinn=J((0, -0.06, S['kopf'][2] - 0.05)))


me = o.data
FARBEN = {'haut': ['#c98a63', '#b87a56', '#d9996f'], 'bart': ['#4a3020', '#3e281a', '#58392a'], 'tuch': ['#9a2a2a', '#862222', '#ac3632'], 'hemd': ['#cfc3a6', '#bdb194', '#ddd2b8'],
    'weste': ['#5a3b2e', '#4c3126', '#684538'], 'fell': ['#7a6a5a', '#6a5a4c', '#8a7a68'], 'hose': ['#3e4a5e', '#343f50', '#4a576c'], 'hose2': ['#55627a', '#4a566c', '#626f88'],
    'leder': ['#4e3428', '#402a20', '#5c4030'], 'stiefel': ['#3a2820', '#30201a', '#463026'], 'messing': ['#b8863a', '#a07430', '#c89848'], 'stahl': ['#c8ccd4', '#b0b4bc', '#dde0e6'],
    'holz': ['#7a5434', '#6a482c', '#8a6040'], 'schnur': ['#d8d0b8', '#c8c0a8', '#e6dec8'], 'auge': ['#1e1814', '#18120e', '#261e18']}
KEY = list(FARBEN)
def hexrgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
N = 8; px = [0.0] * (N * N * 4)
for ki, k in enumerate(KEY):
    for si, c in enumerate(FARBEN[k]):
        pass
SW = 128  # Bild 128 × 128: Spalte = Farbe (8 px), Zeile = Schattierung (8 px); Blender-Bild beginnt unten links
bild = bpy.data.images.new('pal_' + NAME, SW, SW, alpha=False); P = [0.0] * (SW * SW * 4)
for ki, k in enumerate(KEY):
    for si, c in enumerate(FARBEN[k]):
        r, g, b = hexrgb(c)
        for yy in range(8):
            for xx in range(8):
                X = ki * 8 + xx; Y = si * 8 + yy; P[(Y * SW + X) * 4:(Y * SW + X) * 4 + 4] = (r, g, b, 1)
bild.pixels = P; bild.pack(); bild.file_format = 'PNG'
def uvfeld(ki, si): return ((ki * 8 + 4) / SW, (si * 8 + 4) / SW)
mat = bpy.data.materials.new('farben'); mat.use_nodes = True; nt = mat.node_tree; bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
t = nt.nodes.new('ShaderNodeTexImage'); t.image = bild; t.interpolation = 'Closest'; nt.links.new(t.outputs[0], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = 1.0; bs.inputs['Metallic'].default_value = 0.0
o.data.materials.clear(); o.data.materials.append(mat)
me = o.data; me.calc_loop_triangles(); uv = me.uv_layers.new(name='UV') if not me.uv_layers else me.uv_layers[0]
rnd = random.Random(NAME); H = HOEHE
ISL = {}
def inseln():
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); seen = set(); res = {}
    for v in bm.verts:
        if v.index in seen: continue
        st = [v]; comp = []; seen.add(v.index)
        while st:
            a = st.pop(); comp.append(a.index)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b.index not in seen: seen.add(b.index); st.append(b)
        for i in comp: res[i] = (len(comp), comp)
    bm.free(); return res
VI = inseln()
def region(c, n, pg):
    z = c.z / H; ax = abs(c.x) / H; y = c.y / H; rl = VROLLE[pg.vertices[0]][0]
    if rl == 'guertel': return 'messing' if (ax < 0.035 and y < -0.05) else 'leder'
    if rl != 'oben': return rl
    if z > 0.80 and ax < 0.075:                                                   # Kopf
        if y < -0.03 and z < 0.872 and n.y < -0.15: return 'bart'                 # Vollbart und Schnurrbart
        return 'haut'
    if ax > 0.27: return 'haut'                                                   # Unterarme
    if 0.755 < z < 0.81 and ax > 0.06: return 'fell'                              # Fellkragen auf den Schultern
    if ax > 0.2: return 'hemd'                                                    # Ärmel
    if ax < 0.06 and y < -0.04 and z < 0.79: return 'hemd'                        # Hemd unter der offenen Weste
    return 'weste'
for pg in me.polygons:
    r = region(pg.center, pg.normal, pg); ki = KEY.index(r); si = min(2, int(((pg.normal.z * 0.5 + 0.5) * 1.6 + rnd.random() * 0.5)) % 3)
    u, v = uvfeld(ki, si)
    for li in pg.loop_indices: uv.data[li].uv = (u, v)
    pg.use_smooth = False
bpy.context.view_layer.objects.active = o
o['gelenke'] = json.dumps({k: {n: list(p) for n, p in d.items()} for k, d in G.items()})
auto_gewichte(o, G)
# Teile ohne Gewicht (lose Stücke, Bone-Heat scheitert): zum nächsten Knochen
T = baue_skelett(gj(G), '_t2', rock_verformt=False); seg = [(b.name, b.head_local.copy(), b.tail_local.copy()) for b in T.data.bones if b.name in DEFORM]; bpy.data.objects.remove(T)
def dist(p, a, b):
    d = b - a; t = max(0.0, min(1.0, (p - a).dot(d) / max(d.length_squared, 1e-9))); return (p - (a + d * t)).length
n_ohne = 0
for v in me.vertices:
    if not any(o.vertex_groups[g.group].name in DEFORM and g.weight > 0 for g in v.groups):
        ds = sorted(((dist(v.co, a_, b_), nm_) for nm_, a_, b_ in seg), key=lambda t: t[0])[:2]           # weiche Abstandsgewichte (Knochenwärme scheitert an den Einzelteilen)
        ws = [(nm_, 1.0 / max(d_, 0.004) ** 4) for d_, nm_ in ds]; sw = sum(w_ for _, w_ in ws)
        for nm_, w_ in ws:
            if w_ / sw > 0.08: o.vertex_groups[nm_].add([v.index], w_ / sw, 'REPLACE')
        n_ohne += 1
print('nachgewichtet', n_ohne)
EX = [('waffe', tuple(G['R']['hand']), tuple(G['R']['hand'] + Vector((0, -0.12 * H, 0))), 'hand.R')]
o['extrabones'] = json.dumps([[n, list(h), list(t), p] for n, h, t, p in EX])
for n_, h_, t_, p_ in EX: o.vertex_groups.new(name=n_)
def setze(v, grp):
    for g in list(v.groups): o.vertex_groups[g.group].remove([v.index])
    o.vertex_groups[grp].add([v.index], 1.0, 'REPLACE')
for v in me.vertices:
    rl, kn = VROLLE[v.index]
    if kn: setze(v, kn)

# ---------------- Waffe: eigenes Netz, Name wie im alten Spielmodell, starr an hand.R ----------------
import bmesh
HD = G['R']['hand']
def waffe_bauen(name, teile):
    wm = bpy.data.meshes.new(name); wo = bpy.data.objects.new(name, wm); bpy.context.collection.objects.link(wo)
    bw = bmesh.new(); farben = []
    for farbe, bau in teile:
        n0 = len(bw.faces); bau(bw); farben += [farbe] * (len(bw.faces) - n0)
    bmesh.ops.recalc_face_normals(bw, faces=list(bw.faces)); bw.to_mesh(wm); bw.free()
    wm.materials.append(mat); uvw = wm.uv_layers.new(name='UV')
    for pg in wm.polygons:
        ki = KEY.index(farben[pg.index]); si = min(2, int(((pg.normal.z * 0.5 + 0.5) * 1.6)) % 3); u, v = uvfeld(ki, si)
        for li in pg.loop_indices: uvw.data[li].uv = (u, v)
    wo['knochen'] = 'waffe'; return wo
def quader(bw, c, sx, sy, sz):
    p = [bw.verts.new((c[0] + a * sx, c[1] + b * sy, c[2] + d * sz)) for d in (-1, 1) for b in (-1, 1) for a in (-1, 1)]
    for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)): bw.faces.new([p[i] for i in f])
def zylinder(bw, a, b, r, k=6):
    a = Vector(a); b = Vector(b); d = (b - a).normalized(); q = d.orthogonal().normalized(); w_ = d.cross(q)
    ra = [bw.verts.new(a + (q * math.cos(i / k * math.tau) + w_ * math.sin(i / k * math.tau)) * r) for i in range(k)]
    rb = [bw.verts.new(b + (q * math.cos(i / k * math.tau) + w_ * math.sin(i / k * math.tau)) * r) for i in range(k)]
    for i in range(k): j = (i + 1) % k; bw.faces.new([ra[i], ra[j], rb[j], rb[i]])
    bw.faces.new(ra[::-1]); bw.faces.new(rb)
hx, hy, hz = HD.x, HD.y, HD.z - 0.03 * H
if WAFFE == 'saebel':
    def klinge(bw):                                       # Krummsäbel: nach vorn, leicht gebogen nach oben
        L = 0.62; n = 6; ring = []
        for i in range(n + 1):
            t = i / n; y = hy - 0.07 - t * L; z = hz + 0.02 + 0.12 * t * t; br = 0.028 * (1 - 0.6 * t) + 0.012
            ring.append([bw.verts.new((hx, y, z + br)), bw.verts.new((hx + 0.006, y, z)), bw.verts.new((hx, y, z - br * 0.8)), bw.verts.new((hx - 0.006, y, z))])
        sp = bw.verts.new((hx, hy - 0.07 - L - 0.06, hz + 0.02 + 0.16))
        for i in range(n):
            for k in range(4): bw.faces.new([ring[i][k], ring[i][(k + 1) % 4], ring[i + 1][(k + 1) % 4], ring[i + 1][k]])
        for k in range(4): bw.faces.new([ring[n][k], ring[n][(k + 1) % 4], sp])
        bw.faces.new(ring[0][::-1])
    wo = waffe_bauen('waffe.krummsaebel', [('stahl', klinge), ('messing', lambda bw: quader(bw, (hx, hy - 0.06, hz + 0.02), 0.012, 0.012, 0.055)),
        ('leder', lambda bw: zylinder(bw, (hx, hy + 0.06, hz + 0.02), (hx, hy - 0.055, hz + 0.02), 0.018)), ('messing', lambda bw: quader(bw, (hx, hy + 0.07, hz + 0.02), 0.016, 0.014, 0.016))])
else:
    def armbrust(bw):                                     # Schaft nach vorn, Bogen quer vorn, Sehne
        zylinder(bw, (hx, hy + 0.12, hz + 0.03), (hx, hy - 0.40, hz + 0.05), 0.024, 4)
        quader(bw, (hx, hy + 0.17, hz + 0.0), 0.022, 0.06, 0.045)
    def bogen(bw):
        yb = hy - 0.36; zb = hz + 0.05; pts = [(-0.30, yb + 0.07), (-0.15, yb + 0.01), (0, yb - 0.01), (0.15, yb + 0.01), (0.30, yb + 0.07)]
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]): zylinder(bw, (hx + x0, y0, zb), (hx + x1, y1, zb), 0.013, 4)
    def sehne(bw): zylinder(bw, (hx - 0.30, hy - 0.29, hz + 0.05), (hx + 0.30, hy - 0.29, hz + 0.05), 0.004, 3)
    def bolzen(bw): zylinder(bw, (hx, hy - 0.12, hz + 0.075), (hx, hy - 0.44, hz + 0.075), 0.007, 3)
    wo = waffe_bauen('waffe.armbrust', [('holz', armbrust), ('stahl', bogen), ('schnur', sehne), ('leder', bolzen)])
print('Waffe', wo.name, len(wo.data.polygons), 'Flaechen')
bpy.ops.wm.save_as_mainfile(filepath=ZIEL); print('gebaut', NAME, len(me.polygons), 'Flaechen')
