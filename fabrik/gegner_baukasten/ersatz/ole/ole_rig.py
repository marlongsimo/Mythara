"""Gegner-Rig: Skelett (NPC-Baukasten, 31 Knochen) mit Bein-IK und die Bewegungen ruhe, gehen, laufen, hieb2h, rundumschlag, block, ruf, treffer, tod für den Schwarzen Ole (ole_bau.py, Zweihänder an griff).
  <blender-python> lauf2.py <name.modell.blend> gegner_rig.py -- <ziel.blend>      (Umgebungsvariablen: GEGNER=grabwaechter_neu|moosgrabwaechter)
Erzeugt aus rig_npc.py (NPC-Baukasten, nur in der ZIP des Nutzers): der Kopf bis zu den Hilfsfunktionen arm/koerper/kopf/fuss wird übernommen, die Bewegungen sind neu."""
import os, sys, re
NPCZ = os.environ.get('NPCZ', '/tmp/claude-0/s/744156721948/scratchpad/npcz'); GEGNER = os.environ.get('GEGNER', 'grabwaechter_neu')
src = open(os.path.join(NPCZ, 'rig_npc.py')).read()
kopf_, rest = src.split('def ruhe(u, T):', 1); kopf_ = kopf_.replace("ARM = baue_skelett(GJ, 'skelett', rock_verformt=True); KN = ARM.data.bones", "ARM = baue_skelett(GJ, 'skelett', rock_verformt=True)\nfor n_, h_, t_, p_ in json.loads(ob['extrabones']):\n    bpy.context.view_layer.objects.active = ARM; bpy.ops.object.mode_set(mode='EDIT'); e_ = ARM.data.edit_bones.new(n_); e_.head = Vector(h_); e_.tail = Vector(t_); e_.parent = ARM.data.edit_bones[p_]; e_.use_connect = False; e_.use_deform = True; bpy.ops.object.mode_set(mode='OBJECT')\nKN = ARM.data.bones")
main_ = 'BEW = {' + rest.split('BEW = {', 1)[1]
kopf_ = kopf_.replace("LOS = -14", "LOS = %s" % os.environ.get('LOS', '-14')).replace("os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('--python') + 1]))", repr(NPCZ))
mein = r'''
import os
for o_ in [x for x in bpy.data.objects if x.type == 'MESH' and 'knochen' in x]:          # Zweihänder starr an die Hand (Knoten waffe.zweihaender.warlord)
    for m_ in list(o_.modifiers): o_.modifiers.remove(m_)
    mw_ = o_.matrix_world.copy(); o_.parent = ARM; o_.parent_type = 'BONE'; o_.parent_bone = o_['knochen']; bpy.context.view_layer.update(); o_.matrix_world = mw_
def halten(oR, uR, hd, oL=None, uL=None, ab=0.0, ein=14):
    # Zweihandgriff: rechte Hand führt, die linke greift unter ihr (etwas weiter einwärts). ab hebt beide Arme seitlich (über Kopf: ab ≈ 85 gleicht LOS aus)
    arm('R', o=oR, u=uR, hd=hd, ab=ab, fi=34); arm('L', o=oR if oL is None else oL, u=(uR if uL is None else uL) - 6, ab=ab - 6, ein=ein, fi=34)
def ruhe(u, T):                                                          # breitbeinig, Zweihänder schräg vor dem Körper, Spitze nach vorn unten; atmet schwer
    p = 2 * math.pi * u; a = math.sin(p)
    koerper(dz=-0.03 + 0.008 * math.sin(2 * p), vor=6, roll=1.5 * a, br=-2 * math.sin(2 * p), dw=-10)
    kopf(nick=-4 + 2 * math.sin(2 * p + 1), dreh_=k1([(0, 0), (0.3, 0), (0.4, 14), (0.55, 14), (0.65, -8), (0.8, -8), (0.9, 0), (1, 0)], u))
    halten(-30 + 1.5 * math.sin(2 * p), -55, 140); fuss('L', dy=-0.08, dx=0.03); fuss('R', dy=0.06, dx=-0.03); rock(v=1.5 * a, h=-1.5 * a)
def schritt(u, wy, wz, vor, hd):
    p = 2 * math.pi * u; s = math.sin(p)
    koerper(dz=-0.02 + 0.02 * abs(math.cos(p)) * wz / 0.06, dw=-8 + 6 * s, vor=vor, roll=3 * s)
    for S, ph in (('L', 0.0), ('R', math.pi)):
        cc = math.cos(p + ph); sn = math.sin(p + ph); fuss(S, dy=-wy * cc, dz=wz * max(0.0, sn), kipp=-14 * max(0.0, sn))
    halten(-34 + 4 * s, -55, hd); kopf(nick=-3); rock(v=-8 * math.cos(p) * wy / 0.16, h=10 * math.cos(p) * wy / 0.16)
def gehen(u, T): schritt(u, 0.16, 0.06, 5, 135)
def laufen(u, T): schritt(u, 0.26, 0.10, 14, 120)
def hieb2h(u, T):                                                        # Zweihänder über den Kopf reißen, mit ganzer Kraft schräg nach vorn unten schlagen (Treffpunkt ~0,55)
    hoch = k1([(0, 0), (0.35, 1), (0.47, 1), (0.58, 0), (1, 0)], u); schlag = k1([(0, 0), (0.45, 0), (0.58, 1), (0.8, 1), (1, 0)], u)
    koerper(vor=-8 * hoch + 18 * schlag, dw=-10 - 14 * hoch + 16 * schlag, dz=-0.03 - 0.05 * schlag, br=-10 * hoch + 8 * schlag)
    halten(k1([(0, -30), (0.35, -160), (0.47, -165), (0.58, -70), (0.8, -66), (1, -30)], u),
           k1([(0, -55), (0.35, -45), (0.47, -45), (0.58, -10), (0.8, -12), (1, -55)], u), k1([(0, 140), (0.35, 60), (0.47, 60), (0.58, 110), (0.8, 115), (1, 140)], u),
           ab=k1([(0, 0), (0.35, 82), (0.47, 84), (0.58, 0), (1, 0)], u))
    kopf(nick=-10 * hoch + 10 * schlag); fuss('L', dy=-0.1 - 0.1 * schlag); fuss('R', dy=0.08); rock(v=-8 * schlag)
def rundumschlag(u, T):                                                  # Klinge waagrecht vorgestreckt, eine ganze Drehung des Körpers (Treffpunkt ~0,55)
    w = k1([(0, 0), (0.18, 0), (0.75, 1), (1, 1)], u); aus = k1([(0, 0), (0.15, 1), (0.8, 1), (1, 0)], u)
    dreh('boden', (Zx, -360 * w))
    koerper(dw=18 * aus * (1 - w) - 10, vor=6 * aus, dz=-0.05 * aus)
    halten(-30 - 45 * aus, -55 + 45 * aus, 140 - 35 * aus)                  # Klinge waagrecht nach vorn, beide Hände am Griff; der ganze Körper dreht
    kopf(dreh_=-12 * aus); fuss('L', dy=-0.08); fuss('R', dy=0.08); rock(v=6 * aus, h=-10 * aus, s=14 * aus)
def block(u, T):                                                         # Klinge quer vor den Körper
    w = k1([(0, 0), (0.3, 1), (0.75, 1), (1, 0)], u)
    koerper(vor=-6 * w, dz=-0.04 * w, dw=-10 + 10 * w); halten(-30 - 40 * w, -55 - 30 * w, 140 - 50 * w); kopf(nick=8 * w); fuss('L', dy=-0.1 * w); fuss('R', dy=0.08 * w); rock()
def ruf(u, T):                                                           # Zweihänder hoch in die Luft, brüllt
    w = k1([(0, 0), (0.25, 1), (0.8, 1), (1, 0)], u)
    koerper(vor=-12 * w, br=-14 * w, dz=-0.02 * w); kopf(nick=-22 * w)
    arm('R', o=-30 * (1 - w) - 165 * w, ab=84 * w, u=-55 * (1 - w) - 10 * w, hd=140 * (1 - w) + 10 * w, fi=34); arm('L', o=-30 * (1 - w) - 40 * w, ab=-6 + 60 * w, u=-61 * (1 - w) - 40 * w, fi=50)
    fuss('L', dy=-0.06); fuss('R', dy=0.06); rock(v=-6 * w)
def treffer(u, T):
    w = k1([(0, 0), (0.3, 1), (1, 0)], u)
    koerper(dz=-0.03, vor=-10 * w, br=-6 * w, dw=-10 - 8 * w); kopf(nick=-14 * w, dreh_=-8 * w); halten(-30 + 12 * w, -55 - 10 * w, 140); fuss('L', dy=-0.08); fuss('R', dy=0.06); rock(v=-6 * w)
def tod(u, T):
    f = k1([(0, 0), (0.3, 0.25), (0.75, 1), (1, 1)], u); k = k1([(0, 0), (0.25, 1), (1, 1)], u)
    koerper(dz=-(0.25 * k + 0.75 * ss((u - 0.3) / 0.45)), vor=-90 * ss((u - 0.28) / 0.5) + 12 * k * (1 - ss((u - 0.28) / 0.3)), br=-6 * f, dw=8 * f)
    kopf(nick=-18 * f, dreh_=10 * f)
    for S in SX: arm(S, o=-30 * (1 - f) - 20 * f + 10 * ss((u - 0.5) / 0.4), ab=24 * f, u=-30 * f, fi=40)
    fuss('L', dy=-0.12 * f, dz=0.08 * f); fuss('R', dy=0.1 * f, dz=0.06 * f); rock()
BEW = {'ruhe': (ruhe, 64, True), 'gehen': (gehen, 32, True), 'laufen': (laufen, 20, True), 'hieb2h': (hieb2h, 28, False), 'rundumschlag': (rundumschlag, 36, False),
       'block': (block, 24, False), 'ruf': (ruf, 40, False), 'treffer': (treffer, 12, False), 'tod': (tod, 48, False)}
'''
main_ = re.sub(r"BEW = \{[^\n]*\n", "", main_, count=1)
exec(compile(kopf_ + mein + main_, 'gegner_rig', 'exec'), {'__name__': '__main__', '__file__': os.path.join(NPCZ, 'rig_npc.py'), 'sys': sys, 'os': os, 'GEGNER': GEGNER})
