"""Gegner aus einem rohen Meshy-Netz (nur Form, keine Farben, Bewegungen fehlen): skalieren, einfärben (Palette je Fläche nach Lage und Neigung), Gelenke setzen, automatische Gewichte.
  <blender-python> lauf.py gegner_bau.py -- <roh.glb> <name> <hoehe_m> <ziel.blend>
name: grabwaechter_neu | moosgrabwaechter. Die Gelenke stehen als Anteile der Gesamthöhe in SPEC (z = 0 Füße, x = Seite, − y = vorn).
Braucht die NPC-Baukasten-Skripte _skelett.py und _koerper.py (Ordner NPCZ, nur in der ZIP des Nutzers) für Skelett und automatische Gewichte."""
import bpy, sys, os, json, math, random
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; ROH, NAME, HOEHE, ZIEL = A[0], A[1], float(A[2]), os.path.abspath(A[3]); NPCZ = os.environ.get('NPCZ', '/tmp/claude-0/s/744156721948/scratchpad/npcz')
exec(open(os.path.join(NPCZ, '_skelett.py')).read()); exec(open(os.path.join(NPCZ, '_koerper.py')).read())
SPEC = {
 'grabwaechter_neu': dict(h=1.0, huefte=(0.075, 0, 0.47), knie=(0.105, 0, 0.27), knoechel=(0.125, 0.0, 0.065), zehen=(0.135, -0.07, 0.03), zehenspitze=(0.14, -0.125, 0.015),
    schulter0=(0.03, 0, 0.83), schulter=(0.13, 0, 0.82), ellbogen=(0.26, 0, 0.665), handgelenk=(0.35, 0, 0.555), hand=(0.385, 0, 0.5), kopf=(0, 0, 0.935), hals_oben=(0, 0, 0.885)),
 'moosgrabwaechter': dict(h=1.0, huefte=(0.09, 0, 0.48), knie=(0.12, 0, 0.27), knoechel=(0.15, 0.0, 0.07), zehen=(0.16, -0.07, 0.035), zehenspitze=(0.165, -0.13, 0.02),
    schulter0=(0.05, 0, 0.76), schulter=(0.2, 0, 0.76), ellbogen=(0.29, -0.06, 0.61), handgelenk=(0.3, -0.13, 0.53), hand=(0.31, -0.16, 0.5), kopf=(0.02, 0, 0.9), hals_oben=(0.02, 0, 0.84))}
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
# ---------------- Farben ----------------
FARBEN = {
 'grabwaechter_neu': {'haut': ['#74806a', '#68745f', '#808c75'], 'lumpen': ['#4a3a2a', '#3e3023', '#54432f'], 'leder': ['#2e2218', '#38291c', '#241a12'], 'knochen': ['#9a9684', '#8a8674', '#aaa692'], 'stiefel': ['#3a332c', '#2e2823', '#443c34'], 'rost': ['#6a4a30', '#5a3e28', '#7a5638']},
 'moosgrabwaechter': {'eisen': ['#4c525a', '#42484f', '#565d66'], 'moos': ['#4f7d3a', '#43692f', '#5c8f44'], 'holz': ['#6a4a2a', '#5a3e22', '#76532f'], 'lumpen': ['#3e3226', '#33291f', '#493b2d'], 'haut': ['#74806a', '#68745f', '#808c75'], 'dunkel': ['#2a2e34', '#22262b', '#32363d']}}[NAME]
KEY = list(FARBEN)
def hexrgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
N = 8; px = [0.0] * (N * N * 4)
for ki, k in enumerate(KEY):
    for si, c in enumerate(FARBEN[k]):
        pass
SW = 16  # Bild 16 × 16, jede Farbe ein 4 × 4-Feld: Spalte = Farbe, Zeile = Schattierung
bild = bpy.data.images.new('pal_' + NAME, SW, SW, alpha=False); P = [0.0] * (SW * SW * 4)
def lin(c): return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
for ki, k in enumerate(KEY):
    for si, c in enumerate(FARBEN[k]):
        r, g, b = hexrgb(c)
        for yy in range(4):
            for xx in range(4):
                X = (ki % 4) * 4 + xx; Y = (si + (ki // 4) * 3) * 1 + 0; Y = ((ki // 4) * 12 + si * 4 + yy) % SW
                P[(Y * SW + X) * 4:(Y * SW + X) * 4 + 4] = (r, g, b, 1)
bild.pixels = P; bild.pack(); bild.file_format = 'PNG'
def uvfeld(ki, si): return (((ki % 4) * 4 + 2) / SW, 1 - ((((ki // 4) * 12 + si * 4 + 2) % SW) / SW))
mat = bpy.data.materials.new('farben'); mat.use_nodes = True; nt = mat.node_tree; bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
t = nt.nodes.new('ShaderNodeTexImage'); t.image = bild; t.interpolation = 'Closest'; nt.links.new(t.outputs[0], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = 1.0; bs.inputs['Metallic'].default_value = 0.0
o.data.materials.clear(); o.data.materials.append(mat)
me = o.data; me.calc_loop_triangles(); uv = me.uv_layers.new(name='UV') if not me.uv_layers else me.uv_layers[0]
rnd = random.Random(NAME); H = HOEHE
def region(c, n):
    z = c.z / H; ax = abs(c.x) / H
    if NAME == 'grabwaechter_neu':
        if z > 0.86: return 'haut'
        if z < 0.11: return 'stiefel'
        if 0.19 < z < 0.31: return 'knochen' if n.y < 0.2 else 'rost'
        if 0.58 < z < 0.63 and ax < 0.17: return 'leder'
        if z < 0.62 and ax < 0.17 and z > 0.31: return 'lumpen'
        if z < 0.45: return 'lumpen' if ax < 0.2 else 'haut'
        if 0.76 < z < 0.86 and n.z > 0.35 and ax > 0.08: return 'knochen'
        if z > 0.62 and ax < 0.1 and n.y < -0.4 and z < 0.74: return 'knochen'
        return 'haut'
    else:
        x = c.x / H
        if x < -0.24 and z > 0.15: return 'dunkel' if z > 0.8 else 'holz'                             # Streitkolben: Kopf aus Eisen, Stiel Holz
        if x > 0.24 and 0.14 < z < 0.86: return 'holz' if n.y < -0.4 else 'eisen'                       # Schild: Vorderseite Holz, Rand Eisen
        if z > 0.87 and ax < 0.17: return 'eisen'
        if z < 0.12: return 'dunkel'
        if n.z > 0.6 and z > 0.55 and rnd.random() < 0.85: return 'moos'
        if z < 0.5 and ax < 0.22: return 'lumpen'
        return 'eisen'

STIEL = set()
if NAME == 'moosgrabwaechter':
    lo = [v.co.copy() for v in me.vertices if v.co.x < -0.30 and 0.25 < v.co.z < 0.75]; ko = [v.co.copy() for v in me.vertices if v.co.x < -0.5 and v.co.z > 1.3]
    A_ = sum(lo, Vector()) / max(1, len(lo)); B_ = sum(ko, Vector()) / max(1, len(ko)); d_ = (B_ - A_).normalized(); A_ = A_ - d_ * 0.40
    def dseg(p): d = B_ - A_; t = max(0.0, min(1.0, (p - A_).dot(d) / d.length_squared)); return (p - (A_ + d * t)).length
    for v in me.vertices:
        if dseg(v.co) < 0.07 and v.co.z > 0.0 or (v.co.x < -0.40 and v.co.z < 0.4) or (v.co.x < -0.49 * (H / 2.05) and v.co.z > 0.15 * H): STIEL.add(v.index)
    print('Stiel/Kolben:', len(STIEL), 'Punkte')
vcol = {}
for pg in me.polygons:
    c = pg.center; n = pg.normal; r = region(c, n)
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
if NAME == 'moosgrabwaechter':                                                    # Streitkolben starr an die rechte Hand, Schild starr an den linken Unterarm (sonst verbiegen sie sich)
    for v in me.vertices:
        x = v.co.x / H; z = v.co.z / H
        ziel = 'hand.R' if v.index in STIEL else ('unterarm.L' if (x > 0.24 and 0.14 < z < 0.86) else None)
        if ziel:
            for g in list(v.groups): o.vertex_groups[g.group].remove([v.index])
            o.vertex_groups[ziel].add([v.index], 1.0, 'REPLACE')
bpy.ops.wm.save_as_mainfile(filepath=ZIEL); print('gebaut', NAME, len(me.polygons), 'Flächen')
