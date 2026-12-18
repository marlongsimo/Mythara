"""Hochlandgreif (Meshy, 23 Inseln): einfärben, eigenes Skelett (Körper, Hals, Kopf, Flügel, Beine, Schweif), Gewichte, Bewegungen.
  <blender-python> greif_bau.py -- <roh.glb> <ins.json> <ziel.blend>      (tier_basis.py liegt daneben)"""
import sys, os, json, math
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tier_basis.py')).read())
A = sys.argv[sys.argv.index('--') + 1:]; ROH, KARTE, ZIEL = A[0], A[1], os.path.abspath(A[2]); HOEHE = 2.6
o = importiere(ROH, HOEHE); me = o.data; INS = inseln_zuordnen(me, KARTE)
zmin = min(v.co.z for v in me.vertices); zmax = max(v.co.z for v in me.vertices); F = HOEHE / (zmax - zmin)
for v in me.vertices: v.co = (v.co - Vector((0, 0, zmin))) * F
def P(x, y, z): return Vector((x, y, z - zmin)) * F          # Rohmaß (wie ins.json, z von -0.5) -> Meter
def R(p): return Vector((p.x / F, p.y / F, p.z / F + zmin))  # Meter -> Rohmaß
# ---------- Rollen der Inseln ----------
FEDER_L = {4, 11, 14, 16, 18, 19}; FEDER_R = {5, 8, 15}
def farbe(pg):
    k = INS[pg.vertices[0]]; c = R(pg.center); n = pg.normal
    if k == 1:                                                     # Adlerkopf mit Halskrause
        if c.y < -0.40 and c.z < 0.33: return 'schnabel'
        if 0.278 < c.z < 0.318 and abs(c.x) > 0.045 and -0.37 < c.y < -0.25 and abs(n.x) > 0.6: return 'auge'       # Augen seitlich am Adlerkopf
        if 0.315 <= c.z < 0.335 and abs(c.x) > 0.045 and -0.37 < c.y < -0.24 and abs(n.x) > 0.5: return 'gold'      # goldener Brauenbogen
        if c.z < 0.12: return 'gold'
        return 'kopf'
    if k in (13, 17): return 'gold'
    if k in (21, 22): return 'gold'
    if k in (2, 3): return 'kralle' if c.z < -0.40 else 'lauf'
    if k == 7: return 'kralle'
    if k in FEDER_L or k in FEDER_R: return 'feder' if k % 2 else 'feder2'
    if k == 6: return 'quaste' if c.y > 0.35 else 'loewe'
    if k in (9, 10, 12, 20): return 'gold'
    # Körperinsel 0
    if c.x < -0.15 and c.z > 0.03: return 'feder2' if c.z > 0.3 else 'feder'          # erhobener linker Flügelarm
    if c.x > 0.2 or (c.x > 0.12 and c.z > -0.05): return 'feder'                     # rechter Flügel
    if c.z > -0.06 and abs(c.x) < 0.15 and c.y < 0.05: return 'brust'                 # Brustgefieder
    return 'loewe'
FARB = {'kopf': ['#f2ede0', '#e2dccc', '#fbf8ee'], 'gold': ['#d8a640', '#c49434', '#e6b852'], 'schnabel': ['#e8b830', '#d4a428', '#f2c848'], 'auge': ['#2a1a0e', '#22140a', '#342212'],
        'feder': ['#7a5230', '#6a4628', '#8a5e38'], 'feder2': ['#a8783e', '#966a34', '#b88848'], 'brust': ['#e8dcc0', '#d8ccb0', '#f2e8d0'], 'loewe': ['#d0a868', '#c0985a', '#dcb676'],
        'lauf': ['#d8b048', '#c8a03c', '#e4bc58'], 'kralle': ['#3a3028', '#302820', '#46392e'], 'quaste': ['#6a4426', '#5a3a20', '#784c2c']}
palette(me, FARB, 'greif', farbe, 'greif')
# ---------- Skelett (Rohmaß) ----------
KN = [('wurzel', (0, 0, -0.5), (0, 0, -0.42), None), ('koerper', (0, 0.06, -0.14), (0, -0.10, 0.06), 'wurzel'),
      ('hals', (0, -0.10, 0.04), (0, -0.20, 0.17), 'koerper'), ('kopf', (0, -0.20, 0.17), (0, -0.44, 0.30), 'hals'), ('schweif', (0, 0.12, -0.14), (0, 0.42, -0.40), 'koerper'),
      ('oberfluegel.L', (-0.14, 0.02, 0.06), (-0.30, 0.0, 0.28), 'koerper'), ('unterfluegel.L', (-0.30, 0.0, 0.28), (-0.22, -0.10, 0.47), 'oberfluegel.L'),
      ('oberfluegel.R', (0.14, -0.04, 0.04), (0.34, -0.24, 0.10), 'koerper'), ('unterfluegel.R', (0.34, -0.24, 0.10), (0.46, 0.20, -0.15), 'oberfluegel.R'),
      ('schenkel.L', (-0.11, 0.0, -0.12), (-0.15, -0.10, -0.24), 'wurzel'), ('lauf.L', (-0.15, -0.10, -0.24), (-0.21, -0.08, -0.31), 'schenkel.L'), ('fuss.L', (-0.21, -0.08, -0.31), (-0.24, -0.18, -0.46), 'lauf.L'),
      ('schenkel.R', (0.11, 0.0, -0.12), (0.14, -0.12, -0.24), 'wurzel'), ('lauf.R', (0.14, -0.12, -0.24), (0.17, -0.12, -0.31), 'schenkel.R'), ('fuss.R', (0.17, -0.12, -0.31), (0.19, -0.22, -0.46), 'lauf.R')]
arm = skelett(KN, P); SEG = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in arm.data.bones}
for n, *_ in KN: o.vertex_groups.new(name=n)
STARR = {13: 'kopf', 17: 'kopf', 21: 'kopf', 22: 'kopf', 7: 'unterfluegel.L', 6: 'schweif', 9: 'koerper', 10: 'koerper', 12: 'koerper', 20: 'koerper',
         2: 'fuss.L', 3: 'fuss.R', 8: 'oberfluegel.R', 5: 'oberfluegel.R', 15: 'unterfluegel.R', 4: 'oberfluegel.L', 11: 'oberfluegel.L', 14: 'oberfluegel.L', 16: 'unterfluegel.L', 18: 'unterfluegel.L', 19: 'oberfluegel.L'}
eps = 0.01 * F
for v in me.vertices:
    k = INS[v.index]; c = R(v.co)
    if k in STARR: ws = [(STARR[k], 1.0)]
    elif k == 1: ws = weich(v.co, ['kopf', 'hals'] if c.z > 0.05 else ['hals', 'koerper'], SEG, eps)
    else:
        if c.x < -0.15 and c.z > 0.03: kd = ['oberfluegel.L', 'unterfluegel.L', 'koerper']
        elif c.x > 0.2 or (c.x > 0.12 and c.z > -0.05): kd = ['oberfluegel.R', 'unterfluegel.R', 'koerper']
        elif c.z < -0.1 and abs(c.x) < 0.22 and c.y < 0.12: kd = ['schenkel.L', 'lauf.L', 'koerper'] if c.x < 0 else ['schenkel.R', 'lauf.R', 'koerper']
        elif c.y > 0.15 and c.z < -0.1: kd = ['schweif', 'koerper']
        else: kd = ['koerper', 'hals', 'oberfluegel.L', 'oberfluegel.R']
        ws = weich(v.co, kd, SEG, eps)
    for n, w in ws: o.vertex_groups[n].add([v.index], w, 'REPLACE')
o.parent = arm; md = o.modifiers.new('skelett', 'ARMATURE'); md.object = arm
# ---------- Bewegungen ----------
po = Pose(arm, P); d = po.dreh; s = po.schieb
def fluegel(heb_L=0.0, heb_R=0.0, vor=0.0, knick=0.0):          # heb: Flügel hoch (+), vor: nach vorn schwenken, knick: Handflügel einklappen
    d('oberfluegel.L', (Y, heb_L), (Z, -vor)); d('oberfluegel.R', (Y, -heb_R), (Z, vor))
    d('unterfluegel.L', (Y, knick)); d('unterfluegel.R', (Y, -knick))
def beine(L=0.0, Rr=0.0, hub_L=0.0, hub_R=0.0):                  # Schwung vor (+)
    d('schenkel.L', (X, -L)); d('lauf.L', (X, hub_L)); d('fuss.L', (X, L * 0.5 - hub_L * 0.6))
    d('schenkel.R', (X, -Rr)); d('lauf.R', (X, hub_R)); d('fuss.R', (X, Rr * 0.5 - hub_R * 0.6))
def ruhe(u):
    p = 2 * math.pi * u; a = math.sin(p)
    s('wurzel', dz=0.012 * a); d('koerper', (X, 1.5 * a)); d('hals', (X, -2 * a))
    d('kopf', (Z, k1([(0, 0), (0.25, 0), (0.33, 25), (0.5, 25), (0.58, -18), (0.75, -18), (0.83, 0), (1, 0)], u)), (X, 3 * math.sin(2 * p)))
    z = k1([(0, 0), (0.42, 0), (0.46, 1), (0.52, 0), (0.86, 0), (0.9, 1), (0.95, 0), (1, 0)], u)          # Flügelzucken
    fluegel(heb_L=4 * a + 10 * z, heb_R=-3 * a + 10 * z); d('schweif', (Z, 8 * math.sin(p + 0.5)), (X, 3 * a)); beine()
def gehen(u):
    p = 2 * math.pi * u; sn = math.sin(p); c = math.cos(p)
    s('wurzel', dz=0.03 * abs(c)); d('wurzel', (Z, 4 * sn)); d('koerper', (Y, 3 * sn), (X, 4)); d('hals', (X, -4 * abs(c))); d('kopf', (X, 6 * abs(c) - 3))
    beine(L=24 * sn, Rr=-24 * sn, hub_L=-30 * max(0, c), hub_R=-30 * max(0, -c)); fluegel(heb_L=6 * c, heb_R=6 * c, knick=4); d('schweif', (Z, 10 * sn))
def angriff(u):            # ducken, Flügelschlag-Sprung nach vorn, Krallen und Schnabel schlagen zu, landen
    duck = k1([(0, 0), (0.22, 1), (0.32, 0), (0.75, 0), (0.85, 0.6), (1, 0)], u); hoch = k1([(0, 0), (0.28, 0), (0.45, 1), (0.6, 0.7), (0.78, 0), (1, 0)], u)
    vor = k1([(0, 0), (0.28, 0), (0.55, 1), (0.8, 1), (1, 0)], u); schlag = k1([(0, 0), (0.3, 0), (0.48, -1), (0.56, 1), (0.7, 0.4), (1, 0)], u)
    s('wurzel', dy=-0.45 * vor, dz=0.35 * hoch - 0.12 * duck); d('wurzel', (X, -18 * hoch + 8 * duck))
    d('koerper', (X, 10 * duck + 14 * max(0, schlag))); d('hals', (X, -10 * duck + 22 * max(0, schlag) - 10 * max(0, -schlag))); d('kopf', (X, 16 * max(0, schlag)))
    fluegel(heb_L=-25 * duck + 75 * max(0, -schlag) - 35 * max(0, schlag) + 20 * hoch, heb_R=-25 * duck + 75 * max(0, -schlag) - 35 * max(0, schlag) + 20 * hoch, vor=20 * max(0, schlag))
    beine(L=-15 * duck + 55 * max(0, schlag) + 20 * hoch, Rr=-15 * duck + 55 * max(0, schlag) + 20 * hoch, hub_L=-40 * duck - 30 * hoch, hub_R=-40 * duck - 30 * hoch); d('schweif', (X, 20 * hoch))
def treffer(u):
    w = k1([(0, 0), (0.3, 1), (1, 0)], u); s('wurzel', dy=0.06 * w); d('koerper', (X, -12 * w)); d('hals', (X, -14 * w)); d('kopf', (X, -10 * w)); fluegel(heb_L=25 * w, heb_R=25 * w)
def tod(u):                # taumeln, zur Seite umkippen, Flügel schlaff
    f = k1([(0, 0), (0.6, 1), (1, 1)], u); t = k1([(0, 0), (0.25, 1), (0.45, 0.6), (1, 0)], u)
    s('wurzel', dz=1.2 * f); d('wurzel', (Y, 72 * f), (X, 6 * t)); d('hals', (X, 25 * f), (Z, 20 * f)); d('kopf', (X, 20 * f))
    fluegel(heb_L=30 * t - 20 * f, heb_R=30 * t + 35 * f, knick=-10 * f); beine(L=20 * f, Rr=35 * f, hub_L=-20 * f, hub_R=-10 * f); d('schweif', (Z, -15 * f))
BEW = {'ruhe': (ruhe, 72, True, None), 'gehen': (gehen, 32, True, None), 'angriff': (angriff, 36, False, {'treffer': 20}), 'treffer': (treffer, 12, False, None), 'tod': (tod, 48, False, {'halten': 60})}
info = backen(arm, po, BEW); arm['aktionen'] = json.dumps(info); arm['hoehe'] = HOEHE
bpy.ops.wm.save_as_mainfile(filepath=ZIEL); print('gebaut greif', len(me.polygons), 'Flaechen', {k: v['bilder'] for k, v in info.items()})
