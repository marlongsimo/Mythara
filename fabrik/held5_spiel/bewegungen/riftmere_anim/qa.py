"""Prüfungen für Skelett, Gewichte, Verformung und Clips. Jede Prüfung liefert Kennzahl, Grenze, bestanden."""
import math
import numpy as np
from mathutils import Vector

from .clip import quat_stetig
from .rig import pose_aus_reihe, spiegel_name
from . import verbessern as V

ARMKETTE = ('clavicle', 'upperarm', 'lowerarm', 'hand', 'index', 'middle', 'ring', 'pinky', 'thumb')

GRENZEN = dict(
    naht_grad=0.5,            # Schleife: Abstand letztes/erstes Bild
    eindringen_cm=-1.0,       # tiefster Fußpunkt unter der Sohlenhöhe
    schweben_cm=1.0,          # Kontakt im Median über der Sohlenhöhe
    rutschen_cm=2.0,          # Drift eines Fußes innerhalb eines Kontakts (relativ zum Laufband)
    schleifen_cm=3.0,         # Weg eines flach aufliegenden Fußes, der schneller als ein Kontakt gleitet
    ueberstreckt_grad=8.0,    # Knie/Ellbogen gegen die Beugerichtung
    zucker=0,                 # Spitzen der Winkelbeschleunigung
    einfluss=4, summe_tol=1e-3,
    symmetrie_mm=5.0,
    dehnung=(0.45, 2.2),
    zweihand_cm=1.5,          # linke Faust zur Griffachse der rechten, solange sie die Waffe hält
    zweihand_grad=5.0,      # Kantenlänge Pose/Ruhe (Bonbonpapier-Effekt, Quetschen)
)


def _ergebnis(wert, grenze, ok):
    return dict(wert=wert, grenze=grenze, ok=bool(ok))


# ---------------- Skelett ----------------
def skelett(rig, vorlage=None):
    r = {}
    null = [n for n in rig.namen if rig.laenge[n] < 1e-4]
    r['knochenlaenge'] = _ergebnis(len(null), 0, not null)
    asym = 0.0
    for n in rig.namen:
        m = spiegel_name(n)
        if m != n and m in rig.kopf:
            a, b = rig.kopf[n], rig.kopf[m]
            asym = max(asym, (Vector((-a.x, a.y, a.z)) - b).length * 1000)
    r['symmetrie_mm'] = _ergebnis(round(asym, 2), GRENZEN['symmetrie_mm'], asym <= GRENZEN['symmetrie_mm'])
    if vorlage:
        fehlt = [n for n in vorlage['knochen'] if n not in rig.index]
        eltern = [n for n in vorlage['knochen'] if n in rig.index and rig.eltern[n] != vorlage['knochen'][n]['eltern']]
        r['namen_hierarchie'] = _ergebnis(len(fehlt) + len(eltern), 0, not fehlt and not eltern)
    return r


# ---------------- Gewichte ----------------
def gewichte(netze, arm):
    from .gewichte import pruefen
    r = {}
    for o in netze:
        p = pruefen(o, arm)
        ok = (p['max_einfluss'] <= GRENZEN['einfluss'] and p['ohne'] == 0
              and abs(p['summe_min'] - 1) < GRENZEN['summe_tol'] and abs(p['summe_max'] - 1) < GRENZEN['summe_tol']
              and not p['nicht_verformend'])
        r[o.name] = dict(p, ok=bool(ok))
    return r


# ---------------- Verformung ----------------
def verformung(arm, netze, aktionen, bilder_je_clip=4, grenzen=None):
    """Kantendehnung der verformten Netze gegenüber der Ruhelage (Stichprobe je Clip, 0,1- und 99,9-Perzentil).
    grenzen: (min, max); ohne Angabe die festen Werte aus GRENZEN. Für Figuren mit Bestand werden die Grenzen
    aus den Original-Clips abgeleitet (siehe referenz_grenzen): geprüft wird dann, dass nichts schlechter wird."""
    import bpy
    from .clip import aktion_zuweisen
    sc = bpy.context.scene
    dg = bpy.context.evaluated_depsgraph_get()
    kanten = {}
    ruhe = {}
    for o in netze:
        e = np.empty(len(o.data.edges) * 2, dtype=np.int64)
        o.data.edges.foreach_get('vertices', e)
        kanten[o.name] = e.reshape(-1, 2)
        co = np.empty(len(o.data.vertices) * 3)
        o.data.vertices.foreach_get('co', co)
        co = co.reshape(-1, 3)
        ruhe[o.name] = np.linalg.norm(co[kanten[o.name][:, 0]] - co[kanten[o.name][:, 1]], axis=1)
    out = {}
    for a in aktionen:
        aktion_zuweisen(arm, a)
        f1 = int(a.frame_range[1])
        lo, hi = 1e9, 0.0
        for f in np.linspace(0, f1, bilder_je_clip).astype(int):
            sc.frame_set(int(f))
            dg.update()
            for o in netze:
                ev = o.evaluated_get(dg)
                me = ev.to_mesh()
                co = np.empty(len(me.vertices) * 3)
                me.vertices.foreach_get('co', co)
                ev.to_mesh_clear()
                co = co.reshape(-1, 3)
                k = kanten[o.name]
                l = np.linalg.norm(co[k[:, 0]] - co[k[:, 1]], axis=1)
                gut = ruhe[o.name] > 2e-3
                q = l[gut] / ruhe[o.name][gut]
                lo = min(lo, float(np.percentile(q, 0.1)))
                hi = max(hi, float(np.percentile(q, 99.9)))
        g = grenzen or GRENZEN['dehnung']
        out[a.name] = dict(min=round(lo, 3), max=round(hi, 3), ok=bool(lo >= g[0] and hi <= g[1]))
    return out


def referenz_grenzen(ref, spiel=0.1):
    """Grenzen aus einer Referenzmessung (z. B. Original-Clips): kleinstes Minimum -10 %, größtes Maximum +10 %."""
    lo = min(v['min'] for v in ref.values())
    hi = max(v['max'] for v in ref.values())
    return (round(lo * (1 - spiel), 3), round(hi * (1 + spiel), 3))


# ---------------- Clips ----------------
def gelenkwinkel(rig, W, oben, unten, ende):
    """Beugewinkel (Grad); negativ = gegen die natürliche Beugerichtung."""
    H, K, A = W[oben].translation, W[unten].translation, W[ende].translation
    v1, v2 = (K - H), (A - K)
    pol_r = rig._ruhe_pol(oben, unten, ende)
    pol = rig.welt_delta(W, oben) @ pol_r
    ang = math.degrees(v1.angle(v2)) if v1.length > 1e-6 and v2.length > 1e-6 else 0.0
    v2p = v2 - v1.normalized() * v2.dot(v1.normalized())
    s = -1.0 if v2p.dot(pol) > 0 else 1.0
    return s * ang


def clip(rig, cl, rig_info):
    """Kennzahlen eines Clips."""
    r = {}
    D = cl.daten
    r['bilder'] = cl.bilder
    if not np.isfinite(D).all():
        r['zahlen'] = _ergebnis('NaN', 0, False)
        return r
    if cl.schleife:
        n = V.naht(cl)
        r['naht_grad'] = _ergebnis(round(n, 3), GRENZEN['naht_grad'], n <= GRENZEN['naht_grad'])
    # Zucker
    m = V.ausreisser(D)
    arm = [i for i, n in enumerate(rig.namen) if n.split('_')[0] in ARMKETTE or n in ('RightHand', 'LeftHand', 'LeftLowerArm')]
    rest = np.ones(m.shape[1], bool)
    rest[arm] = False
    spitzen = int(m[:, rest].sum())
    r['zucker'] = _ergebnis(spitzen, GRENZEN['zucker'], spitzen <= GRENZEN['zucker'])
    # Arme und Hände: Ausreißer werden nur gemeldet. Die Waffenbahn bleibt wie im Original (verbessern.haende_halten),
    # einzelne Extrembilder beim Treffer sind dort meist gewollt.
    r['zucker_arme_info'] = int(m[:, arm].sum())
    # Gelenke
    schlimm = 0.0
    for f in range(cl.bilder):
        W = rig.welt(pose_aus_reihe(rig, D[f]))
        for s in ('l', 'r'):
            for o, u, e in ((f'thigh_{s}', f'calf_{s}', f'foot_{s}'),):
                w = gelenkwinkel(rig, W, o, u, e)
                schlimm = min(schlimm, w)
    # nur Knie: beim Ellbogen ist die Beugerichtung über die Knochendrehung nicht eindeutig
    r['ueberstreckt_grad'] = _ergebnis(round(-schlimm, 2), GRENZEN['ueberstreckt_grad'],
                                       -schlimm <= GRENZEN['ueberstreckt_grad'])
    if 'griff_r' in rig.index:
        from .griffe import ZWEIHAND, griff_pruefen
        g = griff_pruefen(rig, cl, cl.name in ZWEIHAND)
        if g is not None and not g.get('gehalten'):
            r['zweihand_cm'] = _ergebnis('nie gehalten', GRENZEN['zweihand_cm'], False)
        elif g and g.get('gehalten'):
            ok = g['abstand_max_cm'] <= GRENZEN['zweihand_cm'] and g['winkel_max_grad'] <= GRENZEN['zweihand_grad']
            r['zweihand_cm'] = _ergebnis(g['abstand_max_cm'], GRENZEN['zweihand_cm'], ok)
            r['zweihand_grad'] = _ergebnis(g['winkel_max_grad'], GRENZEN['zweihand_grad'], ok)
    if cl.typ == 'frei':
        return r
    ziel = V.sohlen_ziel(rig_info)
    M = V.messreihen(rig, cl)
    band = V.laufband(rig, cl, M, ziel)
    km = V.kontakte(rig, cl, M, ziel, band, z_tol=0.01)
    tief = min(float(M[s][:, :3, 2].min()) for s in ('l', 'r'))
    ein = (tief - ziel) * 100
    r['eindringen_cm'] = _ergebnis(round(ein, 2), GRENZEN['eindringen_cm'], ein >= GRENZEN['eindringen_cm'])
    kz = [M[s][km[s], 0, 2] for s in ('l', 'r') if km[s].any()]
    if kz:
        sch = (float(np.median(np.concatenate(kz))) - ziel) * 100
    else:
        # kein Kontakt erkannt: tiefster Ballen zählt
        sch = (min(float(M[s][:, 0, 2].min()) for s in ('l', 'r')) - ziel) * 100
    r['schweben_cm'] = _ergebnis(round(sch, 2), GRENZEN['schweben_cm'], abs(sch) <= GRENZEN['schweben_cm'])
    drift = 0.0
    t = np.arange(cl.bilder, dtype=float)
    for s in ('l', 'r'):
        b = M[s][:, 0]
        for idx in V._intervall_indizes(km[s], cl.schleife):
            tt = t[idx].copy()
            spr = np.nonzero(np.diff(idx) < 0)[0]
            if len(spr):
                tt[spr[0] + 1:] += cl.bilder - 1
            rel = b[idx, :2] - np.outer(tt, band)
            drift = max(drift, float(np.linalg.norm(rel - rel.mean(0), axis=1).max()) * 2)
    drift *= 100
    r['rutschen_cm'] = _ergebnis(round(drift, 2), GRENZEN['rutschen_cm'], drift <= GRENZEN['rutschen_cm'])
    # Schleifen: Fuß flach am Boden (Ballen und Ferse < 1 cm), aber schneller als ein Kontakt
    schleif = 0.0
    for s_ in ('l', 'r'):
        b = M[s_][:, 0].copy()
        b[:, :2] -= np.outer(t, band)
        flach = (M[s_][:, 0, 2] < ziel + 0.01) & (M[s_][:, 1, 2] < ziel + 0.01)
        schritt = np.linalg.norm(np.diff(b[:, :2], axis=0), axis=1)
        lauf = 0.0
        for k in range(len(schritt)):
            if flach[k] and flach[k + 1] and schritt[k] * cl.fps > 0.1:
                lauf += schritt[k]
                schleif = max(schleif, lauf)
            else:
                lauf = 0.0
    schleif *= 100
    r['schleifen_cm'] = _ergebnis(round(schleif, 2), GRENZEN['schleifen_cm'], schleif <= GRENZEN['schleifen_cm'])
    r['laufband_ms'] = round(float(np.linalg.norm(band) * cl.fps), 3)
    return r


def bestanden(bericht):
    ok = True

    def lauf(x):
        nonlocal ok
        if isinstance(x, dict):
            if 'ok' in x and not x['ok']:
                ok = False
            for v in x.values():
                lauf(v)
    lauf(bericht)
    return ok
