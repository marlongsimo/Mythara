"""Gewichte: automatisch (Bone Heat auf einer verschweißten Kopie), übertragen, starr, bereinigen.

Regeln (wie Rüstungspipeline und Optimierungs-Checkliste): höchstens 4 Einflüsse je Punkt, normiert,
kein Punkt ohne Gewicht, nur verformende Knochen. Nahtpunkte mehrerer Module bekommen identische
Gewichte, weil sie auf derselben verschweißten Kopie berechnet werden; so bleibt die Naht in Bewegung zu.
"""
import numpy as np
import bpy
import bmesh
from mathutils.kdtree import KDTree

MAX_EINFLUSS = 4
MIN_GEWICHT = 0.01


def _auswahl(objs, aktiv):
    for o in bpy.context.view_layer.objects:
        o.select_set(o in objs)
    bpy.context.view_layer.objects.active = aktiv


def verformende(arm):
    return [b.name for b in arm.data.bones if b.use_deform]


def gewichte_lesen(ob, namen):
    """Matrix [V, len(namen)] der Gewichte."""
    idx = {n: i for i, n in enumerate(namen)}
    gi = {vg.index: idx.get(vg.name) for vg in ob.vertex_groups}
    W = np.zeros((len(ob.data.vertices), len(namen)))
    for v in ob.data.vertices:
        for g in v.groups:
            j = gi.get(g.group)
            if j is not None:
                W[v.index, j] = g.weight
    return W


def gewichte_schreiben(ob, W, namen):
    ob.vertex_groups.clear()
    gruppen = {}
    for j, n in enumerate(namen):
        spalte = W[:, j]
        nz = np.nonzero(spalte > 0)[0]
        if len(nz) == 0:
            continue
        vg = ob.vertex_groups.new(name=n)
        gruppen[n] = vg
        # gleiche Werte gemeinsam schreiben (schnell)
        werte = spalte[nz]
        for w in np.unique(np.round(werte, 5)):
            sel = nz[np.abs(werte - w) < 5e-6]
            vg.add(sel.tolist(), float(w), 'REPLACE')
    return gruppen


def bereinigen(W, max_einfluss=MAX_EINFLUSS, minimum=MIN_GEWICHT):
    """Kleine Gewichte weg, höchstens max_einfluss je Punkt, normieren."""
    W = np.where(W < minimum, 0.0, W)
    if W.shape[1] > max_einfluss:
        grenze = -np.sort(-W, axis=1)[:, max_einfluss - 1:max_einfluss]
        rang = np.argsort(np.argsort(-W, axis=1), axis=1)
        W = np.where(rang < max_einfluss, W, 0.0)
    s = W.sum(1, keepdims=True)
    leer = s[:, 0] <= 0
    W[~leer] /= s[~leer]
    return W, np.nonzero(leer)[0]


def glaetten(ob, W, schritte=2, staerke=0.5):
    """Laplace-Glättung der Gewichte entlang der Netzkanten."""
    me = ob.data
    e = np.empty(len(me.edges) * 2, dtype=np.int64)
    me.edges.foreach_get('vertices', e)
    e = e.reshape(-1, 2)
    n = len(me.vertices)
    for _ in range(schritte):
        S = np.zeros_like(W)
        c = np.zeros(n)
        np.add.at(S, e[:, 0], W[e[:, 1]])
        np.add.at(S, e[:, 1], W[e[:, 0]])
        np.add.at(c, e[:, 0], 1)
        np.add.at(c, e[:, 1], 1)
        m = c > 0
        W[m] = (1 - staerke) * W[m] + staerke * S[m] / c[m, None]
    return W


def _inseln(me):
    n = len(me.vertices)
    e = np.empty(len(me.edges) * 2, dtype=np.int64)
    me.edges.foreach_get('vertices', e)
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    e = e.reshape(-1, 2)
    g = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n))
    return connected_components(g, directed=False)[1]


def _heat_insel(arm, me_voll, idx, massstab):
    """Bone Heat für eine Insel (Teilnetz). Liefert [len(idx), Knochen] oder None."""
    from mathutils import Matrix
    bm = bmesh.new()
    bm.from_mesh(me_voll)
    weg = np.ones(len(bm.verts), bool)
    weg[idx] = False
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(weg)[0]], context='VERTS')
    bm.verts.layers.deform.verify()  # ohne Deform-Ebene schreibt Bone Heat keine Gewichte
    me = bpy.data.meshes.new('_heat')
    bm.to_mesh(me)
    bm.free()
    tmp = bpy.data.objects.new('_heat', me)
    bpy.context.scene.collection.objects.link(tmp)
    alt = arm.matrix_world.copy()
    # Bone Heat ist bei kleinen Maßstäben empfindlich: Kopie und Armature vorübergehend vergrößern
    arm.matrix_world = Matrix.Scale(massstab, 4) @ alt
    tmp.matrix_world = Matrix.Scale(massstab, 4)
    bpy.context.view_layer.update()
    _auswahl([tmp, arm], arm)
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    arm.matrix_world = alt
    bpy.context.view_layer.update()
    W = gewichte_lesen(tmp, verformende(arm))
    bpy.data.objects.remove(tmp)
    bpy.data.meshes.remove(me)
    return W  # gleiche Reihenfolge wie idx (delete erhält die Reihenfolge)


def automatisch(arm, netze, schweissen=1e-4, glaetten_schritte=8, massstab=10.0, min_insel=8, regeln=True):
    """Bone Heat auf einer verschweißten Kopie aller Netze, Insel für Insel. Kleine Inseln (Knöpfe,
    Bündchen) und Punkte ohne Heat-Lösung übernehmen die Gewichte der nächsten gewichteten Fläche.
    Ergebnis je Originalpunkt; Nahtpunkte mehrerer Module haben identische Gewichte."""
    namen = verformende(arm)
    bm = bmesh.new()
    anteile = []
    for o in netze:
        me = o.data.copy()
        me.transform(o.matrix_world)
        start = len(bm.verts)
        bm.from_mesh(me)
        anteile.append((o, start, len(me.vertices)))
        bpy.data.meshes.remove(me)
    co_alle = np.array([v.co[:] for v in bm.verts])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=schweissen)
    for l in list(bm.verts.layers.deform):
        bm.verts.layers.deform.remove(l)
    me = bpy.data.meshes.new('_voll')
    bm.to_mesh(me)
    bm.free()
    insel = _inseln(me)
    Wk = np.zeros((len(me.vertices), len(namen)))
    info = dict(inseln=int(insel.max() + 1), heat_inseln=0, heat_fehlgeschlagen=0, uebernommen=0)
    for k in np.unique(insel):
        idx = np.nonzero(insel == k)[0]
        if len(idx) < min_insel:
            continue
        W = _heat_insel(arm, me, idx, massstab)
        if W.sum() <= 0:
            info['heat_fehlgeschlagen'] += 1
            continue
        info['heat_inseln'] += 1
        Wk[idx] = W
    leer = Wk.sum(1) <= 0
    info['uebernommen'] = int(leer.sum())
    if leer.any():
        Wk = _von_flaeche(me, Wk, leer)
    if regeln:
        Wk = gelenk_regeln(arm, namen, np.array([v.co[:] for v in me.vertices]), Wk)
    if glaetten_schritte:
        tmp = bpy.data.objects.new('_voll', me)
        Wk = glaetten(tmp, Wk, glaetten_schritte, 0.35)
        bpy.data.objects.remove(tmp)
    kd = KDTree(len(me.vertices))
    for v in me.vertices:
        kd.insert(v.co, v.index)
    kd.balance()
    ergebnis = {}
    for o, start, n in anteile:
        W = np.zeros((n, len(namen)))
        for i in range(n):
            _, k, _ = kd.find(co_alle[start + i])
            W[i] = Wk[k]
        W, _ = bereinigen(W)
        ergebnis[o.name] = W
        anwenden(o, arm, W, namen)
    bpy.data.meshes.remove(me)
    return ergebnis, info


def gelenk_regeln(arm, namen, co, W):
    """Anatomische Korrekturen, die Bone Heat allein nicht trifft:
    - Oberschenkel wirken nicht über das Hüftgelenk hinauf (Gesäß und Kreuz gehören zum Becken).
    - Oberarme wirken nicht über die Schulterhöhe nach innen (Schulterblatt zum Schlüsselbein)."""
    idx = {n: i for i, n in enumerate(namen)}
    b = arm.data.bones
    for s in ('l', 'r'):
        t, p = idx.get(f'thigh_{s}'), idx.get('pelvis')
        if t is not None and p is not None:
            z0 = b[f'thigh_{s}'].head_local.z
            f = np.clip((co[:, 2] - (z0 - 0.02)) / 0.10, 0, 1)
            f = f * f * (3 - 2 * f)
            umbuchen = W[:, t] * f
            W[:, t] -= umbuchen
            W[:, p] += umbuchen
        u, c = idx.get(f'upperarm_{s}'), idx.get(f'clavicle_{s}')
        if u is not None and c is not None:
            x0 = abs(b[f'upperarm_{s}'].head_local.x)
            f = np.clip(((x0 + 0.01) - np.abs(co[:, 0])) / 0.06, 0, 1) * (np.sign(co[:, 0]) == (1 if s == 'l' else -1))
            f = f * f * (3 - 2 * f)
            umbuchen = W[:, u] * f
            W[:, u] -= umbuchen
            W[:, c] += umbuchen
    return W


def _von_flaeche(me, W, leer):
    """Gewichte leerer Punkte baryzentrisch von der nächsten voll gewichteten Fläche."""
    from mathutils.bvhtree import BVHTree
    me.calc_loop_triangles()
    co = np.array([v.co[:] for v in me.vertices])
    tris = np.array([t.vertices[:] for t in me.loop_triangles])
    gut = ~leer[tris].any(1)
    tg = tris[gut]
    bvh = BVHTree.FromPolygons([tuple(c) for c in co], [tuple(t) for t in tg])
    mitte = co[tg].mean(1)
    bvh_l = BVHTree.FromPolygons([tuple(c) for c in co], [tuple(t) for t in tg[mitte[:, 0] > -0.01]])
    bvh_r = BVHTree.FromPolygons([tuple(c) for c in co], [tuple(t) for t in tg[mitte[:, 0] < 0.01]])
    tl, tr = tg[mitte[:, 0] > -0.01], tg[mitte[:, 0] < 0.01]
    for i in np.nonzero(leer)[0]:
        # nur von derselben Körperseite übernehmen (sonst greift die linke Sohle nach dem rechten Fuß)
        if co[i, 0] > 0.02:
            loc, _, ti, _ = bvh_l.find_nearest(co[i])
            a, b, c = tl[ti]
        elif co[i, 0] < -0.02:
            loc, _, ti, _ = bvh_r.find_nearest(co[i])
            a, b, c = tr[ti]
        else:
            loc, _, ti, _ = bvh.find_nearest(co[i])
            a, b, c = tg[ti]
        bc = _baryzentrisch(np.array(loc), co[a], co[b], co[c])
        W[i] = bc[0] * W[a] + bc[1] * W[b] + bc[2] * W[c]
    return W
    for i in []:
        loc, _, ti, _ = bvh.find_nearest(co[i])
        a, b, c = tg[ti]
        bc = _baryzentrisch(np.array(loc), co[a], co[b], co[c])
        W[i] = bc[0] * W[a] + bc[1] * W[b] + bc[2] * W[c]
    return W


def _luecken_fuellen(ob, W, arm, namen):
    """Punkte ohne Heat-Ergebnis: Gewicht vom nächsten Knochensegment, dann aus Nachbarn."""
    V = np.array([(ob.matrix_world @ v.co)[:] for v in ob.data.vertices])
    leer = np.nonzero(W.sum(1) <= 0)[0]
    segs = []
    for n in namen:
        b = arm.data.bones[n]
        segs.append((np.array(b.head_local), np.array(b.tail_local)))
    for i in leer:
        p = V[i]
        d = []
        for a, b in segs:
            ab = b - a
            t = np.clip(np.dot(p - a, ab) / max(np.dot(ab, ab), 1e-12), 0, 1)
            d.append(np.linalg.norm(p - (a + t * ab)))
        d = np.array(d)
        w = 1.0 / np.maximum(d, 1e-3) ** 6
        w[np.argsort(d)[2:]] = 0
        W[i] = w / w.sum()
    return W


def anwenden(ob, arm, W, namen):
    gewichte_schreiben(ob, W, namen)
    mod = next((m for m in ob.modifiers if m.type == 'ARMATURE'), None) or ob.modifiers.new('Armature', 'ARMATURE')
    mod.object = arm
    ob.parent = arm
    ob.matrix_parent_inverse = arm.matrix_world.inverted()


def starr(ob, arm, knochen):
    """Starr an einen Knochen (Haare, Bärte, Augen, Helme, Waffen)."""
    W = np.zeros((len(ob.data.vertices), 1))
    W[:, 0] = 1.0
    anwenden(ob, arm, W, [knochen])


def uebertragen(quelle, ziel, arm, max_abstand=None):
    """Gewichte vom nächsten Flächenpunkt eines Referenzkörpers (Kleidung, Rüstung, Zubehör).
    Interpoliert baryzentrisch auf dem nächsten Dreieck der Quelle."""
    namen = verformende(arm)
    Wq = gewichte_lesen(quelle, namen)
    me = quelle.data
    me.calc_loop_triangles()
    from mathutils.bvhtree import BVHTree
    from mathutils.geometry import barycentric_transform  # noqa: F401
    Mq = quelle.matrix_world
    verts = [Mq @ v.co for v in me.vertices]
    tris = [tuple(t.vertices) for t in me.loop_triangles]
    bvh = BVHTree.FromPolygons(verts, tris)
    Mz = ziel.matrix_world
    W = np.zeros((len(ziel.data.vertices), len(namen)))
    for v in ziel.data.vertices:
        p = Mz @ v.co
        loc, nor, ti, dist = bvh.find_nearest(p)
        a, b, c = (np.array(verts[k]) for k in tris[ti])
        bc = _baryzentrisch(np.array(loc), a, b, c)
        W[v.index] = bc[0] * Wq[tris[ti][0]] + bc[1] * Wq[tris[ti][1]] + bc[2] * Wq[tris[ti][2]]
    W, _ = bereinigen(W)
    anwenden(ziel, arm, W, namen)
    return W


def _baryzentrisch(p, a, b, c):
    v0, v1, v2 = b - a, c - a, p - a
    d00, d01, d11 = v0 @ v0, v0 @ v1, v1 @ v1
    d20, d21 = v2 @ v0, v2 @ v1
    den = d00 * d11 - d01 * d01
    if abs(den) < 1e-14:
        return np.array([1.0, 0, 0])
    v = (d11 * d20 - d01 * d21) / den
    w = (d00 * d21 - d01 * d20) / den
    return np.clip(np.array([1 - v - w, v, w]), 0, 1) / max(np.clip(np.array([1 - v - w, v, w]), 0, 1).sum(), 1e-9)


def pruefen(ob, arm):
    """Kennzahlen für QA."""
    namen = [vg.name for vg in ob.vertex_groups]
    W = gewichte_lesen(ob, namen)
    n_einfluss = (W > 1e-6).sum(1)
    s = W.sum(1)
    verf = {b.name for b in arm.data.bones if b.use_deform}
    falsch = [n for n in namen if n not in verf and W[:, namen.index(n)].max() > 0]
    return dict(punkte=len(W), max_einfluss=int(n_einfluss.max()) if len(W) else 0,
                ohne=int((n_einfluss == 0).sum()), summe_min=float(s.min()) if len(W) else 1.0,
                summe_max=float(s.max()) if len(W) else 1.0, nicht_verformend=falsch)
