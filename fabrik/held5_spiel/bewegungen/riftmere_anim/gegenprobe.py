"""Gegenprobe: eingebaute Fehler müssen von der QA erkannt werden."""
import json
import sys
import numpy as np
import bpy
from mathutils import Quaternion, Vector

from . import pipeline as P, qa as Q, verbessern as V, gewichte as G
from .rig import pose_aus_reihe, reihe_aus_pose


def _becken_versatz(fig, c, dz=0.0, dxy=(0, 0), ab=0, dauer=None):
    c = c.kopie()
    for f in range(ab, c.bilder):
        pose = pose_aus_reihe(fig.rig, c.daten[f])
        W = fig.rig.welt(pose)
        k = min(1.0, (f - ab) / (dauer or max(1, c.bilder - 1 - ab))) if dxy != (0, 0) else 1.0
        neu = W['pelvis'].translation + Vector((dxy[0] * k, dxy[1] * k, dz))
        fig.rig.setze_welt_delta(pose, W, 'pelvis', fig.rig.welt_delta(W, 'pelvis'), ort_welt=neu)
        c.daten[f] = reihe_aus_pose(fig.rig, pose)
    return c


def _drehen(fig, c, knochen, achse, grad, bilder):
    c = c.kopie()
    i = fig.rig.index[knochen]
    for f in bilder:
        q = Quaternion(c.daten[f, i, 3:]) @ Quaternion(achse, np.radians(grad))
        c.daten[f, i, 3:] = (q.w, q.x, q.y, q.z)
    return c


def main(glb):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    fig = P.laden(glb)
    clips = {c.name: c for c in fig.clips}
    gut = {n: V.alles(fig.rig, clips[n], fig.info)[0] for n in ('gehen', 'ruhe', 'hieb1h', 'ruhe_2h')}
    faelle = []

    def fall(name, clip, pruefung):
        r = Q.clip(fig.rig, clip, fig.info)
        erkannt = (pruefung in r and not r[pruefung]['ok'])
        faelle.append(dict(fall=name, pruefung=pruefung, wert=r.get(pruefung, {}).get('wert'), erkannt=bool(erkannt)))

    # Kontrolle: die verbesserten Clips bestehen
    for n, c in gut.items():
        faelle.append(dict(fall=f'Kontrolle {n}', pruefung='alle', erkannt=not Q.bestanden(Q.clip(fig.rig, c, fig.info)),
                           erwartet=False))
    c = gut['gehen'].kopie()
    c.daten[-1] = _drehen(fig, c, 'spine_02', (1, 0, 0), 3, [c.bilder - 1]).daten[-1]
    fall('Schleifennaht 3° (gehen)', c, 'naht_grad')
    fall('Becken 4 cm hoch (ruhe)', _becken_versatz(fig, gut['ruhe'], 0.04), 'schweben_cm')
    fall('Becken 3 cm tief (ruhe)', _becken_versatz(fig, gut['ruhe'], -0.03), 'eindringen_cm')
    fall('Füße rutschen 6 cm (ruhe)', _becken_versatz(fig, gut['ruhe'], 0.0, (0.06, 0.0)), 'rutschen_cm')
    fall('Ausreißer-Bild Rumpf 12° (hieb1h)', _drehen(fig, gut['hieb1h'], 'spine_03', (0, 0, 1), 12, [9]), 'zucker')
    from .erzeugen import E
    c = gut['ruhe'].kopie()
    i = fig.rig.index['calf_l']
    for f in range(40, 60):
        q = Quaternion(c.daten[f, i, 3:]) @ fig.rig.figur_drehung('calf_l', E(-45, 0, 0))  # Unterschenkel nach vorn
        c.daten[f, i, 3:] = (q.w, q.x, q.y, q.z)
    fall('Knie 45° nach vorn gedreht (ruhe)', c, 'ueberstreckt_grad')
    fall('Zweihand: linker Unterarm 5° verdreht (ruhe_2h)', _drehen(fig, gut['ruhe_2h'], 'lowerarm_l', (0, 0, 1), 5, range(gut['ruhe_2h'].bilder)), 'zweihand_cm')
    c = gut['hieb1h'].kopie()
    c.daten[5, 3, 4] = np.nan
    fall('NaN im Clip', c, 'zahlen')
    # Schleifen: Fuß flach über den Boden ziehen (Laufband 0)
    c = _becken_versatz(fig, gut['ruhe'], 0.0, (0.0, -0.25), ab=60, dauer=10)
    fall('Füße schleifen 25 cm in 10 Bildern (ruhe)', c, 'schleifen_cm')
    # Gewichte
    o = next(o for o in fig.netze if o.name.startswith('koerper.rumpf'))
    v = o.data.vertices[100]
    for n in ('spine_01', 'spine_02', 'spine_03', 'neck_01', 'clavicle_l'):
        o.vertex_groups[n].add([100], 0.2, 'REPLACE')
    r = Q.gewichte([o], fig.arm)[o.name]
    faelle.append(dict(fall='5 Einflüsse an einem Punkt', pruefung='gewichte', wert=r['max_einfluss'], erkannt=not r['ok']))
    o2 = next(o for o in fig.netze if o.name.startswith('koerper.hose'))
    for vg in o2.vertex_groups:
        vg.remove([7])
    r = Q.gewichte([o2], fig.arm)[o2.name]
    faelle.append(dict(fall='Punkt ohne Gewicht', pruefung='gewichte', wert=r['ohne'], erkannt=not r['ok']))
    o3 = next(o for o in fig.netze if o.name.startswith('koerper.kopf'))
    o3.vertex_groups['Head'].add([3], 0.5, 'ADD')
    r = Q.gewichte([o3], fig.arm)[o3.name]
    faelle.append(dict(fall='Gewichte nicht normiert', pruefung='gewichte', wert=round(r['summe_max'], 3), erkannt=not r['ok']))
    # Skelett
    fig.rig.kopf['hand_l'] = fig.rig.kopf['hand_l'] + Vector((0.0, 0.012, 0.0))
    r = Q.skelett(fig.rig)
    faelle.append(dict(fall='Hand 12 mm asymmetrisch', pruefung='symmetrie_mm', wert=r['symmetrie_mm']['wert'],
                       erkannt=not r['symmetrie_mm']['ok']))
    ok = all(f['erkannt'] == f.get('erwartet', True) for f in faelle)
    return dict(faelle=faelle, erkannt=sum(1 for f in faelle if f.get('erwartet', True) and f['erkannt']),
                fehler_gesamt=sum(1 for f in faelle if f.get('erwartet', True)), bestanden=ok)


if __name__ == '__main__':
    glb, aus = sys.argv[-2], sys.argv[-1]
    r = main(glb)
    with open(aus, 'w') as f:
        json.dump(r, f, indent=1, ensure_ascii=False)
    for x in r['faelle']:
        print(('OK ' if x['erkannt'] == x.get('erwartet', True) else 'XX ') + x['fall'], x.get('wert'))
    print('Gegenprobe', r['erkannt'], 'von', r['fehler_gesamt'], 'bestanden' if r['bestanden'] else 'NICHT bestanden')
