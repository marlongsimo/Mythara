"""Neuer NPC-Baukasten (Meshy-Körper) – gemeinsames Skelett für alle Rezepte (Bein-IK, Rock vorn/hinten) und Grundbewegungen.
  Blender -b <name>.modell.blend --python rig_npc.py -- <ziel.blend>
Gelenke kommen aus der Eigenschaft 'gelenke' am Körper (von bau_npc.py geschrieben), sonst aus gelenke.json.
"""
import bpy, sys, os, math, json
from mathutils import Vector, Quaternion
ZIEL = os.path.abspath(sys.argv[sys.argv.index('--') + 1])
ob = bpy.data.objects['koerper']; ORD = os.path.dirname(bpy.data.filepath)
GJ = json.loads(ob['gelenke']) if 'gelenke' in ob else json.load(open(os.path.join(ORD, 'gelenke.json')))
KX = Vector(GJ['X']['kopf']); H = GJ['X']['hoehe'][2]
LL = {S: {k: Vector(v) for k, v in GJ[S].items()} for S in 'LR'}
HUE = LL['L']['huefte'].z; SCH = LL['L']['schulter'].z
S_ = HUE / 1.2815                                                       # Verschiebungen der alten 2,9-m-Figur auf die neue Grösse

exec(open(os.path.join(os.path.dirname(os.path.abspath(sys.argv[sys.argv.index('--python') + 1])), '_skelett.py')).read())
ARM = baue_skelett(GJ, 'skelett', rock_verformt=True); KN = ARM.data.bones
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    fehlt = [g.name for g in o.vertex_groups if g.name not in KN]
    if fehlt: raise SystemExit('Gruppen ohne Knochen: %s' % fehlt)
    m_ = o.modifiers.new('skelett', 'ARMATURE'); m_.object = ARM; o.parent = ARM
PB = ARM.pose.bones
for S in 'LR':
    c = PB['unterschenkel.' + S].constraints.new('IK'); c.target = ARM; c.subtarget = 'fussziel.' + S; c.chain_count = 2; c.use_tail = True
for b in PB: b.rotation_mode = 'QUATERNION'
X, Y, Zx = (1, 0, 0), (0, 1, 0), (0, 0, 1)
SX = {'L': 1, 'R': -1}
def dreh(n, *schritte):
    R = KN[n].matrix_local.to_quaternion(); q = Quaternion()
    for achse, grad in schritte:
        if grad: q = Quaternion(Vector(achse), math.radians(grad)) @ q
    PB[n].rotation_quaternion = R.inverted() @ q @ R
def schieb(n, dx=0.0, dy=0.0, dz=0.0):
    R = KN[n].matrix_local.to_3x3(); PB[n].location = R.inverted() @ (Vector((dx, dy, dz)) * S_)
def nullen():
    for b in PB: b.rotation_quaternion = (1, 0, 0, 0); b.location = (0, 0, 0); b.scale = (1, 1, 1)
def ss(v): v = min(1.0, max(0.0, v)); return v * v * (3 - 2 * v)
def k1(keys, t):
    if t <= keys[0][0]: return keys[0][1]
    for (t0, a), (t1, b) in zip(keys, keys[1:]):
        if t0 <= t <= t1: return a + (b - a) * ss((t - t0) / (t1 - t0))
    return keys[-1][1]
# Arm: o = vor(-)/zurück(+), ab = seitlich abspreizen, ein = einwärts drehen, u = Unterarm beugen (− = nach vorn), dr = Unterarm drehen
LOS = -14                                                                # Ruhestellung: Arme aus der A-Haltung an den Körper
def arm(S, o=0.0, ab=0.0, ein=0.0, u=0.0, hd=0.0, dr=0.0, fi=0.0):
    sx = SX[S]
    dreh('oberarm.' + S, (X, o), (Y, -sx * (ab + LOS)), (Zx, -sx * ein)); dreh('unterarm.' + S, (X, u), (Zx, sx * dr)); dreh('hand.' + S, (X, hd))
    dreh('finger_a.' + S, (X, fi))
def koerper(dz=0.0, dx=0.0, vor=0.0, dw=0.0, roll=0.0, br=0.0, kipp=0.0, gier=0.0):
    schieb('wurzel', dx=dx, dz=dz); dreh('wurzel', (Zx, gier), (Y, roll), (X, vor)); dreh('bauch', (Zx, dw * 0.4)); dreh('brust', (X, br), (Zx, dw * 0.6), (Y, kipp))
def kopf(nick=0.0, dreh_=0.0, neig=0.0):
    dreh('hals', (X, nick * 0.4), (Zx, dreh_ * 0.4)); dreh('kopf', (X, nick * 0.6), (Zx, dreh_ * 0.6), (Y, neig))
def rock(v=0.0, h=0.0, s=0.0): dreh('rock_v', (X, v), (Y, s)); dreh('rock_h', (X, h), (Y, s))
def fuss(S, dx=0.0, dy=0.0, dz=0.0, kipp=0.0): schieb('fussziel.' + S, dx, dy, dz); dreh('fussziel.' + S, (X, kipp))

def ruhe(u, T):                                                          # atmen, Gewicht verlagern, umschauen
    p = 2 * math.pi * u; a = math.sin(p)
    koerper(dz=-0.01 + 0.012 * math.sin(2 * p), dx=0.025 * a, roll=1.5 * a, br=-1.5 * math.sin(2 * p))
    kopf(nick=2 * math.sin(2 * p + 1), dreh_=k1([(0, 0), (0.3, 0), (0.38, 18), (0.55, 18), (0.63, -6), (0.8, -6), (0.88, 0), (1, 0)], u), neig=-2 * a)
    for S in SX: arm(S, o=-2 + 1.5 * math.sin(2 * p + (0 if S == 'L' else 1)), ab=1.5 * math.sin(2 * p), u=-12, fi=10)
    fuss('L', dx=0.0); fuss('R', dx=0.0); rock(v=1 * a, h=-1 * a)
def gehen(u, T):
    p = 2 * math.pi * u; s = math.sin(p)
    koerper(dz=-0.035 + 0.035 * abs(math.cos(p)), dw=7 * s, vor=4, roll=2 * s)
    for S, ph in (('L', 0.0), ('R', math.pi)):
        cc = math.cos(p + ph); sn = math.sin(p + ph); fuss(S, dy=-0.26 * cc, dz=0.11 * max(0.0, sn), kipp=-18 * max(0.0, sn))
        arm(S, o=24 * cc, u=-16 - 10 * max(0, -cc), fi=10)
    kopf(nick=-3, dreh_=-4 * s); rock(v=-12 * math.cos(p) - 4, h=10 * math.cos(p) + 4, s=3 * s)
def reden(u, T):                                                         # erzählt, gestikuliert mit der rechten Hand, nickt
    p = 2 * math.pi * u
    koerper(dz=-0.01, dx=0.015 * math.sin(p), roll=1.5 * math.sin(p), br=2 + 2 * math.sin(2 * p), dw=5 * math.sin(p))
    kopf(nick=k1([(0, 0), (0.15, 6), (0.25, -2), (0.5, 0), (0.6, 7), (0.7, -1), (1, 0)], u), dreh_=8 * math.sin(p + 0.6), neig=4 * math.sin(p))
    g1 = k1([(0, 0.3), (0.2, 1), (0.45, 0.4), (0.65, 1), (0.85, 0.6), (1, 0.3)], u)
    arm('R', o=-22 * g1 - 5, ab=10 + 8 * g1, ein=-25 * g1, u=-62 * g1 - 15, dr=0, hd=-15 * g1, fi=5)
    g2 = k1([(0, 0.2), (0.35, 0.2), (0.5, 0.8), (0.7, 0.3), (1, 0.2)], u)
    arm('L', o=-12 * g2, ab=6 * g2, ein=-15 * g2, u=-40 * g2 - 12, fi=10)
    fuss('L', dy=-0.04); fuss('R', dy=0.05); rock()
def winken(u, T):                                                        # Arm hoch, mit dem Unterarm winken
    p = 2 * math.pi * u; w = k1([(0, 0), (0.18, 1), (0.82, 1), (1, 0)], u)
    koerper(dz=-0.01, roll=-3 * w, br=-3 * w, kipp=-3 * w)
    kopf(nick=-4 * w, neig=4 * w, dreh_=-6 * w)
    arm('R', ab=(150 - LOS) * w, o=-15 * w, u=-20 * w, dr=0, fi=-10 * w)
    if w > 0.01: dreh('unterarm.R', (X, -20 * w), (Y, (28 * math.sin(3 * p * 1.0)) * w))
    arm('L', u=-12, fi=10); rock()

BEW = {'ruhe': (ruhe, 72, True), 'gehen': (gehen, 32, True), 'reden': (reden, 72, True), 'winken': (winken, 48, False)}
if __name__ == '__main__':
    sc = bpy.context.scene; sc.render.fps = 24
    ARM.animation_data_create()
    bpy.ops.object.select_all(action='DESELECT'); ARM.select_set(True); bpy.context.view_layer.objects.active = ARM
    for name, (fn, n, schleife) in BEW.items():
        roh = bpy.data.actions.new(name + '_roh'); ARM.animation_data.action = roh
        for i in range(n + 1):
            nullen(); fn(i / n, n / 24.0)
            for b in PB:
                for kanal in ('rotation_quaternion', 'location', 'scale'): b.keyframe_insert(kanal, frame=i + 1, group=b.name)
        bpy.ops.object.mode_set(mode='POSE'); bpy.ops.pose.select_all(action='SELECT')
        bpy.ops.nla.bake(frame_start=1, frame_end=n + 1, only_selected=False, visual_keying=True, clear_constraints=False, use_current_action=False, bake_types={'POSE'})
        bpy.ops.object.mode_set(mode='OBJECT')
        a = ARM.animation_data.action; a.name = name; a.use_fake_user = True
        a['bilder'] = n + 1; a['rate'] = 24; a['schleife'] = schleife; a['mehr'] = json.dumps({})
        bpy.data.actions.remove(roh); print('Bewegung', name, n + 1, 'Bilder')
    for b in PB:
        for c in list(b.constraints): b.constraints.remove(c)
    ARM.animation_data.action = bpy.data.actions['ruhe']; sc.frame_set(1); ARM['hoehe'] = H
    bpy.ops.wm.save_as_mainfile(filepath=ZIEL); print('geschrieben', ZIEL)
