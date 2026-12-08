"""Gegner aus einem rohen Meshy-Netz (nur Form, keine Farben, Bewegungen fehlen): skalieren, einfärben (Palette je Fläche nach Lage und Neigung), Gelenke setzen, automatische Gewichte.
  <blender-python> lauf.py gegner_bau.py -- <roh.glb> <name> <hoehe_m> <ziel.blend>
name: grabwaechter_neu | moosgrabwaechter. Die Gelenke stehen als Anteile der Gesamthöhe in SPEC (z = 0 Füße, x = Seite, − y = vorn).
Braucht die NPC-Baukasten-Skripte _skelett.py und _koerper.py (Ordner NPCZ, nur in der ZIP des Nutzers) für Skelett und automatische Gewichte."""
import bpy, sys, os, json, math, random
from mathutils import Vector
import random
A = sys.argv[sys.argv.index('--') + 1:]; ROH, NAME, HOEHE, ZIEL = A[0], A[1], float(A[2]), os.path.abspath(A[3]); NPCZ = os.environ.get('NPCZ', '/tmp/claude-0/s/744156721948/scratchpad/npcz')
exec(open(os.path.join(NPCZ, '_skelett.py')).read()); exec(open(os.path.join(NPCZ, '_koerper.py')).read())
SPEC = {'knochenwaechter': dict(h=1.0, huefte=(0.12, 0.10, 0.44), knie=(0.21, 0.10, 0.29), knoechel=(0.27, 0.17, 0.08), zehen=(0.28, 0.07, 0.03), zehenspitze=(0.28, 0.02, 0.01),
    schulter0=(0.06, 0.10, 0.76), schulter=(0.20, 0.08, 0.76), ellbogen=(0.27, 0.12, 0.60), handgelenk=(0.28, -0.02, 0.60), hand=(0.28, -0.08, 0.60), kopf=(0, -0.08, 0.84), hals_oben=(0, 0.0, 0.74))}
ARM_R = dict(schulter=(-0.20, 0.08, 0.76), ellbogen=(-0.33, 0.15, 0.58), handgelenk=(-0.37, 0.15, 0.48), hand=(-0.39, 0.12, 0.42))   # Schwertarm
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
ROLLE = {0: ('schild', 'unterarm.L'), 21: ('beschlag', 'unterarm.L'), 26: ('beschlag', 'unterarm.L'), 14: ('knochen', 'unterarm.L'), 27: ('knochen', 'hand.L'),
    1: ('umhang', None), 2: ('umhang', None), 3: ('knochen', None), 4: ('umhang', 'kopf'), 5: ('schaedel', 'kopf'), 6: ('knochen', 'brust'), 15: ('knochen', 'brust'),
    7: ('eisen', None), 8: ('eisen', None), 11: ('eisen', None), 12: ('eisen', None), 9: ('eisen', 'schulter.R'), 10: ('eisen', 'schulter.L'),
    13: ('eisen', None), 16: ('umhang', None), 17: ('stahl', 'waffe'), 23: ('eisen', 'waffe'), 24: ('leder', 'waffe'),
    18: ('knochen', None), 19: ('knochen', None), 20: ('knochen', None), 22: ('knochen', None), 25: ('knochen', None), 28: ('knochen', None), 29: ('knochen', None), 30: ('knochen', None), 31: ('knochen', None)}
VROLLE = {}
for c in inselliste(o.data):
    m = sum((o.data.vertices[i].co for i in c), Vector()) / len(c)
    k = min(KARTE, key=lambda r: (Vector(r[2:5]) - m).length + (0 if r[1] == len(c) else 1))
    assert (Vector(k[2:5]) - m).length < 0.01 and k[1] == len(c), ('Insel passt nicht', len(c), m)
    for i in c: VROLLE[i] = ROLLE[k[0]]
for v in o.data.vertices: v.co = (v.co - Vector((0, 0, zmin))) * f      # Schwert liegt schon rechts: nicht spiegeln
bm = bpy.data.meshes[o.data.name]; 
# Gelenke in Metern
def J(p): return Vector((p[0] * HOEHE, p[1] * HOEHE, p[2] * HOEHE))
G = {'L': {}, 'R': {}, 'X': {}}
for k in ('huefte', 'knie', 'knoechel', 'zehen', 'zehenspitze', 'schulter0', 'schulter', 'ellbogen', 'handgelenk', 'hand'):
    p = J(S[k]); G['L'][k] = Vector(p); G['R'][k] = Vector((-p.x, p.y, p.z))
for k_, p_ in ARM_R.items(): G['R'][k_] = J(p_)
G['X'] = dict(kopf=J(S['kopf']), hals_oben=J(S['hals_oben']), hoehe=Vector((0, 0, HOEHE)), auge=J((0, -0.07, S['kopf'][2] + 0.01)), mund=J((0, -0.07, S['kopf'][2] - 0.04)), kinn=J((0, -0.06, S['kopf'][2] - 0.05)))


me = o.data
FARBEN = {'knochen': ['#d8cfb8', '#c4bba4', '#e6dec8'], 'umhang': ['#3e3550', '#332b44', '#4a405e'], 'eisen': ['#6a6672', '#5a5662', '#7a7682'], 'stahl': ['#c8ccd4', '#b0b4bc', '#dde0e6'],
    'leder': ['#4e3428', '#402a20', '#5c4030'], 'schild': ['#4a3a30', '#3e3028', '#56443a'], 'beschlag': ['#7a7480', '#6a6470', '#8a8490'], 'auge': ['#7ff5e6', '#5fe8d8', '#a8fff4'], 'schatten': ['#1e1a24', '#18141e', '#262030']}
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
    if rl == 'schaedel':
        if 0.835 < z < 0.852 and 0.025 < ax < 0.065 and n.z > 0.2: return 'auge'       # leuchtende Augen am Boden der Höhlen
        if 0.865 < z < 0.893 and 0.02 < ax < 0.065 and n.y < -0.55: return 'schatten'  # dunkle Augenhöhlen
        if 0.835 < z < 0.848 and ax < 0.02 and n.z < -0.2: return 'schatten'          # Nasenloch
        return 'knochen'
    if rl == 'schild': return 'beschlag' if (n.y > -0.6 and ax > 0.3) or abs(n.x) > 0.6 else 'schild'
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
EX = [('griff', tuple(G['R']['hand']), tuple(G['R']['hand'] + Vector((0, -0.25 * H, -0.1 * H))), 'hand.R')]
o['extrabones'] = json.dumps([[n, list(h), list(t), p] for n, h, t, p in EX])
for n_, h_, t_, p_ in EX: o.vertex_groups.new(name=n_)
def setze(v, grp):
    for g in list(v.groups): o.vertex_groups[g.group].remove([v.index])
    o.vertex_groups[grp].add([v.index], 1.0, 'REPLACE')
for v in me.vertices:
    rl, kn = VROLLE[v.index]
    if kn: setze(v, kn)
bpy.ops.wm.save_as_mainfile(filepath=ZIEL); print('gebaut', NAME, len(me.polygons), 'Flaechen')
