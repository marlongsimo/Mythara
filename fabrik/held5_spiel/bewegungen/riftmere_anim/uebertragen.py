"""Clips von einem Skelett auf ein anderes übertragen (Retargeting).

Verfahren: Für jeden zugeordneten Knochen wird die Weltdrehung des Quellknochens übernommen; Unterschiede
der Ruhelage (A- gegen T-Pose, andere Knochenrollen) gleicht eine Ausrichtungsdrehung je Knochen aus.
Die Hüfte wird mit dem Verhältnis der Hüfthöhen skaliert. Danach laufen Bodenhöhe und Fußkontakt
(verbessern.alles) mit den Maßen der Zielfigur.
"""
import re
import numpy as np
from mathutils import Quaternion, Vector

from .clip import Clip, quat_stetig
from .rig import pose_aus_reihe, reihe_aus_pose
from .skelett import HAUPTKIND

# Mixamo -> Riftmere (Held v5 / Quaternius / UE-Mannequin-Namen)
MIXAMO = {'Hips': 'pelvis', 'Spine': 'spine_01', 'Spine1': 'spine_02', 'Spine2': 'spine_03', 'Neck': 'neck_01',
          'Head': 'Head'}
for _s, _S in (('l', 'Left'), ('r', 'Right')):
    MIXAMO.update({f'{_S}Shoulder': f'clavicle_{_s}', f'{_S}Arm': f'upperarm_{_s}', f'{_S}ForeArm': f'lowerarm_{_s}',
                   f'{_S}Hand': f'hand_{_s}', f'{_S}UpLeg': f'thigh_{_s}', f'{_S}Leg': f'calf_{_s}',
                   f'{_S}Foot': f'foot_{_s}', f'{_S}ToeBase': f'ball_{_s}'})
    for _f, _g in (('Index', 'index'), ('Middle', 'middle'), ('Ring', 'ring'), ('Pinky', 'pinky'), ('Thumb', 'thumb')):
        for _k in (1, 2, 3):
            MIXAMO[f'{_S}Hand{_f}{_k}'] = f'{_g}_0{_k}_{_s}'

# Muster für unbekannte Skelette (z. B. Skeleton_Humanoid mit 43 Knochen): Teilwort -> Riftmere-Grundname
MUSTER = [
    (r'(hips|pelvis|becken)', 'pelvis'), (r'(upperleg|upleg|thigh|oberschenkel)', 'thigh'),
    (r'(lowerleg|calf|shin|unterschenkel|(?<!up)leg$)', 'calf'), (r'(foot|fuss)', 'foot'),
    (r'(toe|ball|zeh)', 'ball'), (r'(shoulder|clavicle|schluessel)', 'clavicle'),
    (r'(upperarm|(?<!fore)arm$|oberarm)', 'upperarm'), (r'(forearm|lowerarm|unterarm)', 'lowerarm'),
    (r'(hand$|hand_|wrist)', 'hand'), (r'(neck|hals)', 'neck_01'), (r'(head|kopf)', 'Head'),
    (r'(chest|spine2|spine_03|upperchest|brust)', 'spine_03'), (r'(spine1|spine_02)', 'spine_02'),
    (r'(spine$|spine_01|spine0)', 'spine_01'),
]


def _seite(n):
    k = n.lower()
    if re.search(r'(^|[^a-z])(l|left|links)([^a-z]|$)', k) or k.startswith('left') or k.endswith('.l') or k.endswith('_l'):
        return 'l'
    if re.search(r'(^|[^a-z])(r|right|rechts)([^a-z]|$)', k) or k.startswith('right') or k.endswith('.r') or k.endswith('_r'):
        return 'r'
    return None


def zuordnung(quell_namen, ziel_namen):
    """dict Zielknochen -> Quellknochen. Gleiche Namen zuerst, dann Mixamo, dann Muster."""
    out = {}
    qset = set(quell_namen)
    for z in ziel_namen:
        if z in qset:
            out[z] = z
    for q in quell_namen:
        kurz = q.split(':')[-1]
        if kurz in MIXAMO and MIXAMO[kurz] in ziel_namen and MIXAMO[kurz] not in out:
            out[MIXAMO[kurz]] = q
    for q in quell_namen:
        if q in out.values():
            continue
        k = q.split(':')[-1].lower().replace(' ', '').replace('.', '_')
        s = _seite(q)
        for muster, basis in MUSTER:
            if re.search(muster, k):
                ziel = basis if basis in ('pelvis', 'neck_01', 'Head', 'spine_01', 'spine_02', 'spine_03') else (f'{basis}_{s}' if s else None)
                if ziel and ziel in ziel_namen and ziel not in out:
                    out[ziel] = q
                break
    return out


def _richtung(rig, n):
    k = HAUPTKIND.get(n)
    if k and k in rig.kopf:
        return rig.kopf[k] - rig.kopf[n]
    return rig.rest[n].to_3x3() @ Vector((0, 1, 0))


def ausrichtung(quell_rig, ziel_rig, karte):
    """Drehung je Zielknochen, die seine Ruherichtung auf die Ruherichtung des Quellknochens legt."""
    C = {}
    for z, q in karte.items():
        dz, dq = _richtung(ziel_rig, z), _richtung(quell_rig, q)
        C[z] = dz.rotation_difference(dq) if dz.length > 1e-6 and dq.length > 1e-6 else Quaternion()
    return C


def clip_uebertragen(quell_rig, ziel_rig, clip, karte=None, skalieren=True):
    karte = karte or zuordnung(quell_rig.namen, ziel_rig.namen)
    C = ausrichtung(quell_rig, ziel_rig, karte)
    huefte_q = quell_rig.kopf[karte.get('pelvis', 'pelvis')].z if 'pelvis' in karte else 1.0
    huefte_z = ziel_rig.kopf['pelvis'].z
    s = huefte_z / huefte_q if skalieren and huefte_q > 0 else 1.0
    out = np.zeros((clip.bilder, len(ziel_rig.namen), 7))
    for f in range(clip.bilder):
        Wq = quell_rig.welt(pose_aus_reihe(quell_rig, clip.daten[f]))
        pose = ziel_rig.ruhepose()
        W = ziel_rig.welt(pose)
        for n in ziel_rig.namen:
            q = karte.get(n)
            if q is None:
                continue
            D = quell_rig.welt_delta(Wq, q) @ C[n]
            if n in ('pelvis', 'root'):
                # Ruhelage des Ziels + skalierte Verschiebung der Quelle gegenüber ihrer Ruhelage
                ort = ziel_rig.kopf[n] + (Wq[q].translation - quell_rig.kopf[q]) * s
                ziel_rig.setze_welt_delta(pose, W, n, D, ort_welt=ort)
            else:
                ziel_rig.setze_welt_delta(pose, W, n, D)
        out[f] = reihe_aus_pose(ziel_rig, pose)
    neu = Clip(clip.name, quat_stetig(out), clip.fps, clip.schleife, clip.typ, dict(clip.info, uebertragen=True,
                                                                               massstab=round(s, 4)))
    return neu


def abweichung(rig_a, clip_a, rig_b, clip_b, knochen=('hand_l', 'hand_r', 'foot_l', 'foot_r', 'Head')):
    """Mittlere Abweichung der Endglieder relativ zur Hüfte, in Körperhöhen (für Vergleiche)."""
    from .clip import welt_reihe
    A = welt_reihe(rig_a, clip_a, list(knochen) + ['pelvis'])
    B = welt_reihe(rig_b, clip_b, list(knochen) + ['pelvis'])
    ha, hb = rig_a.kopf['Head'].z, rig_b.kopf['Head'].z
    ra = (A[:, :-1] - A[:, -1:]) / ha
    rb = (B[:, :-1] - B[:, -1:]) / hb
    n = min(len(ra), len(rb))
    return float(np.linalg.norm(ra[:n] - rb[:n], axis=2).mean())
