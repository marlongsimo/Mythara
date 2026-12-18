"""Gegner-Rig: Skelett (NPC-Baukasten, 31 Knochen) mit Bein-IK und die Bewegungen ruhe, gehen, angriff, treffer, tod auf einem mit gegner_bau.py gebauten Modell.
  <blender-python> lauf2.py <name.modell.blend> gegner_rig.py -- <ziel.blend>      (Umgebungsvariablen: GEGNER=grabwaechter_neu|moosgrabwaechter)
Erzeugt aus rig_npc.py (NPC-Baukasten, nur in der ZIP des Nutzers): der Kopf bis zu den Hilfsfunktionen arm/koerper/kopf/fuss wird übernommen, die Bewegungen sind neu."""
import os, sys, re
NPCZ = os.environ.get('NPCZ', '/tmp/claude-0/s/744156721948/scratchpad/npcz'); GEGNER = os.environ.get('GEGNER', 'grabwaechter_neu')
src = open(os.path.join(NPCZ, 'rig_npc.py')).read()
src = src.replace("PB = ARM.pose.bones\n", "PB = ARM.pose.bones\nfor o_ in [o for o in bpy.data.objects if o.type == 'MESH' and 'knochen' in o]:\n    mw_ = o_.matrix_world.copy(); o_.modifiers.clear(); o_.parent = ARM; o_.parent_type = 'BONE'; o_.parent_bone = o_['knochen']; bpy.context.view_layer.update(); o_.matrix_world = mw_\n", 1)
kopf_, rest = src.split('def ruhe(u, T):', 1); kopf_ = kopf_.replace("ARM = baue_skelett(GJ, 'skelett', rock_verformt=True); KN = ARM.data.bones", "ARM = baue_skelett(GJ, 'skelett', rock_verformt=True)\nfor n_, h_, t_, p_ in json.loads(ob['extrabones']):\n    bpy.context.view_layer.objects.active = ARM; bpy.ops.object.mode_set(mode='EDIT'); e_ = ARM.data.edit_bones.new(n_); e_.head = Vector(h_); e_.tail = Vector(t_); e_.parent = ARM.data.edit_bones[p_]; e_.use_connect = False; e_.use_deform = True; bpy.ops.object.mode_set(mode='OBJECT')\nKN = ARM.data.bones")
main_ = 'BEW = {' + rest.split('BEW = {', 1)[1]
kopf_ = kopf_.replace("LOS = -14", "LOS = %s" % os.environ.get('LOS', '-14')).replace("os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('--python') + 1]))", repr(NPCZ))
WAFFE = os.environ.get('WAFFE', 'saebel')
mein = r'''
WAFFE = %r
def extra(n, *schritte):
    if n in KN: dreh(n, *schritte)
def beine_gehen(p, w=0.16, h=0.07, kipp=-14):
    for S, ph in (('L', 0.0), ('R', math.pi)):
        cc = math.cos(p + ph); sn = math.sin(p + ph); fuss(S, dy=-w * cc, dz=h * max(0.0, sn), kipp=kipp * max(0.0, sn))
def halten_R(o_, u_, wf=0.0, roll=25.0, **k):                                         # Waffenarm; Armbrust bleibt nach vorn gerichtet
    arm('R', o=o_, u=u_, fi=40, **k)
    extra('waffe', (X, (-(o_ + u_) if WAFFE == 'armbrust' else 0) + wf), (Y, roll if WAFFE == 'armbrust' else 0))
def ruhe(u, T):
    p = 2 * math.pi * u; a = math.sin(p)
    koerper(dz=0.004 * math.sin(2 * p), dx=0.006 * a, roll=1.2 * a, br=-2 * math.sin(2 * p), vor=2)
    kopf(nick=2 + 2 * math.sin(2 * p), dreh_=k1([(0, 0), (0.35, 0), (0.45, 18), (0.6, 18), (0.7, -10), (0.85, -10), (0.95, 0), (1, 0)], u))
    if WAFFE == 'armbrust': halten_R(-25, -45, wf=10); arm('L', o=-35 + 2 * a, ab=-8, ein=45, u=-55, fi=30)
    else: halten_R(-14 + 3 * a, -32, wf=12); arm('L', o=-4 + 3 * a, ab=2, u=-14, fi=20)
    fuss('L'); fuss('R'); rock(v=a, h=-a)
def gehen(u, T):
    p = 2 * math.pi * u; s = math.sin(p)
    koerper(dz=-0.012 + 0.016 * abs(math.cos(p)), dw=7 * s, vor=4, roll=2 * s); beine_gehen(p)
    if WAFFE == 'armbrust': halten_R(-25 + 4 * math.cos(p), -45); arm('L', o=-35 + 4 * math.cos(p), ab=-8, ein=45, u=-55, fi=30)
    else: halten_R(-14 + 14 * math.cos(p + math.pi), -32, wf=12); arm('L', o=22 * math.cos(p), ab=2, u=-14 - 10 * max(0, -math.cos(p)), fi=20)
    kopf(nick=2, dreh_=-3 * s); rock(v=-8 * math.cos(p), h=6 * math.cos(p), s=2 * s)
def laufen(u, T):
    p = 2 * math.pi * u; s = math.sin(p)
    koerper(dz=-0.03 + 0.05 * abs(math.cos(p)), dw=10 * s, vor=12, roll=3 * s); beine_gehen(p, w=0.26, h=0.13, kipp=-24)
    if WAFFE == 'armbrust': halten_R(-30 + 8 * math.cos(p), -50); arm('L', o=-35 + 8 * math.cos(p), ab=-8, ein=45, u=-60, fi=30)
    else: halten_R(-20 + 30 * math.cos(p + math.pi), -50, wf=12); arm('L', o=38 * math.cos(p), ab=4, u=-50, fi=30)
    kopf(nick=-6); rock(v=-14 * math.cos(p), h=10 * math.cos(p), s=3 * s)
def angriff(u, T):                                                        # Säbelhieb: über die Schulter ausholen, schräg nach vorn unten schlagen
    koerper(vor=k1([(0, 2), (0.35, -6), (0.62, 16), (0.8, 10), (1, 2)], u), dw=k1([(0, 0), (0.35, -22), (0.62, 20), (0.85, 6), (1, 0)], u), br=k1([(0, 0), (0.35, -8), (0.62, 10), (1, 0)], u), dz=k1([(0, 0), (0.62, -0.03), (1, 0)], u))
    arm('R', o=k1([(0, -14), (0.35, -140), (0.45, -148), (0.62, -45), (0.8, -35), (1, -14)], u), ab=k1([(0, 0), (0.35, 22), (0.62, 0), (1, 0)], u), u=k1([(0, -32), (0.35, -30), (0.62, -8), (1, -32)], u), fi=40)
    extra('waffe', (X, k1([(0, 12), (0.35, 30), (0.62, 80), (0.8, 60), (1, 12)], u)))
    arm('L', o=k1([(0, -4), (0.35, 18), (0.62, -26), (1, -4)], u), ab=10, u=-24, fi=20); kopf(nick=k1([(0, 2), (0.35, -6), (0.62, 10), (1, 2)], u))
    fuss('L', dy=-0.10 * ss((u - 0.3) / 0.25) * (1 - ss((u - 0.8) / 0.2))); fuss('R'); rock()
def block(u, T):                                                          # Säbel quer vor den Kopf
    w = k1([(0, 0), (0.3, 1), (0.75, 1), (1, 0)], u)
    koerper(vor=-4 * w, dw=-10 * w, dz=-0.02 * w)
    arm('R', o=-14 - 66 * w, ab=4 * w, ein=30 * w, u=-32 - 58 * w, fi=40); extra('waffe', (X, 12 + 20 * w), (Zx, 80 * w))
    arm('L', o=-4 - 30 * w, ab=4, u=-14 - 40 * w, fi=20); kopf(nick=-6 * w); fuss('L', dy=0.05 * w); fuss('R', dy=-0.05 * w); rock()
def zielen(u, T):                                                         # Armbrust an die Schulter heben
    w = k1([(0, 0), (0.8, 1), (1, 1)], u)
    koerper(vor=2 - 2 * w, dw=-12 * w); halten_R(-25 - 55 * w, -45 - 45 * w, roll=25 - 50 * w); arm('L', o=-35 - 45 * w, ab=-8 + 10 * w, ein=45 - 10 * w, u=-55 + 15 * w, fi=30)
    kopf(nick=6 * w, dreh_=8 * w, neig=-6 * w); fuss('L', dy=-0.06 * w); fuss('R', dy=0.04 * w); rock()
def schiessen(u, T):                                                      # aus dem Anschlag: Rückstoß, dann zurück in den Anschlag
    r = k1([(0, 0), (0.12, 1), (0.45, 0.3), (1, 0)], u)
    koerper(vor=-6 * r, dw=-12, dz=-0.01 * r); halten_R(-80 + 10 * r, -90 + 8 * r, wf=-12 * r, roll=-25); arm('L', o=-80 + 10 * r, ab=2, ein=35, u=-40, fi=30)
    kopf(nick=6 - 6 * r, dreh_=8, neig=-6); fuss('L', dy=-0.06); fuss('R', dy=0.04); rock()
def nachladen(u, T):                                                      # Armbrust senken, Sehne mit links spannen, Bolzen auflegen, wieder heben
    w = k1([(0, 0), (0.2, 1), (0.8, 1), (1, 0)], u); z_ = k1([(0, 0), (0.25, 0), (0.45, 1), (0.6, 1), (0.7, 0.4), (1, 0)], u)
    koerper(vor=2 + 14 * w, dz=-0.03 * w); halten_R(-25 + 5 * w, -45 + 10 * w, wf=40 * w)
    arm('L', o=-35 - 25 * z_ + 10 * w, ab=-8, ein=45, u=-55 - 40 * z_ + 25 * (1 - z_) * w, fi=30 + 20 * z_); kopf(nick=4 + 16 * w); fuss('L'); fuss('R'); rock()
def treffer(u, T):
    w = k1([(0, 0), (0.25, 1), (1, 0)], u)
    koerper(dz=-0.02 * w, vor=-10 * w + 2, br=-6 * w, dw=-8 * w, dx=0.03 * w); kopf(nick=-12 * w, dreh_=-8 * w)
    if WAFFE == 'armbrust': halten_R(-25 + 10 * w, -45 + 10 * w); arm('L', o=-35 + 15 * w, ab=-8 + 10 * w, ein=45, u=-55 + 20 * w, fi=30)
    else: halten_R(-14 + 14 * w, -32 - 10 * w, wf=12); arm('L', o=-4 + 14 * w, ab=2 + 10 * w, u=-14 - 10 * w, fi=20)
    fuss('L'); fuss('R'); rock()
def tod(u, T):
    f = k1([(0, 0), (0.3, 0.25), (0.75, 1), (1, 1)], u); k = k1([(0, 0), (0.25, 1), (1, 1)], u)
    koerper(dz=-(0.15 * k + 0.62 * ss((u - 0.3) / 0.45)), vor=-88 * ss((u - 0.28) / 0.5) + 14 * k * (1 - ss((u - 0.28) / 0.3)), br=-6 * f, dw=8 * f)
    kopf(nick=-16 * f, dreh_=12 * f)
    if WAFFE == 'armbrust': halten_R(-25 + 30 * f, -45 + 30 * f)
    else: halten_R(-14 + 30 * f, -32 + 20 * f, wf=12)
    arm('L', o=-4 - 20 * f + 10 * ss((u - 0.5) / 0.4), ab=30 * f, u=-20 * f, fi=40); fuss('L', dy=-0.12 * f, dz=0.08 * f); fuss('R', dy=0.1 * f, dz=0.06 * f); rock()
if WAFFE == 'armbrust':
    BEW = {'ruhe': (ruhe, 48, True), 'gehen': (gehen, 24, True), 'laufen': (laufen, 16, True), 'zielen': (zielen, 12, False), 'schiessen': (schiessen, 12, False), 'nachladen': (nachladen, 24, False), 'treffer': (treffer, 9, False), 'tod': (tod, 24, False)}
else:
    BEW = {'ruhe': (ruhe, 48, True), 'gehen': (gehen, 24, True), 'laufen': (laufen, 16, True), 'angriff': (angriff, 16, False), 'block': (block, 12, False), 'treffer': (treffer, 9, False), 'tod': (tod, 24, False)}
''' % WAFFE
main_ = re.sub(r"BEW = \{[^\n]*\n", "", main_, count=1)

exec(compile(kopf_ + mein + main_, 'gegner_rig', 'exec'), {'__name__': '__main__', '__file__': os.path.join(NPCZ, 'rig_npc.py'), 'sys': sys, 'os': os, 'GEGNER': GEGNER})
