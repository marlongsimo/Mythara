"""Splittergnom v002 (Kapuze, Spitzhacke, Einzelteile; braucht ins.json neben roh_meshy.glb). Gegner aus einem rohen Meshy-Netz (nur Form, keine Farben, Bewegungen fehlen): skalieren, einfärben (Palette je Fläche nach Lage und Neigung), Gelenke setzen, automatische Gewichte.
  <blender-python> lauf.py gnom2_bau.py -- <roh_meshy.glb> splittergnom <hoehe_m> <ziel.blend>      (ins.json aus inselkarte.py muss neben roh_meshy.glb liegen)
Danach: lauf2.py <ziel.blend> gnom2_rig.py -- <rig.blend> (GEGNER=splittergnom LOS=0), dann export_npc.py. Vorgehen: VORGEHEN.md.
Braucht die NPC-Baukasten-Skripte _skelett.py und _koerper.py (Ordner NPCZ, nur in der ZIP des Nutzers) für Skelett und automatische Gewichte."""
import bpy, sys, os, json, math, random
from mathutils import Vector
import random
A = sys.argv[sys.argv.index('--') + 1:]; ROH, NAME, HOEHE, ZIEL = A[0], A[1], float(A[2]), os.path.abspath(A[3]); NPCZ = os.environ.get('NPCZ', '/tmp/claude-0/s/744156721948/scratchpad/npcz')
exec(open(os.path.join(NPCZ, '_skelett.py')).read()); exec(open(os.path.join(NPCZ, '_koerper.py')).read())
SPEC = {'splittergnom': dict(h=1.0, huefte=(0.09, 0.14, 0.38), knie=(0.14, 0.10, 0.28), knoechel=(0.19, 0.14, 0.12), zehen=(0.20, 0.06, 0.05), zehenspitze=(0.20, 0.0, 0.02),
    schulter0=(0.05, 0.13, 0.57), schulter=(0.20, 0.14, 0.565), ellbogen=(0.28, 0.16, 0.47), handgelenk=(0.30, 0.17, 0.40), hand=(0.33, 0.16, 0.28), kopf=(0, -0.06, 0.66), hals_oben=(0, 0.04, 0.56))}
ARM_R = dict(schulter=(-0.19, 0.12, 0.555), ellbogen=(-0.24, 0.10, 0.45), handgelenk=(-0.27, 0.05, 0.37), hand=(-0.28, -0.02, 0.30))   # Hackenarm (nach dem Spiegeln rechts)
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
ROLLE = {0: ('koerper', None), 1: ('rock', None), 2: ('gesicht', 'kopf'), 3: ('haut', 'hand.L'), 4: ('stiefel', None), 5: ('rucksack', 'rucksack'), 6: ('stiefel', None), 7: ('hut', 'kopf'), 8: ('hut', None),
    9: ('haut', 'hand.R'), 10: ('eisen', 'hacke'), 11: ('kristall', 'rucksack'), 12: ('leder', 'becken'), 13: ('holz', 'hacke'), 14: ('kristall', 'rucksack'), 15: ('kristall', 'hacke'), 16: ('leder', 'unterarm.R'),
    17: ('leder', 'unterarm.L'), 18: ('kristall', 'rucksack'), 19: ('bart', 'kopf'), 20: ('haut', 'ohr'), 21: ('haut', 'ohr'), 22: ('bart', 'kopf'), 23: ('kristall', 'schulter.L')}
VROLLE = {}
for c in inselliste(o.data):
    m = sum((o.data.vertices[i].co for i in c), Vector()) / len(c)
    k = min(KARTE, key=lambda r: (Vector(r[2:5]) - m).length + (0 if r[1] == len(c) else 1))
    assert (Vector(k[2:5]) - m).length < 0.01 and k[1] == len(c), ('Insel passt nicht', len(c), m)
    for i in c: VROLLE[i] = ROLLE[k[0]]
for v in o.data.vertices: v.co = (v.co - Vector((0, 0, zmin))) * f; v.co.x = -v.co.x       # gespiegelt: Hacke in die rechte Hand (wie der Dolch vorher)
o.data.flip_normals()
bm = bpy.data.meshes[o.data.name]; 
# Gelenke in Metern
def J(p): return Vector((p[0] * HOEHE, p[1] * HOEHE, p[2] * HOEHE))
G = {'L': {}, 'R': {}, 'X': {}}
for k in ('huefte', 'knie', 'knoechel', 'zehen', 'zehenspitze', 'schulter0', 'schulter', 'ellbogen', 'handgelenk', 'hand'):
    p = J(S[k]); G['L'][k] = Vector(p); G['R'][k] = Vector((-p.x, p.y, p.z))
for k_, p_ in ARM_R.items(): G['R'][k_] = J(p_)
G['X'] = dict(kopf=J(S['kopf']), hals_oben=J(S['hals_oben']), hoehe=Vector((0, 0, HOEHE)), auge=J((0, -0.07, S['kopf'][2] + 0.01)), mund=J((0, -0.07, S['kopf'][2] - 0.04)), kinn=J((0, -0.06, S['kopf'][2] - 0.05)))


me = o.data
FARBEN = {'haut': ['#d08a5c', '#c07a50', '#de9a6a'], 'hut': ['#8a5434', '#7a482c', '#9a6040'], 'stoff': ['#7a4a30', '#6a4028', '#8a5638'], 'leder': ['#5e3a30', '#4e3028', '#6e4638'], 'messing': ['#b8863a', '#a07430', '#c89848'],
    'bart': ['#ece4d4', '#ddd4c2', '#f6f0e4'], 'kristall': ['#c04fe0', '#a83fc8', '#d46cf0'], 'stiefel': ['#5a3a2e', '#4a3026', '#684438'], 'eisen': ['#7d6b7a', '#6c5c6a', '#8e7c8a'], 'holz': ['#6a4030', '#5a3628', '#7a4a38'],
    'auge': ['#ec7cff', '#e060ff', '#f6a8ff'], 'nase': ['#e0946a', '#d0845e', '#eca47a'], 'schatten': ['#3a2220', '#301c1a', '#442a26'], 'rucksack': ['#6e4430', '#5e3a28', '#7e5038']}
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
    if rl == 'gesicht':
        if ax < 0.04 and 0.5 < z < 0.61 and y < -0.15: return 'nase'                   # Hakennase (Spitze vorn bei z 0.51)
        if 0.59 <= z < 0.645 and 0.035 <= ax < 0.1 and n.y < -0.5: return 'auge'    # leuchtende Augen unter den Brauen
        if z < 0.6: return 'bart'                                                       # Schnurrbart und langer Bart
        return 'haut'
    if rl == 'koerper':
        if ax > 0.18: return 'haut'                                                     # Arme
        if z < 0.3: return 'haut'                                                       # Beine
        if 0.43 < z < 0.48: return 'messing' if (ax < 0.04 and y < 0.05) else 'leder'   # Gürtel mit Schnalle
        return 'stoff'
    if rl == 'rock': return 'stoff' if z > 0.22 else 'haut'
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
EX = [('rucksack', (0, 0.2 * H, 0.6 * H), (0, 0.3 * H, 0.5 * H), 'brust'), ('bart', (0, -0.15 * H, 0.56 * H), (0, -0.2 * H, 0.42 * H), 'kopf'),
      ('ohr.L', (0.1 * H, -0.08 * H, 0.65 * H), (0.3 * H, -0.06 * H, 0.7 * H), 'kopf'), ('ohr.R', (-0.1 * H, -0.08 * H, 0.65 * H), (-0.3 * H, -0.06 * H, 0.7 * H), 'kopf'),
      ('hacke', tuple(G['R']['hand']), tuple(G['R']['hand'] + Vector((0, -0.25, 0.1))), 'hand.R')]
o['extrabones'] = json.dumps([[n, list(h), list(t), p] for n, h, t, p in EX])
for n_, h_, t_, p_ in EX: o.vertex_groups.new(name=n_)
def setze(v, grp):
    for g in list(v.groups): o.vertex_groups[g.group].remove([v.index])
    o.vertex_groups[grp].add([v.index], 1.0, 'REPLACE')
for v in me.vertices:
    rl, kn = VROLLE[v.index]
    if kn == 'ohr': kn = 'ohr.L' if v.co.x > 0 else 'ohr.R'
    if rl == 'gesicht' and v.co.z / H < 0.56 and v.co.y / H < -0.08 and (abs(v.co.x) / H > 0.045 or v.co.z / H < 0.49): kn = 'bart'
    if kn: setze(v, kn)
bpy.ops.wm.save_as_mainfile(filepath=ZIEL); print('gebaut', NAME, len(me.polygons), 'Flaechen')
