"""NPC-Baukasten: gemeinsame Bausteine (Bau, rohr, kegel, kiste, platte, blatt, schale, scholle) – von den Bossen übernommen.
  Blender -b --python bau_modell.py -- <ziel.blend>
"""
import bpy, bmesh, sys, os, math, json, random
from mathutils import Vector, Matrix
ORDNER = os.path.dirname(os.path.abspath(__file__)) if '__file__' in dir() else os.getcwd()
random.seed(23)
bpy.ops.wm.read_factory_settings(use_empty=True)
V = lambda x, y, z: Vector((x, y, z))
PAL = {'x': (1, 1, 1)}
LEUCHT = set()
NAMEN = list(PAL); SPALTE = 16; TEXW, TEXH = 512, 256
def spalte_u(n): return (NAMEN.index(n) * SPALTE + SPALTE / 2) / TEXW

# ------------------------------------------------------------------ Baukasten ------------------------------------------------------------------
class Bau:
    def __init__(s): s.v = []; s.w = []; s.f = []; s.c = []; s.vv = []; s.t = []
    def p(s, co, w, vv=None): s.v.append(Vector(co)); s.w.append(dict(w)); s.vv.append(vv); return len(s.v) - 1
    def flaeche(s, idx, col): s.f.append(tuple(idx)); s.c.append(col); s.t.append(TEIL)
B = Bau(); TEIL = 'koerper'
TEXW = 1024
def mische(*paare):
    d = {}
    for w, g in paare:
        for k, v in g.items(): d[k] = d.get(k, 0) + w * v
    return {k: v for k, v in d.items() if v > 1e-3}
def rahmen(t, hint):
    t = t.normalized(); a1 = t.cross(hint)
    if a1.length < 1e-4: a1 = t.cross(V(1, 0, 0))
    a1.normalize(); a2 = a1.cross(t).normalized(); return a1, a2
DET = 0.75
def _cr(p0, p1, p2, p3, t):
    t2, t3 = t * t, t * t * t
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
def rohr(ringe, n, col, kappe=(True, True), hint=V(0, 1, 0), dreh=0.0, cols=None, sub=None, rund=True):
    """ringe: [(mitte, rx, ry, gewichte)]; rx entlang a1 (quer), ry entlang a2. Rund: mehr Segmente und weiche Zwischenringe."""
    if rund and n >= 5: n = int(round(n * DET))
    sub = 1
    if sub > 1 and len(ringe) >= 2:
        neu_r, neu_c = [], []
        for i in range(len(ringe) - 1):
            p0 = ringe[max(i - 1, 0)][0]; p1 = ringe[i][0]; p2 = ringe[i + 1][0]; p3 = ringe[min(i + 2, len(ringe) - 1)][0]
            if i == 0: p0 = p1 + (p1 - p2)
            if i + 2 >= len(ringe): p3 = p2 + (p2 - p1)
            for k_ in range(sub):
                t = k_ / sub; m_ = _cr(p0, p1, p2, p3, t); f = t * t * (3 - 2 * t)
                rx = ringe[i][1] + (ringe[i + 1][1] - ringe[i][1]) * f; ry = ringe[i][2] + (ringe[i + 1][2] - ringe[i][2]) * f
                neu_r.append((m_, rx, ry, mische((1 - t, ringe[i][3]), (t, ringe[i + 1][3])))); neu_c.append(cols[i] if cols else col)
        neu_r.append(ringe[-1]); ringe = neu_r; cols = neu_c
    idx = []
    for i, (m, rx, ry, w) in enumerate(ringe):
        t = (ringe[min(i + 1, len(ringe) - 1)][0] - ringe[max(i - 1, 0)][0])
        a1, a2 = rahmen(t, hint); r = []
        for j in range(n):
            ang = 2 * math.pi * j / n + dreh; r.append(B.p(m + a1 * (rx * math.cos(ang)) + a2 * (ry * math.sin(ang)), w))
        idx.append(r)
    for i in range(len(idx) - 1):
        c = cols[i] if cols else col
        for j in range(n): B.flaeche((idx[i][j], idx[i][(j + 1) % n], idx[i + 1][(j + 1) % n], idx[i + 1][j]), c)
    if kappe[0]: B.flaeche(list(reversed(idx[0])), col)
    if kappe[1]: B.flaeche(idx[-1], col)
    return idx
def kegel(basis, spitze, r, n, col, w, hint=V(0, 1, 0), col_spitze=None, dreh=0.0):
    a1, a2 = rahmen(spitze - basis, hint); ring = [B.p(basis + a1 * (r * math.cos(2 * math.pi * j / n + dreh)) + a2 * (r * math.sin(2 * math.pi * j / n + dreh)), w) for j in range(n)]
    s = B.p(spitze, w)
    for j in range(n): B.flaeche((ring[j], ring[(j + 1) % n], s), col_spitze or col)
    B.flaeche(list(reversed(ring)), col)
def kiste(m, gx, gy, gz, col, w, rot=Matrix.Identity(3)):
    ecken = [m + rot @ V(sx * gx / 2, sy * gy / 2, sz * gz / 2) for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)]
    i = [B.p(e, w) for e in ecken]
    for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)): B.flaeche([i[k] for k in q], col)
def platte(pkt2, o, U, Vv, N, dicke, col, w, col_rand=None):
    """2D-Umriss (gegen den Uhrzeigersinn) in der Ebene o+U*x+V*y, um dicke entlang N extrudiert."""
    vorn = [B.p(o + U * x + Vv * y + N * (dicke / 2), w) for x, y in pkt2]; hinten = [B.p(o + U * x + Vv * y - N * (dicke / 2), w) for x, y in pkt2]
    B.flaeche(vorn, col); B.flaeche(list(reversed(hinten)), col); n = len(pkt2)
    for j in range(n): B.flaeche((vorn[j], hinten[j], hinten[(j + 1) % n], vorn[(j + 1) % n]), col_rand or col)
def feder(A, D, Nw, L, W, col, col_spitze, w, wolb=0.06, schwung=0.08):
    """geschwungene Feder: weich ansteigende Breite, scharfe Spitze (ab 80 % in Spitzenfarbe), Schaft erhaben, leicht S-förmig."""
    D = D.normalized(); Bq = Nw.cross(D).normalized()
    stationen = [0.0, 0.12, 0.28, 0.46, 0.64, 0.8, 0.92, 1.0]
    def breite(t): return 0.0 if t >= 1 else (0.3 + 0.7 * math.sin(math.pi * min(1, t / 0.9) * 0.62) ** 0.8) * (1 - max(0, (t - 0.55) / 0.45) ** 1.6)
    reihen = []
    for t in stationen:
        mitte = A + D * (L * t) + Nw * (wolb * L * t * t) + Bq * (schwung * L * math.sin(math.pi * t) * t)
        b = breite(t)
        vv = 0.15 + 0.85 * t
        if b <= 0.001: reihen.append([B.p(mitte, w, 1.0)]); continue
        reihen.append([B.p(mitte - Bq * (W * b), w, vv * 0.92), B.p(mitte + Nw * (0.03 * W), w, min(1.0, vv + 0.1)), B.p(mitte + Bq * (W * b * 0.92), w, vv * 0.92)])
    for i, (a_, b_) in enumerate(zip(reihen, reihen[1:])):
        c = col_spitze if stationen[i] >= 0.8 else col
        if len(b_) == 1: B.flaeche((a_[0], a_[1], b_[0]), c); B.flaeche((a_[1], a_[2], b_[0]), c)
        else: B.flaeche((a_[0], b_[0], b_[1], a_[1]), c); B.flaeche((a_[1], b_[1], b_[2], a_[2]), c)
SX = {'L': 1, 'R': -1}
def g(n, S=''): return {n + ('.' + S if S else ''): 1.0}
# ------------------------------------------------------------------ Felsplatten, Kristalle, Moos, Kettenglieder ------------------------------------------------------------------
def clamp(v, a=0.0, b=1.0): return max(a, min(b, v))
def scholle(A, D, Nw, L, W, col, col_kante, w, dicke=0.06, heb=0.1):
    """kantige Felsplatte: unregelmäßiger Umriss, Oberseite facettiert (erhabene Mitte), Kanten in hellerer Farbe."""
    D = D.normalized(); Bq = Nw.cross(D).normalized()
    um = random.choice([[(-0.6, 0.0), (-0.95, 0.38), (-0.5, 0.78), (0.05, 1.12), (0.55, 0.7), (0.9, 0.3), (0.55, 0.0)],
                        [(-0.5, 0.0), (-0.9, 0.5), (-0.2, 1.08), (0.35, 0.9), (0.95, 0.45), (0.6, 0.0)],
                        [(-0.7, 0.0), (-0.8, 0.55), (-0.3, 0.95), (0.2, 1.15), (0.8, 0.6), (0.7, 0.1)]])
    um = [(u + random.uniform(-0.12, 0.12), t + random.uniform(-0.07, 0.07)) for u, t in um]
    def pos(u, t, n): return A + Bq * (W * u) + D * (L * t) + Nw * (heb * L * t + n)
    oben = [B.p(pos(u, t, dicke * 0.5), w, 0.4 + 0.5 * t) for u, t in um]
    unten = [B.p(pos(u, t, -dicke * 0.5), w, 0.2 + 0.4 * t) for u, t in um]
    mitte = B.p(pos(random.uniform(-0.15, 0.15), 0.5, dicke * 1.4), w, 0.82)
    n = len(um)
    for j in range(n): B.flaeche((mitte, oben[(j + 1) % n], oben[j]), col)
    B.flaeche(unten, col)
    for j in range(n): B.flaeche((oben[j], oben[(j + 1) % n], unten[(j + 1) % n], unten[j]), col_kante)
def schicht(c, rx, ry, rz, zeilen, L, W, fluss, cols, w_fn, auslassen=None, einsatz=0.25, dicke=0.06, heb=0.1):
    """Felsplatten in Reihen auf einem Ellipsoid (zeilen: [(phi, anzahl, theta_von, theta_bis)])."""
    for zi, (phi, anz, t0, t1) in enumerate(zeilen):
        f_ = math.radians(phi)
        for k_ in range(anz):
            thg = t0 + (t1 - t0) * (k_ + 0.5 + 0.25 * (zi % 2)) / anz
            if auslassen and auslassen(thg % 360, phi): continue
            th = math.radians(thg + random.uniform(-4, 4))
            p = c + V(rx * math.cos(f_) * math.cos(th), ry * math.cos(f_) * math.sin(th), rz * math.sin(f_))
            n_ = V(math.cos(f_) * math.cos(th) / rx, math.cos(f_) * math.sin(th) / ry, math.sin(f_) / rz).normalized()
            D = fluss(p, n_); D = D - n_ * D.dot(n_)
            if D.length < 1e-3: D = n_.cross(V(1, 0, 0))
            D.normalize(); col, ck = cols[(zi + k_) % len(cols)]; Lk = L * random.uniform(0.85, 1.15)
            D = (D + n_.cross(D) * random.uniform(-0.25, 0.25)).normalized()
            scholle(p - D * (Lk * einsatz), D, n_, Lk, W * random.uniform(0.75, 1.0), col, ck, w_fn(p), dicke, heb)
def kristall(basis, d, L, r, w, n=6):
    d = d.normalized(); a1, a2 = rahmen(d, V(0, 0, 1) if abs(d.z) < 0.9 else V(1, 0, 0)); dr = random.uniform(0, 1)
    r0 = [B.p(basis + (a1 * math.cos(2 * math.pi * j / n + dr) + a2 * math.sin(2 * math.pi * j / n + dr)) * r, w, 0.55) for j in range(n)]
    r1 = [B.p(basis + d * (L * 0.72) + (a1 * math.cos(2 * math.pi * j / n + dr) + a2 * math.sin(2 * math.pi * j / n + dr)) * (r * 0.9), w, 0.85) for j in range(n)]
    s = B.p(basis + d * L, w, 1.0)
    for j in range(n):
        B.flaeche((r0[j], r0[(j + 1) % n], r1[(j + 1) % n], r1[j]), 'erz'); B.flaeche((r1[j], r1[(j + 1) % n], s), 'erz')
    B.flaeche(list(reversed(r0)), 'erz')
def bueschel(basis, d, L, r, w, neben=2):
    d = d.normalized(); kristall(basis, d, L, r, w); a1, a2 = rahmen(d, V(0, 0, 1) if abs(d.z) < 0.9 else V(1, 0, 0))
    for i in range(neben):
        a = 2 * math.pi * (i + random.uniform(0, 0.4)) / max(1, neben); q = a1 * math.cos(a) + a2 * math.sin(a)
        kristall(basis + q * (r * 1.3), (d + q * 0.55).normalized(), L * random.uniform(0.5, 0.65), r * 0.7, w)
def moos(A, n_, anz, L, w):
    for i in range(anz):
        D = (n_ * 0.6 + V(random.uniform(-0.6, 0.6), random.uniform(-0.6, 0.6), random.uniform(-0.2, 0.3))).normalized()
        Nw = D.cross(V(0, 0, 1)); Nw = Nw if Nw.length > 1e-3 else D.cross(V(1, 0, 0)); Nw.normalize()
        o = V(random.uniform(-1, 1), random.uniform(-1, 1), 0) * (L * 0.4)
        feder(A + o, D, Nw, L * random.uniform(0.7, 1.15), L * 0.16, 'moos_dunkel', 'moos', w, wolb=0.15, schwung=0.1)
def glied(m, a, b, rx, ry, dk, col, w):
    pfad = [m + a * (rx * math.cos(2 * math.pi * i / 8)) + b * (ry * math.sin(2 * math.pi * i / 8)) for i in range(9)]
    rohr([(p, dk, dk, w) for p in pfad], 4, col, kappe=(False, False), hint=a.cross(b), rund=False, sub=1)
STEIN = [('stein', 'stein_hell'), ('stein_dunkel', 'stein'), ('stein', 'stein_hell'), ('haut_dunkel', 'stein')]

# ------------------------------------------------------------------ OSRS-Vorgabe: wenige große Flächen ------------------------------------------------------------------
DICHTE = 0.3
def scholle(A, D, Nw, L, W, col, col_kante, w, dicke=0.06, heb=0.1):
    D = D.normalized(); Bq = Nw.cross(D).normalized()
    um = random.choice([[(-0.8, 0.0), (-0.95, 0.55), (0.0, 1.12), (0.9, 0.5), (0.7, 0.0)], [(-0.7, 0.0), (-0.95, 0.62), (-0.1, 1.06), (0.85, 0.7), (0.8, 0.05)]])
    um = [(u + random.uniform(-0.1, 0.1), t + random.uniform(-0.06, 0.06)) for u, t in um]
    def pos(u, t, n): return A + Bq * (W * u) + D * (L * t) + Nw * (heb * L * t + n)
    oben = [B.p(pos(u, t, dicke * 0.5), w) for u, t in um]; unten = [B.p(pos(u, t, -dicke * 0.5), w) for u, t in um]
    mitte = B.p(pos(random.uniform(-0.15, 0.15), 0.45, dicke * 1.5), w); n = len(um)
    for j in range(n): B.flaeche((mitte, oben[(j + 1) % n], oben[j]), col)
    for j in range(n): B.flaeche((oben[j], oben[(j + 1) % n], unten[(j + 1) % n], unten[j]), col_kante)
_schicht = schicht
def schicht(c, rx, ry, rz, zeilen, L, W, *a, **kw):
    _schicht(c, rx, ry, rz, [(phi, max(1, round(anz * DICHTE)), t0, t1) for phi, anz, t0, t1 in zeilen], L * 1.3, W * 1.5, *a, **kw)
_kristall = kristall
def kristall(basis, d, L, r, w, n=4): _kristall(basis, d, L, r * 1.2, w, 4)
_bueschel = bueschel
def bueschel(basis, d, L, r, w, neben=1): _bueschel(basis, d, L, r, w, min(neben, 1))
def moos(A, n_, anz, L, w):
    for i in range(max(2, anz // 3)):
        D = (n_ * 0.7 + V(random.uniform(-0.5, 0.5), random.uniform(-0.5, 0.5), 0)).normalized(); o = V(random.uniform(-1, 1), random.uniform(-1, 1), 0) * (L * 0.4)
        kegel(A + o, A + o + D * L, L * 0.22, 3, 'moos', w, hint=V(1, 0, 0) if abs(D.x) < 0.9 else V(0, 1, 0))
def glied(m, a, b, rx, ry, dk, col, w):
    pfad = [m + a * (rx * math.cos(2 * math.pi * i / 4)) + b * (ry * math.sin(2 * math.pi * i / 4)) for i in range(5)]
    rohr([(p, dk, dk, w) for p in pfad], 3, col, kappe=(False, False), hint=a.cross(b), rund=False, sub=1)

# ------------------------------------------------------------------ Feder als grobe Klinge (wenige Flächen) ------------------------------------------------------------------
def blatt(A, D, Nw, L, W, col, cs, w, wolb=0.06, mitte=0.55):
    D = D.normalized(); Nw = (Nw - D * Nw.dot(D)).normalized(); Bq = Nw.cross(D).normalized()
    r0 = [B.p(A - Bq * (W * 0.55), w), B.p(A + Nw * (0.03 * L), w), B.p(A + Bq * (W * 0.55), w)]
    m = A + D * (L * mitte) + Nw * (wolb * L * 0.35)
    r1 = [B.p(m - Bq * W, w), B.p(m + Nw * (0.04 * L), w), B.p(m + Bq * W, w)]
    s = B.p(A + D * L + Nw * (wolb * L), w)
    B.flaeche((r0[0], r1[0], r1[1], r0[1]), col); B.flaeche((r0[1], r1[1], r1[2], r0[2]), col)
    B.flaeche((r1[0], s, r1[1]), cs); B.flaeche((r1[1], s, r1[2]), cs)
FLUG = 1.6
def schale(c, r, phi0, phi1, th0, th1, nphi, nth, dicke, cols, rand, w_fn, aus=0.0):
    """Rüstungsplatte als Ausschnitt einer Ellipsoidschale (cols je Reihe), Rand mit Dicke in Farbe rand."""
    rx, ry, rz = r; ob_, un_ = {}, {}
    for i in range(nphi + 1):
        for j in range(nth + 1):
            f_ = math.radians(phi0 + (phi1 - phi0) * i / nphi); t_ = math.radians(th0 + (th1 - th0) * j / nth)
            n_ = V(math.cos(f_) * math.cos(t_) / rx, math.cos(f_) * math.sin(t_) / ry, math.sin(f_) / rz).normalized()
            p = c + V(rx * math.cos(f_) * math.cos(t_), ry * math.cos(f_) * math.sin(t_), rz * math.sin(f_)) + n_ * aus
            ob_[i, j] = B.p(p + n_ * dicke, w_fn(p)); un_[i, j] = B.p(p, w_fn(p))
    for i in range(nphi):
        for j in range(nth): B.flaeche((ob_[i, j], ob_[i, j + 1], ob_[i + 1, j + 1], ob_[i + 1, j]), cols[i % len(cols)])
    kante = [(i, 0) for i in range(nphi + 1)] + [(nphi, j) for j in range(1, nth + 1)] + [(i, nth) for i in range(nphi - 1, -1, -1)] + [(0, j) for j in range(nth - 1, 0, -1)]
    if abs((th1 - th0) - 360) < 1e-3: kante = [(nphi, j) for j in range(nth + 1)] + [(0, j) for j in range(nth, -1, -1)]
    for a_, b_ in zip(kante, kante[1:] + kante[:1]):
        if a_ == b_ or (abs((th1 - th0) - 360) < 1e-3 and a_[0] != b_[0]): continue
        B.flaeche((ob_[a_], un_[a_], un_[b_], ob_[b_]), rand)
def splitter(basis, d, L, r, w, col='geist'):
    """Sturmsplitter: 4-kantiger leuchtender Kristall mit Knick."""
    d = d.normalized(); a1, a2 = rahmen(d, V(0, 0, 1) if abs(d.z) < 0.9 else V(1, 0, 0)); dr = random.uniform(0, 1)
    ring = lambda m, rr: [B.p(m + (a1 * math.cos(math.pi / 2 * j + dr) + a2 * math.sin(math.pi / 2 * j + dr)) * rr, w) for j in range(4)]
    r0 = ring(basis, r); r1 = ring(basis + d * (L * 0.6) + a1 * (r * 0.5), r * 0.8); s_ = B.p(basis + d * L + a1 * (r * 0.2), w)
    for j in range(4):
        B.flaeche((r0[j], r0[(j + 1) % 4], r1[(j + 1) % 4], r1[j]), col); B.flaeche((r1[j], r1[(j + 1) % 4], s_), col)
    B.flaeche(list(reversed(r0)), col)

