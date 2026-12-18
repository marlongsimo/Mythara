"""
Gehöfte ordnen (Welt-Leitfaden): die Gebäude eines Kleinort-Gehöfts (ko_<n>_*) kommen in eine Reihe auf eine Flucht,
davor eine Hofgasse. Erzeugt Pläne für ordnen.py und führt sie aus. Höfe, deren neue Reihe nicht auf freiem Boden läge, bleiben.

  python3 werkzeug/welt/hoefe_ordnen.py [--trocken] <xmax> <region> [region …]     (xmax = nur Höfe westlich dieser Weltspalte)
"""
import json, os, sys, re, math, collections, subprocess
H = os.path.dirname(os.path.abspath(__file__)); W = os.path.join(H, '..', '..', 'welt')
TROCKEN = '--trocken' in sys.argv; A = [a for a in sys.argv[1:] if not a.startswith('--')]; XMAX = int(A[0]); REGS = A[1:]
bib = {o['id']: o for o in json.load(open(os.path.join(W, 'bibliothek', 'objekte.json'), encoding='utf8'))['objekte']}
P = {p['id']: p for p in json.load(open(os.path.join(W, 'bibliothek', 'bauplaene.json'), encoding='utf8'))['bauplaene']}
def masse(ob):
    k = P.get(ob, {}).get('koerper', [])
    return (min(q['x'] for q in k), max(q['x'] + q['b'] for q in k), max(q['d'] + q['t'] for q in k)) if k else None
# Höfe, die stehen bleiben: die geordnete Reihe läge an einem Gegnerlager oder schöbe den Hof in dessen Schutzkreis
BLEIBT = {'ko_576': 'Weg direkt am Hof', 'ko_546': 'Weg direkt am Hof (bei Steinhag)', 'ko_71': 'Weg direkt vor dem Hof, in der Reihe stünde das Langhaus darauf', 'ko_498': 'Weg direkt am Hof (Über der Klamm)', 'ko_167': 'Uferweg direkt am Hof', 'ko_466': 'Lurchlager 6241|7057 direkt daneben', 'ko_447': 'Strandräuber 6290|7262 zu nah an der Hofgasse', 'ko_465': 'Wegelagerer 6432|6949 zu nah', 'ko_488': 'Farnhof: Feld im Weg, verschoben läge ein Gegnerplatz im Hof', 'ko_331': 'Hyänenlager direkt daneben'}
plaene = {}; bericht = []
for reg in REGS:
    d = os.path.join(W, 'regionen', reg); r = json.load(open(os.path.join(d, 'region.json'))); x0 = r['ursprung'][0] * 32
    g = open(os.path.join(d, 'gelaende.txt'), encoding='utf8').read().split('\n'); O = json.load(open(os.path.join(d, 'objekte.json'), encoding='utf8'))
    geb = [o for o in O if bib.get(o['objekt'], {}).get('kategorie') == 'gebaeude' and masse(o['objekt'])]
    gr = collections.defaultdict(list)
    for o in geb:
        m = re.match(r'(ko_\d+)_', o['id'])
        if m and x0 + o['x'] < XMAX: gr[m.group(1)].append(o)
    for k, L in sorted(gr.items()):
        if len(L) < 2: continue
        if k in BLEIBT: bericht.append(f'  bleibt: {reg}/{k} ({BLEIBT[k]})'); continue
        L.sort(key=lambda o: o['x']); y0_ = round(sum(o['y'] for o in L) / len(L)); l0 = math.floor(min(o['x'] + masse(o['objekt'])[0] for o in L))
        breite = sum(masse(o['objekt'])[1] - masse(o['objekt'])[0] for o in L) + 2 * (len(L) - 1); tief = max(masse(o['objekt'])[2] for o in L)
        def frei(links, y):
            rechts = links + breite
            for yy in range(y - tief, y + 3):
                for xx in range(int(links) - 1, int(math.ceil(rechts)) + 1):
                    c = g[yy][xx] if 0 <= yy < len(g) and 0 <= xx < len(g[0]) else '#'
                    if c not in '.,fvelLgsyuT': return f'Boden „{c}“ bei {xx}|{yy}'
            for o in geb:
                if o in L: continue
                a, b, t = masse(o['objekt'])
                if o['x'] + a < rechts + 2 and o['x'] + b > links - 2 and o['y'] - t < y + 3 and o['y'] > y - tief - 1: return f'Gebäude {o["id"]} im Weg'
            return ''
        # nächste freie Lage suchen (bis 10 Felder verschoben)
        kand = sorted(((abs(dx) + abs(dy), dx, dy) for dx in range(-10, 11) for dy in range(-10, 11)))
        grund = ''; lage = None
        for _, dx, dy in kand:
            gr_ = frei(l0 + dx, y0_ + dy)
            if not gr_: lage = (l0 + dx, y0_ + dy); break
            if dx == 0 and dy == 0: grund = gr_
        if not lage: bericht.append(f'  bleibt: {reg}/{k} ({grund})'); continue
        links, y = lage; neu = {}; x = links
        for o in L:
            a, b, t = masse(o['objekt']); neu[o['id']] = (x - a if (x - a) != int(x - a) else int(x - a), y); x += (b - a) + 2
        rechts = x - 2
        if all(neu[o['id']] == (o['x'], o['y']) for o in L): continue
        plaene[f'hof_{reg}_{k}'] = {'region': reg, 'wege_nur_auf': '.,fv', 'schwelle': 'e', 'haeuser': neu, 'wege': [(int(links) - 1, y + 1, int(math.ceil(rechts)), y + 2, 'e')]}
        bericht.append(f'  geordnet: {reg}/{k} {[(i, v) for i, v in neu.items()]}')
print('\n'.join(bericht)); print(len(plaene), 'Höfe')
if not TROCKEN and plaene:
    json.dump(plaene, open('/tmp/hoefe_plaene.json', 'w'))
    for n in plaene: print(subprocess.run([sys.executable, os.path.join(H, 'ordnen.py'), n, '--plaene', '/tmp/hoefe_plaene.json'], capture_output=True, text=True).stdout.strip().split('\n')[-1])
