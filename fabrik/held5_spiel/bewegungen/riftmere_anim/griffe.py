"""Griffknochen für Waffen und Zweihandgriffe.

griff_r / griff_l (Kind von hand_r / hand_l, nicht verformend):
    Ursprung  Mitte des Faustlochs (aus den Fingergelenken der Waffenfaust)
    +Y        entlang des Griffs zur Daumenseite (vom kleinen Finger zum Zeigefinger) = Klinge/Kopf nach oben
    +X        Schlagrichtung (vom Handgelenk zu den Knöcheln, senkrecht zu Y) = Schneide/Spitze des Beils
    +Z        X × Y
Eine Waffe nach der Waffen-Regel (Ursprung Griffmitte, Schaft entlang Blender +Z = glTF +Y, Schneide +X)
sitzt damit ohne Zusatzdrehung, wenn sie in Godot mit Einheitstransform unter einen BoneAttachment3D am
Griffknochen gehängt wird (glTF-Knoten behalten die Blender-Knochenachsen).
"""
import numpy as np
import bpy
from mathutils import Matrix, Vector

from .rig import Rig, pose_aus_reihe, reihe_aus_pose
from .clip import lesen, quat_stetig

FINGER = ('index', 'middle', 'ring', 'pinky')
FAUST_CLIPS = ('hieb1h', 'hieb2h', 'ruhe_2h', 'stich', 'angriff')
# Clips, in denen beide Hände dieselbe Waffe führen (die linke darf zeitweise loslassen)
ZWEIHAND = ('ruhe_2h', 'gehen_2h', 'laufen_2h', 'hieb2h', 'stich2h', 'spezial_speer')


def griff_welt(W, s):
    """Weltmatrix des Griffs aus der aktuellen Handhaltung (Faustloch, Griffachse, Schlagrichtung)."""
    a = W[f'index_01_{s}'].translation
    b = W[f'pinky_01_{s}'].translation
    y = (a - b).normalized()
    P = [W[f'{f}_0{k}_{s}'].translation for f in FINGER for k in (1, 2, 3)]
    P += [W[f'{f}_04_leaf_{s}'].translation for f in FINGER]
    c = sum(P, Vector()) / len(P)
    x = W[f'middle_01_{s}'].translation - W[f'hand_{s}'].translation
    x = (x - y * x.dot(y)).normalized()
    z = x.cross(y)
    M = Matrix((x, y, z)).transposed().to_4x4()
    M.translation = c
    return M


def anlegen(arm, faust_aktion=None, laenge=0.08):
    """Legt griff_r und griff_l an (falls nicht vorhanden). Die Faust stammt aus dem ersten Bild einer
    Waffenaktion. Liefert die lokalen Versätze (Hand -> Griff)."""
    rig = Rig(arm)
    if 'griff_r' in rig.index:
        return None
    if faust_aktion is None:
        faust_aktion = next((bpy.data.actions[n] for n in FAUST_CLIPS if n in bpy.data.actions), None)
    lokal = {}
    if faust_aktion is not None:
        c = lesen(rig, faust_aktion)
        W = rig.welt(pose_aus_reihe(rig, c.daten[0]))
    else:
        W = rig.welt(rig.ruhepose())
    # rechte Waffenfaust messen, linke gespiegelt (die linke Hand ist in Einhand-Clips keine Faust)
    lokal['r'] = W['hand_r'].inverted() @ griff_welt(W, 'r')
    S = Matrix.Diagonal((-1, 1, 1, 1))
    gr_rest = rig.rest['hand_r'] @ lokal['r']
    gl_rest = S @ gr_rest @ S
    lokal['l'] = rig.rest['hand_l'].inverted() @ gl_rest
    vorher = bpy.context.view_layer.objects.active
    for o in bpy.context.view_layer.objects:
        o.select_set(o == arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='EDIT')
    eb = arm.data.edit_bones
    for s in ('r', 'l'):
        R = rig.rest[f'hand_{s}'] @ lokal[s]
        e = eb.new(f'griff_{s}')
        e.head = (0, 0, 0)
        e.tail = (0, laenge, 0)
        e.matrix = R
        e.parent = eb[f'hand_{s}']
        e.use_connect = False
        e.use_deform = False
    bpy.ops.object.mode_set(mode='OBJECT')
    for pb in arm.pose.bones:
        pb.rotation_mode = 'QUATERNION'
    bpy.context.view_layer.objects.active = vorher
    return lokal


def zweihand(rig, clip, nah=0.20, fern=0.32, winkel_nah=50.0, winkel_fern=75.0, min_abstand=0.095):
    """Linke Faust auf die Griffachse der rechten legen, solange sie die Waffe hält.
    Gehalten wird, wenn die linke Faust nah an der rechten Achse liegt; dazwischen weicher Übergang.
    Abstand entlang der Achse bleibt (mindestens eine Faustbreite), die Drehung um den Griff bleibt.
    Liefert Clip und Bericht."""
    c = clip.kopie()
    gew_alle, vorher_ab, nachher_ab = [], [], []
    for f in range(c.bilder):
        pose = pose_aus_reihe(rig, c.daten[f])
        W = rig.welt(pose)
        Gr, Gl = W['griff_r'], W['griff_l']
        cr, yr = Gr.translation, Gr.to_3x3() @ Vector((0, 1, 0))
        cl, yl = Gl.translation, Gl.to_3x3() @ Vector((0, 1, 0))
        v = cl - cr
        t = v.dot(yr)
        ab = (v - yr * t).length
        wi = np.degrees(yr.angle(yl)) if yl.length > 0 else 180
        w = min(_rampe(ab, nah, fern), _rampe(wi, winkel_nah, winkel_fern))
        gew_alle.append(w)
        vorher_ab.append(ab if w > 0.99 else np.nan)
        if w < 1e-3:
            continue
        if abs(t) < min_abstand:
            t = min_abstand if t >= 0 else -min_abstand
        # Reichweite des linken Arms: Handgelenk(t) = Handgelenk(t0) + yr * (t - t0); falls zu weit,
        # entlang der Griffachse zur Schulter hin rutschen (nicht näher als eine Faustbreite an die rechte)
        L_hand = W['hand_l'].inverted() @ Gl
        D0 = yl.rotation_difference(yr)
        G0 = (D0.to_matrix() @ Gl.to_3x3()).to_4x4()
        G0.translation = cr + yr * t
        handgelenk = (G0 @ L_hand.inverted()).translation
        sch = W['upperarm_l'].translation
        reich = 0.995 * ((rig.kopf['lowerarm_l'] - rig.kopf['upperarm_l']).length + (rig.kopf['hand_l'] - rig.kopf['lowerarm_l']).length)
        if (handgelenk - sch).length > reich:
            best = None
            for tt in np.linspace(-0.6, 0.6, 241):
                if abs(tt) < min_abstand:
                    continue
                h = handgelenk + yr * (tt - t)
                e = max(0.0, (h - sch).length - reich)
                k = (e, abs(tt - t))
                if best is None or k < best[0]:
                    best = (k, tt)
            t = best[1]
        ziel_c = cr + yr * t
        # Drehung: Griffachse der linken auf die rechte legen (kleinste Drehung), Rest bleibt
        D = yl.rotation_difference(yr)
        Gz = (D.to_matrix() @ Gl.to_3x3()).to_4x4()
        Gz.translation = ziel_c
        # gewichtet zwischen alter und neuer Lage
        Gw = _misch(Gl, Gz, w)
        hand_ziel = Gw @ (W['hand_l'].inverted() @ Gl).inverted()
        sch, ell = W['upperarm_l'].translation, W['lowerarm_l'].translation
        pol = ell + (ell - (sch + W['hand_l'].translation) * 0.5) * 2.0
        rig.zwei_knochen_ik(pose, W, 'upperarm_l', 'lowerarm_l', hand_ziel.translation, pol)
        rig.setze_welt_delta(pose, W, 'hand_l', hand_ziel.to_quaternion() @ rig.rest_rot['hand_l'].inverted())
        c.daten[f] = reihe_aus_pose(rig, pose)
        W2 = rig.welt(pose)
        v2 = W2['griff_l'].translation - cr
        nachher_ab.append((v2 - yr * v2.dot(yr)).length if w > 0.99 else np.nan)
    c.daten = quat_stetig(c.daten)
    if c.schleife:
        c.daten[-1] = c.daten[0]
    g = np.array(gew_alle)
    bericht = dict(gehalten_anteil=round(float((g > 0.99).mean()), 2),
                   abstand_vorher_cm=round(100 * float(np.nanmax(vorher_ab)), 1) if np.isfinite(vorher_ab).any() else None,
                   abstand_nachher_cm=round(100 * float(np.nanmax(nachher_ab)), 2) if np.isfinite(nachher_ab).any() else None)
    return c, bericht


def _rampe(x, a, b):
    if x <= a:
        return 1.0
    if x >= b:
        return 0.0
    u = (b - x) / (b - a)
    return u * u * (3 - 2 * u)


def _misch(A, B, w):
    if w >= 0.999:
        return B
    qa, qb = A.to_quaternion(), B.to_quaternion()
    M = qa.slerp(qb, w).to_matrix().to_4x4()
    M.translation = A.translation.lerp(B.translation, w)
    return M


def griff_pruefen(rig, clip, zweihaendig):
    """Kennzahlen: Zweihandabstand (linke Faust zur rechten Griffachse) in gehaltenen Bildern.
    Ohne Korrektur liegt die linke Faust 8-15 cm neben der Achse und fällt damit aus dem Fenster; die
    QA bewertet deshalb zusätzlich, ob überhaupt gehaltene Bilder vorkommen (siehe qa.clip)."""
    if not zweihaendig or 'griff_r' not in rig.index:
        return None
    ab = []
    for f in range(clip.bilder):
        W = rig.welt(pose_aus_reihe(rig, clip.daten[f]))
        cr, yr = W['griff_r'].translation, W['griff_r'].to_3x3() @ Vector((0, 1, 0))
        v = W['griff_l'].translation - cr
        yl = W['griff_l'].to_3x3() @ Vector((0, 1, 0))
        d = (v - yr * v.dot(yr)).length
        if d < 0.03 and np.degrees(yr.angle(yl)) < 10:  # gehalten (Übergänge zum Loslassen zählen nicht)
            ab.append((d, np.degrees(yr.angle(yl))))
    if not ab:
        return dict(gehalten=0)
    ab = np.array(ab)
    return dict(gehalten=len(ab), abstand_max_cm=round(100 * float(ab[:, 0].max()), 2),
                winkel_max_grad=round(float(ab[:, 1].max()), 1))
