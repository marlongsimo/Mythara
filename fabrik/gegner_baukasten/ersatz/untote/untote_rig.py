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
W_ = math.sin
if GEGNER == 'wiedergaenger':
    def ruhe(u, T):                                   # schwankend, Kopf schief, Schwert hängt in der Rechten
        p = 2 * math.pi * u; a = math.sin(p)
        koerper(dz=-0.01 + 0.006 * math.sin(2 * p), vor=7 + 2 * a, roll=2 * a, dx=0.01 * a)
        kopf(nick=-6 + 3 * a, neig=9 + 3 * math.sin(p + 1), dreh_=4 * a)
        arm('R', o=-8 + 2 * a, ab=0, u=-8); arm('L', o=-2 + 5 * math.sin(p + 0.7), ab=2, u=-12 + 4 * a, fi=20)
        fuss('L'); fuss('R'); rock(v=2 * a)
    def gehen(u, T):                                  # schlurfender Gang, linkes Bein zieht nach
        p = 2 * math.pi * u; s = math.sin(p)
        koerper(dz=-0.02 + 0.02 * abs(math.cos(p)), dw=7 * s, vor=10, roll=5 * s)
        for S, ph, h in (('L', 0.0, 0.06), ('R', math.pi, 0.03)):
            cc = math.cos(p + ph); sn = math.sin(p + ph); fuss(S, dy=-0.13 * cc, dz=h * max(0.0, sn), kipp=-10 * max(0.0, sn))
        arm('R', o=-10 + 6 * math.cos(p), u=-8); arm('L', o=18 * math.cos(p), ab=2, u=-14, fi=20)
        kopf(nick=-4, neig=8 + 4 * s); rock(v=-6 * math.cos(p), h=5 * math.cos(p))
    def stich2h(u, T):                                # beidhändiger Stoß: zurücknehmen, vorstoßen
        w = k1([(0, 0), (0.35, -1), (0.6, 1), (0.8, 1), (1, 0)], u)
        koerper(vor=8 + 14 * w, dw=-12 * w, dz=-0.03 * abs(w))
        arm('R', o=-10 - 45 * max(0, w) + 20 * max(0, -w), ab=-12 * max(0, w), ein=12 * max(0, w), u=-10 - 20 * max(0, -w))
        arm('L', o=-4 - 50 * max(0, w) + 10 * max(0, -w), ab=-35 * max(0, w), ein=85 * max(0, w), u=-20 - 20 * max(0, w))
        fuss('L', dy=-0.12 * max(0, w)); fuss('R'); kopf(nick=-4 + 6 * w); rock()
    def treffer(u, T):
        w = k1([(0, 0), (0.25, 1), (1, 0)], u)
        koerper(vor=6 - 12 * w, dw=-10 * w, dx=0.03 * w); kopf(nick=-14 * w, neig=8 + 10 * w)
        arm('R', o=-8 + 14 * w, u=-8); arm('L', o=10 * w, ab=12 * w, u=-14)
        fuss('L'); fuss('R'); rock()
    def tod(u, T):                                    # bricht in sich zusammen, kippt nach vorn
        k = k1([(0, 0), (0.4, 0.5), (1, 1)], u)
        koerper(dz=-0.9 * ss(u / 0.9), vor=10 + 70 * ss((u - 0.2) / 0.8), dw=12 * k, roll=10 * k)
        kopf(nick=20 * k, neig=20 * k)
        for S in SX: arm(S, o=-30 * k, ab=20 * k, u=-20 * k)
        extra('waffe', (X, -60 * k))                            # Schwert fällt flach statt in den Boden
        fuss('L', dy=0.08 * k); fuss('R', dy=-0.06 * k); rock()
    BEW = {'ruhe': (ruhe, 24, True), 'gehen': (gehen, 48, True), 'stich2h': (stich2h, 19, False), 'treffer': (treffer, 14, False), 'tod': (tod, 19, False)}
else:
    def ruhe(u, T):                                   # wachsam, Hellebarde quer vor dem Körper
        p = 2 * math.pi * u; a = math.sin(p)
        koerper(dz=-0.008 + 0.008 * math.sin(p), br=-1.5 * a, vor=2)
        kopf(nick=2 * a, dreh_=3 * math.sin(p + 1)); arm('R', o=-2 * a); arm('L', o=-2 * a)
        fuss('L'); fuss('R'); rock()
    def gehen(u, T):                                  # schwerer Marschschritt
        p = 2 * math.pi * u; s = math.sin(p)
        koerper(dz=-0.02 + 0.02 * abs(math.cos(p)), dw=5 * s, vor=4, roll=2 * s)
        for S, ph in (('L', 0.0), ('R', math.pi)):
            cc = math.cos(p + ph); sn = math.sin(p + ph); fuss(S, dy=-0.15 * cc, dz=0.07 * max(0.0, sn), kipp=-12 * max(0.0, sn))
        arm('R', o=-3 * s); arm('L', o=-3 * s); kopf(dreh_=-3 * s); rock(v=-5 * math.cos(p), h=4 * math.cos(p))
    def stich2h(u, T):                                # Ausfallstoß mit der Hellebarde
        w = k1([(0, 0), (0.3, -1), (0.55, 1), (0.8, 1), (1, 0)], u)
        koerper(vor=4 + 20 * max(0, w) - 8 * max(0, -w), dw=-10 * w, dz=-0.06 * max(0, w), dx=0.0)
        for S in SX: arm(S, o=-8 * max(0, w) + 6 * max(0, -w))          # Arme fast fest: beide Hände bleiben am Schaft, der Stoß kommt aus dem Körper
        fuss('L', dy=-0.16 * max(0, w)); fuss('R', dy=0.04 * max(0, w)); kopf(nick=6 * w); rock()
    def rundumschlag(u, T):                           # weit ausholen, Hellebarde im Bogen herum
        w = k1([(0, 0), (0.3, -1), (0.65, 1), (0.85, 0.8), (1, 0)], u)
        koerper(dw=55 * w, br=6 * abs(w), vor=6 + 8 * max(0, w), dz=-0.03 * abs(w), gier=25 * w)
        for S in SX: arm(S, o=-6 * abs(w))
        fuss('L', dy=-0.08 * max(0, w)); fuss('R', dy=0.05 * max(0, -w)); kopf(dreh_=-20 * w); rock(s=6 * w)
    def treffer(u, T):
        w = k1([(0, 0), (0.25, 1), (1, 0)], u)
        koerper(vor=2 - 10 * w, dw=-8 * w, dx=0.03 * w); kopf(nick=-12 * w)
        for S in SX: arm(S, o=8 * w)
        fuss('L'); fuss('R'); rock()
    def tod(u, T):                                    # kippt schwer nach hinten
        k = k1([(0, 0), (0.3, 0.3), (1, 1)], u)
        koerper(dz=-0.75 * ss((u - 0.15) / 0.8), vor=-80 * ss((u - 0.1) / 0.85), dw=10 * k)
        kopf(nick=-16 * k)
        for S in SX: arm(S, o=-20 * k, ab=25 * k)
        fuss('L', dy=-0.1 * k); fuss('R', dy=0.06 * k); rock()
    BEW = {'ruhe': (ruhe, 24, True), 'gehen': (gehen, 24, True), 'stich2h': (stich2h, 13, False), 'rundumschlag': (rundumschlag, 20, False), 'treffer': (treffer, 9, False), 'tod': (tod, 19, False)}
'''
main_ = re.sub(r"BEW = \{[^\n]*\n", "", main_, count=1)

exec(compile(kopf_ + mein + main_, 'untote_rig', 'exec'), {'__name__': '__main__', '__file__': os.path.join(NPCZ, 'rig_npc.py'), 'sys': sys, 'os': os, 'GEGNER': GEGNER})
