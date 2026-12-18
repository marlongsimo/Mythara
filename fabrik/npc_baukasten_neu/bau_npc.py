"""Neuer NPC-Baukasten: baut einen NPC aus einem Rezept auf dem Meshy-Grundkörper (vorlage/NPC_Basis.glb).
  Blender -b --python bau_npc.py -- <rezepte.json> <name> <ziel.blend>
Kleidung entsteht aus dem Körper selbst: die Flächen der bedeckten Zonen werden kopiert und entlang der Normalen nach außen
geschoben (gleiche Gewichte -> sitzt automatisch auf Mann und Frau). Saum, Kragen und Manschetten sind echte Schnitte
(bisect) im Körper; die Haut darunter wird gelöscht und der Rand mit einer Wand zum Körper geschlossen.
"""
import bpy, bmesh, sys, os, math, json, random
ORD = os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('--python') + 1])) if '--python' in sys.argv else os.getcwd()
A_ = sys.argv[sys.argv.index('--') + 1:]; REZ = json.load(open(A_[0]))[A_[1]]; ZIEL = os.path.abspath(A_[2]); NAME = A_[1]
exec(open(os.path.join(ORD, '_werkzeug.py')).read())
exec(open(os.path.join(ORD, '_skelett.py')).read())
exec(open(os.path.join(ORD, '_koerper.py')).read())
ORDNER = os.path.dirname(ZIEL)
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
random.seed(sum(map(ord, NAME)))
V = lambda x, y, z: Vector((x, y, z))

# ------------------------------------------------------------------ Farben ------------------------------------------------------------------
HAUT = [(0.96, 0.82, 0.70), (0.90, 0.72, 0.58), (0.80, 0.60, 0.45), (0.66, 0.46, 0.32), (0.50, 0.34, 0.23), (0.36, 0.24, 0.17)]
def hexrgb(h):
    if isinstance(h, (list, tuple)): return tuple(h)
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
def dunkler(c, f=0.62): return tuple(x * f for x in c)
PAL = {}
def platz(n, c): PAL[n] = c; PAL[n + '_d'] = dunkler(c); return n
platz('haut', HAUT[REZ.get('haut', 1)]); PAL['haut_d'] = dunkler(PAL['haut'], 0.8)
platz('haar', hexrgb(REZ.get('haarfarbe', '#4a3020'))); platz('auge', hexrgb(REZ.get('augen', '#2a2a30')))
PAL['schatten'] = (0.08, 0.06, 0.06); PAL['mund'] = dunkler(PAL['haut'], 0.55); PAL['weiss'] = (0.92, 0.9, 0.86)
STANDARD = {'farbe1': '#7a6a55', 'farbe2': '#c8b890', 'farbe3': '#4a3a2a', 'leder': '#5a3a22', 'metall': '#b8b0a0'}
FARBE = {}

# ------------------------------------------------------------------ Grundkörper ------------------------------------------------------------------
FRAU = REZ.get('koerper', 'mann') == 'frau'
ROH, G = lade_koerper(FRAU)
HOEHE = G['X']['hoehe'].z; M = G['L']['huefte'].z / 0.96                           # Massstab (Mann = 1)
HU = G['L']['huefte'].z; SCH = G['L']['schulter'].z; KX = G['X']['kopf']
Z = dict(bund=HU + 0.075 * M, saum=HU + 0.015 * M, kragen=SCH + 0.05 * M, auge=G['X']['auge'].z, mund=G['X']['mund'].z, kinn=G['X']['kinn'].z)
TORSO = {'becken', 'bauch', 'brust', 'hals', 'schulter'}; ARM = {'oberarm', 'unterarm', 'hand', 'finger_a', 'daumen'}
BEIN = {'oberschenkel', 'unterschenkel', 'fuss', 'zehen'}; RUMPF_HUEFTE = TORSO | {'oberschenkel'}
def kette(S, art):
    J = G[S]
    if art == 'arm': return [J['schulter'], J['ellbogen'], J['handgelenk'], J['hand'] + (J['hand'] - J['handgelenk']).normalized() * 0.1 * M]
    return [J['huefte'], J['knie'], J['knoechel'], J['zehenspitze']]
KETTE = {(S, a): kette(S, a) for S in 'LR' for a in ('arm', 'bein')}
def kette_s(c, K):
    best = (1e9, 0.0)
    for i in range(3):
        a, b = K[i], K[i + 1]; d = b - a; t = max(0.0, min(1.0, (c - a).dot(d) / d.length_squared))
        dist = (a + d * t - c).length
        if dist < best[0]: best = (dist, i + t)
    return best[1]
def kette_pkt(K, s):
    i = min(int(s), 2); t = s - i; return K[i].lerp(K[i + 1], t), (K[i + 1] - K[i]).normalized()

bm = bmesh.new(); bm.from_mesh(ROH.data); DL = bm.verts.layers.deform.verify()
GN = {g.index: g.name for g in ROH.vertex_groups}
def vgew(v): return {GN[k]: x for k, x in v[DL].items() if x > 0}
def fgew(f):
    t = {}
    for v in f.verts:
        for n, x in vgew(v).items(): t[n] = t.get(n, 0) + x
    return t
def zone(f):
    t = fgew(f); n = max(t, key=t.get) if t else 'bauch'; b = n.split('.')[0]; return b, (n[-1] if n[-2:] in ('.L', '.R') else ('L' if f.calc_center_median().x >= 0 else 'R'))
def mitte(f): return f.calc_center_median()

# ------------------------------------------------------------------ Schnitte ------------------------------------------------------------------
def schnitt(co, no, auswahl):
    fs = [f for f in bm.faces if auswahl(f)]
    if not fs: return
    es = {e for f in fs for e in f.edges}; vs = {v for f in fs for v in f.verts}
    for v in vs:                                                     # Punkte nahe der Ebene auf die Ebene ziehen -> keine Splitter
        d = (v.co - co).dot(no)
        if abs(d) < SNAP: v.co -= no * d
    bmesh.ops.bisect_plane(bm, geom=fs + list(es) + list(vs), plane_co=co, plane_no=no, dist=1e-6)
SNAP = 0.022
def ebene_glied(S, art, s0): return kette_pkt(KETTE[S, art], s0)
def schnitt_glied(art, s0, breite=0.6):
    for S in 'LR':
        co, no = ebene_glied(S, art, s0); zon = (ARM | {'schulter'}) if art == 'arm' else BEIN
        def ausw(f, S=S):
            b, s_ = zone(f); c = mitte(f); return b in zon and s_ == S and abs(kette_s(c, KETTE[S, art]) - s0) < breite and (c - co).length < 0.17 * M
        schnitt(co, no, ausw)
def schnitt_z(z0, zonen=RUMPF_HUEFTE, xmax=0.34):
    schnitt(V(0, 0, z0), V(0, 0, 1), lambda f: zone(f)[0] in zonen and abs(mitte(f).z - z0) < 0.2 and abs(mitte(f).x) < xmax)
def schnitt_ebene(co, no, zonen, extra=lambda f: True):
    schnitt(co, no, lambda f: zone(f)[0] in zonen and extra(f))
# Haaransatz / Kopfbedeckungen: schräge Ebene von der Stirn (vorn) zum Nacken (hinten)
KOPF_V = [v.co for v in bm.verts if 'kopf' in vgew(v) and vgew(v)['kopf'] > 0.5]
KY0, KY1 = min(p.y for p in KOPF_V), max(p.y for p in KOPF_V); KRX = max(abs(p.x) for p in KOPF_V); KTOP = max(p.z for p in KOPF_V)
KYM = (KY0 + KY1) / 2
def ebene_kopf(z_vorn, z_hinten):
    F = V(0, KY0, z_vorn); Bk = V(0, KY1, z_hinten); d = Bk - F; n = Vector((0, -d.z, d.y)).normalized()
    if n.z < 0: n = -n
    return F, n
def ueber(c, eb): return (c - eb[0]).dot(eb[1]) > 0

# ------------------------------------------------------------------ Bausteine ------------------------------------------------------------------
# Jeder Baustein: f(ti, f, phase). phase 'schnitt' setzt seine Schnitte, phase 'bau' baut und gibt verdeckte Körperflächen zurück.
SCHALEN = {}; VERDECKT_F = set(); VERDECKT = set(); ANKER = {}; OK_F = set()
def ok_ab(n0): OK_F.update(range(n0, len(B.f)))
def huelle(fs, off, col, rand='wand', lippe=None, ohne_wand=None):
    """Kopie der Körperflächen fs, entlang der Normalen um off verschoben. lippe: {vi: extra} für Säume. Rand mit Wand zum Körper."""
    vm = {}; n0 = len(B.f)
    def nv(vi):
        if vi not in vm:
            v = BV[vi]; o_ = off + (lippe.get(vi, 0.0) if lippe else 0.0)
            vm[vi] = B.p(v.co + NRM[vi] * o_, W[vi])
        return vm[vi]
    for fi in fs:
        f = BF[fi]; B.flaeche([nv(v.index) for v in f.verts], col(f) if callable(col) else col); SCHALEN.setdefault(fi, []).append((off, len(B.f) - 1, frozenset(fs)))
    wc = rand if rand != 'wand' else (col if isinstance(col, str) else None)
    for fi in fs:
        f = BF[fi]
        for l in f.loops:
            if any(lf.index in fs for lf in l.edge.link_faces if lf.index != fi): continue
            a, b = l.vert.index, l.link_loop_next.vert.index
            if ohne_wand and ohne_wand(a, b): continue
            B.flaeche((a, b, vm[b], vm[a]), wc or col(f))
    VERDECKT_F.update(fs); ok_ab(n0); return vm
def flaechen(pred): return {f.index for f in BF if pred(f)}
def im_rumpf(f, z0, z1, zonen=RUMPF_HUEFTE):
    b, _ = zone(f); c = mitte(f); return b in zonen and z0 <= c.z <= z1
def nahe(f, S, art, s0):                                        # Fläche liegt rumpfseitig der Gliedebene s0
    b, s_ = zone(f); c = mitte(f); K = KETTE[s_, art]; sk = kette_s(c, K)
    if abs(sk - s0) < 0.6:
        co, no = ebene_glied(s_, art, s0); return (c - co).dot(no) < 0
    return sk < s0
def auf_ebene(vi, co, no): return abs((BV[vi].co - co).dot(no)) < 1e-4
def lippe_z(fs, z0, extra):
    return {v.index: extra for fi in fs for v in BF[fi].verts if abs(v.co.z - z0) < 1e-4}
def lippe_glied(fs, art, s0, extra):
    d = {}
    for fi in fs:
        for v in BF[fi].verts:
            S = 'L' if v.co.x >= 0 else 'R'; co, no = ebene_glied(S, art, s0)
            if auf_ebene(v.index, co, no): d[v.index] = extra
    return d

def oberteil(ti, f, phase, lang=True, saum=None, kragen=True, off=0.012):
    s_arm = 1.86 if lang else 0.55; z_s = saum if saum else Z['saum']; z_k = Z['kragen']
    if phase == 'schnitt':
        schnitt_z(z_s); schnitt_z(z_k, {'hals', 'brust', 'schulter'}, 0.14); schnitt_glied('arm', s_arm)
        return
    c1, c2 = f('farbe1'), f('farbe2')
    fs = flaechen(lambda F: (zone(F)[0] in RUMPF_HUEFTE and mitte(F).z >= z_s and (mitte(F).z <= z_k or abs(mitte(F).x) >= 0.14 * M))
                  or (zone(F)[0] in {'oberarm', 'unterarm'} and nahe(F, None, 'arm', s_arm)))
    def col(F):
        c = mitte(F)
        if zone(F)[0] in {'oberarm', 'unterarm'} and not nahe(F, None, 'arm', s_arm - 0.09): return c2
        return c1
    lip = {**lippe_glied(fs, 'arm', s_arm, 0.008), **(lippe_z(fs, z_k, 0.01) if kragen else {})}
    ohne = (lambda a, b: abs(BV[a].co.z - z_s) < 1e-4 and abs(BV[b].co.z - z_s) < 1e-4) if saum else None
    vm = huelle(fs, off, col, rand=c2, lippe=lip, ohne_wand=ohne)
    if saum: ANKER['oberteil'] = vm
    return {'rumpf', 'oberarm'} | ({'unterarm'} if lang else set())
SCHUHWERK = {'stiefel': 1.42, 'schuhe': 1.9}
def hose(ti, f, phase):
    fw = [SCHUHWERK[t] for t, _ in REZ['teile'] if t in SCHUHWERK]
    s_b = min(fw) + 0.12 if fw else 1.86
    if phase == 'schnitt':
        schnitt_z(Z['bund'])
        if not fw: schnitt_glied('bein', s_b)
        return
    fs = flaechen(lambda F: (zone(F)[0] in TORSO and mitte(F).z <= Z['bund']) or (zone(F)[0] in BEIN and nahe(F, None, 'bein', s_b)))
    if fw: fs = {fi for fi in fs if zone(BF[fi])[0] in TORSO or kette_s(mitte(BF[fi]), KETTE[zone(BF[fi])[1], 'bein']) < s_b}
    ohne = (lambda a, b: zone_v(BV[a]) in BEIN and zone_v(BV[b]) in BEIN and kette_s(BV[a].co, KETTE['L' if BV[a].co.x >= 0 else 'R', 'bein']) > s_b - 0.25) if fw else None
    huelle(fs, 0.008, f('farbe1'), rand=f('farbe1') + '_d', lippe=None if fw else lippe_glied(fs, 'bein', s_b, 0.006), ohne_wand=ohne)
    return {'oberschenkel', 'unterschenkel'}
def stiefel(ti, f, phase):
    s0 = 1.42
    if phase == 'schnitt': schnitt_glied('bein', s0); return
    fs = flaechen(lambda F: zone(F)[0] in BEIN and not nahe(F, None, 'bein', s0))
    c1 = f('leder')
    huelle(fs, 0.018, lambda F: c1 + '_d' if nahe(F, None, 'bein', s0 + 0.09) else c1, rand=c1 + '_d', lippe=lippe_glied(fs, 'bein', s0, 0.012))
    return {'fuss'}
def schuhe(ti, f, phase):
    s0 = 1.9
    if phase == 'schnitt': schnitt_glied('bein', s0); return
    fs = flaechen(lambda F: zone(F)[0] in BEIN and not nahe(F, None, 'bein', s0))
    huelle(fs, 0.013, f('leder'), rand=f('leder') + '_d'); return {'fuss'}
def weste(ti, f, phase):
    z0, z1 = Z['bund'] - 0.03 * M, Z['kragen'] - 0.035 * M
    if phase == 'schnitt': schnitt_z(z0); schnitt_z(z1, {'brust', 'bauch', 'hals'}, 0.3); return
    fs = flaechen(lambda F: im_rumpf(F, z0, z1, {'becken', 'bauch', 'brust'}))
    c1 = f('farbe1'); huelle(fs, 0.024, c1, rand=c1 + '_d')
    for j in range(3):                                            # Knöpfe
        zz = z0 + (z1 - z0) * (0.22 + 0.26 * j); y = vorne_y(zz, 0.03) + 0.002
        kiste(V(0.0, y, zz), 0.022 * M, 0.012, 0.022 * M, f('metall'), wrumpf(zz))
    return set()
def guertel(ti, f, phase):
    z0, z1 = Z['bund'] - 0.028 * M, Z['bund'] + 0.022 * M
    if phase == 'schnitt': schnitt_z(Z['bund']); return
    lp = bund_ring(); C0 = lp[1]; c1 = f('leder'); oben, unten = [], []
    for v in lp[0]:
        r = v.co - C0; r.z = 0; r = r.normalized() * 0.034 + NRM[v.index] * 0.0
        oben.append(B.p(V(v.co.x, v.co.y, z1) + r, W[v.index])); unten.append(B.p(V(v.co.x, v.co.y, z0) + r * 1.25, W[v.index]))
    n = len(oben)
    for j in range(n):
        k = (j + 1) % n; quad_aussen((oben[j], oben[k], unten[k], unten[j]), C0, c1)
        quad_oben((lp[0][j].index, lp[0][k].index, oben[k], oben[j]), c1 + '_d')
    y = vorne_y((z0 + z1) / 2, 0.06) - 0.008
    kiste(V(0, y, (z0 + z1) / 2), 0.05 * M, 0.014, 0.045 * M, f('metall'), wrumpf(Z['bund']))
    return set()
def armbaender(ti, f, phase):
    if phase == 'schnitt': return
    c1 = f('leder')
    for S in 'LR':
        K = KETTE[S, 'arm']; ri = []
        for s0 in (1.55, 1.70, 1.86):
            p, d = kette_pkt(K, s0)
            r = max([((v.co - p) - d * (v.co - p).dot(d)).length for v in BV if zone_v(v) in {'unterarm', 'hand'} and abs((v.co - p).dot(d)) < 0.03] or [0.04])
            ri.append((p, r + 0.016, r + 0.016, mische((0.6, g('unterarm', S)), (0.4, g('hand', S))) if s0 > 1.8 else g('unterarm', S)))
        rohr(ri, 6, c1, rund=False, kappe=(False, False), hint=V(0, -1, 0), cols=[c1, c1 + '_d'])
    return set()

# Röcke: Ringe vom Bund abwärts, gewichtet auf becken -> rock_v / rock_h
def koerper_weite(z0, dz=0.05):
    ps = [v.co for v in BV if abs(v.co.z - z0) < dz and zone_v(v) not in ARM]
    return (max(abs(p.x) for p in ps), min(p.y for p in ps), max(p.y for p in ps)) if ps else (0.2, -0.12, 0.12)
def bund_ring():
    z0 = Z['bund']; loop = [v for v in BV if abs(v.co.z - z0) < 1e-4 and any(zone(lf)[0] in RUMPF_HUEFTE for lf in v.link_faces) and abs(v.co.x) < 0.3]
    C0 = sum((v.co for v in loop), Vector()) / len(loop); C0.z = z0
    loop.sort(key=lambda v: math.atan2(v.co.y - C0.y, v.co.x - C0.x)); return loop, C0
def zone_v(v):
    w = vgew(v); n = max(w, key=w.get) if w else 'bauch'; return n.split('.')[0]
def vorne_y(z0, xmax=0.08):
    ps = [p for p in B.v if abs(p.z - z0) < 0.04 and abs(p.x) < xmax]
    return min(p.y for p in ps) if ps else -0.12
def hinten_y(z0, xmax=0.08):
    ps = [p for p in B.v if abs(p.z - z0) < 0.04 and abs(p.x) < xmax]
    return max(p.y for p in ps) if ps else 0.12
def oben_z(x0):
    ps = [p for p in B.v if abs(p.x - x0) < 0.025 and abs(p.y) < 0.05 and SCH - 0.1 < p.z < SCH + 0.12]
    return max(p.z for p in ps) if ps else SCH + 0.06
def wrumpf(z0):
    a = max(0.0, min(1.0, (z0 - (HU + 0.1 * M)) / (0.25 * M))); b = max(0.0, min(1.0, (z0 - (HU + 0.3 * M)) / (0.2 * M)))
    return mische((1 - a, g('becken')), (a * (1 - b), g('bauch')), (b, g('brust')))
def rock_bau(f, lang=True, z_unten=None, anker=None, off=0.026):
    z0 = Z['bund']; zl = G['L']['knoechel'].z + 0.07 * M
    zu = z_unten if z_unten is not None else (zl if lang else G['L']['knie'].z - 0.04 * M)
    loop = [v for v in BV if abs(v.co.z - z0) < 1e-4 and any(zone(lf)[0] in RUMPF_HUEFTE for lf in v.link_faces) and abs(v.co.x) < 0.3]
    C0 = sum((v.co for v in loop), Vector()) / len(loop); C0.z = z0
    loop.sort(key=lambda v: math.atan2(v.co.y - C0.y, v.co.x - C0.x))
    if anker: r0 = [anker[v.index] for v in loop]
    else: r0 = [B.p(v.co + NRM[v.index] * off, W[v.index]) for v in loop]
    P0 = [B.v[i] for i in r0]
    rx0 = max(abs(p.x - C0.x) for p in P0); ry0 = max(abs(p.y - C0.y) for p in P0)
    def rock_w(p):
        t = max(0.0, min(1.0, (z0 - p.z) / (z0 - zl))); vh = 'rock_v' if p.y < C0.y else 'rock_h'; s_ = max(0.0, min(1.0, abs(p.y - C0.y) / (ry0 * 1.2)))
        return mische((1 - t, g('becken')), (t * s_, g(vh)), (t * (1 - s_) * 0.5, g('rock_v')), (t * (1 - s_) * 0.5, g('rock_h')))
    zs = [z for z in (HU - 0.05 * M, (HU + G['L']['knie'].z) / 2 - 0.05 * M, G['L']['knie'].z) if z > zu + 0.08] + [zu + 0.05 * M, zu]
    ringe = [r0]; RX, RY = rx0, ry0
    for k, zz in enumerate(zs):
        bx, by0, by1 = koerper_weite(zz, 0.06)
        RX = max(RX * 1.03, bx + 0.045); RY = max(RY * 1.03, max(-by0, by1) + 0.04)
        if k == len(zs) - 1 or k == len(zs) - 2: RX, RY = RX * 1.04, RY * 1.04
        r = []
        for p in P0:
            q = V(C0.x + (p.x - C0.x) / rx0 * RX, C0.y + (p.y - C0.y) / ry0 * RY, zz); r.append(B.p(q, rock_w(q)))
        ringe.append(r)
    n = len(loop); c1, c2 = f('farbe1'), f('farbe2')
    for k in range(len(ringe) - 1):
        for j in range(n):
            a, b = ringe[k][j], ringe[k][(j + 1) % n]; c, d = ringe[k + 1][(j + 1) % n], ringe[k + 1][j]
            quad_aussen((a, b, c, d), C0, c2 if k == len(ringe) - 2 else c1)
    if not anker:                                                  # Bund: Wand zum Körper
        for j in range(n):
            a, b = loop[j].index, loop[(j + 1) % n].index; quad_oben((a, b, r0[(j + 1) % n], r0[j]), c1 + '_d')
    if lang:
        VERDECKT_F.update(flaechen(lambda F: (zone(F)[0] in TORSO and mitte(F).z < z0) or (zone(F)[0] in BEIN and nahe(F, None, 'bein', 1.8))))
    else:
        VERDECKT_F.update(flaechen(lambda F: zone(F)[0] in TORSO and mitte(F).z < z0))
    ROCK['ry'] = RY; ROCK['C'] = C0
    return {'oberschenkel'} | ({'unterschenkel'} if lang else set())
ROCK = {}
def flaeche_ausrichten(q, soll):
    p = [B.v[i] for i in q]; n = (p[1] - p[0]).cross(p[2] - p[0])
    if len(p) > 3: n = n + (p[2] - p[0]).cross(p[3] - p[0])
    return q if n.dot(soll) >= 0 else tuple(reversed(q))
def quad_aussen(q, C, col):
    p = sum((B.v[i] for i in q), Vector()) / len(q); r = p - C; r.z = 0
    B.flaeche(flaeche_ausrichten(q, r), col); OK_F.add(len(B.f) - 1)
def quad_oben(q, col): B.flaeche(flaeche_ausrichten(q, V(0, 0, 1)), col); OK_F.add(len(B.f) - 1)
def rock(ti, f, phase, lang=True):
    if phase == 'schnitt': schnitt_z(Z['bund']); return
    return rock_bau(f, lang)
def kleid(ti, f, phase):
    if phase == 'schnitt': oberteil(ti, f, phase, lang=True, saum=Z['bund']); return
    a = oberteil(ti, f, phase, lang=True, saum=Z['bund']); return a | rock_bau(f, True, anker=ANKER['oberteil'])
def tunika(ti, f, phase):
    if phase == 'schnitt': oberteil(ti, f, phase, lang=True, saum=Z['bund']); return
    a = oberteil(ti, f, phase, lang=True, saum=Z['bund'])
    zu = G['L']['knie'].z + (HU - G['L']['knie'].z) * 0.42
    return a | rock_bau(f, False, z_unten=zu, anker=ANKER['oberteil'])
def schuerze(ti, f, phase):
    if phase == 'schnitt': return
    c1 = f('farbe1'); zo = Z['bund'] - 0.01 * M; zu = G['L']['knie'].z - (0.12 if FRAU else 0.02) * M
    reihen = []
    for k, zz in enumerate((zo, (zo + zu) / 2, zu)):
        y = vorne_y(zz, 0.22) - 0.02 - 0.03 * k; br = (0.17 + 0.05 * k) * M; r_ = []
        for j in range(5):
            u = (j - 2) / 2; p = V(br * u, y + 0.03 * u * u, zz)
            t = max(0.0, min(1.0, (zo - zz) / (zo - zu))); r_.append(B.p(p, mische((1 - t * 0.7, g('becken')), (t * 0.7, g('rock_v')))))
        reihen.append(r_)
    for i in range(2):
        for j in range(4): B.flaeche(flaeche_ausrichten((reihen[i][j], reihen[i][j + 1], reihen[i + 1][j + 1], reihen[i + 1][j]), V(0, -1, 0)), c1)
    if not FRAU:                                                   # Latz (Schmied)
        zl = SCH - 0.12 * M; y0 = vorne_y(Z['bund'] + 0.04, 0.1) - 0.012; y1 = vorne_y(zl, 0.1) - 0.012
        q = [B.p(V(-0.12 * M, y0, zo), wrumpf(zo)), B.p(V(0.12 * M, y0, zo), wrumpf(zo)), B.p(V(0.1 * M, y1, zl), g('brust')), B.p(V(-0.1 * M, y1, zl), g('brust'))]
        B.flaeche(flaeche_ausrichten(q, V(0, -1, 0)), c1)
        for sx in (1, -1):                                          # Träger über die Schulter
            a = V(sx * 0.1 * M, y1, zl); b = V(sx * 0.11 * M, 0.0, oben_z(sx * 0.11 * M) + 0.02); c = V(sx * 0.1 * M, hinten_y(zl, 0.14) + 0.03, zl - 0.06 * M)
            for p0, p1 in ((a, b), (b, c)):
                d = (p1 - p0).normalized(); s_ = V(1, 0, 0) * 0.018
                q = [B.p(p0 - s_, g('brust')), B.p(p0 + s_, g('brust')), B.p(p1 + s_, g('brust')), B.p(p1 - s_, g('brust'))]
                B.flaeche(flaeche_ausrichten(q, (p0 + p1) / 2 - V(0, 0, SCH - 0.2)), c1 + '_d')
    return set()
def tasche(ti, f, phase):
    if phase == 'schnitt': return
    bx, _, _ = koerper_weite(HU, 0.05); x = -(bx + 0.035 * M)
    w = mische((0.7, g('becken')), (0.3, g('oberschenkel.R')))
    kiste(V(x, -0.02, HU - 0.02 * M), 0.05 * M, 0.12 * M, 0.13 * M, f('leder'), w)
    kiste(V(x - 0.004, -0.02, HU + 0.035 * M), 0.055 * M, 0.125 * M, 0.035 * M, f('leder') + '_d', w)
    return set()
def hut(ti, f, phase):
    if phase == 'schnitt': return
    kw = g('kopf'); z0 = Z['auge'] + 0.04 * M; c = V(0, KYM, z0); rx = KRX + 0.016; ry = (KY1 - KY0) / 2 + 0.014
    rohr([(c, rx, ry, kw), (c + V(0, 0, 0.1 * M), rx * 0.88, ry * 0.88, kw), (c + V(0, 0, 0.125 * M), rx * 0.7, ry * 0.7, kw)], 8, f('farbe1'), hint=V(0, 1, 0), rund=False, kappe=(False, True))
    rohr([(c + V(0, 0, 0.004), rx + 0.004, ry + 0.004, kw), (c + V(0, 0, 0.03 * M), rx * 0.97 + 0.004, ry * 0.97 + 0.004, kw)], 8, f('farbe2'), hint=V(0, 1, 0), rund=False, kappe=(False, False))
    platte([(rx * 1.95 * math.cos(2 * math.pi * j / 10), ry * 2.0 * math.sin(2 * math.pi * j / 10)) for j in range(10)], c + V(0, 0, -0.004), V(1, 0, 0), V(0, 1, 0), V(0, 0.08, 1).normalized(), 0.012, f('farbe1'), kw, col_rand=f('farbe1') + '_d')
    KOPFBED['haar_bis'] = z0 + 0.01; return {'haar_oben'}
def kopftuch(ti, f, phase):
    eb = ebene_kopf(Z['auge'] + 0.045 * M, Z['kinn'] - 0.015 * M)
    if phase == 'schnitt': schnitt_ebene(eb[0], eb[1], {'kopf', 'hals'}); return
    fs = flaechen(lambda F: zone(F)[0] in {'kopf', 'hals'} and ueber(mitte(F), eb))
    c1 = f('farbe1'); huelle(fs, 0.02, lambda F: c1 if random.random() < 0.8 else c1 + '_d', rand=c1 + '_d')
    kw = g('kopf'); p = V(0, KY1 + 0.02, Z['kinn'] + 0.0)
    kiste(p, 0.05 * M, 0.035, 0.04 * M, c1 + '_d', kw)
    for sx in (1, -1): blatt(p + V(sx * 0.012, 0.005, -0.01), V(sx * 0.25, 0.35, -1), V(0, 1, 0), 0.16 * M, 0.028 * M, c1, c1 + '_d', mische((0.5, kw), (0.5, g('hals'))), wolb=0.1)
    return {'haar_oben', 'haar_lang'}
def kappe(ti, f, phase):
    eb = ebene_kopf(Z['auge'] + 0.03 * M, Z['auge'] + 0.0)
    eb2 = ebene_kopf(Z['auge'] + 0.055 * M, Z['auge'] + 0.025 * M)
    if phase == 'schnitt': schnitt_ebene(eb[0], eb[1], {'kopf'}); schnitt_ebene(eb2[0], eb2[1], {'kopf'}); return
    fs = flaechen(lambda F: zone(F)[0] == 'kopf' and ueber(mitte(F), eb))
    m = f('metall'); huelle(fs, 0.022, lambda F: m if ueber(mitte(F), eb2) else m + '_d', rand=m + '_d', lippe={v.index: 0.008 for fi in fs for v in BF[fi].verts if abs((v.co - eb[0]).dot(eb[1])) < 1e-4})
    KOPFBED['kappe'] = eb; return {'haar_oben'}
KOPFBED = {}
BAUSTEINE = {'hemd': lambda ti, f, ph: oberteil(ti, f, ph, lang=True), 'hemd_kurz': lambda ti, f, ph: oberteil(ti, f, ph, lang=False), 'tunika': tunika,
             'kleid': kleid, 'rock': rock, 'hose': hose, 'stiefel': stiefel, 'schuhe': schuhe, 'weste': weste, 'schuerze': schuerze, 'guertel': guertel,
             'tasche': tasche, 'armbaender': armbaender, 'hut': hut, 'kopftuch': kopftuch, 'kappe': kappe}

# ------------------------------------------------------------------ Frisur, Bart, Gesicht ------------------------------------------------------------------
FRISUR = REZ.get('frisur', 'kurz'); BART = REZ.get('bart')
EB_HAAR = ebene_kopf(Z['auge'] + 0.06 * M, Z['kinn'] + (0.0 if FRISUR in ('lang', 'zopf', 'dutt') else 0.03) * M)
EB_BART_Z = Z['mund'] + 0.014 * M; EB_BART_Y = KYM + 0.01
def haar_schnitte():
    if FRISUR not in ('glatze', None): schnitt_ebene(EB_HAAR[0], EB_HAAR[1], {'kopf', 'hals'})
    if BART == 'voll':
        schnitt_z(EB_BART_Z, {'kopf'}, 0.2)
        schnitt_ebene(V(0, EB_BART_Y, 0), V(0, 1, 0), {'kopf'}, lambda F: mitte(F).z < EB_BART_Z + 0.03)
def haar_bau():
    kw = g('kopf'); hw = mische((0.5, kw), (0.5, g('brust')))
    if FRISUR in ('glatze', None) or ('haar_oben' in VERDECKT and 'haar_lang' in VERDECKT): pass
    else:
        bis = KOPFBED.get('haar_bis', 9); kap = KOPFBED.get('kappe')
        fs = flaechen(lambda F: zone(F)[0] in {'kopf', 'hals'} and ueber(mitte(F), EB_HAAR) and mitte(F).z < bis and not (kap and ueber(mitte(F), kap)))
        fs -= VERDECKT_F
        if fs: huelle(fs, 0.011, lambda F: 'haar' if random.random() < 0.75 else 'haar_d', rand='haar_d', lippe={v.index: 0.004 for fi in fs for v in BF[fi].verts if abs((v.co - EB_HAAR[0]).dot(EB_HAAR[1])) < 1e-4})
        lang_ok = 'haar_lang' not in VERDECKT
        if FRISUR == 'lang' and lang_ok:
            for j in range(7):
                a = math.radians(-80 + 160 * j / 6); p = V(KRX * 0.95 * math.sin(a), KYM + (KY1 - KYM) * 0.9 * math.cos(a), Z['auge'] - 0.0)
                blatt(p, V(0.15 * math.sin(a), 0.3 * math.cos(a), -1), V(math.sin(a), math.cos(a), 0), (0.27 - 0.06 * abs(math.sin(a))) * M, 0.045 * M, 'haar' if j % 2 else 'haar_d', 'haar_d', hw, wolb=0.12)
        if FRISUR == 'zopf' and lang_ok:
            pkt = [V(0, KY1 + 0.005, Z['auge'] - 0.03 * M - 0.075 * M * j) for j in range(5)]
            for j, p in enumerate(pkt):
                w = mische((max(0, 1 - j * 0.3), kw), (min(1, j * 0.3), g('brust')))
                kegel(p + V(0, 0, 0.035 * M), p + V(0, 0.006, -0.05 * M), (0.032 - 0.003 * j) * M, 4, 'haar' if j % 2 else 'haar_d', w, hint=V(1, 0, 0), col_spitze='haar')
            kiste(pkt[-1] + V(0, 0.004, -0.06 * M), 0.025 * M, 0.025 * M, 0.02 * M, 'haar_d', g('brust'))
        if FRISUR == 'dutt' and 'haar_oben' not in VERDECKT:
            c = V(0, KY1 - 0.005, Z['auge'] + 0.06 * M); r = 0.045 * M
            rohr([(c + V(0, -0.01, -r), r * 0.4, r * 0.4, kw), (c + V(0, 0.0, -r * 0.5), r * 0.9, r * 0.9, kw), (c + V(0, 0.01, r * 0.3), r, r, kw), (c + V(0, 0.01, r * 0.9), r * 0.5, r * 0.5, kw)], 6, 'haar', hint=V(0, 1, 0), rund=False)
    if BART == 'voll':
        fs = flaechen(lambda F: zone(F)[0] == 'kopf' and mitte(F).z < EB_BART_Z and mitte(F).y < EB_BART_Y)
        huelle(fs, 0.01, lambda F: 'haar' if random.random() < 0.7 else 'haar_d', rand='haar_d')
        y = min(B.v[i].y for i in range(len(B.v)) if abs(B.v[i].z - Z['kinn']) < 0.02 and abs(B.v[i].x) < 0.03) if True else KY0
        kegel(V(0, y + 0.02, Z['kinn'] + 0.02 * M), V(0, y + 0.005, Z['kinn'] - 0.05 * M), 0.035 * M, 4, 'haar', kw, hint=V(1, 0, 0), col_spitze='haar_d')
    if BART in ('voll', 'schnurr'):
        for sx in (1, -1):
            hit = treffer(V(sx * 0.016 * M, -1, Z['mund'] + 0.012 * M))
            if hit: platte([(0.0, 0.006), (0.03 * M, -0.004), (0.032 * M, -0.016 * M), (0.0, -0.006)], hit[0] + hit[1] * 0.006, V(sx, 0.2, 0).normalized(), V(0, 0, 1), hit[1], 0.012, 'haar', kw)
def treffer(start):
    loc, nrm, idx, d = BVH.ray_cast(start, V(0, 1, 0), 2.0)
    return (loc, nrm) if loc is not None else None
def gesicht():
    kw = g('kopf'); off = 0.016 if BART == 'voll' else 0.003
    for sx in (1, -1):
        h = treffer(V(sx * 0.031 * M, -1, Z['auge']))
        if h:
            U = V(1, 0, 0) - h[1] * h[1].x; U.normalize(); Vv = h[1].cross(U).normalized()
            if Vv.z < 0: Vv = -Vv
            platte([(-0.013 * M, -0.005 * M), (0.013 * M, -0.004 * M), (0.011 * M, 0.005 * M), (-0.011 * M, 0.005 * M)], h[0] + h[1] * 0.002, U, Vv, h[1], 0.003, 'auge', kw)
            b = treffer(V(sx * 0.031 * M, -1, Z['auge'] + 0.019 * M))
            if b: platte([(-0.018 * M, -0.003 * M), (0.018 * M, -0.006 * M), (0.017 * M, 0.003 * M), (-0.016 * M, 0.004 * M)], b[0] + b[1] * 0.003, U, Vv, b[1], 0.004, 'haar_d', kw)
    h = treffer(V(0, -1, Z['mund']))
    if h:
        platte([(-0.02 * M, -0.002 * M), (0.02 * M, -0.002 * M), (0.017 * M, 0.003 * M), (-0.017 * M, 0.003 * M)], h[0] + h[1] * (off + 0.001), V(1, 0, 0), V(0, 0, 1), h[1], 0.003, 'mund', kw)

# ------------------------------------------------------------------ Zusammenbau ------------------------------------------------------------------
for ti, (teil, farben) in enumerate(REZ['teile']):
    for p_, c in {**STANDARD, **farben}.items(): FARBE[ti, p_] = platz(f't{ti}_{p_}', hexrgb(c))
for ti, (teil, farben) in enumerate(REZ['teile']): BAUSTEINE[teil](ti, lambda p_, ti=ti: FARBE[ti, p_], 'schnitt')
haar_schnitte()
bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table(); bm.normal_update()
BV = list(bm.verts); BF = list(bm.faces)
for i, v in enumerate(BV): v.index = i
for i, f in enumerate(BF): f.index = i
W = [vgew(v) for v in BV]
leer = [i for i, w in enumerate(W) if not w]
if leer:                                                           # Sicherheit: neue Schnittpunkte ohne Gewicht -> Nachbar
    for i in leer:
        nb = [e.other_vert(BV[i]).index for e in BV[i].link_edges if W[e.other_vert(BV[i]).index]]
        W[i] = dict(W[nb[0]]) if nb else {'bauch': 1.0}
NRM = [v.normal.copy() for v in BV]
BVH = BVHTree.FromBMesh(bm)
for v in BV: B.p(v.co.copy(), W[v.index])
def _tri(a, b): return sum(len(B.f[i]) - 2 for i in range(a, b))
STAT = {'roh_koerper': sum(len(f.verts) - 2 for f in BF)}
for ti, (teil, farben) in enumerate(REZ['teile']):
    n0 = len(B.f); VERDECKT |= BAUSTEINE[teil](ti, lambda p_, ti=ti: FARBE[ti, p_], 'bau') or set(); STAT[teil] = _tri(n0, len(B.f))
n0 = len(B.f); haar_bau(); STAT['haar_bart'] = _tri(n0, len(B.f)); n0 = len(B.f); gesicht(); STAT['gesicht'] = _tri(n0, len(B.f))
n0 = len(B.f)
for f in BF:
    if f.index not in VERDECKT_F: B.flaeche([v.index for v in f.verts], 'haut')
ok_ab(n0); STAT['haut'] = _tri(n0, len(B.f)); print('Dreiecke je Baustein:', STAT)
# doppelte Schichten: innere Schalenflächen, deren Körperfläche samt Nachbarn von einer äusseren Schale bedeckt ist, entfallen
weg = set()
for fi, L in SCHALEN.items():
    if len(L) < 2: continue
    nb = {lf.index for v in BF[fi].verts for lf in v.link_faces}
    aussen = max(L, key=lambda t: t[0])
    for off, bi, fs_ in L:
        if off < aussen[0] and len(nb - aussen[2]) <= 2: weg.add(bi)
if weg:
    keep = [i for i in range(len(B.f)) if i not in weg]; alt = {a: b for b, a in enumerate(keep)}
    B.f = [B.f[i] for i in keep]; B.c = [B.c[i] for i in keep]; B.t = [B.t[i] for i in keep]; OK_F = {alt[i] for i in OK_F if i in alt}
print('doppelt entfernt:', len(weg))
# übrige Bausteine (Kisten, Platten, Kegel, Rohre) selbst ausrichten: nur diese Flächen nach außen drehen
bm2 = bmesh.new(); vv2 = [bm2.verts.new(p) for p in B.v]; fmap = {}
for i, fc in enumerate(B.f):
    if i in OK_F: continue
    try: fmap[bm2.faces.new([vv2[k] for k in fc])] = i
    except ValueError: pass
bmesh.ops.recalc_face_normals(bm2, faces=list(fmap))
for fa, i in fmap.items(): B.f[i] = tuple(v.index for v in fa.verts)
bm2.free()
# unbenutzte Punkte entfernen
benutzt = sorted({i for fc in B.f for i in fc}); neu = {a: b for b, a in enumerate(benutzt)}
B.v = [B.v[i] for i in benutzt]; B.w = [B.w[i] for i in benutzt]; B.vv = [B.vv[i] for i in benutzt]; B.f = [tuple(neu[i] for i in fc) for fc in B.f]
bpy.data.objects.remove(ROH)
NORMALEN_NEU = False
SCHARF = 40
NAMEN = sorted({c for c in B.c}); PAL = {n: PAL.get(n, (1, 0, 1)) for n in NAMEN}; LEUCHT = set()
SPALTE = 16; TEXW = 16 * max(32, len(NAMEN)); TEXH = 256
def spalte_u(n): return (NAMEN.index(n) * SPALTE + SPALTE / 2) / TEXW
print('Verdeckt:', sorted(VERDECKT), 'Farben:', len(NAMEN))
exec(open(os.path.join(ORD, '_fuss.py')).read())
