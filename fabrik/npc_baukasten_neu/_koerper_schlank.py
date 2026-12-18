"""Grundkörper aus der Meshy-Vorlage: skalieren, Gelenke setzen, Frau aus derselben Topologie formen, automatische Gewichte.
Erwartet: ORD (Ordner der Skripte), baue_skelett (aus _skelett.py). Liefert lade_koerper(frau) -> (obj, G)."""
import os
SCHLANK = float(os.environ.get('NPC_FRAU_SCHLANK', '0'))
import bpy, bmesh, math, os
from mathutils import Vector
HOEHE_MANN, HOEHE_FRAU = 1.78, 1.68
DEFORM = ['becken', 'bauch', 'brust', 'hals', 'kopf'] + [n + '.' + S for S in 'LR' for n in
          ('schulter', 'oberarm', 'unterarm', 'hand', 'finger_a', 'daumen', 'oberschenkel', 'unterschenkel', 'fuss', 'zehen')]
def gelenke_mann():
    G = {}
    for S, sx in (('L', 1), ('R', -1)):
        def m(x, y, z): return Vector((sx * x, y, z))
        G[S] = dict(huefte=m(0.095, 0.0, 0.96), knie=m(0.135, 0.0, 0.55), knoechel=m(0.205, 0.045, 0.09), zehen=m(0.222, -0.075, 0.035),
                    zehenspitze=m(0.235, -0.16, 0.02), schulter0=m(0.035, 0.01, 1.43), schulter=m(0.185, 0.01, 1.42), ellbogen=m(0.30, 0.02, 1.14),
                    handgelenk=m(0.36, -0.015, 0.975), hand=m(0.385, -0.025, 0.885))
    G['X'] = dict(kopf=Vector((0, -0.01, 1.665)), hals_oben=Vector((0, -0.005, 1.56)), hoehe=Vector((0, 0, 1.78)),
                  auge=Vector((0, 0, 1.672)), mund=Vector((0, 0, 1.597)), kinn=Vector((0, 0, 1.565)))
    return G
def gj(G): return {k: {n: list(v) for n, v in d.items()} for k, d in G.items()}
def auto_gewichte(o, G):
    A = baue_skelett(gj(G), '_tmp', rock_verformt=False)
    for g in list(o.vertex_groups): o.vertex_groups.remove(g)
    for x in bpy.context.view_layer.objects: x.select_set(False)
    o.select_set(True); A.select_set(True); bpy.context.view_layer.objects.active = A
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    o.parent = None
    for m in list(o.modifiers): o.modifiers.remove(m)
    bpy.data.objects.remove(A); bpy.context.view_layer.update()
    # auf 3 stärkste Knochen begrenzen, kleine Anteile weg, normieren
    namen = {g.index: g.name for g in o.vertex_groups}; neu = []
    for v in o.data.vertices:
        w = sorted(((namen[g.group], g.weight) for g in v.groups if namen[g.group] in DEFORM and g.weight > 0.0), key=lambda t: -t[1])[:3]
        w = [(n, x) for n, x in w if x > 0.06] or w[:1]
        s = sum(x for _, x in w) or 1; neu.append([(n, x / s) for n, x in w])
    for g in list(o.vertex_groups): o.vertex_groups.remove(g)
    for n in DEFORM: o.vertex_groups.new(name=n)
    for i, w in enumerate(neu):
        for n, x in w: o.vertex_groups[n].add([i], x, 'REPLACE')
    leer = [i for i, w in enumerate(neu) if not w]
    if leer: print('ohne Gewicht:', len(leer))
def gewichte(o):
    namen = {g.index: g.name for g in o.vertex_groups}
    return [{namen[g.group]: g.weight for g in v.groups if g.weight > 0} for v in o.data.vertices]
def _ss(t): t = min(1.0, max(0.0, t)); return t * t * (3 - 2 * t)
def forme_frau(o, G):
    """Gleiche Topologie, andere Form: schmalere Schultern, breitere Hüfte, Brust, weichere Glieder, insgesamt kleiner."""
    W = gewichte(o); HU = G['L']['huefte'].z; SCH = G['L']['schulter'].z; KX = G['X']['kopf']
    dS = 0.045                                                      # Schultern je Seite schmaler
    def arm_anteil(w): return sum(x for n, x in w.items() if n.split('.')[0] in ('oberarm', 'unterarm', 'hand', 'finger_a', 'daumen')) + 0.55 * sum(x for n, x in w.items() if n.startswith('schulter'))
    def bein_anteil(w): return sum(x for n, x in w.items() if n.split('.')[0] in ('oberschenkel', 'unterschenkel', 'fuss', 'zehen'))
    def achse(p, a, b):
        d = b - a; t = max(0.0, min(1.0, (p - a).dot(d) / d.length_squared)); return a + d * t
    def form(p, w, gelenk=False):
        q = p.copy(); sx = 1 if p.x >= 0 else -1; S = 'L' if sx > 0 else 'R'; J = G[S]
        aa = arm_anteil(w) if w is not None else 0.0; ba = bein_anteil(w) if w is not None else 0.0
        kw = w.get('kopf', 0) + 0.5 * w.get('hals', 0) if w is not None else 0.0
        if aa > 0 and not gelenk:                                  # Arme schlanker
            c = achse(p, J['schulter'], J['handgelenk']) if p.z > J['handgelenk'].z else achse(p, J['handgelenk'], J['hand'])
            q = q.lerp(c + (p - c) * (0.8 - 0.12 * SCHLANK), min(1.0, aa))
        if ba > 0 and not gelenk:                                  # Beine etwas weicher, Oberschenkel innen voller
            c = achse(p, J['huefte'], J['knie']) if p.z > J['knie'].z else achse(p, J['knie'], J['knoechel'])
            f = (0.97 - 0.03 * SCHLANK) if p.z < J['knie'].z else 1.03
            q = q.lerp(c + (p - c) * f, min(1.0, ba))
        # Torso: Schultern/Brustkorb schmaler, Taille schmal, Hüfte breit
        if not gelenk or True:
            zt = (p.z - HU) / (SCH - HU)
            fx = 1.0 + 0.17 * math.exp(-((p.z - (HU - 0.02)) / 0.12) ** 2) - 0.11 * (1 + 0.45 * SCHLANK) * math.exp(-((zt - 0.33) / 0.18) ** 2) - 0.12 * (1 + 0.35 * SCHLANK) * _ss((zt - 0.55) / 0.45)
            ant = 1 - aa if not gelenk else 1.0
            if p.z > J['knie'].z + 0.15 and kw < 0.5: q.x = q.x * (1 + (fx - 1) * max(0.0, ant))
        q.x -= sx * dS * min(1.0, aa) if not gelenk else 0.0
        if p.y < 0.02 and kw < 0.3 and aa < 0.5:                  # Brust
            for bx in (0.085, -0.085):
                d2 = ((p.x - bx) ** 2 + (p.z - 1.305) ** 2) / 0.065 ** 2
                q.y -= 0.032 * math.exp(-d2) * _ss((0.02 - p.y) / 0.05)
        hw_ = w.get('hals', 0) if w is not None else 0.0
        if hw_ > 0.2 and not gelenk: q.x *= 1 - 0.14 * min(1.0, hw_); q.y = KX.y + (q.y - KX.y) * (1 - 0.08 * min(1.0, hw_))
        if kw > 0:                                                 # Hals schmaler, Kopf etwas kleiner, Kiefer schmaler
            piv = Vector((0, KX.y, G['X']['hals_oben'].z - 0.04))
            k = 0.95; q2 = piv + (q - piv) * k
            if p.z < G['X']['mund'].z + 0.01: q2.x *= 0.86
            q = q.lerp(q2, min(1.0, kw))
        return q
    for v, w in zip(o.data.vertices, W): v.co = form(v.co.copy(), w)
    # Gelenke mitbewegen
    for S, sx in (('L', 1), ('R', -1)):
        for k in G[S]:
            p = G[S][k]
            if k in ('schulter', 'ellbogen', 'handgelenk', 'hand'): G[S][k] = Vector((p.x - sx * dS, p.y, p.z))
            elif k == 'schulter0': G[S][k] = Vector((p.x * 0.9, p.y, p.z))
            elif k == 'huefte': G[S][k] = Vector((p.x * 1.1, p.y, p.z))
    piv = Vector((0, G['X']['kopf'].y, G['X']['hals_oben'].z - 0.04))
    for k in ('kopf', 'auge', 'mund', 'kinn', 'hoehe', 'hals_oben'):
        p = G['X'][k]; G['X'][k] = Vector((p.x, p.y, piv.z + (p.z - piv.z) * 0.95)) if k != 'hals_oben' else p
    # gesamt kleiner
    f = HOEHE_FRAU / HOEHE_MANN * (1.78 / (G['X']['hoehe'].z))
    for v in o.data.vertices: v.co *= f
    for S in G:
        for k in G[S]: G[S][k] = G[S][k] * f
def lade_koerper(frau=False):
    vor = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ORD, 'vorlage', 'NPC_Basis.glb'))
    o = [x for x in bpy.data.objects if x not in vor and x.type == 'MESH'][0]
    for x in [x for x in bpy.data.objects if x not in vor and x is not o]: bpy.data.objects.remove(x)
    o.name = 'roh'; o.parent = None
    mw = o.matrix_world.copy(); o.data.transform(mw); o.matrix_world.identity()
    for v in o.data.vertices: v.co = v.co * HOEHE_MANN + Vector((0, 0, HOEHE_MANN / 2))
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(o.data); bm.free()
    G = gelenke_mann()
    auto_gewichte(o, G)
    if frau:
        forme_frau(o, G); auto_gewichte(o, G)
    o.data.update()
    return o, G
