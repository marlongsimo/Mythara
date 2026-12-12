"""Nach ordnen.py: feste Weltkoordinaten in test/*.test.mjs nachziehen.
   python3 werkzeug/welt/ordnen_tests.py <alter-commit> <region> [region …]
Vergleicht die Gebäude der Region im alten Commit mit dem Arbeitsstand; was im alten Rechteck eines versetzten Hauses lag, wandert mit."""
import json, subprocess, re, glob, os, sys
RT = os.path.join(os.path.dirname(__file__), '..', '..')
bib = {o['id']: o for o in json.load(open(os.path.join(RT, 'welt/bibliothek/objekte.json'), encoding='utf8'))['objekte']}
alt_c = sys.argv[1]; H = []
NUR_W = '--nur-wxwy' in sys.argv; sys.argv = [a for a in sys.argv if a != '--nur-wxwy']
for reg in sys.argv[2:]:
    r = json.load(open(os.path.join(RT, f'welt/regionen/{reg}/region.json'))); X0, Y0 = r['ursprung'][0] * 32, r['ursprung'][1] * 32
    alt = {o['id']: o for o in json.loads(subprocess.check_output(['git', 'show', f'{alt_c}:realtime/welt/regionen/{reg}/objekte.json'], cwd=RT))}
    neu = {o['id']: o for o in json.load(open(os.path.join(RT, f'welt/regionen/{reg}/objekte.json'), encoding='utf8'))}
    for i, o in alt.items():
        b = bib.get(o['objekt'], {})
        if b.get('kategorie') == 'gebaeude' and i in neu and (neu[i]['x'], neu[i]['y']) != (o['x'], o['y']):
            ks = b['kollision']['koerper']
            H.append((X0 + o['x'], Y0 + o['y'], (X0 + o['x'] + min(k['x0'] for k in ks) - 1, Y0 + o['y'] + min(k['y0'] for k in ks) - 1, X0 + o['x'] + max(k['x1'] for k in ks) + 1, Y0 + o['y'] + max(k['y1'] for k in ks) + 1.7), neu[i]['x'] - o['x'], neu[i]['y'] - o['y']))
def ziel(x, y):
    best = None
    for ox, oy, r, dx, dy in H:
        if r[0] <= x <= r[2] and r[1] <= y <= r[3]:
            d = abs(x - ox) + abs(y - oy)
            if best is None or d < best[0]: best = (d, dx, dy)
    return (round(x + best[1], 3), round(y + best[2], 3)) if best else None
z = lambda v: str(int(v)) if float(v).is_integer() else str(v)
for p in sorted(glob.glob(os.path.join(RT, 'test', '*.test.mjs'))):
    s = open(p, encoding='utf8').read(); a = s; c = [0]
    def e(m):
        t = ziel(float(m.group(1)), float(m.group(3)))
        if not t: return m.group(0)
        c[0] += 1; return f"{z(t[0])}{m.group(2)}{z(t[1])}"
    if not NUR_W: s = re.sub(r'(?<![\d.])(6[0-9]{3}(?:\.[0-9]+)?)(, ?(?:y: ?)?)(6[0-9]{3}(?:\.[0-9]+)?)(?![\d])', e, s)
    s = re.sub(r'(?<=wx: )(6[0-9]{3}(?:\.[0-9]+)?)(, ?wy: ?)(6[0-9]{3}(?:\.[0-9]+)?)(?![\d])', e, s)
    if s != a: open(p, 'w', encoding='utf8').write(s); print(os.path.basename(p), c[0])
