"""
Karawane des Nutzers (Lieferung 16.12., img/objekte3d/karawane): Kamele und Wagen als statische Deko in Sandwaage, der Erzwagen bei Steinhag.
Plätze wie vorgemerkt (Welt & Werkstatt 16.12.): Planwagen im Hof des Karawanenhofs, Karren am Platz vor dem Kontor, Lastkamel am Kontor,
Kamele bei den Zelten im Süden und vor dem Westtor beim Splitterstein; Erzwagen am Vorplatz des Kontors bei Steinhag (Kupfer- und Eisenstelle daneben).

  python3 werkzeug/welt/karawane_setzen.py      (im Ordner realtime; danach bauen.mjs fl_216_198 fl_216_183, drei.mjs)
Wiederholbar: Objekte „kw_…“ werden vorher entfernt. dreh wie in den Gebieten (Modell schaut nach Süden; 90: nach Westen, 270: nach Osten).
"""
import json, math, os

RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W = os.path.join(RT, 'welt')
PLAETZE = {
    'fl_216_198': [   # Sandwaage
        ('kw_wagen', 'karawane_karawanenwagen', 7265, 6650.5, 0),
        ('kw_karren', 'karawane_karawanenkarren', 7251.5, 6659, 270),
        ('kw_lastkamel', 'karawane_kamel_beladen', 7248, 6666.5, 90),
        ('kw_kamel_halfter', 'karawane_kamel_stehend_halfter', 7271, 6660, 0),
        ('kw_kamel_liegend_1', 'karawane_kamel_liegend', 7228.5, 6686, 90),
        ('kw_kamel_liegend_2', 'karawane_kamel_liegend', 7262, 6692, 270),
        ('kw_kamel_tor', 'karawane_kamel_stehend', 7199, 6688.5, 270),
    ],
    'fl_216_183': [   # Steinhag
        ('kw_erzwagen', 'karawane_erzwagen', 6985.5, 5977, 270),   # westlich vom Vorplatz, Deichsel zum Platz
    ],
}


def schreibe_obj(d, obj):
    with open(os.path.join(d, 'objekte.json'), 'w', encoding='utf8') as f:
        f.write('[\n' + ',\n'.join(' ' + json.dumps(q, ensure_ascii=False, separators=(',', ':')) for q in obj) + ('\n' if obj else '') + ']\n')


def main():
    bib = {o['id']: o for o in json.load(open(os.path.join(W, 'bibliothek', 'objekte.json')))['objekte']}
    for reg, liste in PLAETZE.items():
        d = os.path.join(W, 'regionen', reg); R = json.load(open(os.path.join(d, 'region.json'))); ox, oy = R['ursprung'][0] * 32, R['ursprung'][1] * 32
        obj = [o for o in json.load(open(os.path.join(d, 'objekte.json'))) if not str(o.get('id', '')).startswith('kw_')]
        for i, ob, x, y, dreh in liste:
            assert ob in bib, ob
            nah = [o['objekt'] for o in obj if math.hypot(ox + o['x'] - x, oy + o['y'] - y) < 2.5 and (bib.get(o['objekt']) or {}).get('kategorie') not in ('boden',)]
            if nah: print(f'  Hinweis {i}: in der Nähe {nah}')
            o = {'id': i, 'objekt': ob, 'x': round(x - ox, 2), 'y': round(y - oy, 2)}
            if dreh: o['dreh'] = dreh
            obj.append(o)
        schreibe_obj(d, obj)
    print('Karawane gesetzt:', sum(len(v) for v in PLAETZE.values()), 'Teile')


if __name__ == '__main__':
    main()
