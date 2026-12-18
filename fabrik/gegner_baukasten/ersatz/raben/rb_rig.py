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
for o_ in [x for x in bpy.data.objects if x.type == 'MESH' and 'knochen' in x]:          # Waffen starr an die Hand (Knoten waffe.*)
    for m_ in list(o_.modifiers): o_.modifiers.remove(m_)
    mw_ = o_.matrix_world.copy(); o_.parent = ARM; o_.parent_type = 'BONE'; o_.parent_bone = o_['knochen']; bpy.context.view_layer.update(); o_.matrix_world = mw_
def ruhe(u, T):                                                          # ruhig stehen, atmen, umsehen; Stab in der Rechten
    p = 2 * math.pi * u; a = math.sin(p)
    koerper(dz=-0.006 + 0.006 * math.sin(2 * p), dx=0.01 * a, roll=1.0 * a, br=-1.5 * math.sin(2 * p))
    kopf(nick=2 * math.sin(2 * p + 1), dreh_=k1([(0, 0), (0.3, 0), (0.4, 16), (0.55, 16), (0.65, -8), (0.8, -8), (0.9, 0), (1, 0)], u))
    arm('L', o=-3 + 1.5 * math.sin(2 * p), u=-14, fi=12); arm('R', o=-10 + 1.5 * math.sin(2 * p + 1), u=-24, fi=30)
    fuss('L'); fuss('R'); rock(v=1 * a, h=-1 * a)
def schritt(u, wy, wz, vor, ao, au):
    p = 2 * math.pi * u; s = math.sin(p)
    koerper(dz=-0.012 + 0.02 * abs(math.cos(p)) * wz / 0.06, dw=6 * s, vor=vor, roll=2 * s)
    for S, ph in (('L', 0.0), ('R', math.pi)):
        cc = math.cos(p + ph); sn = math.sin(p + ph); fuss(S, dy=-wy * cc, dz=wz * max(0.0, sn), kipp=-14 * max(0.0, sn))
    arm('L', o=ao * math.cos(p + math.pi), u=au, fi=12); arm('R', o=-10 + 0.4 * ao * math.cos(p), u=au - 10, fi=30)
    kopf(nick=-2); rock(v=-8 * math.cos(p) * wy / 0.16, h=6 * math.cos(p) * wy / 0.16)
def gehen(u, T): schritt(u, 0.15, 0.06, 3, 18, -16)
def laufen(u, T): schritt(u, 0.25, 0.10, 10, 38, -55)
def treffer(u, T):
    w = k1([(0, 0), (0.3, 1), (1, 0)], u)
    koerper(dz=-0.015 * w, vor=-9 * w, br=-6 * w, dw=-8 * w); kopf(nick=-12 * w, dreh_=-8 * w)
    arm('L', o=14 * w - 3, ab=10 * w, u=-14 - 20 * w, fi=20); arm('R', o=8 * w - 10, ab=6 * w, u=-24 - 10 * w, fi=30); fuss('L'); fuss('R'); rock(v=-6 * w)
def tod(u, T):
    f = k1([(0, 0), (0.3, 0.25), (0.75, 1), (1, 1)], u); k = k1([(0, 0), (0.25, 1), (1, 1)], u)
    koerper(dz=-(0.18 * k + 0.77 * ss((u - 0.3) / 0.45)), vor=-90 * ss((u - 0.28) / 0.5) + 12 * k * (1 - ss((u - 0.28) / 0.3)), br=-6 * f, dw=8 * f)
    kopf(nick=-18 * f, dreh_=10 * f)
    for S in SX: arm(S, o=-20 * f + 10 * ss((u - 0.5) / 0.4), ab=24 * f, u=-30 * f, fi=40)
    fuss('L', dy=-0.12 * f, dz=0.08 * f); fuss('R', dy=0.1 * f, dz=0.06 * f); rock()
def zauber_stab(u, T):                                                   # Stab nach vorn hoch reißen, Zauber nach vorn stoßen, zurück
    koerper(vor=k1([(0, 0), (0.4, -6), (0.65, 10), (1, 0)], u), br=k1([(0, 0), (0.4, -6), (0.65, 8), (1, 0)], u), dz=-0.01 * k1([(0, 0), (0.65, 1), (1, 0)], u))
    arm('R', o=k1([(0, -10), (0.4, -80), (0.5, -88), (0.65, -62), (1, -10)], u), u=k1([(0, -24), (0.4, -30), (0.65, -6), (1, -24)], u), ab=k1([(0, 0), (0.4, 8), (1, 0)], u), hd=k1([(0, 0), (0.4, 140), (0.65, 115), (1, 0)], u), fi=30)   # hd: Kristall nach vorn
    arm('L', o=k1([(0, -3), (0.45, -30), (0.65, -70), (1, -3)], u), u=k1([(0, -14), (0.45, -60), (0.65, -8), (1, -14)], u), fi=k1([(0, 12), (0.65, -10), (1, 12)], u))
    kopf(nick=k1([(0, 0), (0.4, -6), (0.65, 6), (1, 0)], u)); fuss('L'); fuss('R', dy=0.05 * k1([(0, 0), (0.6, 1), (1, 0)], u)); rock()
def bogen(u, T):                                                         # Bogen links vor, Sehne rechts zum Kinn ziehen, loslassen
    z_ = k1([(0, 0), (0.25, 1), (0.85, 1), (1, 0)], u); zug = k1([(0, 0), (0.25, 0.2), (0.6, 1), (0.66, 1), (0.7, 0.15), (1, 0)], u)
    koerper(dw=-18 * z_, br=-3 * z_); kopf(dreh_=14 * z_, nick=2 * z_)
    arm('L', o=-82 * z_ - 3 * (1 - z_), ab=6 * z_, u=-14 * (1 - z_), hd=86 * z_, fi=30)   # hd: Bogen bleibt senkrecht
    arm('R', o=-84 * z_ - 10 * (1 - z_), ab=10 * z_, u=-24 - 100 * zug * z_, fi=30); fuss('L', dy=-0.05 * z_); fuss('R', dy=0.04 * z_); rock()
def stich2h(u, T):                                                       # Speer mit beiden Händen: zurücknehmen, nach vorn stoßen
    w = k1([(0, 0), (0.35, 1), (0.45, 1), (0.58, -1), (0.75, -1), (1, 0)], u)
    koerper(vor=k1([(0, 0), (0.4, -6), (0.6, 14), (0.8, 12), (1, 0)], u), dw=k1([(0, 0), (0.4, -16), (0.6, 10), (1, 0)], u), dz=-0.02 * max(0.0, -w))
    arm('R', o=-10 + 25 * max(0.0, w) - 60 * max(0.0, -w), u=-24 - 60 * max(0.0, w) + 16 * max(0.0, -w), hd=120 * max(0.0, w) + 150 * max(0.0, -w), fi=34)   # hd: Spitze nach vorn
    arm('L', o=-3 - 30 * max(0.0, w) - 72 * max(0.0, -w), u=-14 - 50 * max(0.0, w) + 6 * max(0.0, -w), ab=4, fi=30)
    kopf(nick=6 * max(0.0, -w)); fuss('L', dy=-0.12 * max(0.0, -w)); fuss('R'); rock(v=-6 * max(0.0, -w))
BEW = {'ruhe': (ruhe, 48, True), 'gehen': (gehen, 22, True), 'laufen': (laufen, 16, True), 'treffer': (treffer, 9, False), 'tod': (tod, 24, False), 'zauber_stab': (zauber_stab, 15, False)}
if GEGNER == 'priester': BEW.update({'bogen': (bogen, 18, False), 'stich2h': (stich2h, 15, False)})
'''
main_ = re.sub(r"BEW = \{[^\n]*\n", "", main_, count=1)
exec(compile(kopf_ + mein + main_, 'gegner_rig', 'exec'), {'__name__': '__main__', '__file__': os.path.join(NPCZ, 'rig_npc.py'), 'sys': sys, 'os': os, 'GEGNER': GEGNER})
