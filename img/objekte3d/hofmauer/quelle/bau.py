"""Hofmauer-Baukasten: Umfassungsmauern für Höfe (Bauernhof, Gutshof, Stadthaus, Burghof). Baut alle Teile prozedural, schreibt Texturen, glb und json.
Aufruf:  Blender -b --python bau.py
Einheit: 1 = 1 Feld = 1 m.  Raster: 2 m (eine Geländekachel).  Vorderseite (außen) = -Y in Blender = +Z im glb.
"""
import bpy, bmesh, math, json, os, random
import numpy as np
from mathutils import Vector

D = os.path.dirname(os.path.abspath(__file__))
TEX, TEILE = os.path.join(D, 'texturen'), os.path.join(D, 'teile')
for p in (TEX, TEILE): os.makedirs(p, exist_ok=True)

# ───────────────────────── Farben ─────────────────────────
SLOTS = ['holz', 'holz_dunkel', 'metall', 'kappe', 'akzent', 'dach', 'schatten', 'kante']
GRUND = dict(schatten=(38, 36, 34), holz=(122, 86, 52), holz_dunkel=(80, 56, 36), metall=(96, 100, 108), akzent=(158, 44, 40), dach=(150, 72, 50), block=(32, 16), moos=0.0, putz=None)
VARIANTEN = {
    'grau':        dict(hell=(152, 149, 140), dunkel=(114, 112, 106), fuge=(66, 64, 60), kappe=(168, 164, 154), kante=(172, 168, 158)),
    'sandstein':   dict(hell=(216, 190, 142), dunkel=(186, 156, 110), fuge=(124, 102, 72), kappe=(226, 204, 160), kante=(228, 208, 164)),
    'dunkelstein': dict(hell=(100, 100, 110), dunkel=(74, 74, 84), fuge=(38, 38, 44), schatten=(22, 22, 26), kappe=(70, 70, 80), kante=(124, 124, 134), metall=(72, 74, 82)),
    'rotziegel':   dict(hell=(170, 84, 62), dunkel=(138, 64, 48), fuge=(198, 186, 164), kappe=(196, 176, 146), kante=(196, 176, 146), block=(16, 8)),
    'moosig':      dict(hell=(134, 136, 120), dunkel=(102, 108, 90), fuge=(58, 64, 48), kappe=(112, 128, 90), kante=(150, 152, 134), moos=0.3),
    'verputzt':    dict(hell=(150, 146, 136), dunkel=(122, 118, 110), fuge=(84, 80, 74), putz=(226, 220, 204), kappe=(168, 74, 52), kante=(206, 200, 186)),
    'lehm':        dict(hell=(150, 120, 86), dunkel=(122, 96, 66), fuge=(90, 70, 48), putz=(190, 150, 106), kappe=(186, 160, 96), kante=(170, 140, 100), holz=(108, 80, 54)),
}
for k in VARIANTEN: VARIANTEN[k] = {**GRUND, **VARIANTEN[k]}

def c01(rgb): return np.array(rgb, dtype=float) / 255.0

def mauerwerk(v, seed=3):
    """Kachelbares Mauerwerk, 128 px = 2 m in beide Richtungen."""
    rng = random.Random(seed); W = H = 128; bw, bh = v['block']
    img = np.zeros((H, W, 3)); hell, dunkel, fuge = c01(v['hell']), c01(v['dunkel']), c01(v['fuge'])
    moos = c01((72, 100, 50)); bloecke = []
    for r in range(H // bh):
        start = rng.randrange(0, bw); pos = start; cuts = []
        while pos < start + W:
            cuts.append(pos); pos += rng.choice([bw - bw // 4, bw, bw, bw + bw // 4])
        if start + W - cuts[-1] < bw // 2 and len(cuts) > 1: cuts.pop()
        b = cuts + [start + W]
        y0, y1 = r * bh, (r + 1) * bh
        bloecke += [(y0, y1, a, e) for a, e in zip(b, b[1:])]
        for a, e in zip(b, b[1:]):
            t = rng.random(); c = hell * (1 - t) + dunkel * t; c = c * rng.uniform(0.93, 1.05)
            if v['moos'] and rng.random() < v['moos']: c = c * 0.55 + moos * 0.45
            for xx in range(a, e):
                X = xx % W
                img[y0:y1, X] = c
                img[y0 + 1, X] = np.minimum(c * 1.1, 1)      # obere Kante heller
                img[y1 - 2, X] = c * 0.88                    # untere Kante dunkler
            for X in ((a % W), ((a - 1) % W)) if bw >= 16 else ((a % W),):
                img[y0:y1, X] = fuge
        img[y0, :] = fuge
        if bh >= 12: img[y1 - 1, :] = fuge
    if v['putz']:
        # Putz deckt alles; nur an wenigen Stellen ist er abgeplatzt und ganze Steine schauen durch (blockgenau, nicht rund)
        r = np.random.default_rng(seed + 7); zeige = np.zeros((H, W), bool)
        flecken = [(r.uniform(0, W), r.uniform(0, H), r.uniform(9, 16)) for _ in range(3)]
        for (y0, y1, a0, e0) in bloecke:
            cx, cy = ((a0 + e0) / 2) % W, (y0 + y1) / 2
            for fx, fy, rad in flecken:
                dx = min(abs(cx - fx), W - abs(cx - fx)); dy = min(abs(cy - fy), H - abs(cy - fy))
                if (dx / 1.6) ** 2 + dy ** 2 < rad ** 2:
                    for xx in range(a0 - 1, e0 + 1): zeige[max(0, y0 - 1):min(H, y1 + 1), xx % W] = True
        streif = r.uniform(0.97, 1.02, (1, W, 1)) * r.uniform(0.98, 1.02, (H, W, 1))
        p = c01(v['putz']) * streif
        img = np.where(zeige[..., None], img, p)
    noise = np.random.default_rng(seed).uniform(0.96, 1.03, (H, W, 1))
    return np.clip(img * noise, 0, 1)

def palette(v):
    img = np.zeros((64, 64, 3))
    for i, s in enumerate(SLOTS): img[:, i * 8:(i + 1) * 8] = c01(v[s])
    return img

def bild(name, arr):
    h, w, _ = arr.shape
    im = bpy.data.images.get(name) or bpy.data.images.new(name, w, h, alpha=False)
    rgba = np.concatenate([arr, np.ones((h, w, 1))], axis=2)
    im.pixels.foreach_set(rgba.astype(np.float32).ravel()); im.update(); return im

def texturen():
    for k, v in VARIANTEN.items():
        for art, arr in (('stein', mauerwerk(v)), ('farben', palette(v))):
            im = bild(f'{art}_{k}', arr); im.filepath_raw = os.path.join(TEX, f'{art}_{k}.png'); im.file_format = 'PNG'; im.save()

# ───────────────────────── Material ─────────────────────────
def material(name, im):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.use_backface_culling = True
    N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']
    b.inputs['Roughness'].default_value = 0.95
    for k in ('Specular IOR Level', 'Specular'):
        if k in b.inputs: b.inputs[k].default_value = 0.0
    t = N.new('ShaderNodeTexImage'); t.image = im; t.interpolation = 'Closest'
    va = N.new('ShaderNodeVertexColor'); va.layer_name = 'Col'
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1.0
    L.new(t.outputs['Color'], mx.inputs[6]); L.new(va.outputs['Color'], mx.inputs[7]); L.new(mx.outputs[2], b.inputs['Base Color'])
    return m

# ───────────────────────── Netz-Bauer ─────────────────────────
def newell(p):
    n = Vector((0, 0, 0))
    for i in range(len(p)):
        a, b = p[i], p[(i + 1) % len(p)]
        n.x += (a.y - b.y) * (a.z + b.z); n.y += (a.z - b.z) * (a.x + b.x); n.z += (a.x - b.x) * (a.y + b.y)
    return n.normalized() if n.length > 1e-9 else n

def lnorm(t): return Vector((-t.y, t.x, 0))

class Netz:
    def __init__(s, uv_off=(0, 0)): s.F = []; s.uvo = Vector((uv_off[0], uv_off[1], 0))
    def f(s, pts, slot='stein', shade=1.0, aus=None):
        pts = [Vector(p) for p in pts]
        if aus is not None and newell(pts).dot(Vector(aus)) < 0: pts = pts[::-1]
        s.F.append((pts, slot, shade))

def ao(z): return 0.72 + 0.28 * min(1.0, max(0.0, z / 1.3)) ** 0.7

def objekt(name, netz, mats, ort=(0, 0, 0)):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    uv = bm.loops.layers.uv.new('UVMap'); col = bm.loops.layers.color.new('Col')
    for pts, slot, shade in netz.F:
        vs = [bm.verts.new(p) for p in pts]
        try: fa = bm.faces.new(vs)
        except ValueError: continue
        fa.material_index = 0 if slot == 'stein' else 1
        n = newell(pts); cen = sum(pts, Vector()) / len(pts)
        rnd = random.Random(round(cen.x * 97 + cen.y * 31 + cen.z * 13, 3)).uniform(0.95, 1.03)
        for lp, p in zip(fa.loops, pts):
            if slot == 'stein':
                q = p + netz.uvo
                if abs(n.z) > 0.75: u, v = q.x / 2, q.y / 2
                else:
                    t = Vector((-n.y, n.x, 0)).normalized(); u, v = (q.x * t.x + q.y * t.y) / 2, q.z / 2
            else:
                u, v = (SLOTS.index(slot) + 0.5) / 8, 0.5
            lp[uv].uv = (u, v)
            c = max(0.0, min(1.0, shade * rnd * ao(p.z + ort[2])))
            lp[col] = (c, c, c, 1.0)
    bm.normal_update(); bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method='BEAUTY', ngon_method='EAR_CLIP')
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = False
    for m in mats: me.materials.append(m)
    ob = bpy.data.objects.new(name, me); ob.location = ort; bpy.context.scene.collection.objects.link(ob)
    return ob, len(me.polygons)

P_MAUER = S_MAUER = None  # wird unten gesetzt

def zug(n, path, prof=P_MAUER, shades=S_MAUER, slots=None, skip=()):
    path = [Vector((p[0], p[1], 0)) for p in path]; ms = []
    for k in range(len(path)):
        if k == 0: ms.append(lnorm((path[1] - path[0]).normalized()))
        elif k == len(path) - 1: ms.append(lnorm((path[k] - path[k - 1]).normalized()))
        else:
            n1, n2 = lnorm((path[k] - path[k - 1]).normalized()), lnorm((path[k + 1] - path[k]).normalized())
            ms.append((n1 + n2) / (1 + n1.dot(n2)))
    V = lambda k, i: path[k] + ms[k] * prof[i][0] + Vector((0, 0, prof[i][1]))
    for k in range(len(path) - 1):
        for i in range(len(prof) - 1):
            if i in skip: continue
            n.f([V(k, i), V(k + 1, i), V(k + 1, i + 1), V(k, i + 1)], slots[i] if slots else 'stein', shades[i])
    return lambda k, q, z: path[k] + ms[k] * q + Vector((0, 0, z))

def kasten(n, p, t, s0, s1, q0, q1, z0, z1, slot='stein', shade=1.0, ohne=('unten',)):
    p = Vector((p[0], p[1], 0)); t = Vector((t[0], t[1], 0)).normalized(); l = lnorm(t)
    V = lambda s, q, z: p + t * s + l * q + Vector((0, 0, z))
    F = {'vorn': ([V(s0, q0, z0), V(s1, q0, z0), V(s1, q0, z1), V(s0, q0, z1)], -l, 1.0),
         'hinten': ([V(s0, q1, z0), V(s1, q1, z0), V(s1, q1, z1), V(s0, q1, z1)], l, 0.92),
         'links': ([V(s0, q0, z0), V(s0, q1, z0), V(s0, q1, z1), V(s0, q0, z1)], -t, 0.95),
         'rechts': ([V(s1, q0, z0), V(s1, q1, z0), V(s1, q1, z1), V(s1, q0, z1)], t, 0.95),
         'oben': ([V(s0, q0, z1), V(s1, q0, z1), V(s1, q1, z1), V(s0, q1, z1)], Vector((0, 0, 1)), 1.06),
         'unten': ([V(s0, q0, z0), V(s1, q0, z0), V(s1, q1, z0), V(s0, q1, z0)], Vector((0, 0, -1)), 0.7)}
    for k, (pts, a, sh) in F.items():
        if k not in ohne: n.f(pts, slot, shade * sh, aus=a)

def zinne(n, p, t, s, breit=0.55, q0=-0.62, q1=-0.25, z0=3.45, z1=4.0):
    kasten(n, p, t, s - breit / 2, s + breit / 2, q0, q1, z0, z1)

def deckel(n, V, k, prof, aus, zmin=None, slot='stein', shade=0.95):
    """Stirnfläche des Querschnitts an Pfadpunkt k (optional nur oberhalb zmin)."""
    poly = [(q, z) for q, z in prof]
    if zmin is not None: poly = clip_oben(poly, zmin)
    n.f([V(k, q, z) for q, z in poly], slot, shade, aus=aus)

def clip_oben(poly, h):
    out = []
    for i in range(len(poly)):
        a, b = poly[i], poly[(i + 1) % len(poly)]
        ia, ib = a[1] >= h, b[1] >= h
        if ia: out.append(a)
        if ia != ib:
            t = (h - a[1]) / (b[1] - a[1]); out.append((a[0] + t * (b[0] - a[0]), h))
    return out

def stein_brocken(n, x, y, r, h, dw=0.0):
    """Flacher Schuttbrocken: Viereck-Pyramide mit abgeflachter Kuppe (4 Dreiecke + 2 oben)."""
    w = [dw + i * math.pi / 2 for i in range(4)]
    base = [Vector((x + math.cos(a) * r, y + math.sin(a) * r * 0.75, 0)) for a in w]
    top = [Vector((x + math.cos(a + 0.4) * r * 0.35, y + math.sin(a + 0.4) * r * 0.3, h)) for a in w]
    for i in range(4):
        j = (i + 1) % 4; mid = (base[i] + base[j]) / 2 - Vector((x, y, 0))
        n.f([base[i], base[j], top[j], top[i]], 'stein', 0.9, aus=mid + Vector((0, 0, 0.4)))
    n.f(top, 'stein', 1.0, aus=(0, 0, 1))

# ───────────────────────── Formen ─────────────────────────
# Querschnitt Hofmauer: 0,5 m dick, Mauer bis 2,05 m, Abdeckung mit Überstand und Satteldach bis 2,4 m.
# Die Unterseiten der Abdeckung (Index 1 und 6) werden weggelassen – von oben nie sichtbar.
P_HOF = [(-0.25, 0), (-0.25, 2.05), (-0.32, 2.05), (-0.32, 2.15), (0, 2.4), (0.32, 2.15), (0.32, 2.05), (0.25, 2.05), (0.25, 0)]
S_HOF = [1.0, 0.7, 0.95, 1.06, 1.0, 0.92, 0.7, 0.96]
L_HOF = ['stein', 'kappe', 'kappe', 'kappe', 'kappe', 'kappe', 'kappe', 'stein']
U_HOF = (1, 6)
P_NIED = [(-0.2, 0), (-0.2, 0.88), (-0.25, 0.88), (-0.25, 1.0), (0.25, 1.0), (0.25, 0.88), (0.2, 0.88), (0.2, 0)]
S_NIED = [1.0, 0.7, 0.95, 1.06, 0.92, 0.7, 0.96]
L_NIED = ['stein', 'kante', 'kante', 'kante', 'kante', 'kante', 'stein']
U_NIED = (1, 5)
P_MAUER, S_MAUER = P_HOF, S_HOF

def mauer(n, path, offen=(), prof=P_HOF, sh=S_HOF, sl=L_HOF, un=U_HOF, hoch=0.0):
    """Mauerzug mit geschlossenen Stirnseiten (außer an den Enden in `offen`: 'a' = Anfang, 'e' = Ende)."""
    pr = [(q, z + (hoch if z > 0 else 0)) for q, z in prof]
    V = zug(n, path, pr, sh, sl, skip=un)
    pts = [Vector((p[0], p[1], 0)) for p in path]
    if 'a' not in offen: deckel(n, V, 0, pr, aus=pts[0] - pts[1])
    if 'e' not in offen: deckel(n, V, len(path) - 1, pr, aus=pts[-1] - pts[-2])
    return V

def pfeiler(n, x, y, b=0.64, h=2.45, ueber=0.06, platte=0.1, spitze=0.28, ohne=()):
    """Pfeiler: Schaft (4 Seiten), Deckplatte (4 Seiten), flache Pyramide (4) = 20 Dreiecke."""
    kasten(n, (x, y), (1, 0), -b / 2, b / 2, -b / 2, b / 2, 0, h, 'stein', 1.0, ('unten', 'oben') + tuple(ohne))
    c = b / 2 + ueber
    kasten(n, (x, y), (1, 0), -c, c, -c, c, h, h + platte, 'kappe', 1.0, ('unten', 'oben'))
    top = Vector((x, y, h + platte + spitze)); e = [Vector((x + a * c, y + d * c, h + platte)) for a, d in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    for i in range(4):
        a, b2 = e[i], e[(i + 1) % 4]; n.f([a, b2, top], 'kappe', 1.06 if i in (0, 3) else 0.94, aus=(a + b2) / 2 - Vector((x, y, 0)) + Vector((0, 0, 0.5)))

def kasten_dach(n, x0, x1, y0, y1, z0, z1, slot='kappe'):
    """Satteldach in x-Richtung mit Giebeldreiecken und flacher Unterseite (8 Dreiecke)."""
    ym = (y0 + y1) / 2
    n.f([(x0, y0, z0), (x1, y0, z0), (x1, ym, z1), (x0, ym, z1)], slot, 1.04, aus=(0, -1, 1))
    n.f([(x0, y1, z0), (x1, y1, z0), (x1, ym, z1), (x0, ym, z1)], slot, 0.92, aus=(0, 1, 1))
    n.f([(x0, y0, z0), (x0, y1, z0), (x0, ym, z1)], slot, 0.9, aus=(-1, 0, 0))
    n.f([(x1, y0, z0), (x1, y1, z0), (x1, ym, z1)], slot, 0.9, aus=(1, 0, 0))
    n.f([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)], slot, 0.6, aus=(0, 0, -1))

def fluegel(nm, x, s0, s1, h, oh):
    m = Netz(); kasten(m, (0, 0), (1, 0), s0, s1, -0.04, 0.04, 0, h, 'holz', 1.0, oh)
    for z0 in (0.35, h - 0.5):
        m.f([(s0 + 0.03, -0.05, z0), (s1 - 0.03, -0.05, z0), (s1 - 0.03, -0.05, z0 + 0.1), (s0 + 0.03, -0.05, z0 + 0.1)], 'holz_dunkel', 1.0, aus=(0, -1, 0))
    return (nm, m, (x, 0, 0))

# ───────────────────────── Teile ─────────────────────────
TEILE_INFO = {}
def teil(name, kacheln, anschluesse, kollision, text):
    def deco(fn):
        TEILE_INFO[name] = dict(fn=fn, kacheln=kacheln, anschluesse=anschluesse, kollision=kollision, text=text); return fn
    return deco

@teil('hofmauer_gerade', [1, 1], [[-1, 0], [1, 0]], [-1, -0.32, 2, 0.64], 'Gerades Stück, 2 m, Stirnseiten geschlossen (steht auch allein)')
def _gerade(o):
    n = Netz(); mauer(n, [(-1, 0), (1, 0)]); return [('hofmauer_gerade', n, (0, 0, 0))]

@teil('hofmauer_lang', [2, 1], [[-2, 0], [2, 0]], [-2, -0.32, 4, 0.64], 'Gerades Stück über zwei Kacheln (4 m) – gleich viele Dreiecke wie ein kurzes')
def _lang(o):
    n = Netz(uv_off=(1, 0)); mauer(n, [(-2, 0), (2, 0)]); return [('hofmauer_lang', n, (0, 0, 0))]

@teil('hofmauer_ecke', [1, 1], [[1, 0], [0, 1]], [-0.32, -0.32, 1.32, 1.32], 'Ecke, Schenkel nach +x und +y (innen wie außen gleich)')
def _ecke(o):
    n = Netz(); mauer(n, [(0, 1), (0, 0), (1, 0)]); return [('hofmauer_ecke', n, (0, 0, 0))]

@teil('hofmauer_t', [1, 1], [[-1, 0], [1, 0], [0, 1]], [-1, -0.32, 2, 1.32], 'T-Stück, Abzweig nach +y')
def _t(o):
    n = Netz(); mauer(n, [(-1, 0), (1, 0)]); mauer(n, [(0, 0), (0, 1)], offen=('a',)); return [('hofmauer_t', n, (0, 0, 0))]

@teil('hofmauer_ende', [1, 1], [[-1, 0]], [-1, -0.38, 1.38, 0.76], 'Mauerende mit Pfeiler')
def _ende(o):
    n = Netz(); mauer(n, [(-1, 0), (-0.2, 0)], offen=('e',)); pfeiler(n, 0, 0); return [('hofmauer_ende', n, (0, 0, 0))]

@teil('pfeiler', [0, 0], [], [-0.38, -0.38, 0.76, 0.76], 'Einzelpfeiler (0,64 m, 2,8 m hoch): auf jede Kachelkante oder Ecke setzen, verdeckt Stöße')
def _pfeiler(o):
    n = Netz(); pfeiler(n, 0, 0); return [('pfeiler', n, (0, 0, 0))]

@teil('tor_holz', [2, 1], [[-2, 0], [2, 0]], [-2.06, -0.38, 4.12, 0.76], 'Hoftor über zwei Kacheln: zwei Pfeiler, Sturz mit Ziegeldach, zwei Holzflügel (Knoten tor.links / tor.rechts, Scharnier im Ursprung)')
def _tor(o):
    n = Netz(uv_off=(1, 0))
    for s in (-1, 1):
        kasten(n, (0, 0), (1, 0), *sorted((s * 1.4, s * 2.06)), -0.33, 0.33, 0, 2.55, 'stein', 1.0, ('unten', 'oben'))
    for y, a in ((-0.2, -1), (0.2, 1)):
        n.f([(-1.4, y, 2.3), (1.4, y, 2.3), (1.4, y, 2.55), (-1.4, y, 2.55)], 'holz_dunkel', 1.0, aus=(0, a, 0))
    n.f([(-1.4, -0.2, 2.3), (1.4, -0.2, 2.3), (1.4, 0.2, 2.3), (-1.4, 0.2, 2.3)], 'holz_dunkel', 0.6, aus=(0, 0, -1))
    kasten_dach(n, -2.2, 2.2, -0.55, 0.55, 2.55, 3.05)
    return [('tor_holz', n, (0, 0, 0)), fluegel('tor.links', -1.4, 0.0, 1.38, 2.1, ('unten', 'links')), fluegel('tor.rechts', 1.4, -1.38, 0.0, 2.1, ('unten', 'rechts'))]

@teil('pforte', [1, 1], [[-1, 0], [1, 0]], [-1, -0.32, 2, 0.64], 'Mauerstück mit kleiner Tür (0,9 × 1,9 m, Knoten pforte.tuer)')
def _pforte(o):
    n = Netz(); X0, X1, HT, H = -0.45, 0.45, 1.9, 2.05
    for y, a in ((-0.25, -1), (0.25, 1)):
        n.f([(-1, y, 0), (X0, y, 0), (X0, y, HT), (X1, y, HT), (X1, y, 0), (1, y, 0), (1, y, H), (-1, y, H)], 'stein', 1.0 if a < 0 else 0.96, aus=(0, a, 0))
    n.f([(X0, -0.25, 0), (X0, 0.25, 0), (X0, 0.25, HT), (X0, -0.25, HT)], 'stein', 0.75, aus=(1, 0, 0))
    n.f([(X1, -0.25, 0), (X1, 0.25, 0), (X1, 0.25, HT), (X1, -0.25, HT)], 'stein', 0.75, aus=(-1, 0, 0))
    n.f([(X0, -0.25, HT), (X1, -0.25, HT), (X1, 0.25, HT), (X0, 0.25, HT)], 'stein', 0.6, aus=(0, 0, -1))
    V = zug(n, [(-1, 0), (1, 0)], P_HOF, S_HOF, L_HOF, skip=U_HOF + (0, 7))
    deckel(n, V, 0, P_HOF, aus=(-1, 0, 0)); deckel(n, V, 1, P_HOF, aus=(1, 0, 0))
    n.f([(X0 - 0.08, -0.255, HT), (X1 + 0.08, -0.255, HT), (X1 + 0.08, -0.255, HT + 0.14), (X0 - 0.08, -0.255, HT + 0.14)], 'holz_dunkel', 1.0, aus=(0, -1, 0))
    t = Netz(); kasten(t, (0, 0), (1, 0), 0.0, 0.88, -0.04, 0.04, 0, 1.88, 'holz', 1.0, ('unten', 'oben', 'links'))
    t.f([(0.62, -0.05, 0.9), (0.72, -0.05, 0.9), (0.72, -0.05, 1.0), (0.62, -0.05, 1.0)], 'metall', 1.0, aus=(0, -1, 0))
    return [('pforte', n, (0, 0, 0)), ('pforte.tuer', t, (X0 + 0.01, 0, 0))]

@teil('durchgang', [1, 1], [[-1, 0], [1, 0]], [-1, -0.32, 2, 0.64], 'Offener Durchgang (1,1 m) zwischen zwei Pfeilern')
def _durchgang(o):
    n = Netz()
    for x in (-0.775, 0.775): pfeiler(n, x, 0, b=0.45, h=2.45)
    return [('durchgang', n, (0, 0, 0))]

@teil('niedrig', [1, 1], [[-1, 0], [1, 0]], [-1, -0.25, 2, 0.5], 'Gartenmauer, 1 m hoch, 0,4 m dick, Abdeckplatte; Stirnseiten geschlossen')
def _niedrig(o):
    n = Netz(); mauer(n, [(-1, 0), (1, 0)], prof=P_NIED, sh=S_NIED, sl=L_NIED, un=U_NIED); return [('niedrig', n, (0, 0, 0))]

@teil('kaputt', [1, 1], [[-1, 0], [1, 0]], [-1, -0.25, 2, 0.5], 'Eingestürztes Stück mit gezackter Bruchkante und Schutt')
def _kaputt(o):
    n = Netz(); H = 2.05
    X = [-1, -0.7, -0.45, -0.15, 0.12, 0.4, 0.68, 1]
    hf = [H, 1.75, 1.05, 1.3, 0.55, 0.95, 1.6, H]; hb = [H, 1.6, 1.2, 0.95, 0.7, 1.15, 1.45, H]
    for y, hs, a in ((-0.25, hf, -1), (0.25, hb, 1)):
        n.f([(-1, y, 0), (1, y, 0)] + [(X[i], y, hs[i]) for i in range(len(X) - 1, -1, -1)], 'stein', 1.0 if a < 0 else 0.96, aus=(0, a, 0))
    for i in range(len(X) - 1):
        n.f([(X[i], -0.25, hf[i]), (X[i + 1], -0.25, hf[i + 1]), (X[i + 1], 0.25, hb[i + 1]), (X[i], 0.25, hb[i])], 'stein', 0.82, aus=(0, 0, 1))
    for x, a in ((-1, -1), (1, 1)):
        n.f([(x, -0.25, 0), (x, 0.25, 0), (x, 0.25, H), (x, -0.25, H)], 'stein', 0.9, aus=(a, 0, 0))
    stein_brocken(n, -0.05, -0.62, 0.36, 0.26, 0.3); stein_brocken(n, 0.45, -0.55, 0.26, 0.2, 1.1)
    return [('kaputt', n, (0, 0, 0))]

@teil('stufe', [1, 1], [[-1, 0], [1, 0]], [-1, -0.32, 2, 0.64], 'Stufe für Hanglagen: rechte Hälfte 0,5 m höher – das nächste Stück rechts 0,5 m höher setzen')
def _stufe(o):
    n = Netz(); mauer(n, [(-1, 0), (0, 0)], offen=('e',)); mauer(n, [(0, 0), (1, 0)], hoch=0.5)
    return [('stufe', n, (0, 0, 0))]

@teil('zaun_aufsatz', [1, 1], [], None, 'Holzlattenzaun als Aufsatz: gleiche Kachel und Drehung wie „niedrig“ (sitzt auf 1,0 m)')
def _zaun(o):
    n = Netz(); z0 = 1.0
    for i in range(5):
        x = -0.8 + 0.4 * i; b = 0.075
        poly = [(x - b, 0, z0), (x + b, 0, z0), (x + b, 0, z0 + 0.7), (x, 0, z0 + 0.82), (x - b, 0, z0 + 0.7)]
        n.f([(a, -0.02, c) for a, _, c in poly], 'holz', 1.0, aus=(0, -1, 0)); n.f([(a, 0.02, c) for a, _, c in poly], 'holz', 0.9, aus=(0, 1, 0))
    for z in (z0 + 0.15, z0 + 0.5):
        for y, a in ((-0.045, -1), (0.045, 1)):
            n.f([(-1, y, z), (1, y, z), (1, y, z + 0.08), (-1, y, z + 0.08)], 'holz_dunkel', 1.0, aus=(0, a, 0))
    return [('zaun_aufsatz', n, (0, 0, 0))]

# ───────────────────────── Ausgabe ─────────────────────────
def leeren():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    texturen()
    mats = [material('stein', bpy.data.images['stein_grau']), material('farben', bpy.data.images['farben_grau'])]
    # die eingebetteten Bilder heißen im glb „stein“ und „farben“ (faerben.py tauscht sie)
    bpy.data.images['stein_grau'].name = 'stein'; bpy.data.images['farben_grau'].name = 'farben'
    for im in (bpy.data.images['stein'], bpy.data.images['farben']): im.pack()
    uebersicht = {}
    for name, info in TEILE_INFO.items():
        leeren()
        teile = info['fn'](None); obs = []; tris = {}
        for nm, netz, ort in teile:
            ob, t = objekt(nm, netz, mats, ort); obs.append(ob); tris[nm] = t
        bpy.ops.object.select_all(action='DESELECT')
        for ob in obs: ob.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]
        pfad = os.path.join(TEILE, name + '.glb')
        bpy.ops.export_scene.gltf(filepath=pfad, export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
                                  export_materials='EXPORT', export_vertex_color='MATERIAL', export_image_format='AUTO',
                                  export_animations=False, export_extras=False)
        summe = sum(tris.values())
        j = dict(name=name, beschreibung=info['text'], dreiecke=summe, dreiecke_je_knoten=tris,
                 einheit='1 = 1 Feld = 1 m', raster_m=2, kacheln=info['kacheln'],
                 koordinaten='Blender: x rechts, y nach innen/hinten, z oben. Im glb (Y oben): x, y=z, z=-y. Vorderseite/außen (Zinnen) = -Y Blender = +Z glb.',
                 ursprung='Mitte der Grundfläche auf dem Boden' if info['kacheln'] != [2, 1] else 'auf der Kachelgrenze zwischen den beiden Kacheln, Boden',
                 anschluesse=[dict(punkt=a, hinweis='offenes Mauerende auf der Kachelkante') for a in info['anschluesse']],
                 kollision=None if info['kollision'] is None else dict(art='rechteck', x=info['kollision'][0], y=info['kollision'][1], b=info['kollision'][2], h=info['kollision'][3], hinweis='Blender-Koordinaten in Feldern'),
                 materialien=dict(stein='kachelndes Mauerwerk, 128 px = 2 m, Bild „stein“', farben='Farbtafel 8 Spalten, Bild „farben“: ' + ', '.join(SLOTS)),
                 knoten=[t[0] for t in teile])
        if name == 'tor_holz': j['animation'] = dict(tor_links='Drehung um die Hochachse am Ursprung (Scharnier), auf -90° öffnen', tor_rechts='auf +90°')
        if name == 'pforte': j['animation'] = dict(pforte_tuer='Drehung um die Hochachse am Ursprung (Scharnier links)')
        json.dump(j, open(os.path.join(TEILE, name + '.json'), 'w'), ensure_ascii=False, indent=1)
        uebersicht[name] = summe; print('TEIL', name, summe, tris)
    json.dump(uebersicht, open(os.path.join(D, 'dreiecke.json'), 'w'), indent=1)

main()
