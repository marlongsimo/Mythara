"""Gegner aus einem rohen Meshy-Netz (nur Form, keine Farben, Bewegungen fehlen): skalieren, einfärben (Palette je Fläche nach Lage und Neigung), Gelenke setzen, automatische Gewichte.
  <blender-python> lauf.py gegner_bau.py -- <roh.glb> <name> <hoehe_m> <ziel.blend>
name: grabwaechter_neu | moosgrabwaechter. Die Gelenke stehen als Anteile der Gesamthöhe in SPEC (z = 0 Füße, x = Seite, − y = vorn).
Braucht die NPC-Baukasten-Skripte _skelett.py und _koerper.py (Ordner NPCZ, nur in der ZIP des Nutzers) für Skelett und automatische Gewichte."""
import bpy, sys, os, json, math, random
from mathutils import Vector
import random
A = sys.argv[sys.argv.index('--') + 1:]; ROH, NAME, HOEHE, ZIEL = A[0], A[1], float(A[2]), os.path.abspath(A[3]); NPCZ = os.environ.get('NPCZ', '/tmp/claude-0/s/744156721948/scratchpad/npcz')
exec(open(os.path.join(NPCZ, '_skelett.py')).read()); exec(open(os.path.join(NPCZ, '_koerper.py')).read())
SPEC = {'novize': dict(h=1.0, huefte=(0.09, 0.03, 0.47), knie=(0.12, 0.02, 0.25), knoechel=(0.14, 0.04, 0.09), zehen=(0.15, -0.05, 0.03), zehenspitze=(0.15, -0.10, 0.01),
        schulter0=(0.05, 0.03, 0.69), schulter=(0.12, 0.03, 0.685), ellbogen=(0.16, 0.03, 0.61), handgelenk=(0.20, 0.0, 0.535), hand=(0.215, -0.03, 0.48), kopf=(0, 0.0, 0.88), hals_oben=(0, 0.02, 0.79)),
    'priester': dict(h=1.0, huefte=(0.08, 0.02, 0.46), knie=(0.11, 0.02, 0.27), knoechel=(0.12, 0.02, 0.08), zehen=(0.12, -0.06, 0.03), zehenspitze=(0.12, -0.11, 0.01),
        schulter0=(0.05, 0.02, 0.71), schulter=(0.13, 0.02, 0.70), ellbogen=(0.20, 0.02, 0.60), handgelenk=(0.25, 0.0, 0.53), hand=(0.27, -0.02, 0.48), kopf=(0, -0.02, 0.86), hals_oben=(0, 0.02, 0.79))}
ARM_R = {}
S = SPEC['priester']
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
ROLLEN = {'novize': {0: ('robe', None), 1: ('hose', None), 13: ('wams', None), 2: ('kapuze', 'kopf'), 8: ('maske', 'kopf'), 3: ('federn', 'brust'), 4: ('handschuh', None), 5: ('handschuh', None),
        10: ('leder', None), 11: ('leder', None), 6: ('stiefel', None), 7: ('stiefel', None), 9: ('kordel', 'becken'), 12: ('leder', 'becken')},
    'priester': {0: ('robe', None), 1: ('kapuze', None), 9: ('federn', 'brust'), 10: ('federn', 'brust'), 11: ('federn', 'brust'), 12: ('federn', 'brust'), 15: ('federn', 'brust'), 18: ('federn', 'brust'), 19: ('federn', 'brust'), 20: ('federn', 'brust'), 22: ('federn', 'brust'), 23: ('federn', 'brust'), 24: ('federn', 'brust'), 25: ('federn', 'brust'), 26: ('federn', 'brust'), 27: ('federn', 'brust'), 28: ('federn', 'brust'), 29: ('federn', 'brust'), 30: ('federn', 'brust'), 31: ('federn', 'brust'), 2: ('bein', None), 4: ('bein', None), 3: ('handschuh', None), 5: ('handschuh', None),
        6: ('wams', None), 7: ('robe2', None), 8: ('leder', 'becken'), 16: ('kristall', 'becken'), 13: ('leder', 'becken'), 14: ('kordel', 'becken'), 17: ('wams', None), 21: ('kristall', 'becken')}}
ROLLE = ROLLEN['priester']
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
KERKER = NAME == 'kerker'
FARBEN = {'robe': ['#2c2830', '#242028', '#36323a'], 'robe2': ['#3a2224', '#301a1c', '#46292c'] if KERKER else ['#3a3440', '#302a36', '#46404c'],
    'hose': ['#3c3842', '#322e38', '#48444e'], 'wams': ['#5e1a1e', '#4e1418', '#6e2226'] if KERKER else ['#5a2048', '#4c1a3e', '#682a54'],
    'kapuze': ['#2e1c1e', '#261618', '#382224'] if KERKER else ['#2a2630', '#221e28', '#34303a'], 'maske': ['#7c7a84', '#6a6872', '#8e8c96'] if KERKER else ['#d6ccb4', '#c2b8a0', '#e4dac4'],
    'federn': ['#1c1a22', '#14121a', '#26242e'], 'handschuh': ['#6a6872', '#5a5862', '#7a7882'] if KERKER else ['#3a2e28', '#30261f', '#463a32'],
    'leder': ['#5a3e2e', '#4a3226', '#684a38'], 'stiefel': ['#2a2420', '#221d1a', '#342d28'], 'kordel': ['#b08a48', '#9a783c', '#c49a56'],
    'kristall': ['#9a1e24', '#7e161c', '#b42a30'] if KERKER else ['#c04fe0', '#a83fc8', '#d46cf0'],
    'holz': ['#4a3424', '#3e2a1c', '#56402e'], 'eisen': ['#8a8892', '#78767f', '#9c9aa4'], 'auge': ['#ff5a4a', '#e8402e', '#ff8a7a'], 'schatten': ['#141218', '#100e14', '#1a181e'], 'sehne': ['#d8d0bc', '#c4bba4', '#e6dec8']}
KEY = list(FARBEN)
def hexrgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
N = 8; px = [0.0] * (N * N * 4)
for ki, k in enumerate(KEY):
    for si, c in enumerate(FARBEN[k]):
        pass
SW = 256  # Bild 128 × 128: Spalte = Farbe (8 px), Zeile = Schattierung (8 px); Blender-Bild beginnt unten links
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
    if rl == 'robe' and z > 0.78 and ax < 0.07 and y < 0.0: return 'maske'          # Schnabelmaske unter der Kapuze
    if rl == 'bein': return 'stiefel' if z < 0.075 else 'hose'
    return rl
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
SEITE = 'L' if NAME == 'akoluth' else 'R'
GRIFF_H = G[SEITE]['hand']; o['extrabones'] = json.dumps([['griff', list(GRIFF_H), list(GRIFF_H + Vector((0, 0, 0.08))), 'hand.' + SEITE]]); o.vertex_groups.new(name='griff')
def setze(v, grp):
    for g in list(v.groups): o.vertex_groups[g.group].remove([v.index])
    o.vertex_groups[grp].add([v.index], 1.0, 'REPLACE')
for v in me.vertices:
    rl, kn = VROLLE[v.index]
    if rl in ('robe', 'kapuze') and v.co.z / H > 0.79 and abs(v.co.x) / H < 0.12 and v.co.y / H < 0.08: kn = 'kopf'   # Kopf, Maske und Kapuze starr
    if kn: setze(v, kn)
# ---------------- Waffen: eigene Netze (Knoten waffe.<art>.einfach wie im alten Modell), werden im Rig starr an die Hand gehängt ----------------
import bmesh
def waffe(name, knochen, teile):
    wm = bpy.data.meshes.new(name); wo = bpy.data.objects.new(name, wm); bpy.context.collection.objects.link(wo); bw = bmesh.new(); farben = []
    for farbe, bau in teile:
        n0 = len(bw.faces); bau(bw); farben += [farbe] * (len(bw.faces) - n0)
    bmesh.ops.recalc_face_normals(bw, faces=bw.faces[:]); bw.to_mesh(wm); bw.free(); wm.materials.append(mat); uvw = wm.uv_layers.new(name='UV')
    for pg, fa in zip(wm.polygons, farben):
        u_, v_ = uvfeld(KEY.index(fa), min(2, int((pg.normal.z * 0.5 + 0.5) * 2.2)) % 3)
        for li in pg.loop_indices: uvw.data[li].uv = (u_, v_)
        pg.use_smooth = False
    sx_ = 1 if SEITE == 'L' else -1; los_ = float(os.environ.get('LOS', '-14')); piv = G['L' if sx_ == 1 else 'R']['hand']
    from mathutils import Matrix
    M_ = Matrix.Translation(piv) @ Matrix.Rotation(math.radians(17 if sx_ == 1 else 34), 4, 'X') @ Matrix.Rotation(math.radians(sx_ * los_), 4, 'Y') @ Matrix.Translation(-piv)
    wm.transform(M_)                                                     # vorgedreht: in der Ruhehaltung (Arme gesenkt, Unterarm vor) steht die Waffe senkrecht
    wo['knochen'] = knochen; return wo
def zylinder(p0, p1, r, k=6):
    def f(bw):
        d = (p1 - p0).normalized(); a_ = d.orthogonal().normalized(); b_ = d.cross(a_)
        R0 = [bw.verts.new(p0 + (a_ * math.cos(i / k * math.tau) + b_ * math.sin(i / k * math.tau)) * r) for i in range(k)]
        R1 = [bw.verts.new(p1 + (a_ * math.cos(i / k * math.tau) + b_ * math.sin(i / k * math.tau)) * r) for i in range(k)]
        for i in range(k): j = (i + 1) % k; bw.faces.new([R0[i], R0[j], R1[j], R1[i]])
        bw.faces.new(R0[::-1]); bw.faces.new(R1)
    return f
def spitze(p0, p1, r, k=4):
    def f(bw):
        d = (p1 - p0).normalized(); a_ = d.orthogonal().normalized(); b_ = d.cross(a_)
        R0 = [bw.verts.new(p0 + (a_ * math.cos(i / k * math.tau) + b_ * math.sin(i / k * math.tau)) * r) for i in range(k)]; t_ = bw.verts.new(p1)
        for i in range(k): bw.faces.new([R0[i], R0[(i + 1) % k], t_])
        bw.faces.new(R0[::-1])
    return f
def oktaeder(m, rx, rz):
    def f(bw):
        P = [bw.verts.new(m + Vector(v)) for v in ((rx, 0, 0), (0, rx, 0), (-rx, 0, 0), (0, -rx, 0))]; o_ = bw.verts.new(m + Vector((0, 0, rz))); u_ = bw.verts.new(m - Vector((0, 0, rz)))
        for i in range(4): j = (i + 1) % 4; bw.faces.new([P[i], P[j], o_]); bw.faces.new([P[j], P[i], u_])
    return f
HR = G['R']['hand']; HL = G['L']['hand']; Z = Vector((0, 0, 1))
if NAME == 'akoluth':
    pts = [HL + Vector((0, -0.10 * (1 - (t / 0.55) ** 2), t)) for t in [-0.55 + 1.1 * i / 6 for i in range(7)]]
    waffe('waffe.bogen.einfach', 'griff', [('holz', zylinder(pts[i], pts[i + 1], 0.014 if i in (2, 3) else 0.011, 5)) for i in range(6)] + [('sehne', zylinder(pts[0], pts[-1], 0.003, 3)), ('leder', zylinder(HL - Z * 0.06, HL + Z * 0.06, 0.02))])
elif NAME == 'speer':
    sp0 = HR - Z * 0.70; sp1 = HR + Z * 1.05
    waffe('waffe.speer.einfach', 'griff', [('holz', zylinder(sp0, sp1, 0.015)), ('eisen', zylinder(sp1, sp1 + Z * 0.03, 0.022)), ('eisen', spitze(sp1 + Z * 0.03, sp1 + Z * 0.26, 0.035))])
else:
    # Kerkermeister: schwere Hellebarde (Beilblatt nach vorn, Haken hinten, Stoßspitze oben, Eisenschuh unten) und Schlüsselbund am Gürtel
    h0 = HR - Z * 0.75; h1 = HR + Z * 1.10; yb = Vector((0, -1, 0))
    def blatt(bw):
        c = h1 - Z * 0.10; P = [c + Vector(v) for v in ((0, -0.02, 0.10), (0, -0.20, 0.16), (0, -0.24, 0.0), (0, -0.20, -0.16), (0, -0.02, -0.12))]
        for dx in (0.008, -0.008):
            pass
        V0 = [bw.verts.new(p + Vector((0.008, 0, 0))) for p in P]; V1 = [bw.verts.new(p + Vector((-0.008, 0, 0))) for p in P]
        bw.faces.new(V0); bw.faces.new(V1[::-1])
        for i in range(len(P)): j = (i + 1) % len(P); bw.faces.new([V0[i], V0[j], V1[j], V1[i]])
    waffe('waffe.hellebarde.einfach', 'griff', [('holz', zylinder(h0, h1, 0.018)), ('eisen', zylinder(h1 - Z * 0.24, h1 + Z * 0.02, 0.024)), ('eisen', blatt),
        ('eisen', spitze(h1 + Z * 0.02, h1 + Z * 0.30, 0.03)), ('eisen', spitze(h1 - Z * 0.10, h1 - Z * 0.10 + Vector((0, 0.16, 0.04)), 0.022, 3)), ('eisen', spitze(h0 + Z * 0.06, h0 - Z * 0.06, 0.022))])
    # Schlüsselbund (starr am Becken): Ring und drei Schlüssel an der rechten Hüfte
    import bmesh as _bm
    kb = _bm.new(); kb.from_mesh(me); n0 = len(kb.faces); KP = Vector((-0.10 * H, -0.09 * H, 0.50 * H))
    def ring(c, r, k=6):
        for i in range(k):
            a0 = i / k * math.tau; a1 = (i + 1) / k * math.tau; p0 = c + Vector((math.cos(a0) * r, 0, math.sin(a0) * r)); p1 = c + Vector((math.cos(a1) * r, 0, math.sin(a1) * r))
            V = [kb.verts.new(p0 + Vector((0, -0.004, 0))), kb.verts.new(p1 + Vector((0, -0.004, 0))), kb.verts.new(p1 + Vector((0, 0.004, 0))), kb.verts.new(p0 + Vector((0, 0.004, 0)))]
            kb.faces.new(V)
    def schluessel(c, l):
        V = [kb.verts.new(c + Vector(v)) for v in ((-0.006, -0.004, 0), (0.006, -0.004, 0), (0.006, -0.004, -l), (-0.006, -0.004, -l))]; kb.faces.new(V)
        V2 = [kb.verts.new(c + Vector(v)) for v in ((0.006, -0.004, -l + 0.02), (0.022, -0.004, -l + 0.02), (0.022, -0.004, -l + 0.004), (0.006, -0.004, -l + 0.004))]; kb.faces.new(V2)
    ring(KP, 0.03)
    for i, dx in enumerate((-0.02, 0.0, 0.02)): schluessel(KP + Vector((dx, 0, -0.03)), 0.07 + 0.015 * (i % 2))
    kb.to_mesh(me); kb.free(); me.update()
    for pg in me.polygons[n0:]:
        for li in pg.loop_indices: uv.data[li].uv = uvfeld(KEY.index('eisen'), 2)
        pg.use_smooth = False
    neu_v = set(v for pg in me.polygons[n0:] for v in pg.vertices)
    for vi in neu_v: o.vertex_groups['becken'].add([vi], 1.0, 'REPLACE')
bpy.ops.wm.save_as_mainfile(filepath=ZIEL); print('gebaut', NAME, len(me.polygons), 'Flaechen')
