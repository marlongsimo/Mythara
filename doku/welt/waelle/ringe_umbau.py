"""
Einmaliger Umbau (Nutzer 09.12., nach Vogelperspektive): Wälle als einfache, geschlossene Rechtecke um die ganze Bebauung (kein Zickzack um Sammelstellen), Sammelstellen
(Holzfäller-Bäume, Erzadern) liegen dafür außerhalb – die betroffenen Gruppen werden nach außen verschoben. Wege dürfen angepasst werden (waelle.py: Tore an Hauptwegen, kleine Pfade enden an der Mauer).
Schreibt welt/waelle.json (Ringe, ohne Einzüge und Tore – die findet waelle.py selbst), welt/sammelstellen.json, shared/holz_standorte.json, shared/bergbau_standorte.json.
Aufruf (im Ordner realtime):  python3 ../doku/welt/waelle/ringe_umbau.py   danach: node werkzeug/welt/lichtungen.mjs; python3 werkzeug/welt/waelle.py; bauen.mjs …
"""
import json, math, os, sys
sys.path.insert(0, os.environ.get('DIAG', '/tmp/claude-0/diag'))
RT = os.path.abspath('.')
C = 32; MARGE = 4; ABSTAND = 4.0   # Ring = Bebauung + 4 m; Sammelstellen mindestens 4 m außerhalb der Mauerlinie
lies = lambda p: json.load(open(os.path.join(RT, p), encoding='utf8'))
def schreibe(p, d, indent=1): open(os.path.join(RT, p), 'w', encoding='utf8').write(json.dumps(d, ensure_ascii=False, indent=indent) + ('\n' if p.startswith('welt/sammel') or p.startswith('shared') else ''))
BIB = {o['id']: o for o in lies('welt/bibliothek/objekte.json')['objekte']}
ARTEN = {a['zeichen']: a for a in lies('welt/bibliothek/gelaende.json')['arten']}
SPERR = set(c for c, a in ARTEN.items() if not a.get('begehbar', True))
def drehe(dx, dy, d):
    d %= 360; return (-dy, dx) if d == 90 else (-dx, -dy) if d == 180 else (dy, -dx) if d == 270 else (dx, dy)
G = {}; HAUS = []; PUNKTE = []; REG = {}
for n in sorted(os.listdir(os.path.join(RT, 'welt', 'regionen'))):
    p = os.path.join('welt', 'regionen', n); rj = os.path.join(RT, p, 'region.json')
    if not os.path.exists(rj): continue
    r = json.load(open(rj)); 
    if r.get('ebene') == 'untergrund' or r.get('entwurf'): continue
    x0, y0 = r['ursprung'][0] * C, r['ursprung'][1] * C
    for j, l in enumerate(open(os.path.join(RT, p, 'gelaende.txt'), encoding='utf8').read().split('\n')):
        for i, ch in enumerate(l): G[(x0 + i, y0 + j)] = ch
    for o in json.load(open(os.path.join(RT, p, 'objekte.json'))):
        b = BIB.get(o.get('objekt'))
        if b and b.get('kategorie') == 'gebaeude' and b.get('kollision') and b['kollision']['art'] == 'gebaeude':
            for q in b['kollision']['koerper']:
                pts = [drehe(u, v, o.get('dreh', 0)) for u, v in ((q['x0'], q['y0']), (q['x1'], q['y1']))]
                HAUS.append((x0 + o['x'] + min(a[0] for a in pts), y0 + o['y'] + min(a[1] for a in pts), x0 + o['x'] + max(a[0] for a in pts), y0 + o['y'] + max(a[1] for a in pts)))
    sp = json.load(open(os.path.join(RT, p, 'spiel.json')))
    for f in sp.get('figuren', []): PUNKTE.append((x0 + f['x'], y0 + f['y']))
    for i in sp.get('interaktionen', []): PUNKTE.append((x0 + i['x'], y0 + i['y']))
PUNKTE += [(s['x'], s['y']) for s in lies('welt/bedienstellen.json')['stationen']] + [(s['stand'][0], s['stand'][1]) for s in lies('welt/marktstaende.json')['staende']] + [(s['kiste'][0], s['kiste'][1]) for s in lies('welt/bankkisten.json')['kisten']] + [(s['x'], s['y']) for s in lies('welt/troedler_standorte.json')['standorte']]
W = lies('welt/waelle.json')
S = lies('welt/sammelstellen.json'); SH = lies('shared/holz_standorte.json'); SB = lies('shared/bergbau_standorte.json')
def punkte_von(g): return g.get('baeume') or g.get('adern') or []
def gleich(a, b): return a['name'] == b['name']
neue = []
for e in W:
    if e.get('bestehend'): continue
    x0, y0, x1, y1 = e['ring']
    hs = [h for h in HAUS if x0 <= (h[0] + h[2]) / 2 < x1 and y0 <= (h[1] + h[3]) / 2 < y1]; ps = [p for p in PUNKTE if x0 <= p[0] < x1 and y0 <= p[1] < y1]
    bx0 = min([h[0] for h in hs] + [p[0] for p in ps]); by0 = min([h[1] for h in hs] + [p[1] for p in ps]); bx1 = max([h[2] for h in hs] + [p[0] for p in ps]); by1 = max([h[3] for h in hs] + [p[1] for p in ps])
    ring = [int(math.floor(bx0)) - MARGE, int(math.floor(by0)) - MARGE, int(math.ceil(bx1)) + MARGE, int(math.ceil(by1)) + MARGE]
    print(f"{e['ort']}: Ring {e['ring']} -> {ring}  ({len(hs)} Häuser, {len(ps)} Punkte)")
    e['ring'] = ring; e['einzuege'] = []; e['tore'] = []
# Sammelstellen: Gruppen, die im (um ABSTAND vergrößerten) Ring liegen, nach außen schieben
def frei(x, y):
    ch = G.get((int(math.floor(x)), int(math.floor(y))))
    if ch is None or ch in SPERR or ch in 'ekpd': return False
    return not any(h[0] - 2.5 < x < h[2] + 2.5 and h[1] - 2.5 < y < h[3] + 2.5 for h in HAUS)
def verschiebe(gr, e):
    x0, y0, x1, y1 = e['ring']; P = punkte_von(gr)
    if not P: return None
    im = lambda x, y, a: x0 - a < x < x1 + a and y0 - a < y < y1 + a
    if not any(im(p['x'], p['y'], ABSTAND) for p in P): return None
    best = None
    for (name, dx, dy) in (('W', -1, 0), ('E', 1, 0), ('N', 0, -1), ('S', 0, 1)):
        for s in [i * 0.5 for i in range(0, 110)]:
            sx, sy = dx * s, dy * s
            if any(im(p['x'] + sx, p['y'] + sy, ABSTAND) for p in P): continue
            if all(frei(p['x'] + sx, p['y'] + sy) for p in P):
                if best is None or s < best[0]: best = (s, sx, sy, name)
                break
    return best
for gr in S['lichtungen'] + S['senken']:
    for e in W:
        if e.get('bestehend'): continue
        b = verschiebe(gr, e)
        if b:
            s, sx, sy, d = b
            for p in punkte_von(gr): p['x'] = round(p['x'] + sx, 1); p['y'] = round(p['y'] + sy, 1)
            if 'x' in gr and 'adern' in gr: gr['x'] = round(gr['x'] + sx, 1); gr['y'] = round(gr['y'] + sy, 1)
            for liste, key in ((SH['lichtungen'], 'baeume'), (SB['senken'], 'adern')):
                for t in liste:
                    if t['name'] == gr['name'] and key in t and key in ('baeume', 'adern') and len(t[key]) == len(punkte_von(gr)):
                        for q, p in zip(t[key], punkte_von(gr)): q['x'] = p['x']; q['y'] = p['y']
                        if 'x' in t and 'adern' in t: t['x'] = gr['x']; t['y'] = gr['y']
            print(f"  {gr['name']}: um {s} m nach {d} verschoben (Ring {e['ort']})")
            break
    else:
        pass
# Gruppen, die sich nicht verschieben ließen, melden
for gr in S['lichtungen'] + S['senken']:
    for e in W:
        if e.get('bestehend'): continue
        x0, y0, x1, y1 = e['ring']
        if any(x0 - ABSTAND < p['x'] < x1 + ABSTAND and y0 - ABSTAND < p['y'] < y1 + ABSTAND for p in punkte_von(gr)): print(f"  !! {gr['name']} liegt weiter im Ring {e['ort']}")
open(os.path.join(RT, 'welt/waelle.json'), 'w', encoding='utf8').write(json.dumps(W, ensure_ascii=False, indent=1))
for pp, dd, ind in (('welt/sammelstellen.json', S, 1), ('shared/holz_standorte.json', SH, 2), ('shared/bergbau_standorte.json', SB, 2)): open(os.path.join(RT, pp), 'w', encoding='utf8').write(json.dumps(dd, ensure_ascii=False, indent=ind) + '\n')
