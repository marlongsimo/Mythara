"""
Wahrzeichen, Lieferung 1 (Nutzer, 16.12.): Leuchtfeuer von Ankerholm, Stein der Wacht, Splitterkrater (3 Größen), Wachtposten-Ruine (3 Fassungen).

  python3 werkzeug/welt/wahrzeichen_einsetzen.py --quelle <entpackter Ordner "wahrzeichen">     (einmalig: Modelle nach img/objekte3d/wahrzeichen)
  python3 werkzeug/welt/wahrzeichen_einsetzen.py                                                (Bibliothek + Plätze; wiederholbar)
  danach: node --max-old-space-size=6000 werkzeug/welt/bauen.mjs <Regionen aus der Ausgabe>; node ... drei.mjs

Bibliothek: wz_leuchtfeuer, wz_stein_der_wacht, wz_splitterkrater_{klein,mittel,gross}, wz_wachtposten_{glut,eis,pass} (Kollision aus den Hüllen der Lieferung,
Einsenken der Krater (10–30 cm) geht im Objekt nicht: der Rand läuft auf 0 aus, die Mulde liegt knapp über dem Boden (Hinweis im PR).
2D-Bilder aus img/welt/stil/wz_*.webp, Ankerwerte in img/objekte3d/wahrzeichen/sprites.json). Plätze: Objekte „wz_…“ (vorher entfernt), das alte Leuchtfeuer
von Ankerholm wird ersetzt. Aufgeräumt wird nur Bewuchs/Fels im Kreis des Wahrzeichens.
Achsen: Modell glTF (x Osten, y hoch, z Süden); die Lieferung gibt Blender-Werte (y Norden): Welt-y = −Blender-y.
"""
import json, math, os, shutil, sys

RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W = os.path.join(RT, 'welt'); IMG = os.path.join(RT, '..', 'img')
ZIEL = os.path.join(IMG, 'objekte3d', 'wahrzeichen')
BIB = os.path.join(W, 'bibliothek', 'objekte.json')

# (id, Name, Gruppenordner, Stück, Kollisionsart, Hinweis)
TEILE = [
    ('wz_leuchtfeuer', 'Leuchtfeuer der Wacht', 'leuchtfeuer', 'Leuchtfeuer', 'huellen', 'Leuchtfeuer von Ankerholm; Knoten licht_oel (Anfang), licht_erwacht (Quest-Ende), siegel'),
    ('wz_stein_der_wacht', 'Stein der Wacht', 'stein_der_wacht', 'Stein_der_Wacht', 'huellen', 'Erscheinungsort nach dem Tod; Knoten adern, Punkt erscheinen'),
    ('wz_splitterkrater_klein', 'Splitterkrater (klein)', 'splitterkrater', 'Splitterkrater_Klein', 'kristall', 'Mulde auf Bodenhöhe, 10–30 cm einsenken'),
    ('wz_splitterkrater_mittel', 'Splitterkrater (mittel)', 'splitterkrater', 'Splitterkrater_Mittel', 'kristall', 'Mulde auf Bodenhöhe, 10–30 cm einsenken'),
    ('wz_splitterkrater_gross', 'Splitterkrater (groß)', 'splitterkrater', 'Splitterkrater_Gross', 'kristall', 'Mulde auf Bodenhöhe, 10–30 cm einsenken'),
    ('wz_wachtposten_glut', 'Wachtposten-Ruine (Glutwacht)', 'wachtposten', 'Wachtposten_Glutwacht', 'huellen', 'Sandstein; Knoten siegel, Punkt stehplatz'),
    ('wz_wachtposten_eis', 'Wachtposten-Ruine (Eiswacht)', 'wachtposten', 'Wachtposten_Eiswacht', 'huellen', 'grauer Stein mit Schnee; Knoten siegel, Punkt stehplatz'),
    ('wz_wachtposten_pass', 'Wachtposten-Ruine (Passwacht)', 'wachtposten', 'Wachtposten_Passwacht', 'huellen', 'Granit mit Moos; Knoten siegel, Punkt stehplatz'),
]

# Plätze: (region, Objekt-Id, Bibliotheksobjekt, Weltx, Weltz, dreh, Räumradius für Bewuchs/Fels, 0)
PLAETZE = [
    ('waldmark', 'wz_stein_der_wacht', 'wz_stein_der_wacht', 6448.0, 6436.4, 0, 0, 0),   # „erscheinen“ liegt 1,1 vor der Mitte = HEIM (wegstein.ts) 6448|6437,5
    ('fl_216_198', 'wz_glutwacht', 'wz_wachtposten_glut', 7084, 6619, 0, 9, 0),
    ('fl_216_169', 'wz_eiswacht', 'wz_wachtposten_eis', 7131, 5511, 0, 9, 0),
    ('fl_216_169', 'wz_passwacht', 'wz_wachtposten_pass', 6863, 5660, 0, 9, 0),
    ('fl_231_169', 'wz_krater_hochlande', 'wz_splitterkrater_klein', 7539, 5798, 0, 6, 0),
    ('fl_201_225', 'wz_krater_ockerlande', 'wz_splitterkrater_mittel', 7335, 7474, 0, 10, 0),
    ('fl_216_211', 'wz_krater_glutsande', 'wz_splitterkrater_gross', 6688, 7190, 0, 14, 0),
    ('fl_201_183', 'wz_krater_fahle_weiten', 'wz_splitterkrater_klein', 6261, 5864, 0, 6, 0),
]
LEUCHTFEUER_STELLE = {'ankerholm': (84, 24)}   # Weltfeld 12244|9624 (quest_ankerholm.ts)
ERSETZT = {'ankerholm': ('ankerholm_leuchtfeuer', 'wz_leuchtfeuer')}   # altes Leuchtfeuer (kueste_leuchtturm) bleibt in der Bibliothek, steht aber nicht mehr dort


def lies(p): return json.load(open(p, encoding='utf8'))


def region_bei(x, y):
    """Die Oberwelt-Region, in der das Weltfeld liegt (Ursprung·32, Chunks·32)."""
    for n in sorted(os.listdir(os.path.join(W, 'regionen'))):
        try: r = lies(os.path.join(W, 'regionen', n, 'region.json'))
        except OSError: continue
        if r.get('ebene') or r.get('entwurf'): continue
        ox, oy = r['ursprung'][0] * 32, r['ursprung'][1] * 32
        if ox <= x < ox + r['chunks'][0] * 32 and oy <= y < oy + r['chunks'][1] * 32: return n
    raise SystemExit(f'keine Region bei {x}|{y}')


def modelle_kopieren(quelle):
    os.makedirs(ZIEL, exist_ok=True)
    for g in ('leuchtfeuer', 'stein_der_wacht', 'splitterkrater', 'wachtposten'):
        for f in os.listdir(os.path.join(quelle, g, 'meshopt')):
            shutil.copy2(os.path.join(quelle, g, 'meshopt', f), os.path.join(ZIEL, f.lower()))
        shutil.copy2(os.path.join(quelle, g, g + '.json'), os.path.join(ZIEL, g + '.json'))
    shutil.copy2(os.path.join(quelle, 'LIESMICH_Wahrzeichen_1.md'), os.path.join(ZIEL, 'LIESMICH_Wahrzeichen_1.md'))
    print('Modelle kopiert nach', os.path.relpath(ZIEL))


def verschmelzen(r):
    """Aneinanderstoßende Kästen mit gleicher Breite zu einem zusammenfassen (Mauerstreifen)."""
    r = [dict(k) for k in r]; geaendert = True
    while geaendert:
        geaendert = False
        for i in range(len(r)):
            for j in range(i + 1, len(r)):
                a, b = r[i], r[j]
                if abs(a['y0'] - b['y0']) < 0.02 and abs(a['y1'] - b['y1']) < 0.02 and (abs(a['x1'] - b['x0']) < 0.02 or abs(b['x1'] - a['x0']) < 0.02):
                    a['x0'] = min(a['x0'], b['x0']); a['x1'] = max(a['x1'], b['x1']); del r[j]; geaendert = True; break
                if abs(a['x0'] - b['x0']) < 0.02 and abs(a['x1'] - b['x1']) < 0.02 and (abs(a['y1'] - b['y0']) < 0.02 or abs(b['y1'] - a['y0']) < 0.02):
                    a['y0'] = min(a['y0'], b['y0']); a['y1'] = max(a['y1'], b['y1']); del r[j]; geaendert = True; break
            if geaendert: break
    return r


def kollision(stueck, art):
    kol = stueck['kollision_blender']
    if art == 'kristall':   # nur der Hauptkristall sperrt, der Wall ist begehbar
        q = max(kol, key=lambda k: k['max'][2]); cx, cy = (q['min'][0] + q['max'][0]) / 2, -(q['min'][1] + q['max'][1]) / 2
        r = max(q['max'][0] - q['min'][0], q['max'][1] - q['min'][1]) / 2 + 0.1
        return {'art': 'kreis', 'r': round(r, 2), 'dx': round(cx, 2), 'dy': round(cy, 2)}
    koerper = []
    for k in kol:   # nur, was am Boden steht und nicht flach ist (Pflaster, Plattenrund, Treppenstufen oben fallen weg)
        if k['min'][2] > 0.3 or k['max'][2] < 0.6: continue
        koerper.append({'x0': round(k['min'][0], 3), 'x1': round(k['max'][0], 3), 'y0': round(-k['max'][1], 3), 'y1': round(-k['min'][1], 3)})
    koerper = [dict(k, voll=True) for k in verschmelzen(koerper)]
    return {'art': 'gebaeude', 'koerper': koerper, 'tueren': []}


def eintraege():
    sp = lies(os.path.join(ZIEL, 'sprites.json')) if os.path.exists(os.path.join(ZIEL, 'sprites.json')) else {}
    out = []
    for id_, name, ordner, stueck, art, hinweis in TEILE:
        s = lies(os.path.join(ZIEL, ordner + '.json'))['stuecke'][stueck]; f = lies(os.path.join(ZIEL, ordner + '.json'))['stuecke'][stueck + '_Fern']
        if id_ not in sp: print('  Hinweis: kein 2D-Bild für', id_); continue
        e = {'id': id_, 'name': name, 'kategorie': 'sonderort', 'bild': f'img/welt/stil/{id_}.webp', 'groesse': sp[id_]['groesse'], 'anker': sp[id_]['anker'], 'massstab': 1,
             'kollision': kollision(s, art), 'tiefe': 'fuss', 'durchscheinend': True, 'interaktion': None, 'spiegelbar': False,
             'herkunft': f'Wahrzeichen des Nutzers (Lieferung 16.12., img/objekte3d/wahrzeichen/LIESMICH_Wahrzeichen_1.md): {hinweis}; 2D-Bild aus dem Modell gerendert',
             'modell3d': {'url': f'img/objekte3d/wahrzeichen/{stueck.lower()}.glb', 'fern': f'img/objekte3d/wahrzeichen/{stueck.lower()}_fern.glb', 'wind': 0, 'fest': True, 'dreiecke': s['dreiecke']}}
        p = {}
        for n, v in s['punkte_blender'].items(): p[n.split('.', 1)[1]] = [round(v[0], 3), round(v[2], 3), round(-v[1], 3)]   # glTF: x, hoch, z (Süden)
        if p: e['punkte'] = p
        if s['knoten']: e['knoten'] = [n['knoten'].split('.', 1)[1] for n in s['knoten']]
        out.append(e)
    return out


def schreibe_obj(d, obj):
    with open(os.path.join(d, 'objekte.json'), 'w', encoding='utf8') as f:
        f.write('[\n' + ',\n'.join(' ' + json.dumps(q, ensure_ascii=False, separators=(',', ':')) for q in obj) + ('\n' if obj else '') + ']\n')


def main():
    if '--quelle' in sys.argv: modelle_kopieren(sys.argv[sys.argv.index('--quelle') + 1])
    B = lies(BIB); neu = {e['id']: e for e in eintraege()}
    if len(neu) < len(TEILE): sys.exit('Abbruch: 2D-Bilder/sprites.json fehlen')
    B['objekte'] = [o for o in B['objekte'] if o['id'] not in neu] + list(neu.values())
    with open(BIB, 'w', encoding='utf8') as f: json.dump(B, f, indent=1, ensure_ascii=False); f.write('\n')
    bib = {o['id']: o for o in B['objekte']}; regionen = set()
    fehlt = sorted({p[2] for p in PLAETZE} - set(bib))
    if fehlt: sys.exit('Abbruch, noch ohne Bibliothekseintrag (2D-Bilder fehlen?): ' + ', '.join(fehlt))
    reg_plaetze = {}
    for p in PLAETZE: reg_plaetze.setdefault(region_bei(p[3], p[4]), []).append(p)
    for reg in set(reg_plaetze) | set(ERSETZT):
        d = os.path.join(W, 'regionen', reg); R = lies(os.path.join(d, 'region.json')); ox, oy = R['ursprung'][0] * 32, R['ursprung'][1] * 32
        obj = [o for o in lies(os.path.join(d, 'objekte.json')) if not str(o.get('id', '')).startswith('wz_')]
        if reg in ERSETZT:
            alt, neu_ob = ERSETZT[reg]
            # Das alte Leuchtfeuer wird ersetzt. Bei Wiederholung ist es schon „wz_leuchtfeuer“ (die Aufräum-Zeile oben hat es entfernt): dann an die alte Stelle zurück
            stelle = LEUCHTFEUER_STELLE.get(reg)
            gefunden = False
            for o in obj:
                if o.get('id') == alt: o['objekt'] = neu_ob; o['id'] = 'wz_leuchtfeuer'; gefunden = True
            if not gefunden and stelle: obj.append({'id': 'wz_leuchtfeuer', 'objekt': neu_ob, 'x': stelle[0], 'y': stelle[1]})
            regionen.add(reg)
        for _, i, ob, x, y, dreh, rr, tief in reg_plaetze.get(reg, []):
            if ob not in bib: print('  fehlt in der Bibliothek:', ob); continue
            if rr:
                weg = [o['id'] for o in obj if bib.get(o.get('objekt'), {}).get('kategorie') in ('bewuchs', 'fels') and math.hypot(ox + o['x'] - x, oy + o['y'] - y) < rr]
                obj = [o for o in obj if o.get('id') not in weg]
                if weg: print(f'  {i}: {len(weg)} Bewuchs/Fels im Kreis {rr} entfernt')
            nah = [o['objekt'] for o in obj if math.hypot(ox + o['x'] - x, oy + o['y'] - y) < rr + 3 and bib.get(o.get('objekt'), {}).get('kategorie') not in ('boden', 'bewuchs', 'fels')]
            if nah: print(f'  Hinweis {i}: in der Nähe {nah}')
            o = {'id': i, 'objekt': ob, 'x': round(x - ox, 2), 'y': round(y - oy, 2)}
            if dreh: o['dreh'] = dreh
            obj.append(o); regionen.add(reg)
        schreibe_obj(d, obj)
    print('Wahrzeichen: Bibliothek', len(neu), 'Einträge; Regionen zum Neubacken:', ' '.join(sorted(regionen)))


if __name__ == '__main__':
    main()
