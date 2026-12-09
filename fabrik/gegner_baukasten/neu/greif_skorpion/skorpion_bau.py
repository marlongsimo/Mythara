"""Sandskorpion (Meshy, 25 Inseln): einfärben, eigenes Skelett (Körper, Scheren, vier Beine, Schwanzkette mit Stachel), Gewichte, Bewegungen.
  <blender-python> skorpion_bau.py -- <roh.glb> <ins.json> <ziel.blend>      (tier_basis.py liegt daneben)"""
import sys, os, json, math
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tier_basis.py')).read())
A = sys.argv[sys.argv.index('--') + 1:]; ROH, KARTE, ZIEL = A[0], A[1], os.path.abspath(A[2]); HOEHE = 1.0
o = importiere(ROH, HOEHE); me = o.data; INS = inseln_zuordnen(me, KARTE)
zmin = min(v.co.z for v in me.vertices); zmax = max(v.co.z for v in me.vertices); F = HOEHE / (zmax - zmin)
for v in me.vertices: v.co = (v.co - Vector((0, 0, zmin))) * F
def P(x, y, z): return Vector((x, y, z - zmin)) * F
def R(p): return Vector((p.x / F, p.y / F, p.z / F + zmin))
# ---------- Farben ----------
def farbe(pg):
    k = INS[pg.vertices[0]]; c = R(pg.center); n = pg.normal
    if k == 10: return 'stachel' if c.z < 0.25 else 'panzer2'
    if k in (2, 3): return 'spitze' if c.y < -0.44 else ('gelenk' if n.z < -0.5 else 'panzer')
    if k in (4, 5, 6, 7): return 'spitze' if c.z < -0.28 else ('gelenk' if c.z > -0.13 else 'panzer')
    if k in (8, 9): return 'gelenk' if n.z < -0.4 else 'panzer2'
    if k in (11, 12, 13, 15): return 'gelenk'
    if k in (16, 17, 18, 19, 22, 14): return 'panzer2'
    if k in (20, 21, 23, 24): return 'gelenk'
    if k in (0, 1): return 'gelenk' if n.z < -0.35 else 'panzer'
    return 'panzer'
FARB = {'panzer': ['#d2a85c', '#c09650', '#dfb86c'], 'panzer2': ['#b8843c', '#a67434', '#c89448'], 'gelenk': ['#7a5a32', '#6a4c2a', '#886638'],
        'spitze': ['#4a3424', '#3e2c1e', '#563e2a'], 'stachel': ['#8a2e1e', '#782618', '#9a3826'], 'auge': ['#141010', '#100c0c', '#1c1616']}
palette(me, FARB, 'skorpion', farbe, 'skorpion')
# ---------- Skelett (Rohmaß) ----------
KN = [('wurzel', (0, 0, -0.38), (0, 0, -0.32), None), ('koerper', (0, 0.26, -0.11), (0, -0.20, -0.11), 'wurzel'), ('kopf', (0, -0.18, -0.15), (0, -0.30, -0.18), 'koerper'),
      ('schwanz1', (0, 0.26, -0.06), (0, 0.45, 0.05), 'koerper'), ('schwanz2', (0, 0.45, 0.05), (0, 0.43, 0.20), 'schwanz1'), ('schwanz3', (0, 0.43, 0.20), (0, 0.28, 0.30), 'schwanz2'),
      ('schwanz4', (0, 0.28, 0.30), (0, 0.10, 0.34), 'schwanz3'), ('schwanz5', (0, 0.10, 0.34), (0, -0.02, 0.32), 'schwanz4'), ('stachel', (0, -0.02, 0.32), (0, -0.05, 0.17), 'schwanz5')]
for S_, sx in (('L', -1), ('R', 1)):          # L = -x (wie die Inseln 3, 4, 7, 8, 12)
    KN += [('arm.' + S_, (0.06 * sx, -0.12, -0.17), (0.25 * sx, -0.22, -0.17), 'koerper'), ('zange.' + S_, (0.25 * sx, -0.22, -0.17), (0.22 * sx, -0.48, -0.30), 'arm.' + S_),
           ('bein_v.' + S_, (0.20 * sx, -0.05, -0.10), (0.32 * sx, -0.05, -0.18), 'koerper'), ('fuss_v.' + S_, (0.32 * sx, -0.05, -0.18), (0.35 * sx, -0.04, -0.38), 'bein_v.' + S_),
           ('bein_h.' + S_, (0.17 * sx, 0.15, -0.10), (0.27 * sx, 0.22, -0.18), 'koerper'), ('fuss_h.' + S_, (0.27 * sx, 0.22, -0.18), (0.30 * sx, 0.27, -0.37), 'bein_h.' + S_)]
arm = skelett(KN, P); SEG = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in arm.data.bones}
for n, *_ in KN: o.vertex_groups.new(name=n)
WAHL = {0: ['koerper', 'schwanz1'], 1: ['schwanz2', 'schwanz3', 'schwanz4', 'schwanz5'], 10: ['stachel'], 14: ['schwanz4'], 20: ['schwanz3'], 21: ['schwanz3'], 23: ['schwanz2'], 24: ['schwanz2'],
        13: ['kopf'], 15: ['kopf'], 16: ['koerper'], 17: ['koerper'], 18: ['koerper'], 19: ['koerper'], 22: ['koerper'],
        3: ['zange.L'], 8: ['arm.L'], 12: ['arm.L'], 2: ['zange.R'], 9: ['arm.R'], 11: ['arm.R'],
        7: ['bein_v.L', 'fuss_v.L'], 4: ['bein_h.L', 'fuss_h.L'], 5: ['bein_v.R', 'fuss_v.R'], 6: ['bein_h.R', 'fuss_h.R']}
eps = 0.01 * F
for v in me.vertices:
    k = INS[v.index]; kd = WAHL[k]
    if k == 0 and R(v.co).y < 0.2: kd = ['koerper']
    ws = [(kd[0], 1.0)] if len(kd) == 1 else weich(v.co, kd, SEG, eps)
    for n, w in ws: o.vertex_groups[n].add([v.index], w, 'REPLACE')
o.parent = arm; md = o.modifiers.new('skelett', 'ARMATURE'); md.object = arm
# ---------- Bewegungen ----------
po = Pose(arm, P); d = po.dreh; s = po.schieb
SCHW = ['schwanz1', 'schwanz2', 'schwanz3', 'schwanz4', 'schwanz5']
def schwanz(krumm=0.0, seite=0.0, stich=0.0):            # krumm: Kette nach vorn/unten (+) einrollen; seite: pendeln; stich: Stachel nach vorn-unten
    for i, n in enumerate(SCHW): d(n, (X, krumm * (0.4 + 0.15 * i)), (Z, seite * (1 - 0.15 * i)))
    d('stachel', (X, stich))
def bein(S_, schw_v=0.0, schw_h=0.0, heb_v=0.0, heb_h=0.0):  # schw: nach vorn (+) schwenken um die Hochachse; heb: Bein anheben
    sx = -1 if S_ == 'L' else 1
    d('bein_v.' + S_, (Z, -sx * schw_v), (Y, -sx * heb_v)); d('fuss_v.' + S_, (Y, sx * heb_v * 0.5))
    d('bein_h.' + S_, (Z, -sx * schw_h), (Y, -sx * heb_h)); d('fuss_h.' + S_, (Y, sx * heb_h * 0.5))
def scheren(auf_L=0.0, auf_R=0.0, vor=0.0, heb=0.0):
    for S_, auf in (('L', auf_L), ('R', auf_R)):
        sx = -1 if S_ == 'L' else 1
        d('arm.' + S_, (Z, sx * vor), (Y, -sx * heb)); d('zange.' + S_, (Z, sx * auf))
def ruhe(u):
    p = 2 * math.pi * u; a = math.sin(p)
    s('wurzel', dz=0.006 * a); d('koerper', (X, 1.2 * a)); schwanz(krumm=4 * math.sin(p + 0.7), seite=6 * math.sin(p))
    z = k1([(0, 0), (0.3, 0), (0.38, 1), (0.48, 0), (0.75, 0), (0.82, 1), (0.9, 0), (1, 0)], u); scheren(auf_L=-14 * z, auf_R=-14 * k1([(0, 0), (0.5, 0), (0.58, 1), (0.66, 0), (1, 0)], u), vor=3 * a)
    for S_ in 'LR': bein(S_)
def gehen(u):
    p = 2 * math.pi * u; sn = math.sin(p); c = math.cos(p)
    s('wurzel', dz=0.01 * abs(c)); d('koerper', (Z, 3 * sn)); schwanz(krumm=3 * c, seite=8 * sn); scheren(vor=6 * sn, heb=4)
    bein('L', schw_v=18 * sn, schw_h=-18 * sn, heb_v=14 * max(0, c), heb_h=14 * max(0, -c)); bein('R', schw_v=-18 * sn, schw_h=18 * sn, heb_v=14 * max(0, -c), heb_h=14 * max(0, c))
def angriff(u):            # Scheren auf, Schwanz holt nach hinten aus, Stachel sticht von oben nach vorn-unten
    w = k1([(0, 0), (0.35, -0.45), (0.45, -0.5), (0.55, 1), (0.7, 0.8), (1, 0)], u); sch = k1([(0, 0), (0.25, 1), (0.7, 1), (1, 0)], u)
    s('wurzel', dz=0.03 * sch); d('koerper', (X, -6 * sch + 8 * max(0, w)))
    schwanz(krumm=30 * w, stich=35 * max(0, w) - 15 * max(0, -w)); scheren(auf_L=-30 * sch, auf_R=-30 * sch, vor=12 * sch, heb=18 * sch)
    for S_ in 'LR': bein(S_, schw_v=-8 * sch)
def treffer(u):
    w = k1([(0, 0), (0.3, 1), (1, 0)], u); s('wurzel', dy=0.05 * w); d('koerper', (X, -10 * w)); schwanz(krumm=-14 * w, seite=6 * w); scheren(auf_L=10 * w, auf_R=10 * w, vor=-10 * w)
def tod(u):                # einknicken, Beine ziehen sich ein, Schwanz sackt nach hinten zu Boden, kippt leicht zur Seite
    f = k1([(0, 0), (0.6, 1), (1, 1)], u); t = k1([(0, 0), (0.2, 1), (0.5, 0.4), (1, 0)], u)
    s('wurzel', dz=0.04 * t + 0.04 * f); d('wurzel', (Y, 18 * f)); d('koerper', (X, -4 * f)); d('schwanz1', (X, -22 * f), (Z, 10 * f)); d('schwanz2', (X, -55 * f)); d('schwanz3', (X, -55 * f)); d('schwanz4', (X, -45 * f)); d('schwanz5', (X, -30 * f)); d('stachel', (X, -20 * f))
    scheren(auf_L=8 * f, auf_R=8 * f, vor=-14 * f, heb=-10 * f)
    for S_ in 'LR': bein(S_, schw_v=10 * f, schw_h=-10 * f, heb_v=35 * f, heb_h=35 * f)
BEW = {'ruhe': (ruhe, 48, True, None), 'gehen': (gehen, 24, True, None), 'angriff': (angriff, 30, False, {'treffer': 16}), 'treffer': (treffer, 12, False, None), 'tod': (tod, 40, False, {'halten': 60})}
info = backen(arm, po, BEW); arm['aktionen'] = json.dumps(info); arm['hoehe'] = HOEHE
bpy.ops.wm.save_as_mainfile(filepath=ZIEL); print('gebaut skorpion', len(me.polygons), 'Flaechen', {k: v['bilder'] for k, v in info.items()})
