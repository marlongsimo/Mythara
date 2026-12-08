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
def ruhe(u, T):                                                          # lauernd: schwer atmen, Kopf ruckt, Ohren zucken, Rucksack und Bart wippen
    p = 2 * math.pi * u; a = math.sin(p)
    koerper(dz=-0.006 + 0.008 * math.sin(2 * p), dx=0.012 * a, roll=1.5 * a, br=-2 * math.sin(2 * p), vor=4)
    kopf(nick=4 + 3 * math.sin(2 * p + 1), dreh_=k1([(0, 0), (0.3, 0), (0.38, 22), (0.55, 22), (0.62, -14), (0.8, -14), (0.9, 0), (1, 0)], u), neig=-3 * a)
    for S in SX: arm(S, o=-4 + 3 * math.sin(2 * p + (0 if S == 'L' else 1.3)), ab=2, u=-10, fi=24 + 6 * math.sin(2 * p))
    arm('R', o=-8 + 2 * math.sin(2 * p), ab=2, u=-24, fi=30)
    extra('rucksack', (X, 3 * math.sin(2 * p - 0.6))); extra('bart', (X, 4 * math.sin(2 * p + 0.5))); k = k1([(0, 0), (0.30, 0), (0.33, 1), (0.37, 0), (0.7, 0), (0.73, 1), (0.77, 0), (1, 0)], u)
    extra('ohr.L', (Zx, 14 * k)); extra('ohr.R', (Zx, -14 * k)); fuss('L'); fuss('R'); rock(v=1 * a, h=-1 * a)
def gehen(u, T):                                                          # huschender Krabbelgang, tief gebückt
    p = 2 * math.pi * u; s = math.sin(p)
    koerper(dz=-0.025 + 0.025 * abs(math.cos(p)), dw=9 * s, vor=9, roll=3 * s)
    for S, ph in (('L', 0.0), ('R', math.pi)):
        cc = math.cos(p + ph); sn = math.sin(p + ph); fuss(S, dy=-0.18 * cc, dz=0.08 * max(0.0, sn), kipp=-16 * max(0.0, sn))
        arm(S, o=26 * cc, ab=3, u=-12 - 14 * max(0, -cc), fi=26)
    arm('R', o=26 * math.cos(p + math.pi) * 0.8, ab=3, u=-30, fi=30)
    kopf(nick=-4 + 6, dreh_=-5 * s); extra('rucksack', (X, 6 * math.cos(2 * p))); extra('bart', (X, 8 * math.cos(2 * p + 0.5))); extra('ohr.L', (Zx, 6 * s)); extra('ohr.R', (Zx, 6 * s)); rock(v=-10 * math.cos(p), h=8 * math.cos(p), s=3 * s)
def angriff(u, T):                                                        # Hackenhieb: hoch über den Kopf ausholen, von oben zuschlagen, zurück
    w = k1([(0, 0), (0.35, 1), (0.45, 1), (0.58, -0.4), (0.75, 0), (1, 0)], u)
    koerper(dz=-0.03 * abs(w), vor=k1([(0, 4), (0.35, -8), (0.45, -10), (0.58, 26), (0.78, 14), (1, 4)], u), dw=k1([(0, 0), (0.35, -14), (0.58, 10), (1, 0)], u), br=k1([(0, 0), (0.35, -10), (0.58, 14), (1, 0)], u))
    arm('R', o=k1([(0, -8), (0.35, -140), (0.45, -150), (0.58, -50), (0.75, -40), (1, -8)], u), ab=k1([(0, 2), (0.35, 12), (0.58, 4), (1, 2)], u), u=k1([(0, -24), (0.35, -30), (0.45, -35), (0.58, -10), (0.75, -20), (1, -24)], u), fi=34)
    extra('waffe', (X, k1([(0, 0), (0.35, 90), (0.45, 95), (0.58, 130), (0.75, 110), (1, 0)], u)))
    arm('L', o=k1([(0, -4), (0.35, 20), (0.58, -30), (1, -4)], u), ab=12, u=-30, fi=26); kopf(nick=k1([(0, 4), (0.35, -10), (0.58, 14), (1, 4)], u))
    fuss('L', dy=-0.08 * ss((u - 0.3) / 0.2) * (1 - ss((u - 0.8) / 0.2))); fuss('R', dy=0.05 * ss((u - 0.4) / 0.15) * (1 - ss((u - 0.8) / 0.2)))
    extra('rucksack', (X, k1([(0, 0), (0.35, 8), (0.58, -14), (1, 0)], u))); extra('bart', (X, k1([(0, 0), (0.58, -20), (0.8, 10), (1, 0)], u))); rock()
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
BEW = {'ruhe': (ruhe, 72, True), 'gehen': (gehen, 24, True), 'angriff': (angriff, 30, False), 'treffer': (treffer, 12, False), 'tod': (tod, 60, False)}
'''
main_ = re.sub(r"BEW = \{[^\n]*\n", "", main_, count=1)
main_ = main_.replace("a['mehr'] = json.dumps({})", "a['mehr'] = json.dumps({'angriff': {'treffer': 17}, 'tod': {'halten': 60}}.get(name, {}))")
exec(compile(kopf_ + mein + main_, 'gegner_rig', 'exec'), {'__name__': '__main__', '__file__': os.path.join(NPCZ, 'rig_npc.py'), 'sys': sys, 'os': os, 'GEGNER': GEGNER})
