"""Skelett erzeugen: Vorlage aus einer fertig geriggten Figur lesen und auf eine neue Figur einpassen.

Standard-Skelett ist das Held-v5-Skelett (Quaternius, 65 Knochen + 3 Griffknochen RightHand, LeftHand,
LeftLowerArm). Die Vorlage speichert je Knochen Eltern, Ruhematrix, Länge und Verformungs-Flag sowie
Landmarken des Vorlagen-Körpers. Beim Einpassen werden dieselben Landmarken am neuen Körper gesucht,
die Gelenke per Thin-Plate-Spline übertragen und an Armen und Beinen in die Mitte des Querschnitts gesetzt.
"""
import json
import math
import numpy as np
import bpy
import cv2
from mathutils import Matrix, Vector
from scipy.interpolate import RBFInterpolator

# Knochen, deren Richtung vom Hauptkind bestimmt wird
HAUPTKIND = {
    'pelvis': 'spine_01', 'spine_01': 'spine_02', 'spine_02': 'spine_03', 'spine_03': 'neck_01',
    'neck_01': 'Head',
}
for s in ('l', 'r'):
    HAUPTKIND.update({
        f'clavicle_{s}': f'upperarm_{s}', f'upperarm_{s}': f'lowerarm_{s}', f'lowerarm_{s}': f'hand_{s}',
        f'hand_{s}': f'middle_01_{s}', f'thigh_{s}': f'calf_{s}', f'calf_{s}': f'foot_{s}',
        f'foot_{s}': f'ball_{s}', f'ball_{s}': f'ball_leaf_{s}',
    })
    for f in ('index', 'middle', 'ring', 'pinky', 'thumb'):
        for k in (1, 2, 3):
            ziel = f'{f}_0{k + 1}_{s}' if k < 3 else f'{f}_04_leaf_{s}'
            HAUPTKIND[f'{f}_0{k}_{s}'] = ziel

# Gelenke, die in die Querschnittsmitte gesetzt werden: Knochen -> (Achse von, Achse bis, Radius in Körperhöhen)
ZENTRIEREN = {}
for s in ('l', 'r'):
    ZENTRIEREN.update({
        f'calf_{s}': (f'thigh_{s}', f'foot_{s}', 0.055),
        f'foot_{s}': (f'calf_{s}', f'foot_{s}', 0.045),
        f'lowerarm_{s}': (f'upperarm_{s}', f'hand_{s}', 0.045),
        f'hand_{s}': (f'lowerarm_{s}', f'hand_{s}', 0.035),
    })

AUSSCHLUSS = ('haar', 'bart', 'augen', 'brauen', 'icosphere', 'auge', 'hair', 'beard', 'eye')


def koerper_netze(objs):
    return [o for o in objs if o.type == 'MESH' and not any(a in o.name.lower() for a in AUSSCHLUSS)]


def netz_daten(objs, depsgraph=None):
    """Vertices und Dreiecke aller Netze im Weltraum (ausgewertet, falls depsgraph gegeben)."""
    V, T, off = [], [], 0
    for o in objs:
        ob = o.evaluated_get(depsgraph) if depsgraph else o
        me = ob.to_mesh()
        me.calc_loop_triangles()
        v = np.empty(len(me.vertices) * 3)
        me.vertices.foreach_get('co', v)
        v = v.reshape(-1, 3)
        M = np.array(o.matrix_world)
        v = v @ M[:3, :3].T + M[:3, 3]
        t = np.empty(len(me.loop_triangles) * 3, dtype=np.int64)
        me.loop_triangles.foreach_get('vertices', t)
        V.append(v)
        T.append(t.reshape(-1, 3) + off)
        off += len(v)
        ob.to_mesh_clear()
    return np.vstack(V), np.vstack(T)


# ---------------- Landmarken ----------------
def _silhouette(V, T, achsen, res):
    """Rasterbild der Projektion auf zwei Achsen (0=x,1=y,2=z), res in m je Pixel."""
    P = V[:, achsen]
    lo = P.min(0) - 0.02
    hi = P.max(0) + 0.02
    gr = np.ceil((hi - lo) / res).astype(int)
    img = np.zeros((gr[1], gr[0]), np.uint8)
    pix = ((P - lo) / res).astype(np.int32)
    tri = pix[T]
    for t in tri:  # einzeln, sonst hebt die Gerade-Ungerade-Regel Überlappungen auf
        cv2.fillConvexPoly(img, t, 255)
    img = cv2.morphologyEx(img, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    return img, lo, res


def landmarken(V, T):
    """Robuste Landmarken eines stehenden Körpers (T- oder A-Pose, Blick -Y, Z oben)."""
    zmin, zmax = V[:, 2].min(), V[:, 2].max()
    H = zmax - zmin
    xm = 0.5 * (V[:, 0].min() + V[:, 0].max())
    V = V.copy()
    V[:, 0] -= xm
    res = 0.004
    img, lo, res = _silhouette(V, T, (0, 2), res)
    nz, nx = img.shape

    def zeile(z):
        return int((z - lo[1]) / res)

    def x_von(i):
        return lo[0] + (i + 0.5) * res

    def z_von(j):
        return lo[1] + (j + 0.5) * res

    cx = int((0 - lo[0]) / res)

    def mittellauf(j):
        r = img[j] > 0
        if not r[cx]:
            return None
        a = cx
        while a > 0 and r[a - 1]:
            a -= 1
        b = cx
        while b < nx - 1 and r[b + 1]:
            b += 1
        return a, b

    L = {}
    # Schritt: tiefster Punkt des Mittelschnitts (Ebene x = 0) oberhalb von 30 % der Höhe
    d = V[:, 0][T]
    quer = (d.min(1) < 0) & (d.max(1) > 0) & (V[:, 2][T].min(1) > zmin + 0.3 * H)
    zs = float(V[:, 2][T[quer]].max(1).min())
    schritt = zeile(zs)
    # Achseln: Mittellauf wird schlagartig breiter
    breiten = []
    ja = None
    for j in range(zeile(zs + 0.12 * H), zeile(zmin + 0.92 * H)):
        m = mittellauf(j)
        if m is None:
            continue
        w = (m[1] - m[0]) * res
        if len(breiten) >= 6 and w > 1.35 * np.median(breiten[-6:]):
            ja = j
            break
        breiten.append(w)
    za = z_von(ja)
    rumpf_halb = np.median(breiten[-6:]) / 2
    # Hals: schmalste Zeile zwischen Achsel und Scheitel (obere Hälfte)
    best = (1e9, None)
    for j in range(ja + 2, zeile(zmax - 0.04 * H)):
        m = mittellauf(j)
        if m is None:
            continue
        w = (m[1] - m[0]) * res
        if z_von(j) > za + 0.04 * H and w < best[0]:
            best = (w, j)
    zh = z_von(best[1])
    hals_halb = best[0] / 2
    # Schulterhöhe: oberster Punkt der Silhouette über der Achsel
    sp = int((rumpf_halb - lo[0]) / res)
    spr = int((-rumpf_halb - lo[0]) / res)
    zsl = z_von(np.nonzero(img[:, sp])[0].max())
    zsr = z_von(np.nonzero(img[:, spr])[0].max())
    # Hüftbreite knapp über dem Schritt
    m = mittellauf(zeile(zs + 0.05 * H))
    huefte = (m[1] - m[0]) * res / 2

    def y_bei(p, r=0.03):
        d = np.linalg.norm(V[:, [0, 2]] - np.array([p[0], p[2]]), axis=1)
        sel = d < r
        if sel.sum() < 3:
            sel = np.argsort(d)[:20]
        return float(0.5 * (V[sel, 1].min() + V[sel, 1].max()))

    for name, p in {
        'schritt': (0, 0, zs), 'achsel_l': (rumpf_halb, 0, za), 'achsel_r': (-rumpf_halb, 0, za),
        'hals_l': (hals_halb, 0, zh), 'hals_r': (-hals_halb, 0, zh),
        'schulter_l': (rumpf_halb, 0, zsl), 'schulter_r': (-rumpf_halb, 0, zsr),
        'huefte_l': (huefte, 0, zs + 0.05 * H), 'huefte_r': (-huefte, 0, zs + 0.05 * H),
    }.items():
        L[name] = (p[0], y_bei(p), p[2])
    # Rumpftiefe: vorderster und hinterster Punkt in der Mitte auf Achsel-, Taillen- und Halshöhe
    for name, z in (('brust', za), ('taille', 0.5 * (zs + za)), ('nacken', zh)):
        sel = (np.abs(V[:, 0]) < 0.03 * H) & (np.abs(V[:, 2] - z) < 0.01 * H)
        L[name + '_vorn'] = (0.0, float(V[sel, 1].min()), float(z))
        L[name + '_hinten'] = (0.0, float(V[sel, 1].max()), float(z))
    # Knöchel: von oben kommend die Höhe, ab der der Querschnitt (vorn-hinten) stark tiefer wird
    for s, sg in (('l', 1), ('r', -1)):
        fx = V[(V[:, 0] * sg > 0) & (V[:, 2] < zmin + 0.03 * H), 0].mean()
        bein = (np.abs(V[:, 0] - fx) < 0.035 * H)
        tiefen = []
        zk = None
        for z in np.arange(zmin + 0.10 * H, zmin + 0.01 * H, -0.003):
            sel = bein & (np.abs(V[:, 2] - z) < 0.004)
            if sel.sum() < 4:
                continue
            t = V[sel, 1].max() - V[sel, 1].min()
            if tiefen and t > 1.45 * min(tiefen):
                zk = z
                sel_k = sel
                break
            tiefen.append(t)
        if zk is None:
            zk = zmin + 0.05 * H
            sel_k = bein & (np.abs(V[:, 2] - zk) < 0.004)
        L['knoechel_' + s] = (float(V[sel_k, 0].mean()), float(np.median(V[sel_k, 1])), float(zk))
    top = V[np.argmax(V[:, 2])]
    L['scheitel'] = (0.0, float(top[1]), float(zmax))
    for s, sg in (('l', 1), ('r', -1)):
        seite = V[:, 0] * sg > 0
        i = np.argmax(V[:, 0] * sg)
        L['hand_' + s] = tuple(V[i])
        fuss = seite & (V[:, 2] < zmin + 0.07 * H)
        Fv = V[fuss]
        L['zeh_' + s] = tuple(Fv[np.argmin(Fv[:, 1])])
        L['ferse_' + s] = tuple(Fv[np.argmax(Fv[:, 1])])
        L['sohle_' + s] = (float(Fv[:, 0].mean()), float(Fv[:, 1].mean()), float(zmin))
    out = {k: (float(v[0] + xm), float(v[1]), float(v[2])) for k, v in L.items()}
    out['_hoehe'] = float(H)
    return out


# ---------------- Querschnitt ----------------
def querschnitt_mitte(V, T, punkt, achse, radius, seite=0):
    """Schwerpunkt der Schnittkurve der Ebene (punkt, achse) mit dem Netz, nur innerhalb radius."""
    a = np.asarray(achse, float)
    a /= np.linalg.norm(a)
    p = np.asarray(punkt, float)
    d = (V - p) @ a
    td = d[T]
    schneidet = (td.min(1) < 0) & (td.max(1) > 0)
    tri = T[schneidet]
    tdd = td[schneidet]
    pts, gew = [], []
    for kanten in ((0, 1), (1, 2), (2, 0)):
        i, k = kanten
        s = (tdd[:, i] * tdd[:, k]) < 0
        t = tdd[s, i] / (tdd[s, i] - tdd[s, k])
        q = V[tri[s, i]] + (V[tri[s, k]] - V[tri[s, i]]) * t[:, None]
        pts.append(q)
    if not pts:
        return None
    Q = np.vstack(pts)
    sel = np.linalg.norm(Q - p, axis=1) < radius
    if seite:
        sel &= (Q[:, 0] * seite) > 0
    if sel.sum() < 6:
        return None
    Q = Q[sel]
    return 0.5 * (Q.min(0) + Q.max(0))  # Mitte der Hülle, robust gegen ungleich dichte Netze


# ---------------- Vorlage ----------------
def vorlage_aus(arm, netze, name):
    rig_bones = arm.data.bones
    verformt = set()
    for o in netze:
        namen = {vg.index: vg.name for vg in o.vertex_groups}
        for v in o.data.vertices:
            for g in v.groups:
                if g.weight > 1e-4:
                    verformt.add(namen[g.group])
    V, T = netz_daten(koerper_netze(netze))
    kn = {}
    for b in rig_bones:
        M = b.matrix_local
        kn[b.name] = dict(eltern=b.parent.name if b.parent else None, matrix=[list(r) for r in M],
                          laenge=b.length,
                          verformt=b.name in verformt and b.use_deform and b.parent is not None)
    lm = landmarken(V, T)
    # Querschnittsmitten der Vorlage (für den Gelenk-Versatz)
    off = {}
    for j, (a, b, r) in ZENTRIEREN.items():
        pa = np.array(rig_bones[a].head_local)
        pb = np.array(rig_bones[b].head_local) if a != j else None
        pj = np.array(rig_bones[j].head_local)
        achse = (np.array(rig_bones[b].head_local) - pa) if b != j else (pj - pa)
        c = querschnitt_mitte(V, T, pj, achse, r * lm['_hoehe'], seite=1 if j.endswith('_l') else -1)
        off[j] = list((pj - c) / lm['_hoehe']) if c is not None else [0, 0, 0]
    return dict(name=name, knochen=kn, landmarken=lm, versatz=off, reihenfolge=[b.name for b in rig_bones])


def speichern(vorlage, pfad):
    with open(pfad, 'w') as f:
        json.dump(vorlage, f, indent=1)


def laden(pfad):
    with open(pfad) as f:
        return json.load(f)


# ---------------- Einpassen ----------------
def _kette_unter(vorlage, wurzel):
    out = [wurzel]
    kinder = {}
    for n, d in vorlage['knochen'].items():
        kinder.setdefault(d['eltern'], []).append(n)
    stapel = list(kinder.get(wurzel, []))
    while stapel:
        k = stapel.pop()
        out.append(k)
        stapel.extend(kinder.get(k, []))
    return out


def einpassen(vorlage, netze, symmetrisch=True):
    """Liefert dict Knochen -> Kopfposition (np) und Hilfsdaten für den neuen Körper."""
    V, T = netz_daten(koerper_netze(netze))
    lm_n = landmarken(V, T)
    lm_t = vorlage['landmarken']
    Ht, Hn = lm_t['_hoehe'], lm_n['_hoehe']
    s = Hn / Ht
    schluessel = [k for k in lm_t if not k.startswith('_')]
    src = np.array([lm_t[k] for k in schluessel])
    dst = np.array([lm_n[k] for k in schluessel])
    tps = RBFInterpolator(src, dst - src, kernel='thin_plate_spline', smoothing=1e-4, degree=1)
    kn = vorlage['knochen']
    kopf_t = {n: np.array(d['matrix'])[:3, 3] for n, d in kn.items()}
    namen = list(kn)
    P = np.array([kopf_t[n] for n in namen])
    Pn = P + tps(P)
    kopf = {n: Pn[i] for i, n in enumerate(namen)}
    # Gelenke an Armen und Beinen in die Querschnittsmitte (zwei Durchgänge, Arme vor Händen)
    for _ in range(2):
        for j, (a, b, r) in ZENTRIEREN.items():
            achse = (kopf[b] - kopf[a]) if b != j else (kopf[j] - kopf[a])
            seite = 1 if j.endswith('_l') else -1
            c = querschnitt_mitte(V, T, kopf[j], achse, r * Hn, seite=seite)
            if c is not None:
                kopf[j] = c + np.array(vorlage['versatz'][j]) * Hn
    # Hände und Finger als Ganzes (Ähnlichkeit): Handgelenk -> Handspitze
    for sd in ('l', 'r'):
        h = f'hand_{sd}'
        tip_t = np.array(lm_t['hand_' + sd])
        tip_n = np.array(lm_n['hand_' + sd])
        a_t = tip_t - kopf_t[h]
        a_n = tip_n - kopf[h]
        sk = np.linalg.norm(a_n) / np.linalg.norm(a_t)
        R = np.array(Vector(a_t).rotation_difference(Vector(a_n)).to_matrix())
        for k in _kette_unter(vorlage, h)[1:]:
            kopf[k] = kopf[h] + sk * R @ (kopf_t[k] - kopf_t[h])
        # Griffknochen am Unterarm (LeftLowerArm) folgen dem Unterarm
    for g, el in (('LeftLowerArm', 'lowerarm_l'),):
        if g in kopf:
            kopf[g] = kopf[el] + s * (kopf_t[g] - kopf_t[el])
    # Füße: Ballen und Spitze über Ähnlichkeit Knöchel -> Zeh
    for sd in ('l', 'r'):
        f = f'foot_{sd}'
        zt, zn = np.array(lm_t['zeh_' + sd]), np.array(lm_n['zeh_' + sd])
        sk = np.linalg.norm(zn - kopf[f]) / np.linalg.norm(zt - kopf_t[f])
        R = np.array(Vector(zt - kopf_t[f]).rotation_difference(Vector(zn - kopf[f])).to_matrix())
        for k in _kette_unter(vorlage, f)[1:]:
            kopf[k] = kopf[f] + sk * R @ (kopf_t[k] - kopf_t[f])
    # Mittelachse und Symmetrie
    for n in namen:
        if not (n.endswith('_l') or n.endswith('_r') or n.startswith('Left') or n.startswith('Right')):
            kopf[n][0] = 0.0 if abs(kopf_t[n][0]) < 1e-3 else kopf[n][0]
    if symmetrisch:
        from .rig import spiegel_name
        for n in namen:
            m = spiegel_name(n)
            if m != n and m in kopf and (n.endswith('_l') or n.startswith('Left')):
                a, b = kopf[n].copy(), kopf[m].copy()
                mitte = 0.5 * (a + b * np.array([-1, 1, 1]))
                kopf[n] = mitte
                kopf[m] = mitte * np.array([-1, 1, 1])
    root = 'root' if 'root' in kopf else namen[0]
    kopf[root] = np.array([0.0, 0.0, 0.0])
    return dict(kopf=kopf, landmarken=lm_n, massstab=s)


def armature_bauen(vorlage, kopf, name, massstab=1.0, sammlung=None):
    """Neue Armature: Ruhelage jedes Knochens = Vorlagendrehung, auf die neue Kindrichtung gedreht."""
    kn = vorlage['knochen']
    ad = bpy.data.armatures.new(name)
    ob = bpy.data.objects.new(name, ad)
    (sammlung or bpy.context.scene.collection).objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    for o in bpy.context.view_layer.objects:
        o.select_set(o == ob)
    bpy.ops.object.mode_set(mode='EDIT')
    ebs = {}
    reihenfolge = vorlage.get('reihenfolge', list(kn))
    for n in reihenfolge:
        d = kn[n]
        Mt = Matrix(d['matrix'])
        Rt = Mt.to_3x3()
        if n in HAUPTKIND and HAUPTKIND[n] in kopf:
            k = HAUPTKIND[n]
            dt = Vector(np.array(kn[k]['matrix'])[:3, 3]) - Mt.translation
            dn = Vector(kopf[k] - kopf[n])
            R = dt.rotation_difference(dn).to_matrix() @ Rt if dt.length > 1e-5 and dn.length > 1e-5 else Rt
        else:
            R = Rt
        M = R.to_4x4()
        M.translation = Vector(kopf[n])
        eb = ad.edit_bones.new(n)
        eb.head = (0, 0, 0)
        eb.tail = (0, max(d['laenge'] * massstab, 0.005), 0)
        eb.matrix = M
        eb.use_deform = d['verformt']
        ebs[n] = eb
    for n in reihenfolge:
        p = kn[n]['eltern']
        if p:
            ebs[n].parent = ebs[p]
            ebs[n].use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT')
    for pb in ob.pose.bones:
        pb.rotation_mode = 'QUATERNION'
    return ob


def vergleich(arm_soll, kopf):
    """Abweichung (m) je Knochen zwischen echter Armature und eingepassten Köpfen."""
    out = {}
    for b in arm_soll.data.bones:
        if b.name in kopf:
            out[b.name] = float(np.linalg.norm(np.array(b.head_local) - kopf[b.name]))
    return out
