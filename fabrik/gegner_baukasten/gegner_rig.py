"""Gegner-Rig: Skelett (NPC-Baukasten, 31 Knochen) mit Bein-IK und die Bewegungen ruhe, gehen, angriff, treffer, tod auf einem mit gegner_bau.py gebauten Modell.
  <blender-python> lauf2.py <name.modell.blend> gegner_rig.py -- <ziel.blend>      (Umgebungsvariablen: GEGNER=grabwaechter_neu|moosgrabwaechter)
Erzeugt aus rig_npc.py (NPC-Baukasten, nur in der ZIP des Nutzers): der Kopf bis zu den Hilfsfunktionen arm/koerper/kopf/fuss wird übernommen, die Bewegungen sind neu."""
import os, sys, re
NPCZ = os.environ.get('NPCZ', '/tmp/claude-0/s/744156721948/scratchpad/npcz'); GEGNER = os.environ.get('GEGNER', 'grabwaechter_neu')
src = open(os.path.join(NPCZ, 'rig_npc.py')).read()
kopf_, rest = src.split('def ruhe(u, T):', 1); main_ = 'BEW = {' + rest.split('BEW = {', 1)[1]
kopf_ = kopf_.replace("LOS = -14", "LOS = %s" % os.environ.get('LOS', '-14')).replace("os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('--python') + 1]))", repr(NPCZ))
mein = r'''
GB = GEGNER == 'grabwaechter_neu'
def ruhe(u, T):                                                          # schweres Atmen, Gewicht verlagern, Kopf pendelt
    p = 2 * math.pi * u; a = math.sin(p)
    koerper(dz=-0.012 + 0.012 * math.sin(2 * p), dx=0.02 * a, roll=1.2 * a, br=-2 * math.sin(2 * p), vor=3 if GB else 0)
    kopf(nick=3 * math.sin(2 * p + 1) + (6 if GB else 0), dreh_=k1([(0, 0), (0.35, 0), (0.45, 14), (0.6, 14), (0.7, -8), (0.85, -8), (1, 0)], u), neig=-2 * a)
    for S in SX: arm(S, o=-3 + 2 * math.sin(2 * p + (0 if S == 'L' else 1)), ab=2 * math.sin(2 * p), u=-8, fi=14)
    fuss('L'); fuss('R'); rock()
def gehen(u, T):
    p = 2 * math.pi * u; s = math.sin(p)
    koerper(dz=-0.03 + 0.03 * abs(math.cos(p)), dw=6 * s, vor=5 if GB else 2, roll=3 * s)
    for S, ph in (('L', 0.0), ('R', math.pi)):
        cc = math.cos(p + ph); sn = math.sin(p + ph); fuss(S, dy=-0.24 * cc, dz=0.1 * max(0.0, sn), kipp=-16 * max(0.0, sn))
        arm(S, o=(18 if GB else 8) * cc, u=-10 - 8 * max(0, -cc), fi=14)
    kopf(nick=-2 + (8 if GB else 0), dreh_=-4 * s); rock()
def angriff(u, T):                                                        # Grabwächter: Klauenhieb von oben rechts; Moosgrabwächter: Streitkolben über den Kopf und herabschmettern
    p = 2 * math.pi * u
    if GB:
        w = k1([(0, 0), (0.30, 1), (0.42, 0.9), (0.55, -0.2), (0.75, 0.0), (1, 0)], u)             # 1 = ausgeholt, -0.2 = durchgezogen
        koerper(dz=-0.03 * abs(w), vor=k1([(0, 3), (0.3, -8), (0.45, 4), (0.55, 22), (0.8, 8), (1, 3)], u), dw=k1([(0, 0), (0.3, -22), (0.55, 28), (0.8, 8), (1, 0)], u), br=k1([(0, 0), (0.3, -6), (0.55, 10), (1, 0)], u))
        arm('R', o=k1([(0, -3), (0.3, 70), (0.42, 78), (0.55, -80), (0.8, -35), (1, -3)], u), ab=k1([(0, 0), (0.3, 38), (0.55, 10), (1, 0)], u), u=k1([(0, -8), (0.3, -70), (0.55, -10), (1, -8)], u), fi=40)
        arm('L', o=k1([(0, -3), (0.3, 20), (0.55, -25), (1, -3)], u), ab=8, u=-20, fi=14); kopf(nick=k1([(0, 6), (0.3, -8), (0.55, 18), (1, 6)], u))
        fuss('L', dy=0.06 * max(0, 0.55 - abs(u - 0.5) * 3)); fuss('R', dy=-0.08 * ss((u - 0.35) / 0.2) * (1 - ss((u - 0.8) / 0.2)))
    else:
        koerper(dz=-0.02, vor=k1([(0, 0), (0.35, -10), (0.5, -10), (0.6, 14), (0.85, 8), (1, 0)], u), dw=k1([(0, 0), (0.35, 10), (0.6, -14), (0.85, -4), (1, 0)], u), br=k1([(0, 0), (0.35, -8), (0.6, 12), (1, 0)], u))
        arm('R', o=k1([(0, -3), (0.35, -150), (0.5, -158), (0.6, -45), (0.85, -35), (1, -3)], u), ab=k1([(0, 0), (0.35, 6), (0.6, 0), (1, 0)], u), u=k1([(0, -8), (0.35, -40), (0.6, -4), (1, -8)], u), fi=30)
        arm('L', o=k1([(0, 0), (0.35, -12), (0.6, 10), (1, 0)], u), ab=3, u=-12, fi=10); kopf(nick=k1([(0, 0), (0.35, -6), (0.6, 12), (1, 0)], u))
        fuss('L', dy=-0.05 * ss((u - 0.45) / 0.15) * (1 - ss((u - 0.8) / 0.2))); fuss('R', dy=0.05 * ss((u - 0.45) / 0.15) * (1 - ss((u - 0.8) / 0.2)))
    rock()
def treffer(u, T):                                                        # zuckt zurück
    w = k1([(0, 0), (0.25, 1), (1, 0)], u)
    koerper(dz=-0.02 * w, vor=-9 * w, br=-6 * w, dw=-6 * w, dx=0.04 * w); kopf(nick=-8 * w, dreh_=-6 * w)
    for S in SX: arm(S, o=10 * w - 3, ab=6 * w, u=-8 - 10 * w, fi=14)
    fuss('L'); fuss('R'); rock()
def tod(u, T):                                                            # knickt in den Knien ein und kippt nach hinten, bleibt liegen
    f = k1([(0, 0), (0.3, 0.25), (0.75, 1), (1, 1)], u); k = k1([(0, 0), (0.25, 1), (1, 1)], u)
    koerper(dz=-(0.18 * k + 0.77 * ss((u - 0.3) / 0.45)) * 1.0, vor=-92 * ss((u - 0.28) / 0.5) + 10 * k * (1 - ss((u - 0.28) / 0.3)), br=-6 * f, dw=8 * f)
    kopf(nick=-18 * f, dreh_=10 * f)
    for S in SX: arm(S, o=-20 * f + 10 * ss((u - 0.5) / 0.4), ab=22 * f, u=-30 * f, fi=30)
    fuss('L', dy=-0.12 * f, dz=0.08 * f); fuss('R', dy=0.1 * f, dz=0.06 * f); rock()
BEW = {'ruhe': (ruhe, 72, True), 'gehen': (gehen, 32, True), 'angriff': (angriff, 32 if GB else 40, False), 'treffer': (treffer, 12, False), 'tod': (tod, 72, False)}
'''
main_ = re.sub(r"BEW = \{[^\n]*\n", "", main_, count=1)
main_ = main_.replace("a['mehr'] = json.dumps({})", "a['mehr'] = json.dumps({'angriff': {'treffer': (18 if GB else 23)}, 'tod': {'halten': 72}}.get(name, {}))")
exec(compile(kopf_ + mein + main_, 'gegner_rig', 'exec'), {'__name__': '__main__', '__file__': os.path.join(NPCZ, 'rig_npc.py'), 'sys': sys, 'os': os, 'GEGNER': GEGNER})
