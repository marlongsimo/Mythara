"""Gesamtlauf auf Held v5 (Mann und Frau):
1. Vorlagen speichern, Clips prüfen, verbessern, neue Clips erzeugen, prüfen, Verformung prüfen, GLB + JSON.
2. Riggen-Test: beide Körper ohne Skelett neu riggen (Vorlage Mann), Clips übertragen, prüfen, vergleichen.
3. Bilder.

    python3 -m riftmere_anim.export_all <held5-Ordner> <Ausgabe>
"""
import json
import os
import sys
import time
import numpy as np
import bpy

from . import pipeline as P, skelett as S, qa as Q, export as X, bilder as B, clip as C, uebertragen as U, gewichte as G

KOERPER = ('koerper.fuesse', 'koerper.haende', 'koerper.hals', 'koerper.hose', 'koerper.kopf', 'koerper.rumpf')
VERGLEICH = ('gehen', 'laufen', 'hieb1h', 'stich2h')


def _kurz(r):
    return {k: v['wert'] for k, v in r.items() if isinstance(v, dict) and 'wert' in v}


def _sichtbar(fig, frisur):
    for o in fig.netze:
        n = o.name.split('.0')[0]
        o.hide_render = not (n in KOERPER or n in ('koerper.augen', 'koerper.brauen') or n == frisur)


def figur_lauf(g, quelle, aus):
    t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    fig = P.laden(os.path.join(quelle, f'held5_{g}.glb'))
    bericht = dict(figur=f'held5_{g}')
    v = S.vorlage_aus(fig.arm, fig.netze, f'held5_{g}')
    os.makedirs(os.path.join(os.path.dirname(__file__), 'vorlagen'), exist_ok=True)
    S.speichern(v, os.path.join(os.path.dirname(__file__), 'vorlagen', f'held5_{g}.json'))
    S.speichern(v, os.path.join(aus, f'vorlage_held5_{g}.json'))
    bericht['sohle_m'] = round(fig.info['sohle'], 4)
    bericht['skelett'] = Q.skelett(fig.rig, v)
    koerper = [o for o in fig.netze if o.name.split('.0')[0] in KOERPER]
    bericht['gewichte'] = Q.gewichte(fig.netze, fig.arm)
    vor = P.pruefen(fig, fig.clips)
    verb = P.verbessern(fig)
    neu = P.erzeugen(fig)
    nach = P.pruefen(fig, verb + neu)
    bericht['clips'] = {}
    for c in fig.clips:
        bericht['clips'][c.name] = dict(typ=c.typ, schleife=c.schleife, vorher=_kurz(vor[c.name]), vorher_ok=vor[c.name]['_ok'],
                                        nachher=_kurz(nach[c.name]), nachher_ok=nach[c.name]['_ok'],
                                        schritte=fig.verbessert[c.name])
    for c in neu:
        bericht['clips'][c.name] = dict(typ=c.typ, schleife=c.schleife, erzeugt=True, nachher=_kurz(nach[c.name]),
                                        nachher_ok=nach[c.name]['_ok'])
    print(g, 'Clips', time.time() - t0)
    # Originale umbenennen (für Vergleichsbilder), dann neue Aktionen schreiben
    for a in list(bpy.data.actions):
        a.name = a.name + '_original'
    alle = verb + neu
    akt, stat = X.aktionen_schreiben(fig.rig, alle)
    nach_name = {a.name.replace('-loop', ''): a for a in akt}
    # Verformung (Kantendehnung): Grenzen aus den Original-Clips, geprüft werden alle neuen Fassungen
    originale = [a for a in bpy.data.actions if a.name.endswith('_original')]
    ref = Q.verformung(fig.arm, koerper, originale, bilder_je_clip=4)
    grenzen = Q.referenz_grenzen(ref)
    bericht['verformung_grenzen'] = grenzen
    bericht['verformung'] = Q.verformung(fig.arm, koerper, akt, bilder_je_clip=4, grenzen=grenzen)
    print(g, 'Verformung', time.time() - t0)
    # Bilder
    frisur = 'kopf.haar.simpleparted' if g == 'mann' else 'kopf.haar.ponytail_2'
    _sichtbar(fig, frisur)
    bd = os.path.join(aus, 'bilder')
    os.makedirs(bd, exist_ok=True)
    paare = [(bpy.data.actions[n + '_original'], nach_name[n]) for n in VERGLEICH]
    B.vergleich(fig.arm, paare, os.path.join(bd, f'vorher_nachher_{g}.jpg'), bilder_je=6, breite=200, hoehe=150,
               abstand=1.9, ziel_z=0.18)
    B.kontaktbogen(fig.arm, [nach_name[c.name] for c in neu], os.path.join(bd, f'neue_clips_{g}.jpg'), bilder_je=6,
                   titel=f'Held v5 {g}: erzeugte Clips', breite=170, hoehe=220, abstand=3.3)
    auswahl = ['ruhe', 'gehen', 'laufen', 'schleichen', 'hieb1h', 'hieb2h', 'stich', 'bogen', 'zauber_stab', 'block',
               'werk_hammer', 'tod']
    B.kontaktbogen(fig.arm, [nach_name[n] for n in auswahl], os.path.join(bd, f'verbessert_{g}.jpg'), bilder_je=6,
                   titel=f'Held v5 {g}: verbesserte Clips (Auswahl)', breite=170, hoehe=220, abstand=3.3)
    print(g, 'Bilder', time.time() - t0)
    for o in fig.netze:
        o.hide_render = False
    pfad = os.path.join(aus, f'held5_{g}_anim.glb')
    groesse = X.glb(pfad, fig.arm, fig.netze, akt)
    bericht['export'] = dict(datei=os.path.basename(pfad), mb=round(groesse / 1e6, 2),
                             schluessel=sum(s['schluessel'] for s in stat.values()),
                             schluessel_voll=sum(s['voll'] for s in stat.values()))
    bericht['rundlauf'] = X.rundlauf(pfad, fig.rig, alle)
    X.metadaten(os.path.join(aus, f'held5_{g}_clips.json'), f'held5_{g}', alle, stat, nach, fig.info)
    print(g, 'fertig', time.time() - t0)
    return bericht


def riggen_lauf(g, quelle, aus):
    """Körper ohne Skelett neu riggen (Vorlage Mann), Mann-Clips übertragen, mit dem Original vergleichen."""
    t0 = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mann = P.laden(os.path.join(quelle, 'held5_mann.glb'), praefix='M_')
    for a in list(bpy.data.actions):
        a.use_fake_user = True
    orig = P.laden(os.path.join(quelle, f'held5_{g}.glb'), praefix='O_') if g != 'mann' else mann
    # Kopien der Netze ohne Skelett
    kopien = []
    for o in orig.netze:
        k = o.copy()
        k.data = o.data.copy()
        k.name = 'neu_' + o.name
        bpy.context.scene.collection.objects.link(k)
        k.parent = None
        k.matrix_world = o.matrix_world.copy()
        kopien.append(k)
    neu = P.riggen(kopien, P.VORLAGEN['held5_mann'], name=f'rig_{g}')
    fehler = S.vergleich(orig.arm, neu.einpassen['kopf'])
    haupt = [n for n in fehler if 'leaf' not in n and n not in ('root', 'LeftHand', 'RightHand', 'LeftLowerArm')]
    b = dict(figur=g, vorlage='held5_mann', heat=neu.heat,
             gelenke_cm=dict(mittel=round(100 * float(np.mean([fehler[n] for n in haupt])), 2),
                             max=round(100 * max(fehler[n] for n in haupt), 2),
                             max_knochen=max(haupt, key=lambda n: fehler[n]),
                             je_knochen={n: round(100 * fehler[n], 1) for n in
                                         ('pelvis', 'spine_03', 'neck_01', 'Head', 'clavicle_l', 'upperarm_l',
                                          'lowerarm_l', 'hand_l', 'thigh_l', 'calf_l', 'foot_l', 'ball_l')}),
             skelett=Q.skelett(neu.rig), gewichte=Q.gewichte(neu.netze, neu.arm))
    if g != 'mann':
        # Gegenprobe der Übertragung: Mann-Clips auf das Original-Skelett der Frau gegen deren eigene Clips
        eigene = {c.name: c for c in orig.clips}
        karte = U.zuordnung(mann.rig.namen, orig.rig.namen)
        abw = [U.abweichung(orig.rig, U.clip_uebertragen(mann.rig, orig.rig, c, karte), orig.rig, eigene[c.name])
               for c in mann.clips if c.name in eigene]
        hoehe = orig.rig.kopf['Head'].z
        b['uebertragung_gegen_eigene_clips_cm'] = dict(mittel=round(100 * hoehe * float(np.mean(abw)), 2),
                                                      max=round(100 * hoehe * float(np.max(abw)), 2), clips=len(abw))
    # Clips übertragen (alle 50) und prüfen
    clips = P.uebertragen(mann, neu, mann.clips)
    q = P.pruefen(neu, clips)
    b['clips_ok'] = sum(1 for r in q.values() if r['_ok'])
    b['clips'] = len(clips)
    b['clips_fehler'] = {n: [k for k, v in r.items() if isinstance(v, dict) and not v.get('ok', True)]
                         for n, r in q.items() if not r['_ok']}
    # Verformungsvergleich: Original-Rig mit Original-Clip gegen neues Rig mit übertragenem Clip
    akt, _ = X.aktionen_schreiben(neu.rig, clips, schleifen_suffix=False, reduzieren=False)
    koerper_neu = [o for o in kopien if o.name.split('.0')[0].replace('neu_', '') in KOERPER]
    koerper_alt = [orig_o for orig_o in orig.netze if orig_o.name.split('.0')[0] in KOERPER]
    sc = bpy.context.scene
    dg = bpy.context.evaluated_depsgraph_get()
    pre = 'M_' if g == 'mann' else 'O_'
    abw = {}
    nach_name = {c.name: c for c in clips}
    for n in ('ruhe', 'gehen', 'laufen', 'hieb2h', 'werk_hammer', 'tod'):
        # dieselbe Bewegung auf beiden Skeletten: der übertragene Clip wird auf das Original-Skelett zurückübertragen
        zurueck = U.clip_uebertragen(neu.rig, orig.rig, nach_name[n])
        zurueck.name = 'V_' + n
        C.schreiben(orig.rig, zurueck)
        C.aktion_zuweisen(orig.arm, bpy.data.actions['V_' + n])
        C.aktion_zuweisen(neu.arm, bpy.data.actions[n])
        d = []
        for f in np.linspace(0, bpy.data.actions[n].frame_range[1], 5).astype(int):
            sc.frame_set(int(f))
            dg.update()
            Va, _ = S.netz_daten(koerper_alt, dg)
            Vb, _ = S.netz_daten(koerper_neu, dg)
            d.append(np.linalg.norm(Va - Vb, axis=1))
        d = np.concatenate(d)
        abw[n] = dict(mittel_cm=round(100 * float(d.mean()), 2), p95_cm=round(100 * float(np.percentile(d, 95)), 2))
    b['verformung_gegen_original'] = abw
    ref = Q.verformung(orig.arm, koerper_alt, [bpy.data.actions['V_' + n] for n in ('ruhe', 'gehen', 'laufen', 'hieb2h', 'werk_hammer', 'tod')])
    grenzen = Q.referenz_grenzen(ref)
    b['verformung_grenzen'] = grenzen
    b['verformung'] = Q.verformung(neu.arm, koerper_neu, [bpy.data.actions[n] for n in ('ruhe', 'gehen', 'laufen', 'hieb2h', 'werk_hammer', 'tod')], grenzen=grenzen)
    # Bild: Gewichte (stärkster Knochen je Punkt) und übertragene Clips
    bd = os.path.join(aus, 'bilder')
    _gewichtsbild(neu, koerper_neu, os.path.join(bd, f'riggen_gewichte_{g}.jpg'))
    for o in bpy.data.objects:
        if o.type == 'MESH':
            o.hide_render = not (o in koerper_neu or o.name.startswith('Boden') or o.name.startswith('Raster'))
    B.kontaktbogen(neu.arm, [bpy.data.actions[n] for n in ('ruhe', 'gehen', 'laufen', 'hieb2h', 'tod')],
                   os.path.join(bd, f'riggen_clips_{g}.jpg'), bilder_je=6,
                   titel=f'{g}: neu geriggt (Vorlage Mann), Clips übertragen', breite=170, hoehe=220, abstand=3.3)
    # neu geriggte Figur exportieren (Körper, 5 Clips)
    behalten = [bpy.data.actions[n] for n in ('ruhe', 'gehen', 'laufen', 'hieb2h', 'tod')]
    for a in behalten:
        if C.lesen(neu.rig, a).bilder and next((c for c in clips if c.name == a.name), None).schleife:
            a.name = a.name + '-loop'
    X.glb(os.path.join(aus, f'riggen_test_{g}.glb'), neu.arm, koerper_neu, behalten)
    print('riggen', g, time.time() - t0)
    return b


def _gewichtsbild(fig, netze, pfad):
    farben = {}
    rng = np.random.default_rng(3)
    namen = G.verformende(fig.arm)
    for n in namen:
        farben[n] = rng.uniform(0.25, 1.0, 3)
    for o in netze:
        W = G.gewichte_lesen(o, namen)
        col = (W[:, :, None] * np.array([farben[n] for n in namen])[None]).sum(1)
        me = o.data
        attr = me.color_attributes.get('Gewicht') or me.color_attributes.new('Gewicht', 'FLOAT_COLOR', 'POINT')
        rgba = np.ones((len(me.vertices), 4))
        rgba[:, :3] = col
        attr.data.foreach_set('color', rgba.ravel())
        me.color_attributes.active_color = attr
    for o in bpy.data.objects:
        if o.type == 'MESH':
            o.hide_render = o not in netze
    co = B.szene(fig.arm, None, 380, 480)
    sh = bpy.context.scene.display.shading
    sh.color_type = 'VERTEX'
    if fig.arm.animation_data:
        fig.arm.animation_data.action = None
    for pb in fig.arm.pose.bones:
        pb.location = (0, 0, 0)
        pb.rotation_quaternion = (1, 0, 0, 0)
    bilder = []
    for w in (0, 180):
        B.kamera(co, w, 3.6, 1.0, 0.9)
        bilder.append(B.bild('/tmp/gw.png'))
    import cv2
    cv2.imwrite(pfad, np.hstack(bilder), [cv2.IMWRITE_JPEG_QUALITY, 90])
    sh.color_type = 'MATERIAL'


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('-')]
    quelle, aus = args[0], args[1]
    stufen = args[2:] or ['mann', 'frau', 'riggen']
    os.makedirs(aus, exist_ok=True)
    for g in ('mann', 'frau'):
        if g in stufen:
            with open(os.path.join(aus, f'qa_{g}.json'), 'w') as f:
                json.dump(figur_lauf(g, quelle, aus), f, indent=1, ensure_ascii=False, default=float)
    if 'riggen' in stufen:
        r = {g: riggen_lauf(g, quelle, aus) for g in ('mann', 'frau')}
        with open(os.path.join(aus, 'qa_riggen.json'), 'w') as f:
            json.dump(r, f, indent=1, ensure_ascii=False, default=float)
    gesamt = {}
    for k in ('mann', 'frau', 'riggen'):
        p = os.path.join(aus, f'qa_{k}.json')
        if os.path.exists(p):
            with open(p) as f:
                gesamt[k] = json.load(f)
    with open(os.path.join(aus, 'qa_anim.json'), 'w') as f:
        json.dump(gesamt, f, indent=1, ensure_ascii=False)
    for g in ('mann', 'frau'):
        if g not in gesamt:
            continue
        cl = gesamt[g]['clips']
        print(g, 'vorher ok', sum(1 for c in cl.values() if c.get('vorher_ok')), 'nachher ok',
              sum(1 for c in cl.values() if c['nachher_ok']), 'von', len(cl), gesamt[g]['export'],
              gesamt[g]['rundlauf'].get('max_winkel_grad'))
        print(' Verformung nicht ok:', [n for n, v in gesamt[g]['verformung'].items() if not v['ok']])
    for g, b in gesamt.get('riggen', {}).items():
        print('riggen', g, b['gelenke_cm'], 'clips ok', b['clips_ok'], '/', b['clips'], b['verformung_gegen_original'])


if __name__ == '__main__':
    main()
