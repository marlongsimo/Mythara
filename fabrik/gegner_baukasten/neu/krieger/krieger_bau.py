"""Krieger-Gegner (Runenbrecher, Waldorakel) aus rohem Meshy-Netz: Inselkarte -> Farben und starre Teile, Menschen-Skelett aus dem NPC-Baukasten.
  <blender-python> lauf.py krieger_bau.py -- <roh.glb> <runenbrecher|waldorakel> <hoehe_m> <ziel.blend>   (ins.json neben roh.glb)"""
import bpy, sys, os, json, math, random
from mathutils import Vector
import random
A = sys.argv[sys.argv.index('--') + 1:]; ROH, NAME, HOEHE, ZIEL = A[0], A[1], float(A[2]), os.path.abspath(A[3]); NPCZ = os.environ.get('NPCZ', '/tmp/claude-0/s/744156721948/scratchpad/npcz')
exec(open(os.path.join(NPCZ, '_skelett.py')).read()); exec(open(os.path.join(NPCZ, '_koerper.py')).read())
CFG = {
 'runenbrecher': dict(spiegeln=True, dx=0.0,
   spec=dict(huefte=(0.09, 0.0, 0.45), knie=(0.12, -0.05, 0.26), knoechel=(0.13, 0.0, 0.08), zehen=(0.13, -0.08, 0.03), zehenspitze=(0.13, -0.13, 0.01),
     schulter0=(0.06, 0.0, 0.76), schulter=(0.18, 0.0, 0.74), ellbogen=(0.25, 0.02, 0.62), handgelenk=(0.26, 0.0, 0.53), hand=(0.26, -0.02, 0.46), kopf=(0, -0.06, 0.88), hals_oben=(0, -0.02, 0.80)),
   R=dict(schulter=(-0.18, 0.0, 0.74), ellbogen=(-0.24, 0.04, 0.60), handgelenk=(-0.24, -0.06, 0.61), hand=(-0.24, -0.12, 0.62))),
 'waldorakel': dict(spiegeln=False, dx=-0.08,
   spec=dict(huefte=(0.05, -0.03, 0.48), knie=(0.11, -0.06, 0.23), knoechel=(0.17, -0.02, 0.07), zehen=(0.19, -0.07, 0.03), zehenspitze=(0.21, -0.12, 0.01),
     schulter0=(0.03, -0.03, 0.70), schulter=(0.09, -0.03, 0.69), ellbogen=(0.11, -0.01, 0.56), handgelenk=(0.16, -0.01, 0.50), hand=(0.17, -0.02, 0.43), kopf=(0, -0.07, 0.88), hals_oben=(0, -0.04, 0.79)),
   R=dict(huefte=(-0.05, -0.03, 0.48), knie=(-0.10, -0.09, 0.26), knoechel=(-0.12, -0.05, 0.07), zehen=(-0.12, -0.10, 0.03), zehenspitze=(-0.12, -0.14, 0.01),
     schulter=(-0.09, -0.03, 0.69), ellbogen=(-0.15, -0.05, 0.62), handgelenk=(-0.20, -0.05, 0.60), hand=(-0.23, -0.05, 0.60)))}
C = CFG[NAME]; SPEC = {NAME: C['spec']}; ARM_R = C['R']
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
 'runenbrecher': {0: ('koerper', None), 1: ('beine', None), 2: ('wams', None), 3: ('axtkopf', 'griff'), 4: ('eisen', None), 5: ('eisen', None), 6: ('holz', 'griff'), 7: ('eisen', 'hand.R'),
   8: ('eisen', None), 9: ('kopfteil', 'kopf'), 10: ('eisen', None), 11: ('kopfteil', 'kopf'), 12: ('kopfteil', 'kopf'), 13: ('eisen', None), 14: ('brustplatte', None), 15: ('rune', 'griff'), 16: ('rune', None),
   17: ('eisen', 'griff'), 18: ('rune', 'griff'), 19: ('eisen', 'griff'), 20: ('rune', 'griff'), 21: ('wams', None), 22: ('kopfteil', 'kopf'), 23: ('eisen', 'griff'), 24: ('kopfteil', 'kopf'), 25: ('kopfteil', 'kopf'), 26: ('kopfteil', 'kopf')},
 'waldorakel': {0: ('koerper', None), 1: ('beine', None), 2: ('haar', 'kopf'), 3: ('rinde', None), 4: ('moos', None), 5: ('geweih', 'griff'), 6: ('geweih', 'kopf'), 7: ('stab', 'griff'), 8: ('geweih', 'kopf'),
   9: ('ranke', 'griff'), 10: ('moos', None), 11: ('ranke', 'griff'), 12: ('rinde', None), 13: ('blatt', None), 14: ('rinde', None), 15: ('rinde', None), 16: ('rinde', None), 17: ('blatt', None), 18: ('rinde', None),
   19: ('rinde', None), 20: ('licht', 'griff'), 21: ('blatt', 'griff'), 22: ('blatt', 'griff'), 23: ('licht', None), 24: ('geweih', 'kopf'), 25: ('geweih', 'kopf'), 26: ('blatt', 'griff'), 27: ('geweih', 'kopf')}}
ROLLE = ROLLEN[NAME]
VROLLE = {}
for c in inselliste(o.data):
    m = sum((o.data.vertices[i].co for i in c), Vector()) / len(c)
    k = min(KARTE, key=lambda r: (Vector(r[2:5]) - m).length + (0 if r[1] == len(c) else 1))
    assert (Vector(k[2:5]) - m).length < 0.01 and k[1] == len(c), ('Insel passt nicht', len(c), m)
    for i in c: VROLLE[i] = ROLLE[k[0]]
for v in o.data.vertices:
    v.co = (v.co + Vector((C['dx'], 0, -zmin))) * f
    if C['spiegeln']: v.co.x = -v.co.x                                   # Waffe in die rechte Hand
if C['spiegeln']: o.data.flip_normals()
bm = bpy.data.meshes[o.data.name]; 
# Gelenke in Metern
def J(p): return Vector((p[0] * HOEHE, p[1] * HOEHE, p[2] * HOEHE))
G = {'L': {}, 'R': {}, 'X': {}}
for k in ('huefte', 'knie', 'knoechel', 'zehen', 'zehenspitze', 'schulter0', 'schulter', 'ellbogen', 'handgelenk', 'hand'):
    p = J(S[k]); G['L'][k] = Vector(p); G['R'][k] = Vector((-p.x, p.y, p.z))
for k_, p_ in ARM_R.items(): G['R'][k_] = J(p_)      # ungleiche rechte Seite (Waffenarm, Standbein)
G['X'] = dict(kopf=J(S['kopf']), hals_oben=J(S['hals_oben']), hoehe=Vector((0, 0, HOEHE)), auge=J((0, -0.07, S['kopf'][2] + 0.01)), mund=J((0, -0.07, S['kopf'][2] - 0.04)), kinn=J((0, -0.06, S['kopf'][2] - 0.05)))


me = o.data
FARBEN = {
 'runenbrecher': {'fell': ['#7a6e62', '#6a5e54', '#8a7e70'], 'fell2': ['#5a5048', '#4c433c', '#685c52'], 'haut': ['#c99872', '#b8885f', '#d8a882'], 'bart': ['#b8a890', '#a89880', '#c8b8a0'],
   'eisen': ['#6e727a', '#5e626a', '#80848c'], 'leder': ['#5a3e2c', '#4c3424', '#684834'], 'holz': ['#6a4a30', '#5a3e28', '#7a5638'], 'rune': ['#5fd0ff', '#3fb8f0', '#9fe4ff'],
   'stoff': ['#4a5a6e', '#3e4c5e', '#566880'], 'auge': ['#8fe0ff', '#6fd0ff', '#b8ecff'], 'schatten': ['#1e1a20', '#18141a', '#262028'], 'messing': ['#a8823a', '#946e30', '#b89448']},
 'waldorakel': {'rinde': ['#6a4a32', '#5a3e2a', '#7a563a'], 'rinde2': ['#4e3624', '#422e1e', '#5c402c'], 'moos': ['#5a7a3a', '#4c6a30', '#6a8a46'], 'blatt': ['#7aa84a', '#6a963e', '#8aba58'],
   'maske': ['#e6dcc4', '#d6ccb2', '#f2e8d2'], 'haut': ['#8a6a4e', '#7a5c42', '#9a785a'], 'geweih': ['#d8c8a8', '#c8b898', '#e6d8bc'], 'licht': ['#b8ff7a', '#e8f060', '#d8ff9a'],
   'auge': ['#c8ff6a', '#e8ff8a', '#a8f050'], 'schatten': ['#1e1a14', '#18140f', '#262018'], 'haar': ['#3e5a2e', '#344c26', '#4a6a36']}}[NAME]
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
    z = c.z / H; x = c.x / H; ax = abs(x); y = c.y / H; rl = VROLLE[pg.vertices[0]][0]
    if NAME == 'runenbrecher':
        if rl == 'koerper':
            if z > 0.80 and ax < 0.06 and y < -0.06:                        # Gesicht im Fellkragen
                xm = abs(x - 0.006)
                if z > 0.925: return 'bart'                                   # gesträubtes Haar
                if 0.878 < z < 0.898 and 0.018 < xm < 0.046 and n.y < -0.6: return 'auge'   # kalt leuchtende Augen unter den Brauen
                if xm < 0.018 and 0.855 < z < 0.9: return 'haut'              # Nase
                if z < 0.862: return 'bart'
                return 'haut'
            if ax > 0.17 and 0.42 < z < 0.72 and y < 0.07: return 'leder' if z < 0.56 else 'haut'   # Arme: Unterarm in Lederschienen
            return 'fell2' if (z < 0.35 or y > 0.2) else 'fell'
        if rl == 'beine': return 'leder' if z < 0.12 else 'stoff'
        if rl == 'wams': return 'leder'
        if rl == 'brustplatte': return 'eisen'
        if rl == 'axtkopf': return 'eisen'
        if rl == 'kopfteil': return 'fell2'
        return rl
    else:
        if rl == 'koerper':
            if 0.855 < z < 0.876 and ax < 0.07 and y < -0.09 and n.y < -0.62 and -0.35 < n.z < 0.6: return 'auge'   # grün glimmende Augen in der Maske
            if z > 0.80 and y < -0.04: return 'maske'                         # helle Maske
            if ax < 0.09 and 0.62 < z <= 0.80 and y < -0.02: return 'rinde'    # Brust Rinde
            if z > 0.80: return 'haar'
            return 'haut'
        if rl == 'beine': return 'rinde2'
        if rl == 'stab': return 'licht' if z > 0.78 else 'rinde2'
        if rl == 'ranke': return 'moos'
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
EX = [('griff', tuple(G['R']['hand']), tuple(G['R']['hand'] + Vector((0, -0.25 * H, 0.1 * H))), 'hand.R')]
o['extrabones'] = json.dumps([[n, list(h), list(t), p] for n, h, t, p in EX])
for n_, h_, t_, p_ in EX: o.vertex_groups.new(name=n_)
def setze(v, grp):
    for g in list(v.groups): o.vertex_groups[g.group].remove([v.index])
    o.vertex_groups[grp].add([v.index], 1.0, 'REPLACE')
for v in me.vertices:
    rl, kn = VROLLE[v.index]
    if kn: setze(v, kn)
bpy.ops.wm.save_as_mainfile(filepath=ZIEL); print('gebaut', NAME, len(me.polygons), 'Flaechen')
