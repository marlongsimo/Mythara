"""Gegner aus einem rohen Meshy-Netz (nur Form, keine Farben, Bewegungen fehlen): skalieren, einfärben (Palette je Fläche nach Lage und Neigung), Gelenke setzen, automatische Gewichte.
  <blender-python> lauf.py gegner_bau.py -- <roh.glb> <name> <hoehe_m> <ziel.blend>
name: ole (Der Schwarze Ole, neues Meshy-Modell „Skullcloak Marauder“ vom 09.12., Zweihänder aus dem alten Modell). Die Gelenke stehen als Anteile der Gesamthöhe in SPEC (z = 0 Füße, x = Seite, − y = vorn).
Braucht die NPC-Baukasten-Skripte _skelett.py und _koerper.py (Ordner NPCZ, nur in der ZIP des Nutzers) für Skelett und automatische Gewichte."""
import bpy, sys, os, json, math, random
from mathutils import Vector
import random
A = sys.argv[sys.argv.index('--') + 1:]; ROH, NAME, HOEHE, ZIEL = A[0], A[1], float(A[2]), os.path.abspath(A[3]); NPCZ = os.environ.get('NPCZ', '/tmp/claude-0/s/744156721948/scratchpad/npcz')
exec(open(os.path.join(NPCZ, '_skelett.py')).read()); exec(open(os.path.join(NPCZ, '_koerper.py')).read())
ALT = os.environ.get('ALT')   # altes Spielmodell (ungepackt) mit dem Knoten waffe.zweihaender.warlord
SPEC = {'ole': dict(h=1.0, huefte=(0.09, -0.03, 0.42), knie=(0.11, -0.01, 0.23), knoechel=(0.13, -0.03, 0.09), zehen=(0.15, -0.09, 0.04), zehenspitze=(0.156, -0.14, 0.01),
        schulter0=(0.06, -0.02, 0.77), schulter=(0.17, -0.03, 0.76), ellbogen=(0.26, -0.04, 0.66), handgelenk=(0.33, -0.07, 0.57), hand=(0.38, -0.10, 0.49), kopf=(0, -0.05, 0.89), hals_oben=(0, -0.02, 0.80))}
ARM_R = {}
S = SPEC['ole']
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
ROLLEN_ALT = {'novize': {0: ('robe', None), 1: ('hose', None), 13: ('wams', None), 2: ('kapuze', 'kopf'), 8: ('maske', 'kopf'), 3: ('federn', 'brust'), 4: ('handschuh', None), 5: ('handschuh', None),
        10: ('leder', None), 11: ('leder', None), 6: ('stiefel', None), 7: ('stiefel', None), 9: ('kordel', 'becken'), 12: ('leder', 'becken')},
    'priester': {0: ('robe', None), 1: ('kapuze', None), 9: ('federn', 'brust'), 10: ('federn', 'brust'), 11: ('federn', 'brust'), 12: ('federn', 'brust'), 15: ('federn', 'brust'), 18: ('federn', 'brust'), 19: ('federn', 'brust'), 20: ('federn', 'brust'), 22: ('federn', 'brust'), 23: ('federn', 'brust'), 24: ('federn', 'brust'), 25: ('federn', 'brust'), 26: ('federn', 'brust'), 27: ('federn', 'brust'), 28: ('federn', 'brust'), 29: ('federn', 'brust'), 30: ('federn', 'brust'), 31: ('federn', 'brust'), 2: ('bein', None), 4: ('bein', None), 3: ('handschuh', None), 5: ('handschuh', None),
        6: ('wams', None), 7: ('robe2', None), 8: ('leder', 'becken'), 16: ('kristall', 'becken'), 13: ('leder', 'becken'), 14: ('kordel', 'becken'), 17: ('wams', None), 21: ('kristall', 'becken')}}
ROLLEN = {'ole': {0: ('fell', 'umhang'), 1: ('mantel', None), 2: ('schaedel', 'kopf'), 5: ('kapuze', 'kopf'), 4: ('tuch', None), 3: ('leder', 'becken'), 12: ('leder', None), 13: ('leder', None),
        14: ('leder', 'becken'), 20: ('eisen', 'becken'), 15: ('eisen', 'becken'), 25: ('eisen', 'becken'), 21: ('knochen', 'brust'), 28: ('knochen', 'brust'), 22: ('knochen', 'brust'), 29: ('knochen', 'brust'), 30: ('knochen', 'brust'),
        6: ('handschuh', None), 9: ('handschuh', None), 8: ('eisen', 'unterarm.L'), 11: ('eisen', 'unterarm.R'), 23: ('eisen', 'oberarm.L'), 26: ('eisen', 'oberarm.R'),
        7: ('stiefel', 'fuss.L'), 10: ('stiefel', 'fuss.R'), 24: ('eisen', 'fuss.L'), 27: ('eisen', 'fuss.R'), 18: ('leder', 'unterschenkel.L'), 19: ('leder', 'unterschenkel.R'),
        16: ('eisen', 'unterschenkel.L'), 17: ('eisen', 'unterschenkel.R')}}
ROLLE = ROLLEN['ole']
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
FARBEN = {'fell': ['#1e1c21', '#151317', '#2a272e'], 'mantel': ['#2c2729', '#231f21', '#373134'], 'kapuze': ['#19171b', '#121014', '#242127'], 'schaedel': ['#d6ceb8', '#c2b9a2', '#e4dcc8'],
    'auge': ['#ff3a2a', '#e8281a', '#ff6a50'], 'schatten': ['#0e0c0e', '#0a080a', '#141214'], 'tuch': ['#2a2426', '#221d1f', '#342e30'], 'leder': ['#3e3028', '#33271f', '#4a3a30'],
    'eisen': ['#5e5854', '#4e4844', '#6e6864'], 'knochen': ['#cfc6ae', '#bab198', '#ddd5c0'], 'stiefel': ['#241f1c', '#1c1816', '#2e2824'], 'handschuh': ['#2e2826', '#25201e', '#38322f']}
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
    if rl == 'schaedel' and 0.872 < z < 0.905 and 0.012 < ax < 0.06 and n.y < -0.2: return 'auge'      # glühende Augen in den Höhlen
    if rl == 'kapuze' and n.y < -0.5 and ax < 0.07 and 0.85 < z < 0.93: return 'schatten'                  # Kapuzenrand innen dunkel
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
GRIFF_H = G['R']['hand']; o['extrabones'] = json.dumps([['griff', list(GRIFF_H), list(GRIFF_H + Vector((0, 0, 0.08))), 'hand.R']]); o.vertex_groups.new(name='griff')
def setze(v, grp, w=1.0):
    for g in list(v.groups): o.vertex_groups[g.group].remove([v.index])
    o.vertex_groups[grp].add([v.index], w, 'REPLACE')
for g_ in ('rock_h', 'rock_v'):
    if g_ not in o.vertex_groups: o.vertex_groups.new(name=g_)
for v in me.vertices:
    rl, kn = VROLLE[v.index]
    if kn == 'umhang':                                                   # Fellumhang: oben an der Brust, unten am hinteren Rockknochen, dazwischen weich
        t = v.co.z / H
        for g in list(v.groups): o.vertex_groups[g.group].remove([v.index])
        if t > 0.68: o.vertex_groups['brust'].add([v.index], 1.0, 'REPLACE')
        elif t > 0.48: a_ = (t - 0.48) / 0.2; o.vertex_groups['brust'].add([v.index], a_, 'REPLACE'); o.vertex_groups['becken'].add([v.index], 1 - a_, 'REPLACE')
        else: a_ = min(1.0, (0.48 - t) / 0.25); o.vertex_groups['becken'].add([v.index], 1 - a_, 'REPLACE'); o.vertex_groups['rock_h'].add([v.index], a_, 'REPLACE')
        continue
    if kn: setze(v, kn)
# ---------------- Zweihänder aus dem alten Modell: Griff in die rechte Hand, Klinge nach oben, dann wie die Waffen der Raben für die Ruhehaltung vorgedreht ----------------
vor_ = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=ALT); neu_ = [x for x in bpy.data.objects if x not in vor_]
wo = next(x for x in neu_ if x.name.startswith('waffe.zweihaender')); wm = wo.data.copy(); wm.transform(wo.matrix_world)
for x in neu_: bpy.data.objects.remove(x)
wo = bpy.data.objects.new('waffe.zweihaender.warlord', wm); bpy.context.collection.objects.link(wo)
import numpy as np
P = np.array([v.co[:] for v in wm.vertices]); m0 = P.mean(axis=0); U, Sg, Vt = np.linalg.svd(P - m0); ax_ = Vector(Vt[0]); quer = Vector(Vt[1])
t_ = (P - m0) @ Vt[0]; lo_, hi_ = t_.min(), t_.max(); bins = np.linspace(lo_, hi_, 25); breite = [np.ptp((P[(t_ >= a) & (t_ < b)] - m0) @ Vt[1]) if ((t_ >= a) & (t_ < b)).sum() > 2 else 0 for a, b in zip(bins, bins[1:])]
pq = (bins[int(np.argmax(breite))] + bins[int(np.argmax(breite)) + 1]) / 2           # Parierstange = breiteste Stelle
if pq > (lo_ + hi_) / 2: ax_ = -ax_; t_ = -t_; lo_, hi_ = -hi_, -lo_; pq = -pq                 # ax_ zeigt vom Knauf zur Spitze
griff = Vector(m0) + ax_ * ((lo_ + pq) / 2)                                                        # Mitte zwischen Knauf und Parierstange
from mathutils import Matrix
R_ = ax_.rotation_difference(Vector((0, 0, 1))).to_matrix().to_4x4()
q2 = (R_.to_3x3() @ quer); R2 = Matrix.Rotation(math.atan2(q2.x, q2.y) * 0 + 0, 4, 'Z')         # Schneide bleibt, wie sie liegt
wm.transform(Matrix.Translation(-griff)); wm.transform(R_); wm.transform(Matrix.Translation(G['R']['hand']))
los_ = float(os.environ.get('LOS', '-14')); piv = G['R']['hand']
wm.transform(Matrix.Translation(piv) @ Matrix.Rotation(math.radians(34), 4, 'X') @ Matrix.Rotation(math.radians(-los_), 4, 'Y') @ Matrix.Translation(-piv))
wo['knochen'] = 'griff'
print('Zweihänder: Länge', round(hi_ - lo_, 2), 'm, Griff bei', tuple(round(x, 2) for x in griff))
bpy.ops.wm.save_as_mainfile(filepath=ZIEL); print('gebaut', NAME, len(me.polygons), 'Flaechen')
