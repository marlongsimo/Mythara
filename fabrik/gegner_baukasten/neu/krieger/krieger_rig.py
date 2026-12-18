"""Krieger-Rig (GEGNER=runenbrecher|waldorakel), aus knochen_rig.py abgeleitet. Gegner-Rig: Skelett (NPC-Baukasten, 31 Knochen) mit Bein-IK und die Bewegungen ruhe, gehen, angriff, treffer, tod auf einem mit gegner_bau.py gebauten Modell.
  <blender-python> lauf2.py <name.modell.blend> gegner_rig.py -- <ziel.blend>      (Umgebungsvariablen: GEGNER=grabwaechter_neu|moosgrabwaechter)
Erzeugt aus rig_npc.py (NPC-Baukasten, nur in der ZIP des Nutzers): der Kopf bis zu den Hilfsfunktionen arm/koerper/kopf/fuss wird übernommen, die Bewegungen sind neu."""
import os, sys, re
NPCZ = os.environ.get('NPCZ', '/tmp/claude-0/s/744156721948/scratchpad/npcz'); GEGNER = os.environ.get('GEGNER', 'grabwaechter_neu')
src = open(os.path.join(NPCZ, 'rig_npc.py')).read()
kopf_, rest = src.split('def ruhe(u, T):', 1); kopf_ = kopf_.replace("ARM = baue_skelett(GJ, 'skelett', rock_verformt=True); KN = ARM.data.bones", "ARM = baue_skelett(GJ, 'skelett', rock_verformt=True)\nfor n_, h_, t_, p_ in json.loads(ob['extrabones']):\n    bpy.context.view_layer.objects.active = ARM; bpy.ops.object.mode_set(mode='EDIT'); e_ = ARM.data.edit_bones.new(n_); e_.head = Vector(h_); e_.tail = Vector(t_); e_.parent = ARM.data.edit_bones[p_]; e_.use_connect = False; e_.use_deform = True; bpy.ops.object.mode_set(mode='OBJECT')\nKN = ARM.data.bones")
main_ = 'BEW = {' + rest.split('BEW = {', 1)[1]
kopf_ = kopf_.replace("LOS = -14", "LOS = %s" % os.environ.get('LOS', '-14')).replace("os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('--python') + 1]))", repr(NPCZ))
mein = r'''
def extra(n, *schritte):
    if n in KN: dreh(n, *schritte)
def ruhe(u, T):                                                          # aufrecht, schwer atmen, Blick schweift
    p = 2 * math.pi * u; a = math.sin(p)
    koerper(dz=0.004 * math.sin(2 * p), dx=0.006 * a, roll=1.0 * a, br=-2 * math.sin(2 * p), vor=1)
    kopf(nick=1 + 2 * math.sin(2 * p + 1), dreh_=k1([(0, 0), (0.3, 0), (0.4, 16), (0.55, 16), (0.65, -10), (0.8, -10), (0.9, 0), (1, 0)], u))
    arm('L', o=-3 + 3 * math.sin(2 * p), ab=2, u=-8, fi=20 + 6 * math.sin(2 * p))
    arm('R', o=-1 + 2 * math.sin(2 * p + 1.3), ab=1, u=-2, fi=34)
    fuss('L'); fuss('R'); rock(v=a, h=-a)
def gehen(u, T):                                                          # schwerer, aufrechter Schritt
    p = 2 * math.pi * u; s = math.sin(p)
    koerper(dz=-0.012 + 0.014 * abs(math.cos(p)), dw=6 * s, vor=3, roll=2 * s)
    for S, ph in (('L', 0.0), ('R', math.pi)):
        cc = math.cos(p + ph); sn = math.sin(p + ph); fuss(S, dy=-0.16 * cc, dz=0.07 * max(0.0, sn), kipp=-12 * max(0.0, sn))
    arm('L', o=20 * math.cos(p), ab=3, u=-10 - 10 * max(0, -math.cos(p)), fi=22)
    arm('R', o=-1 + 8 * math.cos(p + math.pi), ab=1, u=-2, fi=34)
    kopf(nick=1, dreh_=-4 * s); rock(v=-8 * math.cos(p), h=6 * math.cos(p), s=2 * s)
if GEGNER == 'runenbrecher':
    def angriff(u, T):                                                    # wuchtiger Axthieb: hoch hinter den Kopf, von oben nach vorn unten
        w = k1([(0, 0), (0.38, 1), (0.48, 1), (0.6, -0.4), (0.78, 0), (1, 0)], u)
        koerper(dz=-0.04 * abs(w), vor=k1([(0, 1), (0.38, -8), (0.48, -10), (0.6, 22), (0.8, 12), (1, 1)], u), dw=k1([(0, 0), (0.38, -16), (0.6, 12), (1, 0)], u), br=k1([(0, 0), (0.38, -10), (0.6, 12), (1, 0)], u))
        arm('R', o=k1([(0, -1), (0.38, -140), (0.48, -150), (0.6, -50), (0.78, -40), (1, -1)], u), ab=k1([(0, 1), (0.38, 12), (0.6, 4), (1, 1)], u), u=k1([(0, -2), (0.38, -30), (0.48, -35), (0.6, -10), (0.78, -18), (1, -2)], u), fi=34)
        extra('griff', (X, k1([(0, 0), (0.38, 120), (0.48, 125), (0.6, 150), (0.78, 130), (1, 0)], u)))
        arm('L', o=k1([(0, -3), (0.38, 20), (0.6, -30), (1, -3)], u), ab=12, u=-30, fi=26); kopf(nick=k1([(0, 1), (0.38, -10), (0.6, 12), (1, 1)], u))
        fuss('L', dy=-0.10 * ss((u - 0.3) / 0.2) * (1 - ss((u - 0.8) / 0.2))); fuss('R', dy=0.05 * ss((u - 0.4) / 0.15) * (1 - ss((u - 0.8) / 0.2))); rock()
    LANG, TREFF = 32, 19
else:
    def angriff(u, T):                                                    # Zauber: Stab heben, Spitze nach vorn stoßen, linke Hand wirft mit
        koerper(dz=-0.01 * ss(u / 0.4), vor=k1([(0, 1), (0.38, -4), (0.55, 10), (0.8, 6), (1, 1)], u), dw=k1([(0, 0), (0.38, -10), (0.55, 8), (1, 0)], u), br=k1([(0, 0), (0.38, -8), (0.55, 8), (1, 0)], u))
        arm('R', o=k1([(0, -1), (0.38, -70), (0.48, -75), (0.55, -45), (0.8, -35), (1, -1)], u), ab=k1([(0, 1), (0.38, 8), (1, 1)], u), u=k1([(0, -2), (0.38, -20), (0.55, -4), (1, -2)], u), fi=34)
        extra('griff', (X, k1([(0, 0), (0.38, 70), (0.48, 72), (0.55, 95), (0.8, 75), (1, 0)], u)))
        arm('L', o=k1([(0, -3), (0.38, 10), (0.55, -75), (0.8, -60), (1, -3)], u), ab=k1([(0, 2), (0.55, 10), (1, 2)], u), u=k1([(0, -8), (0.38, -50), (0.55, -10), (1, -8)], u), fi=k1([(0, 20), (0.5, 40), (0.55, 0), (1, 20)], u))
        kopf(nick=k1([(0, 1), (0.38, -6), (0.55, 8), (1, 1)], u)); fuss('L'); fuss('R', dy=0.06 * ss((u - 0.35) / 0.2) * (1 - ss((u - 0.8) / 0.2))); rock()
    LANG, TREFF = 28, 15
def treffer(u, T):
    w = k1([(0, 0), (0.25, 1), (1, 0)], u)
    koerper(dz=-0.02 * w, vor=-8 * w + 4, br=-6 * w, dw=-8 * w, dx=0.04 * w); kopf(nick=-10 * w, dreh_=-8 * w)
    for S in SX: arm(S, o=12 * w - 4, ab=8 * w, u=-10 - 14 * w, fi=30)
    extra('rucksack', (X, 10 * w)); extra('bart', (X, 15 * w)); extra('ohr.L', (Zx, 20 * w)); extra('ohr.R', (Zx, -20 * w)); fuss('L'); fuss('R'); rock()
def tod(u, T):
    f = k1([(0, 0), (0.3, 0.25), (0.75, 1), (1, 1)], u); k = k1([(0, 0), (0.25, 1), (1, 1)], u)
    koerper(dz=-(0.18 * k + 0.77 * ss((u - 0.3) / 0.45)) * 1.0, vor=-90 * ss((u - 0.28) / 0.5) + 12 * k * (1 - ss((u - 0.28) / 0.3)), br=-6 * f, dw=8 * f)
    kopf(nick=-18 * f, dreh_=10 * f)
    for S in SX: arm(S, o=-20 * f + 10 * ss((u - 0.5) / 0.4), ab=24 * f, u=-30 * f, fi=40)
    extra('ohr.L', (Zx, 25 * f)); extra('ohr.R', (Zx, -25 * f)); extra('rucksack', (X, 15 * f)); fuss('L', dy=-0.12 * f, dz=0.08 * f); fuss('R', dy=0.1 * f, dz=0.06 * f); rock()
BEW = {'ruhe': (ruhe, 72, True), 'gehen': (gehen, 28, True), 'angriff': (angriff, LANG, False), 'treffer': (treffer, 12, False), 'tod': (tod, 60, False)}
'''
main_ = re.sub(r"BEW = \{[^\n]*\n", "", main_, count=1)
main_ = main_.replace("a['mehr'] = json.dumps({})", "a['mehr'] = json.dumps({'angriff': {'treffer': TREFF}, 'tod': {'halten': 60}}.get(name, {}))")
exec(compile(kopf_ + mein + main_, 'gegner_rig', 'exec'), {'__name__': '__main__', '__file__': os.path.join(NPCZ, 'rig_npc.py'), 'sys': sys, 'os': os, 'GEGNER': GEGNER})
