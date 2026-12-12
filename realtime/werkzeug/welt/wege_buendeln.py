"""
Wege bündeln (Welt-Leitfaden): Jeder Weg hat ein Ziel. Entfernt in den genannten Gebieten
 1) lose Wegfetzen (kleine Inseln aus Wegfeldern ohne Anschluss und ohne Ort daneben),
 2) Stummel: Sackgassen, die an keinem Ort enden (Haus, benannter Ort, Lager, Sammelstelle, Bedienpunkt, Gebietsrand).
Ortskerne (innen) bleiben unberührt. Wasser, Plätze und alles andere bleibt.

  python3 werkzeug/welt/wege_buendeln.py [--trocken] <region> [region …]
"""
import json, os, sys, glob, collections
W = os.path.join(os.path.dirname(__file__), '..', '..', 'welt')
TROCKEN = '--trocken' in sys.argv; REGS = [a for a in sys.argv[1:] if not a.startswith('--')]
WEG = set('ekp'); B = 4            # Blockgröße des groben Rasters
bib = {o['id']: o for o in json.load(open(os.path.join(W, 'bibliothek', 'objekte.json'), encoding='utf8'))['objekte']}
R = {}
for n in REGS:
    d = os.path.join(W, 'regionen', n); r = json.load(open(os.path.join(d, 'region.json')))
    g = [list(l) for l in open(os.path.join(d, 'gelaende.txt'), encoding='utf8').read().split('\n') if l]
    R[n] = dict(d=d, x0=r['ursprung'][0] * 32, y0=r['ursprung'][1] * 32, g=g, w=len(g[0]), h=len(g))
X0 = min(r['x0'] for r in R.values()); Y0 = min(r['y0'] for r in R.values()); X1 = max(r['x0'] + r['w'] for r in R.values()); Y1 = max(r['y0'] + r['h'] for r in R.values())
BW, BH = X1 - X0, Y1 - Y0
G = [[None] * BW for _ in range(BH)]; WO = {}
for n, r in R.items():
    for y in range(r['h']):
        for x in range(r['w']): G[r['y0'] - Y0 + y][r['x0'] - X0 + x] = r['g'][y][x]; 
# Ziele
Z = []
for n, r in R.items():
    for o in json.load(open(os.path.join(r['d'], 'objekte.json'), encoding='utf8')):
        k = bib.get(o['objekt'], {}).get('kategorie')
        if k in ('gebaeude', 'sonderort', 'wasserbau') or 'tor' in o['objekt'] or 'bruecke' in o['objekt'] or 'wegweiser' in o['objekt'] or 'wegstein' in o['objekt']: Z.append((r['x0'] + o['x'], r['y0'] + o['y']))
    sp = os.path.join(r['d'], 'spiel.json')
    if os.path.exists(sp):
        s = json.load(open(sp, encoding='utf8'))
        for k in ('figuren', 'interaktionen', 'ausgaenge'):
            for f in s.get(k, []) or []:
                if isinstance(f, dict) and 'x' in f: Z.append((r['x0'] + f['x'], r['y0'] + f['y']))
def sammle(d):
    if isinstance(d, dict):
        if isinstance(d.get('x'), (int, float)) and isinstance(d.get('y'), (int, float)): Z.append((d['x'], d['y']))
        for v in d.values(): sammle(v)
    elif isinstance(d, list):
        if len(d) == 2 and all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in d): Z.append((d[0], d[1]))
        else:
            for v in d: sammle(v)
for p in glob.glob(os.path.join(W, '*.json')) + glob.glob(os.path.join(W, '..', 'shared', '*standorte*.json')) + [os.path.join(W, '..', 'shared', f) for f in ('fanggruende.json', 'kochstellen.json', 'tierplaetze.json', 'haefen.json')]:
    if os.path.basename(p) in ('waelle.json', 'leere_flaechen.json', 'bestandsaufnahme.json', 'verdichten.json', 'streifgebiete.json', 'sperren.json', 'wegfrei.json'): continue
    try: sammle(json.load(open(p, encoding='utf8')))
    except Exception: pass
Z = [(x, y) for x, y in Z if X0 - 20 <= x < X1 + 20 and Y0 - 20 <= y < Y1 + 20]
zb = collections.defaultdict(list)
for x, y in Z: zb[(int(x - X0) // 16, int(y - Y0) // 16)].append((x - X0, y - Y0))
def ziel_nah(x, y, r=11):
    for by in range(int(y - r) // 16, int(y + r) // 16 + 1):
        for bx in range(int(x - r) // 16, int(x + r) // 16 + 1):
            for zx, zy in zb.get((bx, by), ()):
                if abs(zx - x) <= r and abs(zy - y) <= r: return True
    return False
def rand(x, y): return x < 6 or y < 6 or x >= BW - 6 or y >= BH - 6 or any(G[yy][xx] is None for xx, yy in ((x - 5, y), (x + 5, y), (x, y - 5), (x, y + 5)) if 0 <= xx < BW and 0 <= yy < BH)
import importlib.util
spec = importlib.util.spec_from_file_location('op', os.path.join(os.path.dirname(__file__), 'ordnen_plaene.py')); op = importlib.util.module_from_spec(spec); spec.loader.exec_module(op)
KERNE = []      # Ortskerne bleiben, wie sie geordnet wurden
for name, p in op.PLAENE.items():
    if p['region'] in R:
        r = R[p['region']]
        xs = [x for (x, y) in list(p['haeuser'].values()) + [(n['x'], n['y']) for n in p.get('neu', [])]]; ys = [y for (x, y) in list(p['haeuser'].values()) + [(n['x'], n['y']) for n in p.get('neu', [])]]
        if xs: KERNE.append((r['x0'] - X0 + min(xs) - 12, r['y0'] - Y0 + min(ys) - 12, r['x0'] - X0 + max(xs) + 12, r['y0'] - Y0 + max(ys) + 10))
def im_kern(x, y): return any(k[0] <= x <= k[2] and k[1] <= y <= k[3] for k in KERNE)
def ist_weg(x, y): return 0 <= x < BW and 0 <= y < BH and G[y][x] in WEG
def boden(x, y):
    c = collections.Counter(G[yy][xx] for yy in range(max(0, y - 3), min(BH, y + 4)) for xx in range(max(0, x - 3), min(BW, x + 4)) if G[yy][xx] and G[yy][xx] not in WEG and G[yy][xx] not in '~wo')
    return c.most_common(1)[0][0] if c else '.'
weg_vorher = sum(1 for y in range(BH) for x in range(BW) if G[y][x] in WEG)
entfernt = collections.Counter()
def loesche(zellen, grund):
    for x, y in zellen:
        if ist_weg(x, y) and not im_kern(x, y): G[y][x] = boden(x, y); entfernt[grund] += 1
# 1) lose Fetzen
gesehen = set()
for y in range(BH):
    for x in range(BW):
        if ist_weg(x, y) and (x, y) not in gesehen:
            comp = [(x, y)]; gesehen.add((x, y)); i = 0
            while i < len(comp):
                cx, cy = comp[i]; i += 1
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        q = (cx + dx, cy + dy)
                        if q not in gesehen and ist_weg(*q): gesehen.add(q); comp.append(q)
            if len(comp) < 40 and not any(ziel_nah(cx, cy, 6) for cx, cy in comp[::3]) and not any(rand(cx, cy) for cx, cy in comp[::3]): loesche(comp, 'Fetzen')
# 2) Stummel auf dem groben Raster
for runde in range(8):
    CB = {}
    for by in range(BH // B):
        for bx in range(BW // B):
            n = sum(1 for yy in range(by * B, by * B + B) for xx in range(bx * B, bx * B + B) if G[yy][xx] in WEG)
            if n >= 3: CB[(bx, by)] = n
    def nb(b): return [(b[0] + dx, b[1] + dy) for dx in (-1, 0, 1) for dy in (-1, 0, 1) if (dx or dy) and (b[0] + dx, b[1] + dy) in CB]
    weg_n = 0
    for b in list(CB):
        if b not in CB or len(nb(b)) != 1: continue
        spur = [b]; vor = None; cur = b
        while True:
            ns = [q for q in nb(cur) if q != vor and q not in spur]
            if len(ns) != 1 or len(nb(ns[0])) > 2: break
            vor, cur = cur, ns[0]; spur.append(cur)
            if len(spur) > 14: break
        if len(spur) > 14: continue
        ex, ey = b[0] * B + B // 2, b[1] * B + B // 2
        if ziel_nah(ex, ey) or rand(ex, ey) or im_kern(ex, ey): continue
        if any(ziel_nah(q[0] * B + 2, q[1] * B + 2, 7) for q in spur[1:]): continue      # der Stummel führt an einem Ort vorbei: bleibt
        zellen = [(xx, yy) for q in spur for yy in range(q[1] * B, q[1] * B + B) for xx in range(q[0] * B, q[0] * B + B)]
        loesche(zellen, 'Stummel'); weg_n += 1
        for q in spur: CB.pop(q, None)
    if not weg_n: break
weg_nachher = sum(1 for y in range(BH) for x in range(BW) if G[y][x] in WEG)
print(f'Wegfelder {weg_vorher} → {weg_nachher} ({dict(entfernt)}), Ziele {len(Z)}, Ortskerne {len(KERNE)}')
if not TROCKEN:
    for n, r in R.items():
        neu = [''.join(G[r['y0'] - Y0 + y][r['x0'] - X0 + x] for x in range(r['w'])) for y in range(r['h'])]
        if neu != [''.join(l) for l in r['g']]:
            roh = open(os.path.join(r['d'], 'gelaende.txt'), encoding='utf8').read()
            open(os.path.join(r['d'], 'gelaende.txt'), 'w', encoding='utf8').write('\n'.join(neu) + ('\n' if roh.endswith('\n') else '')); print('  geändert:', n)
