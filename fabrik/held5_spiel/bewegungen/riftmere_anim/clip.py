"""Clips als numpy-Arrays: Lesen aus Blender-Aktionen, Schreiben, Weltpositionen.

Ein Clip hat die Form [F, B, 7]: je Bild und Knochen Ort (xyz) und Quaternion (wxyz) als Pose-Basis.
Das letzte Bild einer Schleife ist gleich dem ersten (die Engine springt von dort auf Bild 0).
"""
import json
import numpy as np
import bpy
from bpy_extras import anim_utils
from mathutils import Quaternion, Vector

from .rig import pose_aus_reihe

FPS = 24


class Clip:
    def __init__(self, name, daten, fps=FPS, schleife=False, typ='stand', info=None):
        self.name = name
        self.daten = np.asarray(daten, dtype=np.float64)
        self.fps = fps
        self.schleife = schleife
        self.typ = typ  # 'stand' | 'fortbewegung' | 'frei'
        self.info = info or {}

    @property
    def bilder(self):
        return self.daten.shape[0]

    @property
    def dauer(self):
        return (self.bilder - 1) / self.fps

    def kopie(self, name=None):
        return Clip(name or self.name, self.daten.copy(), self.fps, self.schleife, self.typ, dict(self.info))


def _kanal(dp):
    # 'pose.bones["x"].rotation_quaternion' -> ('x', 'rotation_quaternion')
    a = dp.index('["') + 2
    b = dp.index('"]')
    return dp[a:b], dp[b + 3:]


def kanalbeutel(action, slot=None):
    slot = slot or (action.slots[0] if action.slots else None)
    if slot is None:
        return None
    return anim_utils.action_get_channelbag_for_slot(action, slot)


def lesen(rig, action, schleife=False, typ='stand', fps=FPS):
    """Wertet alle F-Kurven einer Aktion bildweise aus (unabhängig von Szene und NLA)."""
    f0, f1 = (int(round(v)) for v in action.frame_range)
    F = f1 - f0 + 1
    D = np.zeros((F, len(rig.namen), 7))
    D[:, :, 3] = 1.0
    cb = kanalbeutel(action)
    zeiten = np.arange(f0, f1 + 1, dtype=np.float64)
    for fc in cb.fcurves:
        if not fc.data_path.startswith('pose.bones'):
            continue
        name, prop = _kanal(fc.data_path)
        if name not in rig.index:
            continue
        if prop == 'location':
            spalte = fc.array_index
        elif prop == 'rotation_quaternion':
            spalte = 3 + fc.array_index
        else:
            continue
        D[:, rig.index[name], spalte] = [fc.evaluate(t) for t in zeiten]
    D[:, :, 3:] /= np.linalg.norm(D[:, :, 3:], axis=2, keepdims=True)
    return Clip(action.name, D, fps, schleife, typ)


def schreiben(rig, clip, arm=None, schluessel=None, name=None):
    """Clip als Aktion schreiben. schluessel: optional dict Knochen -> Liste der behaltenen Bildindizes
    (aus verbessern.ausduennen); sonst jedes Bild. Interpolation linear (wie glTF)."""
    arm = arm or rig.arm
    name = name or clip.name
    alt = bpy.data.actions.get(name)
    if alt:
        bpy.data.actions.remove(alt)
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    slot = act.slots.new(id_type='OBJECT', name=arm.name)
    cb = anim_utils.action_ensure_channelbag_for_slot(act, slot)
    F = clip.bilder
    alle = np.arange(F)
    for i, n in enumerate(rig.namen):
        idx = np.asarray(schluessel.get(n, alle)) if schluessel else alle
        werte = clip.daten[idx, i]
        mit_ort = n in ('root', 'pelvis') or np.abs(clip.daten[:, i, :3]).max() > 1e-6
        kanaele = [('rotation_quaternion', k, 3 + k) for k in range(4)]
        if mit_ort:
            kanaele += [('location', k, k) for k in range(3)]
        for prop, k, sp in kanaele:
            fc = cb.fcurves.new(f'pose.bones["{n}"].{prop}', index=k, group_name=n)
            fc.keyframe_points.add(len(idx))
            co = np.empty(2 * len(idx))
            co[0::2] = idx
            co[1::2] = werte[:, sp]
            fc.keyframe_points.foreach_set('co', co)
            fc.keyframe_points.foreach_set('interpolation', [1] * len(idx))  # LINEAR
            fc.update()
    act['riftmere'] = json.dumps(dict(schleife=clip.schleife, typ=clip.typ, fps=clip.fps, **clip.info))
    act.frame_range = (0, F - 1)
    act.use_frame_range = True
    return act


def quat_stetig(D):
    """Vorzeichen der Quaternionen entlang der Zeit stetig machen (q und -q sind dieselbe Drehung)."""
    D = D.copy()
    for f in range(1, D.shape[0]):
        s = np.sum(D[f, :, 3:] * D[f - 1, :, 3:], axis=1) < 0
        D[f, s, 3:] *= -1
    return D


def welt_reihe(rig, clip, knochen, spitze=()):
    """Weltpositionen [F, len(knochen), 3] der Knochenköpfe (bzw. Spitzen für Namen in spitze)."""
    out = np.zeros((clip.bilder, len(knochen), 3))
    for f in range(clip.bilder):
        W = rig.welt(pose_aus_reihe(rig, clip.daten[f]))
        for j, n in enumerate(knochen):
            out[f, j] = rig.spitze_welt(W, n) if n in spitze else W[n].translation
    return out


def alle_welt(rig, clip):
    """Liste der Weltmatrizen je Bild (dict)."""
    return [rig.welt(pose_aus_reihe(rig, clip.daten[f])) for f in range(clip.bilder)]


def aktion_zuweisen(arm, act):
    if arm.animation_data is None:
        arm.animation_data_create()
    arm.animation_data.action = act
    if act.slots:
        arm.animation_data.action_slot = act.slots[0]
