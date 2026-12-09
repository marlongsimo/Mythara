"""Wiedergänger und Grabwächter (Ersatz der Spielmodelle, Meshy-Einzelteile). Gegner aus einem rohen Meshy-Netz (nur Form, keine Farben, Bewegungen fehlen): skalieren, einfärben (Palette je Fläche nach Lage und Neigung), Gelenke setzen, automatische Gewichte.
  <blender-python> lauf.py gegner_bau.py -- <roh.glb> <name> <hoehe_m> <ziel.blend>
name: grabwaechter_neu | moosgrabwaechter. Die Gelenke stehen als Anteile der Gesamthöhe in SPEC (z = 0 Füße, x = Seite, − y = vorn).
Braucht die NPC-Baukasten-Skripte _skelett.py und _koerper.py (Ordner NPCZ, nur in der ZIP des Nutzers) für Skelett und automatische Gewichte."""
import bpy, sys, os, json, math, random
from mathutils import Vector
import random
A = sys.argv[sys.argv.index('--') + 1:]; ROH, NAME, HOEHE, ZIEL = A[0], A[1], float(A[2]), os.path.abspath(A[3]); NPCZ = os.environ.get('NPCZ', '/tmp/claude-0/s/744156721948/scratchpad/npcz')
exec(open(os.path.join(NPCZ, '_skelett.py')).read()); exec(open(os.path.join(NPCZ, '_koerper.py')).read())
SPEC = {
 'wiedergaenger': dict(h=1.0, huefte=(0.08, 0.0, 0.50), knie=(0.10, -0.01, 0.30), knoechel=(0.105, 0.03, 0.07), zehen=(0.105, -0.05, 0.03), zehenspitze=(0.105, -0.10, 0.01),
    schulter0=(0.05, 0.0, 0.74), schulter=(0.14, 0.0, 0.73), ellbogen=(0.19, 0.0, 0.66), handgelenk=(0.25, 0.0, 0.56), hand=(0.29, 0.0, 0.48), kopf=(0, -0.04, 0.90), hals_oben=(0, 0.0, 0.80)),
 'grabwaechter': dict(h=1.0, huefte=(0.10, 0.0, 0.40), knie=(0.14, -0.06, 0.22), knoechel=(0.17, 0.0, 0.07), zehen=(0.18, -0.08, 0.03), zehenspitze=(0.18, -0.14, 0.01),
    schulter0=(0.06, 0.0, 0.64), schulter=(0.19, 0.0, 0.65), ellbogen=(0.23, 0.02, 0.52), handgelenk=(0.20, -0.08, 0.45), hand=(0.15, -0.15, 0.42), kopf=(0, -0.03, 0.72), hals_oben=(0, 0.0, 0.63))}
R_OVR = {'wiedergaenger': {},
 'grabwaechter': dict(schulter=(-0.19, 0.02, 0.65), ellbogen=(-0.31, 0.05, 0.53), handgelenk=(-0.29, 0.03, 0.37), hand=(-0.27, 0.0, 0.31),
    huefte=(-0.10, 0.03, 0.40), knie=(-0.14, 0.17, 0.23), knoechel=(-0.17, 0.27, 0.09), zehen=(-0.18, 0.19, 0.03), zehenspitze=(-0.18, 0.12, 0.01))}[NAME]
ARM_R = R_OVR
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
ROLLEN = {
 'wiedergaenger': {0: ('kapuze', None), 1: ('haut', None), 2: ('haut', None), 3: ('haut', None), 4: ('schaedel', 'kopf'), 5: ('lumpen', None), 6: ('knochen', None), 7: ('knochen', 'brust'), 8: ('knochen', 'brust'),
    9: ('eisen', 'becken'), 10: ('leder', 'unterarm.L'), 13: ('leder', 'unterarm.L'), 22: ('leder', 'unterarm.L'), 12: ('leder', 'unterarm.R'), 18: ('leder', 'unterarm.R'), 21: ('leder', 'unterarm.R'),
    11: ('binde', 'unterschenkel.L'), 20: ('binde', 'unterschenkel.L'), 16: ('binde', 'unterschenkel.R'), 19: ('binde', 'unterschenkel.R'), 14: ('lumpen', 'oberschenkel.L'), 15: ('eisen', 'schulter.R'), 17: ('rost', 'schulter.R')},
 'grabwaechter': {0: ('koerper', None), 1: ('helm', 'kopf'), 6: ('wappen', 'kopf'), 2: ('platte', 'schulter.L'), 4: ('platte', 'schulter.R'), 24: ('platte2', 'schulter.L'), 10: ('brustplatte', 'brust'), 21: ('gold', 'becken'),
    3: ('stahl', 'waffe'), 23: ('stahl', 'waffe'), 19: ('holz', 'waffe'), 17: ('eisen', 'waffe'), 5: ('platte2', None), 9: ('platte', 'unterarm.R'), 11: ('leder', 'hand.R'), 12: ('platte2', 'unterarm.L'),
    13: ('platte', 'waffe'), 22: ('leder', 'waffe'), 7: ('platte2', None), 8: ('platte2', None), 14: ('platte', None), 15: ('wappen', None), 16: ('wappen', None), 20: ('wappen', None), 25: ('wappen', None), 18: ('wappen', None), 26: ('platte2', None)}}
ROLLE = ROLLEN[NAME]
VROLLE = {}
for c in inselliste(o.data):
    m = sum((o.data.vertices[i].co for i in c), Vector()) / len(c)
    k = min(KARTE, key=lambda r: (Vector(r[2:5]) - m).length + (0 if r[1] == len(c) else 1))
    assert (Vector(k[2:5]) - m).length < 0.01 and k[1] == len(c), ('Insel passt nicht', len(c), m)
    for i in c: VROLLE[i] = ROLLE[k[0]]
for v in o.data.vertices: v.co = (v.co - Vector((0, 0, zmin))) * f      # Schwert liegt schon rechts: nicht spiegeln
ZUSATZ = []
def zweihaender():
    import bmesh as bmx_
    P = Vector(J(R_OVR.get('hand', (-S['hand'][0], S['hand'][1], S['hand'][2])))) if False else Vector(((-S['hand'][0]) * HOEHE, S['hand'][1] * HOEHE, S['hand'][2] * HOEHE))
    d = Vector((0, -0.55, -0.83)).normalized(); wx = Vector((1, 0, 0)); wt = d.cross(wx).normalized()
    bm_ = bmx_.new(); bm_.from_mesh(o.data); n0 = len(bm_.verts)
    def prisma(a, b, ba, bb, ta, tb, rolle, spitze=False):
        A_ = [a + wx * ba * sx + wt * ta * sy for sx, sy in ((-1, 0), (0, 1), (1, 0), (0, -1))]
        if spitze: vb = [bm_.verts.new(b)]
        else: vb = [bm_.verts.new(b + wx * bb * sx + wt * tb * sy) for sx, sy in ((-1, 0), (0, 1), (1, 0), (0, -1))]
        va = [bm_.verts.new(p) for p in A_]
        for i in range(4):
            j = (i + 1) % 4
            if spitze: bm_.faces.new([va[i], va[j], vb[0]])
            else: bm_.faces.new([va[i], va[j], vb[j], vb[i]])
        bm_.faces.new(va[::-1])
        if not spitze: bm_.faces.new(vb)
        for v in va + vb: ZUSATZ.append((v, rolle))
    def kiste(m, hx, hy, hz, rolle):
        prisma(m - d * hz, m + d * hz, hx, hx, hy, hy, rolle)
    prisma(P - d * 0.26, P + d * 0.08, 0.022, 0.022, 0.022, 0.022, 'leder')                     # langer Griff fuer zwei Haende
    kiste(P - d * 0.28, 0.035, 0.035, 0.03, 'eisen')                                               # Knauf
    kiste(P + d * 0.10, 0.17, 0.03, 0.025, 'eisen')                                                # Parierstange
    prisma(P + d * 0.12, P + d * 0.88, 0.04, 0.032, 0.014, 0.012, 'stahl')                      # Klinge
    prisma(P + d * 0.88, P + d * 1.0, 0.032, 0, 0.012, 0, 'stahl', spitze=True)                  # Spitze
    bmx_.ops.recalc_face_normals(bm_, faces=bm_.faces[:] if False else [f for f in bm_.faces if any(v in [z[0] for z in ZUSATZ] for v in f.verts)])
    bm_.verts.ensure_lookup_table(); idx = [(v.index, r) for v, r in ZUSATZ]
    bm_.to_mesh(o.data); bm_.free(); o.data.update()
    for i, r in idx: VROLLE[i] = (r, 'waffe')
if NAME == 'wiedergaenger': zweihaender()
bm = bpy.data.meshes[o.data.name]; 
# Gelenke in Metern
def J(p): return Vector((p[0] * HOEHE, p[1] * HOEHE, p[2] * HOEHE))
G = {'L': {}, 'R': {}, 'X': {}}
for k in ('huefte', 'knie', 'knoechel', 'zehen', 'zehenspitze', 'schulter0', 'schulter', 'ellbogen', 'handgelenk', 'hand'):
    p = J(S[k]); G['L'][k] = Vector(p); G['R'][k] = Vector((-p.x, p.y, p.z))
for k_, p_ in ARM_R.items(): G['R'][k_] = J(p_)
G['X'] = dict(kopf=J(S['kopf']), hals_oben=J(S['hals_oben']), hoehe=Vector((0, 0, HOEHE)), auge=J((0, -0.07, S['kopf'][2] + 0.01)), mund=J((0, -0.07, S['kopf'][2] - 0.04)), kinn=J((0, -0.06, S['kopf'][2] - 0.05)))


me = o.data
FARBEN = {'knochen': ['#d6cdb4', '#c2b9a0', '#e4dcc6'], 'haut': ['#8f9a7e', '#7f8a6e', '#9faa8e'], 'kapuze': ['#3a3530', '#2e2a26', '#46403a'], 'lumpen': ['#4e4236', '#42382e', '#5a4e40'],
    'binde': ['#8a7e66', '#7a6e58', '#9a8e74'], 'leder': ['#4e3428', '#402a20', '#5c4030'], 'eisen': ['#5e5c62', '#504e54', '#6c6a70'], 'rost': ['#7a4a32', '#6a3e2a', '#8a563c'], 'stahl': ['#b8bcc4', '#a0a4ac', '#ccd0d8'],
    'auge': ['#9fff8a', '#7ff06a', '#c4ffb4'], 'schatten': ['#1a1a1a', '#141414', '#222222'],
    'koerper': ['#46444c', '#3a3840', '#524f58'], 'platte': ['#6e6c76', '#5e5c66', '#7e7c86'], 'platte2': ['#585660', '#4a4852', '#66646e'], 'helm': ['#74727c', '#64626c', '#84828c'], 'helm2': ['#8a6a3a', '#7a5c30', '#9a7844'],
    'brustplatte': ['#5a5864', '#4c4a56', '#686672'], 'gold': ['#a8843a', '#947430', '#b89448'], 'holz': ['#4e3426', '#422c20', '#5a3e2e'], 'wappen': ['#4a2a34', '#3e222c', '#56323e']}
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
    if rl == 'schaedel':
        if 0.887 < z < 0.912 and 0.022 < ax < 0.046: return 'auge'                        # leuchtende Augenhöhlen
        if 0.868 < z < 0.89 and ax < 0.013 and n.z < -0.3: return 'schatten'          # Nasenloch
        return 'knochen'
    if NAME == 'grabwaechter' and 0.655 < z < 0.68 and ax < 0.05 and y < -0.15 and n.z < -0.4: return 'auge'   # Leuchten im Visierschlitz
    if rl == 'koerper':
        if z < 0.12: return 'platte2'
        return 'koerper'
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
EX = [('waffe', tuple(G['R']['hand']), tuple(G['R']['hand'] + Vector((0, -0.25 * H, -0.1 * H))), 'hand.R')]
o['extrabones'] = json.dumps([[n, list(h), list(t), p] for n, h, t, p in EX])
for n_, h_, t_, p_ in EX: o.vertex_groups.new(name=n_)
def setze(v, grp):
    for g in list(v.groups): o.vertex_groups[g.group].remove([v.index])
    o.vertex_groups[grp].add([v.index], 1.0, 'REPLACE')
for v in me.vertices:
    rl, kn = VROLLE[v.index]
    if kn: setze(v, kn)
bpy.ops.wm.save_as_mainfile(filepath=ZIEL); print('gebaut', NAME, len(me.polygons), 'Flaechen')
