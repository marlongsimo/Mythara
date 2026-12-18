"""Gegner-Rig: Skelett (NPC-Baukasten, 31 Knochen) mit Bein-IK und die Bewegungen ruhe, gehen, angriff, treffer, tod auf einem mit gegner_bau.py gebauten Modell.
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
def haltung():                                                           # Grundhaltung mit Knüppel/Schleuder: rechter Arm angewinkelt vorn
    pass
def ruhe(u, T):                                                          # lauernd, leicht wippend, Blick wandert
    p = 2 * math.pi * u; a = math.sin(p)
    koerper(dz=-0.004 + 0.004 * math.sin(2 * p), dx=0.008 * a, roll=1.2 * a, br=-1.5 * math.sin(2 * p), vor=3)
    kopf(nick=2, dreh_=8 * a)
    arm('L', o=-4 + 2 * math.sin(p + 1), ab=-6, u=-14, fi=20); arm('R', o=-14 + 2 * math.sin(p), ab=-4, u=-38, fi=40)
    fuss('L'); fuss('R'); rock(v=1 * a, h=-1 * a)
def gehen(u, T):
    p = 2 * math.pi * u; s = math.sin(p)
    koerper(dz=-0.012 + 0.012 * abs(math.cos(p)), dw=6 * s, vor=4, roll=2 * s)
    for S, ph in (('L', 0.0), ('R', math.pi)):
        cc = math.cos(p + ph); sn = math.sin(p + ph); fuss(S, dy=-0.16 * cc, dz=0.06 * max(0.0, sn), kipp=-12 * max(0.0, sn))
    arm('L', o=18 * math.cos(p + math.pi), ab=-6, u=-16, fi=20); arm('R', o=-12 + 10 * math.cos(p), ab=-4, u=-38, fi=40)
    kopf(nick=1, dreh_=-3 * s); rock(v=-8 * math.cos(p), h=6 * math.cos(p), s=2 * s)
def laufen(u, T):
    p = 2 * math.pi * u; s = math.sin(p)
    koerper(dz=-0.03 + 0.04 * abs(math.cos(p)), dw=9 * s, vor=12, roll=3 * s)
    for S, ph in (('L', 0.0), ('R', math.pi)):
        cc = math.cos(p + ph); sn = math.sin(p + ph); fuss(S, dy=-0.26 * cc, dz=0.12 * max(0.0, sn), kipp=-22 * max(0.0, sn))
    arm('L', o=34 * math.cos(p + math.pi), ab=-4, u=-50, fi=24); arm('R', o=-14 + 26 * math.cos(p), ab=-2, u=-60, fi=40)
    kopf(nick=-6, dreh_=-3 * s); rock(v=-16 * math.cos(p), h=12 * math.cos(p), s=3 * s)
def angriff_axt(u, T):                                                   # Knüppelhieb von oben
    koerper(dz=-0.02 * k1([(0, 0), (0.45, 0), (0.6, 1), (1, 0)], u), vor=k1([(0, 3), (0.35, -6), (0.6, 18), (0.8, 10), (1, 3)], u), dw=k1([(0, 0), (0.35, -16), (0.6, 12), (1, 0)], u), br=k1([(0, 0), (0.35, -8), (0.6, 10), (1, 0)], u))
    arm('R', o=k1([(0, -14), (0.35, -140), (0.45, -146), (0.62, -25), (0.8, -22), (1, -14)], u), ab=k1([(0, -4), (0.35, 8), (0.62, 0), (1, -4)], u), u=k1([(0, -38), (0.35, -30), (0.45, -34), (0.62, -5), (0.8, -16), (1, -38)], u), fi=40)
    arm('L', o=k1([(0, -4), (0.35, 18), (0.62, -24), (1, -4)], u), ab=-4, u=-24, fi=20); kopf(nick=k1([(0, 2), (0.35, -6), (0.62, 10), (1, 2)], u))
    fuss('L', dy=-0.10 * ss((u - 0.3) / 0.25) * (1 - ss((u - 0.8) / 0.2))); fuss('R'); rock()
def block(u, T):                                                         # Knüppel quer vor den Körper
    w = k1([(0, 0), (0.35, 1), (0.75, 1), (1, 0)], u)
    koerper(vor=-4 * w + 3, dw=-10 * w, dz=-0.02 * w); kopf(nick=6 * w)
    arm('R', o=-14 - 50 * w, ab=-4 + 30 * w, ein=30 * w, u=-38 - 50 * w, fi=40); arm('L', o=-4 - 50 * w, ab=-6 + 10 * w, u=-14 - 60 * w, fi=20)
    fuss('L', dy=-0.05 * w); fuss('R', dy=0.04 * w); rock()
def dolchwurf(u, T):                                                     # Schleuderwurf: weit zurück ausholen, über die Schulter nach vorn schleudern
    koerper(vor=k1([(0, 3), (0.4, -8), (0.65, 16), (1, 3)], u), dw=k1([(0, 0), (0.4, -24), (0.65, 18), (1, 0)], u), br=k1([(0, 0), (0.4, -10), (0.65, 10), (1, 0)], u))
    arm('R', o=k1([(0, -14), (0.4, 65), (0.5, 30), (0.65, -140), (0.85, -80), (1, -14)], u), ab=k1([(0, -4), (0.4, 18), (0.65, 8), (1, -4)], u), u=k1([(0, -38), (0.4, -15), (0.5, -60), (0.65, -10), (1, -38)], u), fi=40)
    arm('L', o=k1([(0, -4), (0.4, -50), (0.65, 20), (1, -4)], u), ab=-4, u=-30, fi=20); kopf(nick=k1([(0, 2), (0.4, -4), (0.65, 6), (1, 2)], u))
    fuss('L', dy=-0.10 * ss((u - 0.2) / 0.25) * (1 - ss((u - 0.85) / 0.15))); fuss('R'); rock()
def treffer(u, T):
    w = k1([(0, 0), (0.3, 1), (1, 0)], u)
    koerper(dz=-0.015 * w, vor=-10 * w + 3, br=-6 * w, dw=-8 * w, dx=0.03 * w); kopf(nick=-12 * w, dreh_=-8 * w)
    arm('L', o=12 * w - 4, ab=-6 + 10 * w, u=-14 - 14 * w, fi=20); arm('R', o=-14 + 14 * w, ab=-4 + 10 * w, u=-38 - 10 * w, fi=40); fuss('L'); fuss('R'); rock()
def tod(u, T):
    f = k1([(0, 0), (0.3, 0.25), (0.75, 1), (1, 1)], u); k = k1([(0, 0), (0.25, 1), (1, 1)], u)
    koerper(dz=-(0.15 * k + 0.62 * ss((u - 0.3) / 0.45)), vor=-90 * ss((u - 0.28) / 0.5) + 14 * k * (1 - ss((u - 0.28) / 0.3)), br=-6 * f, dw=10 * f)
    kopf(nick=-16 * f, dreh_=12 * f)
    for S in SX: arm(S, o=-20 * f + 10 * ss((u - 0.5) / 0.4), ab=24 * f, u=-30 * f, fi=40)
    fuss('L', dy=-0.12 * f, dz=0.08 * f); fuss('R', dy=0.1 * f, dz=0.06 * f); rock()
import os as _os
BEW = {'ruhe': (ruhe, 24, True), 'gehen': (gehen, 24, True), 'laufen': (laufen, 17, True), 'treffer': (treffer, 10, False), 'tod': (tod, 19, False)}
if _os.environ.get('VARIANTE') == 'schleuder': BEW['dolchwurf'] = (dolchwurf, 12, False)
else: BEW['angriff_axt'] = (angriff_axt, 16, False); BEW['block'] = (block, 12, False)
'''
main_ = re.sub(r"BEW = \{[^\n]*\n", "", main_, count=1)
main_ = main_.replace("a['mehr'] = json.dumps({})", "a['mehr'] = json.dumps({})")
exec(compile(kopf_ + mein + main_, 'gegner_rig', 'exec'), {'__name__': '__main__', '__file__': os.path.join(NPCZ, 'rig_npc.py'), 'sys': sys, 'os': os, 'GEGNER': GEGNER})
