"""
Waldmark Osttor und Pfad nach Osthof (Nutzer 10.12.): Tor in waelle.json (offen, 6 m) und der Ost-West-Weg (2 Felder, y 6431–6432) vom Dorfweg bis zum Hauptweg des Osthofs (x 6517),
Bäume auf dem Weg weg. Wiederholbar. Danach: python3 werkzeug/welt/waelle.py, node werkzeug/welt/bauen.mjs waldmark osthof.
Aufruf (im Ordner realtime): python3 werkzeug/welt/ostweg_waldmark.py
"""
import json, os, math
RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W = os.path.join(RT, 'welt'); C = 32
lies = lambda *p: json.load(open(os.path.join(*p), encoding='utf8'))
BIB = {o['id']: o for o in lies(W, 'bibliothek', 'objekte.json')['objekte']}
# Tor in waelle.json
D = lies(W, 'waelle.json')
for e in D:
    if e['ort'] == 'Waldmark' and not any(abs(t['x'] - 6487) < 1 for t in e['tore']): e['tore'].append({'x': 6487.0, 'y': 6432.0, 'breite': 6})
open(os.path.join(W, 'waelle.json'), 'w', encoding='utf8').write(json.dumps(D, ensure_ascii=False, indent=1))
neu = 0
for rn in ('waldmark', 'osthof'):
    d = os.path.join(W, 'regionen', rn); r = lies(d, 'region.json'); x0, y0 = r['ursprung'][0] * C, r['ursprung'][1] * C
    gel = [list(l) for l in open(os.path.join(d, 'gelaende.txt'), encoding='utf8').read().split('\n') if l]
    for y in (6431, 6432):
        for x in range(6479, 6518):
            j, i = y - y0, x - x0
            if 0 <= j < len(gel) and 0 <= i < len(gel[j]) and gel[j][i] not in 'ekp~': gel[j][i] = 'e'; neu += 1
    open(os.path.join(d, 'gelaende.txt'), 'w', encoding='utf8').write('\n'.join(''.join(z) for z in gel) + '\n')
    obj = lies(d, 'objekte.json'); keep = []; baum = 0
    for o in obj:
        b = BIB.get(o.get('objekt')); wx, wy = x0 + o['x'], y0 + o['y']
        if b and b.get('kategorie') == 'bewuchs' and 6478 <= wx <= 6519 and 6429.2 <= wy <= 6434.8: baum += 1; continue
        keep.append(o)
    if baum:
        with open(os.path.join(d, 'objekte.json'), 'w', encoding='utf8') as f: f.write('[\n' + ',\n'.join(' ' + json.dumps(q, ensure_ascii=False, separators=(',', ':')) for q in keep) + '\n]\n')
    print(f'{rn}: {baum} Bäume auf dem Weg entfernt')
print(f'{neu} Wegfelder gelegt')
