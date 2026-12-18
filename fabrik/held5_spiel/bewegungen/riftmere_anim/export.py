"""GLB-Export mit allen Clips als glTF-Animationen, Metadaten als JSON, Rundlauf-Prüfung."""
import json
import os
import numpy as np
import bpy

from .clip import schreiben, lesen, aktion_zuweisen
from .verbessern import ausduennen


def aktionen_schreiben(rig, clips, schleifen_suffix=True, reduzieren=True, grad=0.25, meter=0.001):
    """Clips als Aktionen anlegen. Schleifen bekommen '-loop' (Godot setzt beim Import den Loop und
    entfernt die Endung). Liefert Liste der Aktionen und Statistik."""
    akt, stat = [], {}
    for c in clips:
        name = c.name + ('-loop' if (schleifen_suffix and c.schleife) else '')
        sch = ausduennen(rig, c, grad, meter) if reduzieren else None
        a = schreiben(rig, c, name=name, schluessel=sch)
        akt.append(a)
        voll = c.bilder * len(rig.namen)
        stat[c.name] = dict(bilder=c.bilder, schluessel=int(sum(len(v) for v in sch.values())) if sch else voll,
                            voll=voll)
    return akt, stat


def glb(pfad, arm, netze, aktionen, nla_leeren=True):
    if arm.animation_data:
        if nla_leeren:
            for tr in list(arm.animation_data.nla_tracks):
                arm.animation_data.nla_tracks.remove(tr)
        arm.animation_data.action = None
    behalten = {a.name for a in aktionen}
    for a in list(bpy.data.actions):
        if a.name not in behalten:
            a.use_fake_user = False
            bpy.data.actions.remove(a)
    for o in bpy.context.view_layer.objects:
        o.select_set(o == arm or o in netze)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.export_scene.gltf(
        filepath=pfad, export_format='GLB', use_selection=True,
        export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=False,
        export_optimize_animation_size=True, export_anim_single_armature=True,
        export_reset_pose_bones=True, export_def_bones=False, export_skins=True,
        export_morph=True, export_apply=False, export_yup=True)
    return os.path.getsize(pfad)


def rundlauf(pfad, vergleich_rig=None, vergleich_clips=None):
    """GLB neu laden: Anzahl, Namen, Länge der Clips; optional größte Winkelabweichung gegenüber den Clips."""
    from .rig import Rig
    alt = set(bpy.data.objects)
    alt_akt = set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath=pfad)
    neu = [o for o in bpy.data.objects if o not in alt]
    arm = next(o for o in neu if o.type == 'ARMATURE')
    akt = [a for a in bpy.data.actions if a not in alt_akt]
    rig = Rig(arm)
    out = dict(clips=len(akt), knochen=len(rig.namen), namen=sorted(a.name for a in akt))
    if vergleich_clips:
        fehler = 0.0
        nach_name = {a.name.replace('-loop', '').split('.')[0]: a for a in akt}
        for c in vergleich_clips:
            a = nach_name.get(c.name)
            if a is None:
                fehler = 999
                continue
            r = lesen(rig, a)
            n = min(r.bilder, c.bilder)
            idx = [vergleich_rig.index[k] for k in rig.namen]
            q1 = r.daten[:n, :, 3:]
            q2 = c.daten[:n, idx, 3:]
            d = np.abs(np.sum(q1 * q2, axis=2)).clip(0, 1)
            fehler = max(fehler, float(np.degrees(2 * np.arccos(d)).max()))
        out['max_winkel_grad'] = round(fehler, 3)
    for o in neu:
        bpy.data.objects.remove(o)
    for a in akt:
        bpy.data.actions.remove(a)
    return out


def metadaten(pfad, figur, clips, stat, qa_berichte, rig_info):
    d = dict(figur=figur, fps=clips[0].fps if clips else 24, sohle_m=round(rig_info['sohle'], 4), clips=[])
    for c in clips:
        e = dict(name=c.name, export_name=c.name + ('-loop' if c.schleife else ''), bilder=c.bilder,
                 dauer_s=round(c.dauer, 3), schleife=c.schleife, typ=c.typ)
        if 'laufband' in c.info or c.info.get('laufband_ms'):
            e['laufband_ms'] = c.info.get('laufband_ms') or c.info.get('tempo_ms')
        e['schluessel'] = stat.get(c.name, {}).get('schluessel')
        e['qa_ok'] = qa_berichte.get(c.name, {}).get('_ok')
        for k in ('erzeugt', 'uebertragen', 'flug_m', 'flug_s', 'sitzhoehe_m'):
            if k in c.info:
                e[k] = c.info[k]
        d['clips'].append(e)
    with open(pfad, 'w') as f:
        json.dump(d, f, indent=1, ensure_ascii=False)
