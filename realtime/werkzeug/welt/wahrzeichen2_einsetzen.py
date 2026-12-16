"""
Wahrzeichen, Lieferung 2 (Nutzer, 16.12.): Vogtsburg (Baukasten) in Steinhag und Leuchtturm-Mole von Kielmund.

  python3 werkzeug/welt/wahrzeichen2_einsetzen.py --quelle <entpackter Ordner "wahrzeichen">   (einmalig: Modelle nach img/objekte3d/wahrzeichen)
  python3 werkzeug/welt/wahrzeichen2_einsetzen.py                                              (Bibliothek + Plätze; wiederholbar)
  danach: node --max-old-space-size=6000 werkzeug/welt/bauen.mjs fl_216_169 fl_186_225; node ... drei.mjs

Bibliothek: wz_burg_{mauer_10,mauer_5,torhaus,eckturm,bergfried,palas}, wz_mole_{anfang,mitte,ende}; 2D-Bilder img/welt/stil/wz_*.webp, Anker in img/objekte3d/wahrzeichen/sprites2.json.
Vogtsburg: Platz der alten Vogtsburg (Platzierungs-Ids wzb_…, Mole wzm_…) im Nordosten von Steinhag (Burg-Rechteck [7034,5827,7073,5857] in hochlande_orte.json); die Platzhalter-Gebäude und die Südmauer der Burg werden ersetzt.
  Blender-Vorlage (render_wz.py, gruppe_burg): x Osten, y Norden, Tor vorn −Y.  Welt: x = 7053 + bx, y = 5837 − by  (Torhaus 7053|5851, Palas 7060|5837,9).
  Drehung: Blender +90° (gegen den Uhrzeigersinn) = dreh 270, −90° = dreh 90.
Mole: wie der Hafenbaukasten (Lauffläche = Geländehöhe, Kategorie wasserbau). Sie ersetzt die alte Holzmole und das alte Leuchtturm-Modell; Land im Osten, also dreh 180
  (Hafenseite mit Pollern nach Norden, Brüstung zur See nach Süden). Achse y = 7338,3, Anfang schließt bei x = 6379,5 an das Ufer an.
"""
import json, math, os, shutil, sys

RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W = os.path.join(RT, 'welt'); ZIEL = os.path.join(RT, '..', 'img', 'objekte3d', 'wahrzeichen')
BIB = os.path.join(W, 'bibliothek', 'objekte.json'); SPRITES = os.path.join(ZIEL, 'sprites2.json')


def lies(p): return json.load(open(p, encoding='utf8'))


def schreibe_obj(d, obj):
    with open(os.path.join(d, 'objekte.json'), 'w', encoding='utf8') as f:
        f.write('[\n' + ',\n'.join(' ' + json.dumps(q, ensure_ascii=False, separators=(',', ':')) for q in obj) + ('\n' if obj else '') + ']\n')


def region_bei(x, y):
    """Die Oberwelt-Region (auch „draußen“), in der das Weltfeld liegt."""
    for n in sorted(os.listdir(os.path.join(W, 'regionen'))):
        try: r = lies(os.path.join(W, 'regionen', n, 'region.json'))
        except OSError: continue
        if r.get('ebene') not in (None, 'draussen') or r.get('entwurf'): continue
        ox, oy = r['ursprung'][0] * 32, r['ursprung'][1] * 32
        if ox <= x < ox + r['chunks'][0] * 32 and oy <= y < oy + r['chunks'][1] * 32: return n
    raise SystemExit(f'keine Region bei {x}|{y}')

CX, CY = 7053.0, 5837.0     # Blender (0|0) der Burg-Vorlage in Weltfeldern
STUECKE = {   # Id: (Ordner, Stück, Name, Kategorie, Kollision, Rest)
    'wz_burg_mauer_10': ('vogtsburg', 'Burg_Mauer_10m', 'Vogtsburg – Mauer 10 m', 'bauteil', {'art': 'rechteck', 'x': -5, 'y': -1.25, 'b': 10, 'h': 2.5}, {}),
    'wz_burg_mauer_5': ('vogtsburg', 'Burg_Mauer_5m', 'Vogtsburg – Mauer 5 m', 'bauteil', {'art': 'rechteck', 'x': -2.5, 'y': -1.25, 'b': 5, 'h': 2.5}, {}),
    'wz_burg_torhaus': ('vogtsburg', 'Burg_Torhaus', 'Vogtsburg – Torhaus', 'sonderort', {'art': 'gebaeude', 'tueren': [], 'koerper': [
        {'x0': 2, 'x1': 6, 'y0': -3, 'y1': 6, 'voll': True}, {'x0': -6, 'x1': -2, 'y0': -3, 'y1': 6, 'voll': True}]}, {}),   # Durchfahrt 4 m frei
    'wz_burg_eckturm': ('vogtsburg', 'Burg_Eckturm', 'Vogtsburg – Eckturm', 'sonderort', {'art': 'kreis', 'r': 3.6}, {}),
    'wz_burg_bergfried': ('vogtsburg', 'Burg_Bergfried', 'Vogtsburg – Bergfried', 'sonderort', {'art': 'rechteck', 'x': -4.5, 'y': -4.5, 'b': 9, 'h': 9}, {}),
    'wz_burg_palas': ('vogtsburg', 'Burg_Palas', 'Vogtsburg – Palas mit Thronsaal', 'gebaeude', {'art': 'gebaeude', 'koerper': [{'x0': -5, 'x1': 5, 'y0': -10, 'y1': 10, 'voll': False}],
        'tueren': [{'x0': -1.2, 'x1': 1.2, 'y': 10}]}, {
        'raum': [{'x0': -3.8, 'x1': 3.8, 'y0': -8.8, 'y1': 8.8, 'koerper': 0}], 'tueren': [{'x': 0, 'y': 10.6}],
        'interaktion': {'art': 'tuer', 'dx': 0, 'dy': 10.6, 'radius': 1.6},
        'fluegel': [{'knoten': 'Burg_Palas.fluegel_l', 'angel': [1.19, 0, 9.48], 'auf': -100}, {'knoten': 'Burg_Palas.fluegel_r', 'angel': [-1.19, 0, 9.48], 'auf': 100}],
        'oeffnen': {'weit': 3.5}, 'dach': ['Burg_Palas.dach'], 'innen': []}),
    'wz_mole_anfang': ('mole', 'Mole_Anfang', 'Leuchtturm-Mole – Anfang', 'wasserbau', None, {}),
    'wz_mole_mitte': ('mole', 'Mole_Mitte', 'Leuchtturm-Mole – Mitte (10 m)', 'wasserbau', None, {}),
    'wz_mole_ende': ('mole', 'Mole_Ende', 'Leuchtturm-Mole – Kopf mit Leuchtturm', 'wasserbau', {'art': 'kreis', 'r': 2.3, 'dx': 7.2, 'dy': 0}, {}),
}

# Vogtsburg: Blender-Lage (bx, by, Drehung Blender in Grad) → Welt
BURG = [
    ('wzb_burgtor', 'wz_burg_torhaus', 0, -14, 0),
    ('wzb_burgmauer_vorn_w', 'wz_burg_mauer_10', -11, -14, 0), ('wzb_burgmauer_vorn_o', 'wz_burg_mauer_10', 11, -14, 0),
    ('wzb_burgturm_w', 'wz_burg_eckturm', -17, -14, 0), ('wzb_burgturm_o', 'wz_burg_eckturm', 17, -14, 90),
    ('wzb_burgmauer_w1', 'wz_burg_mauer_10', -17, -7, -90), ('wzb_burgmauer_w2', 'wz_burg_mauer_10', -17, 3, -90),
    ('wzb_burgmauer_o1', 'wz_burg_mauer_10', 17, -7, 90), ('wzb_burgmauer_o2', 'wz_burg_mauer_10', 17, 3, 90),
    ('steinhag_vogtsburg_bergfried', 'wz_burg_bergfried', -9, 2, 0),
    ('steinhag_vogtsburg_palas', 'wz_burg_palas', 7, -0.9, 0),     # −0,9 statt 1: zwischen Kanal im Norden und Torhaus im Süden
]
BURGHOF = (7034, 5828, 7073, 5853)   # Weltfelder x0, y0, x1, y1 (Burg-Rechteck aus hochlande_orte.json ohne die Straße vor dem Tor)
# alte Platzhalter der Vogtsburg und ihre Südmauer
BURG_ALT = {'steinhag_vogtsburg_bergfried', 'steinhag_vogtsburg_palas', 'steinhag_vogtsburg_turm', 'steinhag_vogtsburg_wache', 'steinhag_vogtsburg_stall',
            'hl_laterne_34', 'hl_laterne_35', 'steinhag_burgbrunnen'} | {f'steinhag_mauer_{i}' for i in range(225, 238)}
BURG_NEU = [('steinhag_burgbrunnen', 'dorf_brunnen_01', 7050.5, 5843.5), ('hl_laterne_34', 'dorf_laterne_01', 7049.5, 5859.0), ('hl_laterne_35', 'dorf_laterne_01', 7056.5, 5859.0)]

# Mole: Land im Osten (dreh 180), Achse y = 7338,3, Anfang-Mitte 6374,5, Mitte 6364,5, Ende 6354,5
MOLE = [('kielmund_mole_1', 'wz_mole_anfang', 6374.5, 7338.3), ('kielmund_mole_3', 'wz_mole_mitte', 6364.5, 7338.3), ('kielmund_leuchtturm', 'wz_mole_ende', 6354.5, 7338.3)]   # Ids wie bisher (test/welt-kielmund)
MOLE_ALT = {'kielmund_mole_1', 'kielmund_mole_2', 'kielmund_mole_3', 'kielmund_mole_4', 'kielmund_leuchtturm', 'km_fels_gross_1', 'km_fels_breit_2', 'km_fels_klein_3', 'km_fels_klein_4'}


def modelle_kopieren(quelle):
    for g in ('vogtsburg', 'mole'):
        for f in os.listdir(os.path.join(quelle, g, 'meshopt')): shutil.copy2(os.path.join(quelle, g, 'meshopt', f), os.path.join(ZIEL, f.lower()))
        shutil.copy2(os.path.join(quelle, g, g + '.json'), os.path.join(ZIEL, g + '.json'))
    shutil.copy2(os.path.join(quelle, 'LIESMICH_Wahrzeichen_2.md'), os.path.join(ZIEL, 'LIESMICH_Wahrzeichen_2.md'))
    print('Modelle kopiert nach', os.path.relpath(ZIEL))


def eintraege():
    sp = lies(SPRITES) if os.path.exists(SPRITES) else {}; out = {}
    for id_, (ordner, stueck, name, kat, kol, rest) in STUECKE.items():
        d = lies(os.path.join(ZIEL, ordner + '.json'))['stuecke']; s = d[stueck]
        if id_ not in sp: sys.exit('Abbruch, kein 2D-Bild für ' + id_)
        e = {'id': id_, 'name': name, 'kategorie': kat, 'bild': f'img/welt/stil/{id_}.webp', 'groesse': sp[id_]['groesse'], 'anker': sp[id_]['anker'], 'massstab': 1,
             'kollision': kol, 'tiefe': 'boden' if kat == 'wasserbau' else 'fuss', 'durchscheinend': kat != 'wasserbau', 'interaktion': rest.get('interaktion'), 'spiegelbar': False,
             'herkunft': f'Wahrzeichen des Nutzers (Lieferung 2, 16.12., img/objekte3d/wahrzeichen/LIESMICH_Wahrzeichen_2.md); 2D-Bild aus dem Modell gerendert'}
        m = {'url': f'img/objekte3d/wahrzeichen/{stueck.lower()}.glb', 'fern': f'img/objekte3d/wahrzeichen/{stueck.lower()}_fern.glb', 'wind': 0, 'fest': True, 'dreiecke': s['dreiecke']}
        if kat == 'wasserbau': m['ursprung'] = 0
        if 'dach' in rest: m['dach'] = rest['dach']; m['innen'] = rest['innen']
        e['modell3d'] = m
        for k in ('raum', 'tueren', 'fluegel', 'oeffnen'):
            if k in rest: e[k] = rest[k]
        p = {n.split('.', 1)[1]: [round(v[0], 3), round(v[2], 3), round(-v[1], 3)] for n, v in s['punkte_blender'].items()}   # glTF: x, hoch, z (Süden)
        if p: e['punkte'] = p
        if s['knoten']: e['knoten'] = [n['knoten'].split('.', 1)[1] for n in s['knoten']]
        out[id_] = e
    return out


def main():
    if '--quelle' in sys.argv: modelle_kopieren(sys.argv[sys.argv.index('--quelle') + 1])
    B = lies(BIB); neu = eintraege()
    B['objekte'] = [o for o in B['objekte'] if o['id'] not in neu] + list(neu.values())
    with open(BIB, 'w', encoding='utf8') as f: json.dump(B, f, indent=1, ensure_ascii=False); f.write('\n')
    bib = {o['id']: o for o in B['objekte']}

    def region_lesen(x, y):
        n = region_bei(x, y); d = os.path.join(W, 'regionen', n); R = lies(os.path.join(d, 'region.json'))
        return n, d, R['ursprung'][0] * 32, R['ursprung'][1] * 32

    # --- Vogtsburg
    n, d, ox, oy = region_lesen(CX, CY)
    obj = [o for o in lies(os.path.join(d, 'objekte.json')) if o.get('id') not in BURG_ALT and not str(o.get('id', '')).startswith('wzb_')]
    for i, ob, bx, by, bdr in BURG:
        o = {'id': i, 'objekt': ob, 'x': round(CX + bx - ox, 2), 'y': round(CY - by - oy, 2)}
        dreh = (-bdr) % 360
        if dreh: o['dreh'] = dreh
        obj.append(o)
    for i, ob, x, y in BURG_NEU: obj.append({'id': i, 'objekt': ob, 'x': round(x - ox, 2), 'y': round(y - oy, 2)})
    schreibe_obj(d, obj); regionen = {n}
    # der Burghof ist Geröll/Felsboden („Vogtsburg auf dem Fels“), kein Pflasterweg (F wäre unbegehbar): p → g (Geröll, begehbar, kein Weg) im Rechteck der Burg (Mauern und Torhaus liegen sonst quer auf Wegfeldern, test/welt-wegfrei)
    gp = os.path.join(d, 'gelaende.txt'); zeilen = open(gp, encoding='utf8').read().split('\n')
    for y in range(BURGHOF[1], BURGHOF[3] + 1):
        z = zeilen[y - oy]; zeilen[y - oy] = z[:BURGHOF[0] - ox] + z[BURGHOF[0] - ox:BURGHOF[2] - ox + 1].replace('p', 'g') + z[BURGHOF[2] - ox + 1:]
    open(gp, 'w', encoding='utf8').write('\n'.join(zeilen))

    # --- Mole
    n, d, ox, oy = region_lesen(6360, 7338)
    obj = [o for o in lies(os.path.join(d, 'objekte.json')) if o.get('id') not in MOLE_ALT]
    for i, ob, x, y in MOLE: obj.append({'id': i, 'objekt': ob, 'x': round(x - ox, 2), 'y': round(y - oy, 2), 'dreh': 180})
    schreibe_obj(d, obj); regionen.add(n)
    print('Wahrzeichen 2: Bibliothek', len(neu), 'Einträge; Regionen zum Neubacken:', ' '.join(sorted(regionen)))


if __name__ == '__main__':
    main()
