"""
World Pipeline – Wege frei (Issue #198, Meldung des Nutzers 28.11.): Kein Gebäude oder festes Objekt steht auf einem Weg.
Misst, welche Wegfelder (Erdweg, Steinweg, Pflaster) im gebauten Gehraster (echtzeit/welt, „geh“) gesperrt sind, und welches Objekt sie sperrt
(Körper aus der Bibliothek: Gebäude, Rechteck, Kreis). Je Land und Objekt; die schlimmsten zuerst. Schreibt welt/wegfrei.json.
Aufruf (im Ordner realtime, nach bauen.mjs): python3 werkzeug/welt/wegfrei.py
"""
import json, os, math
from collections import defaultdict, Counter
RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W = os.path.join(RT, 'welt'); EZ = os.path.join(RT, '..', 'echtzeit', 'welt'); C = 32
lies = lambda *p: json.load(open(os.path.join(*p), encoding='utf8'))
BIB = {o['id']: o for o in lies(W, 'bibliothek', 'objekte.json')['objekte']}
LAND = {}
for land, regs in {'Grenzland': ['fl_186_198', 'westried', 'nordwald', 'nordsaum', 'osthof', 'obstwiesen', 'osthang', 'weidenhain', 'waldweg', 'waldmark', 'westmark'], 'Moor & Ostufer': ['rabenmoor', 'aschenwerth', 'ostufer', 'graufurt'],
                   'Fahle Weiten': ['fl_186_169', 'fl_186_183', 'fl_201_183', 'fl_201_169'], 'Glutsande': ['fl_201_211', 'fl_216_198', 'fl_216_211', 'fl_231_198', 'fl_201_225'], 'Küste': ['fl_186_211', 'fl_186_225', 'fl_212_198'],
                   'Hochlande': ['fl_216_169', 'fl_216_183', 'fl_231_169', 'fl_231_183', 'fl_231_155', 'fl_216_155', 'fl_246_169', 'fl_246_183', 'fl_186_155', 'fl_201_155'],
                   'Ockerlande': ['fl_216_225', 'fl_231_225', 'fl_231_211', 'fl_201_239', 'fl_216_239', 'fl_231_239', 'fl_246_225', 'fl_246_239', 'fl_246_211', 'fl_246_198', 'fl_186_239']}.items():
    for r in regs: LAND[r] = land
def koerper(o, ux, uy):
    b = BIB.get(o['objekt']) or {}; k = o.get('kollision') or b.get('kollision') or {}; s = o.get('s', 1); x, y = o['x'] + ux, o['y'] + uy
    if k.get('art') == 'kreis': return [(x - k['r'] * s, y - k['r'] * s, x + k['r'] * s, y + k['r'] * s)]
    if k.get('art') == 'rechteck': return [(x + k['x'] * s, y + k['y'] * s, x + (k['x'] + k['b']) * s, y + (k['y'] + k['h']) * s)]
    return [(x + c['x0'] * s, y + c['y0'] * s, x + c['x1'] * s, y + c['y1'] * s) for c in k.get('koerper', []) if c.get('voll', True) or True]
gesperrt, objekte = {}, []
for n in os.listdir(os.path.join(W, 'regionen')):
    p = os.path.join(W, 'regionen', n, 'region.json')
    if not os.path.exists(p): continue
    r = lies(p)
    if r.get('ebene') or r.get('entwurf'): continue
    ux, uy = r['ursprung'][0] * C, r['ursprung'][1] * C
    Z = [l for l in open(os.path.join(W, 'regionen', n, 'gelaende.txt'), encoding='utf8').read().split('\n') if l]
    geh = {}
    for cy in range(r['ursprung'][1], r['ursprung'][1] + r['chunks'][1]):
        for cx in range(r['ursprung'][0], r['ursprung'][0] + r['chunks'][0]):
            f = os.path.join(EZ, f'{cx}_{cy}.json')
            if not os.path.exists(f): continue
            for j, z in enumerate(lies(f)['geh']):
                for i, c in enumerate(z): geh[(cx * C + i, cy * C + j)] = c
    for j, z in enumerate(Z):
        for i, c in enumerate(z):
            if c in 'ekp' and geh.get((ux + i, uy + j), '.') != '.': gesperrt[(ux + i, uy + j)] = (n, c)
    for o in lies(W, 'regionen', n, 'objekte.json'):
        kat = (BIB.get(o['objekt']) or {}).get('kategorie')
        if kat in ('bewuchs',): continue
        rs = koerper(o, ux, uy)
        if rs: objekte.append((n, o, kat, rs))
# Felder je Objekt
treffer = defaultdict(set); KZ = defaultdict(set)
for n, o, kat, rs in objekte:
    for (a, b, c, d) in rs:
        for y in range(math.floor(b), math.ceil(d)):
            for x in range(math.floor(a), math.ceil(c)):
                KZ[(n, o['id'], o['objekt'], kat)].add((x, y))
                if (x, y) in gesperrt: treffer[(n, o['id'], o['objekt'], kat)].add((x, y))
erklaert = set().union(*treffer.values()) if treffer else set()
# schneidet das Objekt einen Weg ab? Wegfelder im Umkreis (±10) ohne das Objekt zusammenhängend, mit ihm in mehrere Stücke zerfallen
WEGF = {k for k in gesperrt} | {(ux_, uy_) for ux_, uy_ in []}
_alle_weg = {}
for n in os.listdir(os.path.join(W, 'regionen')):
    p_ = os.path.join(W, 'regionen', n, 'region.json')
    if not os.path.exists(p_): continue
    r_ = lies(p_)
    if r_.get('ebene') or r_.get('entwurf'): continue
    ux_, uy_ = r_['ursprung'][0] * C, r_['ursprung'][1] * C
    for j, z in enumerate(l for l in open(os.path.join(W, 'regionen', n, 'gelaende.txt'), encoding='utf8').read().split('\n') if l):
        for i, c in enumerate(z):
            if c in 'ekp': _alle_weg[(ux_ + i, uy_ + j)] = c
def teile(zellen, mindest=3, nah=()):   # Wegstücke (4er-Nachbarschaft); Splitter unter {mindest} Feldern und Reste ganz am Körper (nah: Körperfelder + 1, z. B. Weg zwischen Hauswänden) zählen nicht
    zellen = set(zellen); n = 0
    while zellen:
        st = [zellen.pop()]; k = 1; weit = st[0] not in nah
        while st:
            x, y = st.pop()
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q in zellen: zellen.discard(q); st.append(q); k += 1; weit = weit or q not in nah
        n += k >= mindest and weit
    return n
SCHNEIDET = {}
for key, f in treffer.items():
    xs = [x for x, y in f]; ys = [y for x, y in f]; x0, x1, y0, y1 = min(xs) - 10, max(xs) + 10, min(ys) - 10, max(ys) + 10
    fenster = {q for q, c in _alle_weg.items() if x0 <= q[0] <= x1 and y0 <= q[1] <= y1}
    andere = {q for q in fenster if q in gesperrt and q not in f}   # von anderen gesperrt: bleiben gesperrt
    nah = {(x + i, y + j) for x, y in KZ[key] for i in (-1, 0, 1) for j in (-1, 0, 1)}
    SCHNEIDET[key] = teile(fenster - andere - f, nah=nah) > teile(fenster - andere, nah=nah)
ART = {key: Counter(_alle_weg[q] for q in f) for key, f in treffer.items()}
liste = sorted(({'region': n, 'land': LAND.get(n, n), 'id': i, 'objekt': ob, 'kategorie': k, 'wegfelder': len(f), 'pflaster': ART[(n, i, ob, k)].get('p', 0), 'schneidet': SCHNEIDET[(n, i, ob, k)], 'bei': list(min(f))} for (n, i, ob, k), f in treffer.items()), key=lambda e: (-e['schneidet'], -(e['wegfelder'] - e['pflaster']), -e['wegfelder']))
je_land = Counter(); felder_land = Counter()
for e in liste: je_land[e['land']] += 1; felder_land[e['land']] += e['wegfelder']
json.dump({'hinweis': 'Wege frei (#198, wegfrei.py): Objekte, deren Körper Wegfelder sperren (gebautes Gehraster). Weltfelder.', 'gesperrte_wegfelder': len(gesperrt), 'ohne_objekt': len(set(gesperrt) - erklaert),
           'objekte': liste}, open(os.path.join(W, 'wegfrei.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(f'Wege frei: {len(gesperrt)} gesperrte Wegfelder, {len(liste)} Objekte darauf ({len(set(gesperrt) - erklaert)} Felder ohne Objekt, z. B. Gelände/Tür)')
for l, k in je_land.most_common(): print(f'  {l:16} {k:4} Objekte, {felder_land[l]:5} Wegfelder')
print(f"schneiden einen Weg ab: {sum(e['schneidet'] for e in liste)} · nur auf Pflaster (Ortsgrund): {sum(e['pflaster'] == e['wegfelder'] for e in liste)} · Kleinorte: {sum(e['id'].startswith('ko_') for e in liste)}")
for l in sorted(set(e['land'] for e in liste)): print(f"  {l:16} schneiden {sum(e['schneidet'] for e in liste if e['land'] == l):3}, auf Erd-/Steinweg {sum(e['wegfelder'] > e['pflaster'] for e in liste if e['land'] == l):3}")
print('Schlimmste:'); [print(f"  {e['land']:14} {e['region']:12} {e['id']:30} {e['objekt']:26} {e['wegfelder']:3} Felder ({e['pflaster']} Pflaster){' SCHNEIDET' if e['schneidet'] else ''} bei {e['bei']}") for e in liste[:30]]
