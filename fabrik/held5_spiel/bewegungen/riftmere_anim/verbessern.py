"""Clips verbessern: Quaternion-Stetigkeit, Bodenhöhe, Fußkontakt (IK), Schleifen schließen, Glätten,
Ausdünnen der Schlüssel, Wurzelbewegung, Tempo.

Bodenregel: Im Kontakt steht die Sohle auf z = 0. Der Abstand Ballen-Knochen -> Sohle wird einmal aus dem
Fußnetz in Ruhelage gemessen (rig_info['sohle']); die Ruhelage selbst bleibt unverändert.
"""
import math
import numpy as np
from mathutils import Quaternion, Vector

from .clip import quat_stetig
from .rig import pose_aus_reihe, reihe_aus_pose

SEITEN = ('l', 'r')


# ---------------- Messen ----------------
def sohle_messen(arm, fuss_netze):
    """Höhe des Ballen-Knochens über der Sohle in Ruhelage (m)."""
    import bpy
    from .skelett import netz_daten
    alt = arm.data.pose_position
    arm.data.pose_position = 'REST'
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    V, _ = netz_daten(fuss_netze, dg)
    arm.data.pose_position = alt
    dg.update()
    werte = []
    for s, sg in (('l', 1), ('r', -1)):
        seite = V[V[:, 0] * sg > 0]
        sohle = np.percentile(seite[:, 2], 2)
        werte.append(arm.data.bones[f'ball_{s}'].head_local.z - sohle)
    return float(np.mean(werte))


def fuss_punkte(rig, W, s):
    """Ballen, Ferse, Zehe (Welt) eines Fußes. Ferse: unter dem Knöchel auf Ballenhöhe."""
    b = W[f'ball_{s}'].translation.copy()
    fuss = W[f'foot_{s}']
    a_r = rig.kopf[f'foot_{s}']
    b_r = rig.kopf[f'ball_{s}']
    ferse_r = Vector((a_r.x, a_r.y + 0.02, b_r.z))
    lokal = rig.rest[f'foot_{s}'].inverted() @ ferse_r
    ferse = fuss @ lokal
    z_name = f'ball_leaf_{s}'
    zeh = W[z_name].translation.copy() if z_name in W else rig.spitze_welt(W, f'ball_{s}')
    return b, ferse, zeh


def messreihen(rig, clip):
    """Je Bild und Fuß: Ballen, Ferse, Zehe, Knöchel, Knie, Hüfte (Welt)."""
    F = clip.bilder
    out = {s: np.zeros((F, 6, 3)) for s in SEITEN}
    for f in range(F):
        W = rig.welt(pose_aus_reihe(rig, clip.daten[f]))
        for s in SEITEN:
            b, h, z = fuss_punkte(rig, W, s)
            out[s][f] = [b, h, z, W[f'foot_{s}'].translation, W[f'calf_{s}'].translation, W[f'thigh_{s}'].translation]
    return out


def sohlen_ziel(rig_info):
    """Ballenhöhe im Kontakt, damit die Sohle auf z = 0 steht."""
    return rig_info['sohle']


def laufband(rig, clip, M, ziel):
    """Geschwindigkeit des Bodens unter einem Clip auf der Stelle (m/Bild, xy)."""
    if clip.typ != 'fortbewegung':
        return np.zeros(2)
    v = []
    for s in SEITEN:
        b = M[s][:, 0]
        tief = b[:-1, 2] < ziel + 0.035
        d = b[1:, :2] - b[:-1, :2]
        v.append(d[tief])
    v = np.vstack(v)
    if len(v) < 4:
        return np.zeros(2)
    return np.median(v, axis=0)


def kontakte(rig, clip, M, ziel, band, z_tol=0.03, v_max=None):
    """Kontaktmaske je Fuß (Ballen tief und relativ zum Boden langsam)."""
    F = clip.bilder
    fps = clip.fps
    masken = {}
    if v_max is None:
        v_max = 0.45 if clip.typ == 'fortbewegung' else 0.1
    t = np.arange(F)
    for s in SEITEN:
        b = M[s][:, 0].copy()
        b[:, :2] -= np.outer(t, band)
        v = np.zeros(F)
        d = np.linalg.norm(np.diff(b, axis=0), axis=1) * fps
        v[1:] = d
        v[0] = d[0]
        v = np.minimum(v, np.r_[v[1:], v[-1]])  # Spitze am Intervallrand dämpfen
        tief = np.minimum(M[s][:, 0, 2], M[s][:, 1, 2]) < ziel + z_tol
        m = tief & (v < v_max)
        masken[s] = _intervalle_saeubern(m, clip.schleife)
    return masken


def _intervalle_saeubern(m, schleife, min_len=3, luecke=2):
    m = m.copy()
    n = len(m)
    # kleine Lücken schließen, kurze Kontakte entfernen
    for wert, laenge in ((False, luecke), (True, min_len - 1)):
        i = 0
        while i < n:
            if m[i] == wert:
                j = i
                while j < n and m[j] == wert:
                    j += 1
                rand = (i == 0 or j == n)
                if (j - i) <= laenge and not (rand and not schleife):
                    m[i:j] = not wert
                i = j
            else:
                i += 1
    return m


# ---------------- Einzelschritte ----------------
def ausreisser(D, faktor=6.0, absolut=0.04):
    """Maske [F, B] einzelner Ausreißer-Bilder: die Beschleunigung kippt zu beiden Nachbarn
    das Vorzeichen (Muster +g, -2g, +g). Gewollte schnelle Bewegungen (Hieb, Loslassen) zählen nicht."""
    Q = quat_stetig(D)[:, :, 3:]
    F = Q.shape[0]
    m = np.zeros(Q.shape[:2], bool)
    if F < 4:
        return m
    a = Q[2:] - 2 * Q[1:-1] + Q[:-2]          # a[k] gehört zu Bild k+1
    n = np.linalg.norm(a, axis=2)
    med = np.median(n, axis=0) + 1e-4
    gross = n > faktor * med[None, :] + absolut
    dot_v = np.sum(a[1:-1] * a[:-2], axis=2) < 0
    dot_n = np.sum(a[1:-1] * a[2:], axis=2) < 0
    k = gross[1:-1] & dot_v & dot_n
    m[2:-2] = k
    return m


def stetig(clip):
    c = clip.kopie()
    c.daten = quat_stetig(c.daten)
    return c


def schleife_schliessen(clip):
    """Letztes Bild = erstes Bild; die Differenz wird gleichmäßig über den Clip verteilt."""
    c = stetig(clip)
    D = c.daten
    N = D.shape[0]
    if N < 3:
        return c
    s = np.linspace(0, 1, N)
    for i in range(D.shape[1]):
        q0 = Quaternion(D[0, i, 3:])
        q1 = Quaternion(D[-1, i, 3:])
        delta = q0 @ q1.inverted()  # bringt das letzte Bild auf das erste
        if delta.w < 0:
            delta.negate()
        ax, ang = delta.to_axis_angle()
        dl = D[0, i, :3] - D[-1, i, :3]
        for f in range(1, N):
            k = s[f]
            if ang > 1e-7:
                q = Quaternion(ax, ang * k) @ Quaternion(D[f, i, 3:])
                D[f, i, 3:] = (q.w, q.x, q.y, q.z)
            D[f, i, :3] += dl * k
    D[-1] = D[0]
    c.daten = quat_stetig(D)
    return c


def naht(clip):
    """Größter Winkel (Grad) zwischen erstem und letztem Bild."""
    q0, q1 = clip.daten[0, :, 3:], clip.daten[-1, :, 3:]
    q0 = q0 / np.linalg.norm(q0, axis=1, keepdims=True)
    q1 = q1 / np.linalg.norm(q1, axis=1, keepdims=True)
    d = np.abs(np.sum(q0 * q1, axis=1)).clip(0, 1)
    d = np.where(d > 1 - 1e-9, 1.0, d)
    return float(np.degrees(2 * np.arccos(d)).max())


def glaetten(clip, sigma=1.0, nur_spitzen=True, schwelle=6.0, ohne=None):
    """Gauß-Glättung der Pose-Kurven. nur_spitzen: nur Bilder, deren Winkelbeschleunigung mehr als
    schwelle-mal über dem Median des Knochens liegt (Zucker), samt Nachbarn."""
    c = stetig(clip)
    D = c.daten
    N = D.shape[0]
    r = int(3 * sigma)
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    k /= k.sum()
    if c.schleife:
        pad = np.concatenate([D[-1 - r:-1], D, D[1:r + 1]])
    else:
        pad = np.concatenate([np.repeat(D[:1], r, 0), D, np.repeat(D[-1:], r, 0)])
    G = np.zeros_like(D)
    for j, w in enumerate(k):
        G += w * pad[j:j + N]
    G[:, :, 3:] /= np.linalg.norm(G[:, :, 3:], axis=2, keepdims=True)
    if nur_spitzen:
        spitze = ausreisser(D, schwelle)
        if ohne is not None:
            spitze[:, list(ohne)] = False
        maske = spitze.copy()
        maske[1:] |= spitze[:-1]
        maske[:-1] |= spitze[1:]
        D = np.where(maske[:, :, None], G, D)
        c.info['geglaettet'] = int(maske.sum())
    else:
        D = G
    if c.schleife:
        D[-1] = D[0]
    c.daten = D
    return c


def boden_angleichen(rig, clip, rig_info, M=None):
    """Konstanter Höhenversatz des Beckens, sodass die Kontakte im Median auf der Sohlenhöhe liegen."""
    if clip.typ == 'frei':
        return clip, 0.0
    ziel = sohlen_ziel(rig_info)
    M = M or messreihen(rig, clip)
    tief = np.concatenate([np.minimum(M[s][:, 0, 2], M[s][:, 1, 2]) for s in SEITEN])
    # Kontakte grob: unterstes Drittel der Ballenhöhen
    grenze = np.percentile(tief, 35)
    dz = float(np.median(tief[tief <= grenze]) - ziel)
    if abs(dz) < 0.002:
        return clip, 0.0
    c = clip.kopie()
    for f in range(c.bilder):
        pose = pose_aus_reihe(rig, c.daten[f])
        W = rig.welt(pose)
        neu = W['pelvis'].translation - Vector((0, 0, dz))
        rig.setze_welt_delta(pose, W, 'pelvis', rig.welt_delta(W, 'pelvis'), ort_welt=neu)
        c.daten[f] = reihe_aus_pose(rig, pose)
    c.info['boden_dz'] = round(-dz, 4)
    return c, -dz


def fuesse_fixieren(rig, clip, rig_info, rampe=4):
    """Fußkontakt festhalten (bei Clips auf der Stelle relativ zum Laufband), Boden nicht durchdringen.
    Zwei-Knochen-IK an Ober-/Unterschenkel, Fuß behält seine Weltdrehung, bei fehlender Reichweite
    sinkt das Becken (geglättet)."""
    if clip.typ == 'frei':
        return clip, {}
    ziel = sohlen_ziel(rig_info)
    M = messreihen(rig, clip)
    band = laufband(rig, clip, M, ziel)
    km = kontakte(rig, clip, M, ziel, band)
    F = clip.bilder
    t = np.arange(F, dtype=float)
    delta = {}
    teile = {}
    n_u = F - 1 if clip.schleife else F   # eindeutige Bilder (bei Schleifen ist das letzte = erstes)
    for s in SEITEN:
        b = M[s][:, 0]
        m = km[s]
        o = np.zeros((F, 3))
        w = np.zeros(F)
        kern = np.zeros(F, bool)
        for idx in _intervall_indizes(m, clip.schleife):
            tt = t[idx].copy()
            if clip.schleife:
                spr = np.nonzero(np.diff(idx) < 0)[0]
                if len(spr):
                    tt[spr[0] + 1:] += F - 1
            rel = b[idx, :2] - np.outer(tt, band)
            anker = rel.mean(0)
            if not clip.schleife:
                # Einmal-Clips schließen an die Ruhe an: Kontakte am Anfang/Ende behalten die Originalstelle
                if idx[0] == 0:
                    anker = rel[0]
                elif idx[-1] == F - 1:
                    anker = rel[-1]
            tgt = np.zeros((len(idx), 3))
            tgt[:, :2] = anker + np.outer(tt, band)
            e = np.maximum(b[idx, 2] - ziel, 0.0)
            tgt[:, 2] = ziel + e * e / (e + 0.015)   # kleines Schweben -> Boden, Abrollen bleibt
            off = tgt - b[idx]
            o[idx] = off
            w[idx] = 1.0
            kern[idx] = True
            # Rampen: Versatz der Intervallkante halten, Gewicht weich auf 0
            for d_ in range(1, rampe + 1):
                x = 1 - d_ / (rampe + 1)
                x = x * x * (3 - 2 * x)
                for j, kante in ((idx[0] - d_, off[0]), (idx[-1] + d_, off[-1])):
                    if clip.schleife:
                        j %= n_u
                    if 0 <= j < n_u and not kern[j] and x > w[j]:
                        o[j], w[j] = kante, x
        # Schleifen -> Schritt: Läufe, in denen der Fuß flach aufliegt, aber schneller als 0,1 m/s gleitet,
        # bekommen einen Hub (Sinusbogen), damit aus dem Rutschen ein kleiner Schritt wird
        hub = np.zeros(F)
        rel = b[:, :2] - np.outer(t, band)
        flach = (M[s][:, 0, 2] < ziel + 0.012) & (M[s][:, 1, 2] < ziel + 0.012) & ~kern
        v = np.r_[np.linalg.norm(np.diff(rel, axis=0), axis=1), 0.0] * clip.fps
        glei = flach & (v > 0.1)
        laeufe = []
        for idx in (_intervall_indizes(glei, clip.schleife) if glei.any() else []):
            # an langsamen Stellen teilen (vor und zurück = zwei Schritte)
            vv = v[idx]
            schnitt = [k for k in range(1, len(idx) - 1)
                       if vv[k] <= vv[k - 1] and vv[k] <= vv[k + 1] and vv[k] < 0.5 * vv.max()]
            grenzen = [0] + schnitt + [len(idx)]
            for a_, b_ in zip(grenzen[:-1], grenzen[1:]):
                if b_ - a_ >= 1:
                    laeufe.append(idx[a_:b_])
        for idx in laeufe:
            weg = float(v[idx].sum()) / clip.fps
            if weg < 0.02:
                continue
            ext = np.r_[idx[0] - 1, idx, idx[-1] + 1]
            if clip.schleife:
                ext %= n_u
            ext = ext[(ext >= 0) & (ext < n_u)]
            u = (np.arange(len(ext)) + 1) / (len(ext) + 1)
            h = float(np.clip(0.5 * weg, 0.025, 0.06)) * min(1.0, (len(ext) + 1) / 6)
            hub[ext] = np.maximum(hub[ext], h * np.sin(np.pi * u))
        if clip.schleife:
            o[-1], w[-1], hub[-1] = o[0], w[0], hub[0]
        teile[s] = (o, w, hub, [(idx, float(v[idx].sum())) for idx in laeufe])
    # Nie beide Füße gleichzeitig anheben (eine Seite trägt): bei Überschneidung bleibt der längere Schritt
    if clip.typ == 'stand':
        hl, hr = teile['l'][2], teile['r'][2]
        beide = (hl > 0.005) & (hr > 0.005)
        laengster = max((len(iv) for iv in _intervall_indizes(beide, clip.schleife)), default=0) if beide.any() else 0
        # kurze gemeinsame Phasen (<= 4 Bilder, Standwechsel) sind erlaubt
        if laengster > 4:
            wl = sum(w_ for idx, w_ in teile['l'][3] if beide[idx].any())
            wr = sum(w_ for idx, w_ in teile['r'][3] if beide[idx].any())
            spaet = 'r' if wl >= wr else 'l'          # dieser Fuß wartet und tritt danach
            frueh = 'l' if spaet == 'r' else 'r'
            o_s, w_s, h_s, laeufe_s = teile[spaet]
            h_f = teile[frueh][2]
            bs = M[spaet][:, 0]
            for idx, weg in laeufe_s:
                if not beide[idx].any():
                    continue
                r0, r1 = int(idx[0]), int(idx[-1])
                ueber = np.nonzero(h_f > 0.005)[0]
                ueber = ueber[ueber >= r0 - 2]
                e_o = int(ueber[ueber <= r1 + 6].max()) if len(ueber[ueber <= r1 + 6]) else r1
                L = max(4, r1 - r0 + 1)
                if e_o + L >= n_u - 1:
                    L = n_u - 2 - e_o
                if L < 3 or r0 < 1:
                    h_s[idx] = 0.0
                    continue
                p_hold = bs[r0 - 1].copy()
                p_end = bs[min(e_o + L, n_u - 1)].copy()
                h = float(np.clip(0.5 * np.linalg.norm(p_end[:2] - p_hold[:2]), 0.025, 0.06))
                h_s[r0:e_o + L + 1] = 0.0
                for f in range(r0, e_o + L + 1):
                    if f <= e_o:
                        ziel_p = p_hold
                        lift = 0.0
                    else:
                        u = (f - e_o) / (L + 1)
                        k = u * u * (3 - 2 * u)
                        ziel_p = p_hold + (p_end - p_hold) * k
                        lift = h * np.sin(np.pi * u)
                    o_s[f] = ziel_p - bs[f]
                    o_s[f, 2] += lift
                    w_s[f] = 1.0
            teile[spaet] = (o_s, w_s, h_s, laeufe_s)
    for s in SEITEN:
        o, w, hub, _ = teile[s]
        b = M[s][:, 0]
        d = o * w[:, None]
        d[:, 2] += hub
        tiefst = M[s][:, :3, 2].min(1) + d[:, 2]
        hub = np.maximum(0.0, ziel - 0.003 - tiefst)
        if hub.any():
            hub = _glatt1d(hub, 1.0, clip.schleife)
        d[:, 2] += hub
        if clip.schleife:
            d[-1] = d[0]
        delta[s] = d
    c = clip.kopie()
    senk = np.zeros(F)
    for durchgang in (0, 1):
        for f in range(F):
            pose = pose_aus_reihe(rig, clip.daten[f])
            W = rig.welt(pose)
            if durchgang == 1 and senk[f] > 1e-5:
                neu = W['pelvis'].translation - Vector((0, 0, senk[f]))
                rig.setze_welt_delta(pose, W, 'pelvis', rig.welt_delta(W, 'pelvis'), ort_welt=neu)
            fehlt_max = 0.0
            for s in SEITEN:
                dv = Vector(delta[s][f])
                if durchgang == 1:
                    dv.z += senk[f] * 0  # Füße bleiben am Ziel, das Becken sinkt
                fuss_rot = W[f'foot_{s}'].to_quaternion()
                a_orig = Vector(M[s][f, 3])
                if dv.length < 1e-5 and (durchgang == 0 or senk[f] < 1e-5):
                    continue
                a_ziel = a_orig + dv
                knie = W[f'calf_{s}'].translation
                huefte = W[f'thigh_{s}'].translation
                mitte = (huefte + a_orig) * 0.5
                vorn = rig.welt_delta(W, 'pelvis') @ Vector((0, -1, 0))
                pol = knie + (knie - mitte) * 2.0 + vorn * 0.05
                fehlt = rig.zwei_knochen_ik(pose, W, f'thigh_{s}', f'calf_{s}', a_ziel, pol)
                fehlt_max = max(fehlt_max, fehlt)
                rig.setze_welt_delta(pose, W, f'foot_{s}', fuss_rot @ rig.rest_rot[f'foot_{s}'].inverted())
            if durchgang == 0:
                senk[f] = fehlt_max
            else:
                c.daten[f] = reihe_aus_pose(rig, pose)
        if durchgang == 0:
            if senk.max() < 1e-4:
                senk[:] = 0
            else:
                senk = _glatt1d(senk * 1.05, 1.5, clip.schleife)
    c.daten = quat_stetig(c.daten)
    if clip.schleife:
        c.daten[-1] = c.daten[0]
    info = dict(kontakt_l=int(km['l'].sum()), kontakt_r=int(km['r'].sum()),
                laufband_ms=round(float(np.linalg.norm(band) * clip.fps), 3),
                becken_senkung_max=round(float(senk.max()), 4))
    c.info.update(info)
    return c, info


def _intervall_indizes(m, schleife):
    n = len(m)
    if not m.any():
        return []
    if m.all():
        return [np.arange(n)]
    if schleife:
        # bei einer Schleife ist Bild n-1 = Bild 0: nur n-1 Bilder betrachten
        mm = m[:-1]
        k = len(mm)
        start = int(np.argmin(mm))  # ein freier Index
        ordnung = (np.arange(k) + start) % k
        out, akt = [], []
        for i in ordnung:
            if mm[i]:
                akt.append(i)
            elif akt:
                out.append(np.array(akt))
                akt = []
        if akt:
            out.append(np.array(akt))
        return out  # Bild n-1 ist eine Kopie von Bild 0 und wird danach übernommen
    out, akt = [], []
    for i in range(n):
        if m[i]:
            akt.append(i)
        elif akt:
            out.append(np.array(akt))
            akt = []
    if akt:
        out.append(np.array(akt))
    return out


def _rampe(w, r, schleife):
    if r <= 0:
        return w
    n = len(w)
    out = w.copy()
    for i in range(n):
        if w[i] >= 1:
            continue
        best = 0.0
        for d in range(1, r + 1):
            for j in (i - d, i + d):
                if schleife:
                    j %= (n - 1)
                if 0 <= j < n and w[j] >= 1:
                    x = 1 - d / (r + 1)
                    best = max(best, x * x * (3 - 2 * x))
        out[i] = best
    if schleife:
        out[-1] = out[0]
    return out


def _glatt1d_mittel(x, sigma, schleife):
    r = max(1, int(3 * sigma))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    k /= k.sum()
    if schleife:
        pad = np.concatenate([x[-1 - r:-1], x, x[1:r + 1]])
    else:
        pad = np.pad(x, r, mode='edge')
    return np.convolve(pad, k, mode='valid')


def _glatt1d(x, sigma, schleife):
    r = int(3 * sigma)
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    k /= k.sum()
    if schleife:
        pad = np.concatenate([x[-1 - r:-1], x, x[1:r + 1]])
    else:
        pad = np.pad(x, r, mode='edge')
    y = np.convolve(pad, k, mode='valid')
    return np.maximum(y, x)  # nie weniger senken als nötig


def _slerp_np(qa, qb, u):
    """qa, qb: (4,), u: (n,) -> (n, 4)"""
    d = float(np.dot(qa, qb))
    if d < 0:
        qb, d = -qb, -d
    if d > 0.9995:
        q = qa[None, :] + (qb - qa)[None, :] * u[:, None]
        return q / np.linalg.norm(q, axis=1, keepdims=True)
    th = np.arccos(d)
    s = np.sin(th)
    return (np.sin((1 - u) * th)[:, None] * qa + np.sin(u * th)[:, None] * qb) / s


def ausduennen(rig, clip, grad=0.25, meter=0.001):
    """Schlüsselbilder je Knochen, sodass lineare Interpolation (slerp, wie glTF) höchstens 'grad' bzw.
    'meter' abweicht (Ramer-Douglas-Peucker). Liefert dict Knochen -> Liste der Bildindizes."""
    D = quat_stetig(clip.daten)
    N = D.shape[0]
    tol = math.radians(grad)
    out = {}
    for i, n in enumerate(rig.namen):
        q = D[:, i, 3:] / np.linalg.norm(D[:, i, 3:], axis=1, keepdims=True)
        p = D[:, i, :3]
        keep = {0, N - 1}
        stapel = [(0, N - 1)]
        while stapel:
            a, b = stapel.pop()
            if b - a < 2:
                continue
            ts = np.arange(a + 1, b)
            u = (ts - a) / (b - a)
            qi = _slerp_np(q[a], q[b], u)
            dot = np.abs(np.sum(qi * q[ts], axis=1)).clip(0, 1)
            e = 2 * np.arccos(dot) / tol
            pe = np.linalg.norm(p[a][None] + (p[b] - p[a])[None] * u[:, None] - p[ts], axis=1) / meter
            sc = np.maximum(e, pe)
            k = int(np.argmax(sc))
            if sc[k] > 1.0:
                t = int(ts[k])
                keep.add(t)
                stapel += [(a, t), (t, b)]
        out[n] = sorted(keep)
    return out


def wurzelbewegung(rig, clip, geschwindigkeit=None):
    """Laufband-Geschwindigkeit als Bewegung des root-Knochens (Root Motion). Das Becken bleibt
    relativ zur Wurzel, die Füße stehen dann in Weltkoordinaten still."""
    c = clip.kopie()
    if geschwindigkeit is None:
        geschwindigkeit = -np.array(c.info.get('laufband', (0, 0)))
    v = np.asarray(geschwindigkeit, float)
    for f in range(c.bilder):
        pose = pose_aus_reihe(rig, c.daten[f])
        W = rig.welt(pose)
        neu = W['root'].translation + Vector((v[0] * f, v[1] * f, 0))
        rig.setze_welt_delta(pose, W, 'root', rig.welt_delta(W, 'root'), ort_welt=neu)
        c.daten[f] = reihe_aus_pose(rig, pose)
    c.info['wurzel_ms'] = list(np.round(v * c.fps, 3))
    return c


def tempo(clip, faktor):
    """Abspieltempo ändern (faktor > 1 schneller), neu abgetastet mit slerp."""
    c = stetig(clip)
    N = c.bilder
    neu = max(2, int(round((N - 1) / faktor)) + 1)
    ts = np.linspace(0, N - 1, neu)
    D = np.zeros((neu, c.daten.shape[1], 7))
    for k, t in enumerate(ts):
        a = int(math.floor(t))
        b = min(a + 1, N - 1)
        u = t - a
        D[k, :, :3] = c.daten[a, :, :3] * (1 - u) + c.daten[b, :, :3] * u
        for i in range(c.daten.shape[1]):
            q = Quaternion(c.daten[a, i, 3:]).slerp(Quaternion(c.daten[b, i, 3:]), u)
            D[k, i, 3:] = (q.w, q.x, q.y, q.z)
    c.daten = D
    return c


def haende_halten(rig, vorlage, clip, bezug='spine_03'):
    """Hände (und damit Griffknochen und Waffen) relativ zum Oberkörper exakt wie in 'vorlage' stellen.
    Arm-IK mit dem aktuellen Ellbogen als Pol, danach die Weltdrehung der Hand. Liefert die größte
    Abweichung vorher (m)."""
    c = clip.kopie()
    vorher = 0.0
    for f in range(c.bilder):
        W0 = rig.welt(pose_aus_reihe(rig, vorlage.daten[f]))
        pose = pose_aus_reihe(rig, c.daten[f])
        W = rig.welt(pose)
        for s in SEITEN:
            h = f'hand_{s}'
            if h not in rig.index:
                continue
            ziel = W[bezug] @ (W0[bezug].inverted() @ W0[h])
            vorher = max(vorher, (ziel.translation - W[h].translation).length)
            if (ziel.translation - W[h].translation).length < 1e-5 and \
                    ziel.to_quaternion().rotation_difference(W[h].to_quaternion()).angle < 1e-4:
                continue
            sch, ell = W[f'upperarm_{s}'].translation, W[f'lowerarm_{s}'].translation
            pol = ell + (ell - (sch + W[h].translation) * 0.5) * 2.0
            rig.zwei_knochen_ik(pose, W, f'upperarm_{s}', f'lowerarm_{s}', ziel.translation, pol)
            rig.setze_welt_delta(pose, W, h, ziel.to_quaternion() @ rig.rest_rot[h].inverted())
        c.daten[f] = reihe_aus_pose(rig, pose)
    c.daten = quat_stetig(c.daten)
    if c.schleife:
        c.daten[-1] = c.daten[0]
    return c, vorher


def alles(rig, clip, rig_info, glaetten_an=True, haende_fest=True, zweihand_an=True):
    """Standardkette: stetig -> (Spitzen glätten) -> Boden -> Füße fixieren -> Schleife schließen."""
    berichte = {}
    if clip.schleife:
        berichte['naht_vorher'] = round(naht(clip), 3)
    c = stetig(clip)
    if glaetten_an:
        c = glaetten(c, sigma=1.0, nur_spitzen=True)
        berichte['geglaettet'] = c.info.get('geglaettet', 0)
    c, dz = boden_angleichen(rig, c, rig_info)
    berichte['boden_dz'] = round(dz, 4)
    if c.schleife:
        c = schleife_schliessen(c)
    c, info = fuesse_fixieren(rig, c, rig_info)
    berichte.update(info)
    if glaetten_an:
        # Ausreißer, die erst durch die IK entstehen (Kontaktwechsel), einmal nachglätten
        c = glaetten(c, sigma=0.8, nur_spitzen=True, ohne=[rig.index[n] for n in ('root', 'pelvis') if n in rig.index])
        berichte['nachgeglaettet'] = c.info.get('geglaettet', 0)
    if c.schleife:
        c = schleife_schliessen(c)
    if haende_fest:
        # Waffen- und Werkzeugbahnen nicht verändern: Hände relativ zum Oberkörper wie im Original
        vorlage = clip
        if clip.schleife:
            vorlage = schleife_schliessen(clip)
        c, d = haende_halten(rig, vorlage, c)
        berichte['haende_korrigiert_mm'] = round(d * 1000, 2)
    if zweihand_an and 'griff_r' in rig.index:
        from .griffe import ZWEIHAND, zweihand
        if clip.name in ZWEIHAND:
            c, b = zweihand(rig, c)
            berichte['zweihand'] = b
    if c.schleife:
        berichte['naht_nachher'] = round(naht(c), 3)
    return c, berichte
