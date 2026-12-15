"""Bauplan-Listen je Regionsstil für die Häuser-Hüllen (Design-Overhaul, Julian 15.12.).
Liest die Gebiete aus img/objekte3d/stil/huellen.json, sucht alle gesetzten Baupläne darin und schreibt je Stil
<ziel>/<stil>.json (Liste der Baupläne). huelle.html baut daraus mit ?liste=roll/<stil>.json&wand=..&deckung=.. die Hüllen.
Aufruf (im Ordner realtime): python3 -I werkzeug/welt/stil_huellen/plaene_je_stil.py <zielordner>"""
import json, os, sys

ziel = sys.argv[1]
WELT = 'welt'
h = json.load(open('../img/objekte3d/stil/huellen.json'))
P = {p['id']: p for p in json.load(open(f'{WELT}/bibliothek/bauplaene.json'))['bauplaene']}
je = {}
for r in sorted(os.listdir(f'{WELT}/regionen')):
    try:
        R = json.load(open(f'{WELT}/regionen/{r}/region.json'))
        O = json.load(open(f'{WELT}/regionen/{r}/objekte.json'))
    except (OSError, ValueError):
        continue
    ox, oy = R['ursprung'][0] * 32, R['ursprung'][1] * 32
    for o in O:
        if o['objekt'] not in P:
            continue
        x, y = o['x'] + ox, o['y'] + oy
        st = next((g[4] for g in h['gebiete'] if len(g) == 5 and g[0] <= x < g[2] and g[1] <= y < g[3]), None)
        if st:
            je.setdefault(st, set()).add(o['objekt'])
os.makedirs(ziel, exist_ok=True)
for st, ids in sorted(je.items()):
    json.dump([P[i] for i in sorted(ids)], open(os.path.join(ziel, st + '.json'), 'w'))
    print(st, len(ids))
