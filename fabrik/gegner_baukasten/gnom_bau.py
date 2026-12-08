"""Gegner aus einem rohen Meshy-Netz (nur Form, keine Farben, Bewegungen fehlen): skalieren, einfärben (Palette je Fläche nach Lage und Neigung), Gelenke setzen, automatische Gewichte.
  <blender-python> lauf.py gegner_bau.py -- <roh.glb> <name> <hoehe_m> <ziel.blend>
name: grabwaechter_neu | moosgrabwaechter. Die Gelenke stehen als Anteile der Gesamthöhe in SPEC (z = 0 Füße, x = Seite, − y = vorn).
Braucht die NPC-Baukasten-Skripte _skelett.py und _koerper.py (Ordner NPCZ, nur in der ZIP des Nutzers) für Skelett und automatische Gewichte."""
import bpy, sys, os, json, math, random
from mathutils import Vector
import random
A = sys.argv[sys.argv.index('--') + 1:]; ROH, NAME, HOEHE, ZIEL = A[0], A[1], float(A[2]), os.path.abspath(A[3]); NPCZ = os.environ.get('NPCZ', '/tmp/claude-0/s/744156721948/scratchpad/npcz')
exec(open(os.path.join(NPCZ, '_skelett.py')).read()); exec(open(os.path.join(NPCZ, '_koerper.py')).read())
SPEC = {'splittergnom': dict(h=1.0, huefte=(0.09, 0.0, 0.33), knie=(0.12, -0.06, 0.18), knoechel=(0.13, 0.0, 0.06), zehen=(0.14, -0.08, 0.03), zehenspitze=(0.14, -0.14, 0.015),
    schulter0=(0.04, -0.05, 0.64), schulter=(0.19, -0.04, 0.63), ellbogen=(0.34, -0.06, 0.5), handgelenk=(0.40, -0.12, 0.37), hand=(0.43, -0.14, 0.27), kopf=(0, -0.14, 0.79), hals_oben=(0, -0.12, 0.71))}
S = SPEC[NAME]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=ROH)
o = [x for x in bpy.data.objects if x.type == 'MESH'][0]; o.name = 'koerper'; o.parent = None
mw = o.matrix_world.copy(); o.data.transform(mw); o.matrix_world.identity()
zs = [v.co.z for v in o.data.vertices]; zmin, zmax = min(zs), max(zs); f = HOEHE / (zmax - zmin)
for v in o.data.vertices: v.co = (v.co - Vector((0, 0, zmin))) * f
bm = bpy.data.meshes[o.data.name]; 
# Gelenke in Metern
def J(p): return Vector((p[0] * HOEHE, p[1] * HOEHE, p[2] * HOEHE))
G = {'L': {}, 'R': {}, 'X': {}}
for k in ('huefte', 'knie', 'knoechel', 'zehen', 'zehenspitze', 'schulter0', 'schulter', 'ellbogen', 'handgelenk', 'hand'):
    p = J(S[k]); G['L'][k] = Vector(p); G['R'][k] = Vector((-p.x, p.y, p.z))
G['X'] = dict(kopf=J(S['kopf']), hals_oben=J(S['hals_oben']), hoehe=Vector((0, 0, HOEHE)), auge=J((0, -0.07, S['kopf'][2] + 0.01)), mund=J((0, -0.07, S['kopf'][2] - 0.04)), kinn=J((0, -0.06, S['kopf'][2] - 0.05)))


# ---------------- Augen verkleinern (die beiden 7-Punkte-Inseln vorn am Gesicht sahen wie eine Brille aus) ----------------
import bmesh
bmx = bmesh.new(); bmx.from_mesh(o.data); bmx.verts.ensure_lookup_table(); seenx = set()
for v in bmx.verts:
    if v.index in seenx: continue
    st = [v]; comp = []; seenx.add(v.index)
    while st:
        a = st.pop(); comp.append(a)
        for e in a.link_edges:
            b_ = e.other_vert(a)
            if b_.index not in seenx: seenx.add(b_.index); st.append(b_)
    if len(comp) <= 7:
        cc = sum((c.co for c in comp), Vector()) / len(comp)
        if False and 0.035 < abs(cc.x) / HOEHE < 0.065 and cc.y / HOEHE < -0.28 and 0.74 < cc.z / HOEHE < 0.8:
            for c in comp: c.co = cc + (c.co - cc) * 0.5 + Vector((0, -0.004, 0.004))
bmx.to_mesh(o.data); bmx.free(); o.data.update()

# ---------------- Rechte Hand → Faust (kantige Kugel) mit Dolch in der Mitte ----------------
import bmesh
me0 = o.data
HG, HD = G['R']['handgelenk'], G['R']['hand']; ri = (HD - HG).normalized(); FC = HG + ri * 0.075      # Fausthöhe: kurz hinter dem Handgelenk
bm0 = bmesh.new(); bm0.from_mesh(me0)
weg = [f for f in bm0.faces if (f.calc_center_median() - (HG + ri * 0.10)).length < 0.15 and (f.calc_center_median() - HG).dot(ri) > 0.015]
bmesh.ops.delete(bm0, geom=weg, context='FACES_ONLY'); lose = [v for v in bm0.verts if not v.link_faces]; bmesh.ops.delete(bm0, geom=lose, context='VERTS')
bm0.to_mesh(me0); bm0.free(); me0.update(); n_body = len(me0.polygons); print('Hand entfernt:', len(weg), 'Flächen')
DAG = []; bmd = bmesh.new(); bmd.from_mesh(me0)
def teil(farbe, bauen):
    n0 = len(bmd.faces); bauen(); n1 = len(bmd.faces); DAG.append((n0, n1, farbe))
hx, hy, hz = FC.x, FC.y, FC.z
def vv(x, y, z): return bmd.verts.new((hx + x, hy + y, hz + z))
def faust():
    rnd2 = random.Random(7); r = 0.092
    g = bmesh.ops.create_icosphere(bmd, subdivisions=1, radius=r)
    for v in g['verts']: v.co = Vector((hx + v.co.x * 1.0 * (1 + rnd2.uniform(-0.1, 0.1)), hy + v.co.y * 1.12 * (1 + rnd2.uniform(-0.1, 0.1)), hz + v.co.z * 0.95 * (1 + rnd2.uniform(-0.1, 0.1))))
def quader(cx, cy, cz, sx, sy, sz):
    p = [vv(cx + a * sx, cy + b * sy, cz + c * sz) for c in (-1, 1) for b in (-1, 1) for a in (-1, 1)]
    for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)): bmd.faces.new([p[i] for i in f])
def klinge():
    y0 = -0.095; L = 0.40; w = 0.034; t = 0.008
    b = [vv(-w, y0, 0), vv(0, y0, t), vv(w, y0, 0), vv(0, y0, -t)]; sp = vv(0, y0 - L, 0)
    m = [vv(-w * 0.8, y0 - L * 0.55, 0), vv(0, y0 - L * 0.55, t * 0.8), vv(w * 0.8, y0 - L * 0.55, 0), vv(0, y0 - L * 0.55, -t * 0.8)]
    for i in range(4): j = (i + 1) % 4; bmd.faces.new([b[i], b[j], m[j], m[i]]); bmd.faces.new([m[i], m[j], sp])
    bmd.faces.new(b[::-1])
def griff():
    r = [vv(math.cos(k / 6 * math.tau) * 0.02, y, math.sin(k / 6 * math.tau) * 0.02) for y in (0.115, -0.1) for k in range(6)]
    for k in range(6): j = (k + 1) % 6; bmd.faces.new([r[k], r[j], r[6 + j], r[6 + k]])
    bmd.faces.new(r[:6][::-1]); bmd.faces.new(r[6:])
teil('haut', faust); teil('stahl', klinge); teil('leder', griff); teil('messing', lambda: quader(0, -0.1, 0, 0.065, 0.013, 0.016)); teil('messing', lambda: quader(0, 0.12, 0, 0.026, 0.016, 0.026))
bmesh.ops.recalc_face_normals(bmd, faces=[f for f in bmd.faces if f.index >= n_body])
bmd.to_mesh(me0); bmd.free(); me0.update()
DAGV = set(v for p in me0.polygons[n_body:] for v in p.vertices)

# ---------------- Farben ----------------
FARBEN = {'haut': ['#c98a63', '#b87a56', '#d9996f'], 'hut': ['#7a3f3c', '#6a3432', '#8a4b46'], 'stoff': ['#7a4040', '#6a3636', '#8a4c4a'], 'leder': ['#5a3b2e', '#4a2f25', '#6a4636'], 'messing': ['#a8782f', '#92682a', '#bb8a3c'],
    'bart': ['#efe8da', '#e0d8c8', '#f8f2e6'], 'kristall': ['#c04fe0', '#a83fc8', '#d46cf0'], 'stoff2': ['#b89a78', '#a48866', '#c8ab88'], 'stahl': ['#d4d8e0', '#bcc0c8', '#e6eaf0'], 'auge': ['#e27bff', '#d260f8', '#f0a4ff'], 'nase': ['#e39a7e', '#d48a6e', '#eeaa8c'], 'schatten': ['#3a2220', '#301c1a', '#442a26'], 'zahn': ['#e8dcc0', '#d8ccb0', '#f4ead2']}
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
def region(c, n, pg=None):
    z = c.z / H; ax = abs(c.x) / H; y = c.y / H
    if pg is not None and VI[pg.vertices[0]][0] <= 7:
        if 0.04 < ax < 0.13 and 0.78 < z < 0.9 and -0.25 < y < -0.1: return 'messing'                  # Brillenzier am Hut (keine Brille im Gesicht)
        return 'kristall'                             # kleine Pyramiden-Inseln = Kristalle (auch die Brillensteine am Hut)
    if y > 0.1 and z > 0.35 and ax < 0.22: return 'leder'                                          # Rucksack
    if y < -0.2 and 0.5 < z < 0.84 and ax < 0.115:                                                 # Gesicht von oben nach unten (Fehlbild 2: oben sitzt die Brille)
        if z >= 0.742: return 'messing' if 0.022 < ax < 0.095 and y < -0.29 else 'leder'               # Schutzbrille auf der Stirn: Messingränder, Lederband
        if z >= 0.703: return 'bart' if y < -0.27 else 'haut'                                          # weiße buschige Brauen
        if z >= 0.668: return ('auge' if n.z > -0.5 else 'schatten') if (0.03 < ax < 0.088 and y < -0.27) else ('nase' if ax < 0.03 else 'haut')   # leuchtende Augen, Nasenwurzel
        if z >= 0.607: return 'nase' if ax < 0.032 else ('schatten' if (ax < 0.07 and n.z < -0.4) else 'haut')    # Nase, Wangen
        if z >= 0.585: return 'schatten' if ax < 0.045 else 'bart'                                     # Mund, Schnurrbart
        return 'bart'                                                                                  # langer Bart
    if 0.78 < z < 0.84 and y < -0.12: return 'leder'                                                # Hutband über der Stirn
    if z > 0.80: return 'hut'
    if 0.66 < z <= 0.80 and y < -0.08: return 'bart' if (z < 0.745 and ax < 0.14 and y < -0.2) else ('haut' if (n.y < -0.2 and y < -0.17) else 'hut')
    if 0.66 < z <= 0.80: return 'hut'
    if z < 0.12: return 'leder'
    if 0.12 <= z < 0.2: return 'messing' if (int(z * 100) % 4 == 0) else 'leder'
    if 0.42 <= z <= 0.47 and ax < 0.2 and y < 0.0: return 'leder'                                   # Gürtel
    if z < 0.34 and ax < 0.2: return 'stoff2' if n.y < -0.2 else 'stoff'
    if ax > 0.3 and 0.34 <= z <= 0.46: return 'leder'                                              # Armschienen
    if ax > 0.22 and z < 0.5: return 'haut'
    if ax > 0.22: return 'stoff' if z > 0.55 else 'haut'
    return 'stoff'
STIEL = set()
if False:
    lo = [v.co.copy() for v in me.vertices if v.co.x < -0.30 and 0.25 < v.co.z < 0.75]; ko = [v.co.copy() for v in me.vertices if v.co.x < -0.5 and v.co.z > 1.3]
    A_ = sum(lo, Vector()) / max(1, len(lo)); B_ = sum(ko, Vector()) / max(1, len(ko)); d_ = (B_ - A_).normalized(); A_ = A_ - d_ * 0.40
    def dseg(p): d = B_ - A_; t = max(0.0, min(1.0, (p - A_).dot(d) / d.length_squared)); return (p - (A_ + d * t)).length
    for v in me.vertices:
        if dseg(v.co) < 0.07 and v.co.z > 0.0 or (v.co.x < -0.40 and v.co.z < 0.4) or (v.co.x < -0.49 * (H / 2.05) and v.co.z > 0.15 * H): STIEL.add(v.index)
    print('Stiel/Kolben:', len(STIEL), 'Punkte')
vcol = {}
for pg in me.polygons:
    c = pg.center; n = pg.normal; r = region(c, n, pg) if pg.index < n_body else next(f for a_, b_, f in DAG if a_ <= pg.index < b_)
    if STIEL and all(vi in STIEL for vi in pg.vertices): r = 'dunkel' if c.z / H > 0.8 else ('eisen' if c.z / H < 0.14 else 'holz')
    ki = KEY.index(r); si = min(2, int(((n.z * 0.5 + 0.5) * 1.6 + rnd.random() * 0.5)) % 3) if r != 'holz' else rnd.randrange(3)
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
        nm = min(seg, key=lambda s_: dist(v.co, s_[1], s_[2]))[0]; o.vertex_groups[nm].add([v.index], 1.0, 'REPLACE'); n_ohne += 1
print('nachgewichtet', n_ohne)
EX = [('rucksack', (0, 0.06 * H, 0.58 * H), (0, 0.2 * H, 0.52 * H), 'brust'), ('bart', (0, -0.16 * H, 0.72 * H), (0, -0.2 * H, 0.64 * H), 'kopf'), ('ohr.L', (0.08 * H, -0.1 * H, 0.77 * H), (0.2 * H, -0.1 * H, 0.82 * H), 'kopf'), ('ohr.R', (-0.08 * H, -0.1 * H, 0.77 * H), (-0.2 * H, -0.1 * H, 0.82 * H), 'kopf'),
      ('dolch', (FC.x, FC.y + 0.1, FC.z), (FC.x, FC.y - 0.5, FC.z), 'hand.R')]
o['extrabones'] = json.dumps([[n, list(h), list(t), p] for n, h, t, p in EX])
for n_, h_, t_, p_ in EX: o.vertex_groups.new(name=n_)
def setze(v, grp):
    for g in list(v.groups): o.vertex_groups[g.group].remove([v.index])
    o.vertex_groups[grp].add([v.index], 1.0, 'REPLACE')
for v in me.vertices:
    z = v.co.z / H; y = v.co.y / H; ax = abs(v.co.x) / H
    if v.index in DAGV: setze(v, 'dolch')
    elif y > 0.1 and z > 0.35 and ax < 0.24: setze(v, 'rucksack')
    elif 0.60 < z < 0.76 and y < -0.17 and ax < 0.17: setze(v, 'bart')
    elif 0.70 < z < 0.84 and ax > 0.17 and ax < 0.34 and y < 0.0 and v.co.z / H < 0.84 and VI[v.index][0] > 7: setze(v, 'ohr.L' if v.co.x > 0 else 'ohr.R')
if False:                                                    # Streitkolben starr an die rechte Hand, Schild starr an den linken Unterarm (sonst verbiegen sie sich)
    for v in me.vertices:
        x = v.co.x / H; z = v.co.z / H
        ziel = 'hand.R' if v.index in STIEL else ('unterarm.L' if (x > 0.24 and 0.14 < z < 0.86) else None)
        if ziel:
            for g in list(v.groups): o.vertex_groups[g.group].remove([v.index])
            o.vertex_groups[ziel].add([v.index], 1.0, 'REPLACE')
bpy.ops.wm.save_as_mainfile(filepath=ZIEL); print('gebaut', NAME, len(me.polygons), 'Flächen')
