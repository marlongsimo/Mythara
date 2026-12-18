"""
Dorf automatisch ordnen (Welt-Leitfaden: Dörfer strukturiert statt lose gestreut).

Stellt die Häuser eines Dorfs in zwei Reihen an eine rechteckige Ringgasse um die Dorfmitte (Anger mit Feuer,
Ständen, Brunnen bleibt frei), tilgt die schrägen Pfade im Dorf und führt die ankommenden Wege gerade an den Ring.
Erzeugt nur einen Plan für ordnen.py (das die Häuser samt Inhalt und allen Koordinaten verlegt).

  python3 werkzeug/welt/dorf_auto.py <name> <region> <cx> <cy> [radius] [--trocken]     (cx, cy: Regionskoordinaten der Dorfmitte)
"""
import json, os, subprocess, sys, tempfile

W = os.path.join(os.path.dirname(__file__), '..', '..', 'welt')
BODEN = set('.,vgtuyTSsfjlL')
NICHT = ('wachturm', 'muehle', 'turm', 'bergfried', 'wall_', 'tor')


def main():
    arg = [a for a in sys.argv[1:] if not a.startswith('--')]; trocken = '--trocken' in sys.argv
    name, reg, cx, cy = arg[0], arg[1], int(arg[2]), int(arg[3]); rad = int(arg[4]) if len(arg) > 4 else 38
    d = f'{W}/regionen/{reg}/'
    bib = {o['id']: o for o in json.load(open(f'{W}/bibliothek/objekte.json'))['objekte']}
    g = open(d + 'gelaende.txt').read().split('\n'); objs = json.load(open(d + 'objekte.json'))
    sp = json.load(open(d + 'spiel.json'))
    punkte = [(q['x'], q['y']) for k in ('figuren', 'interaktionen') for q in sp.get(k, []) if isinstance(q, dict) and 'x' in q]

    def kp(o):
        ks = bib[o['objekt']]['kollision']['koerper']
        return min(k['x0'] for k in ks), min(k['y0'] for k in ks), max(k['x1'] for k in ks), max(k['y1'] for k in ks)
    haus = [o for o in objs if bib.get(o['objekt'], {}).get('kategorie') == 'gebaeude' and 'koerper' in bib[o['objekt']].get('kollision', {})
            and abs(o['x'] - cx) <= rad and abs(o['y'] - cy) <= rad and not any(n in o['objekt'] for n in NICHT)]
    ids = {o['id'] for o in haus}
    alt = [(o['x'] + kp(o)[0] - 1.5, o['y'] + kp(o)[1] - 1.5, o['x'] + kp(o)[2] + 1.5, o['y'] + kp(o)[3] + 2.5) for o in haus]
    def im_alten_haus(x, y): return any(a <= x <= c and b <= y <= e for a, b, c, e in alt)
    fest = [(o['x'], o['y']) for o in objs if o['id'] not in ids and bib.get(o['objekt'], {}).get('kategorie') not in ('bewuchs', 'kleinteil') and not im_alten_haus(o['x'], o['y'])]
    fest += [p for p in punkte if not im_alten_haus(*p)]
    haus.sort(key=lambda o: o['x']); nord = haus[0::2]; sued = haus[1::2]
    YN, YS = cy - 8, cy + 12          # Fußlinien der Reihen; Gassen bei cy-7/-6 und cy+13/+14
    # ankommende Wege: Wegfelder auf dem Rand des Tilg-Rechtecks
    breite = sum(kp(o)[2] - kp(o)[0] + 3 for o in nord); halb = int(max(breite, sum(kp(o)[2] - kp(o)[0] + 3 for o in sued)) / 2) + 4
    T = (cx - halb - 8, cy - 18, cx + halb + 8, cy + 19)
    rand = {'n': [], 's': [], 'w': [], 'o': []}
    for x in range(T[0], T[2] + 1):
        if g[T[1] - 1][x] in 'ekp': rand['n'].append(x)
        if g[T[3] + 1][x] in 'ekp': rand['s'].append(x)
    for y in range(T[1], T[3] + 1):
        if g[y][T[0] - 1] in 'ekp': rand['w'].append(y)
        if g[y][T[2] + 1] in 'ekp': rand['o'].append(y)
    def buendel(l):
        out = []
        for v in l:
            if out and v - out[-1][-1] <= 2: out[-1].append(v)
            else: out.append([v])
        return [b[len(b) // 2] for b in out]
    rand = {k: buendel(v) for k, v in rand.items()}

    def frei(x0, y0, x1, y1):
        if any(g[y][x] not in BODEN and g[y][x] not in 'ekpa' for y in range(int(y0) - 1, int(y1) + 2) for x in range(int(x0) - 1, int(x1) + 2)): return False
        return not any(x0 - 1 <= fx <= x1 + 1 and y0 - 1 <= fy <= y1 + 1.5 for fx, fy in fest)
    plan_h = {}; koerper = []
    for reihe, yb, luecken in ((nord, YN, rand['n']), (sued, YS, [])):
        x = cx - sum(kp(o)[2] - kp(o)[0] + 3 for o in reihe) / 2
        for o in reihe:
            k = kp(o); b = k[2] - k[0]; px = int(x) + 1
            for _ in range(60):
                hx = px - k[0]      # Körperkante auf ganzem Feld
                if frei(px, yb + k[1], px + b, yb + k[3]) and not any(px - 2 <= l <= px + b + 2 for l in luecken): break
                px += 1
            else: print(f'  {o["id"]}: kein Platz in der Reihe – bleibt'); continue
            plan_h[o['id']] = (hx, yb); koerper.append((px, yb + k[1], px + b, yb + k[3])); x = px + b + 3
    xa = int(min(k[0] for k in koerper)) - 3; xb = int(max(k[2] for k in koerper)) + 3
    wege = [(xa, cy - 7, xb, cy - 6, 'e'), (xa, cy + 13, xb, cy + 14, 'e'), (xa, cy - 7, xa + 1, cy + 14, 'e'), (xb - 1, cy - 7, xb, cy + 14, 'e')]
    for x in rand['n']: wege.append((x, T[1] - 1, x + 1, cy - 7, 'e')) if xa <= x <= xb else wege.extend([(x, T[1] - 1, x + 1, cy - 7, 'e'), (min(x, xa), cy - 7, max(x + 1, xb), cy - 6, 'e')])
    for x in rand['s']: wege.append((x, cy + 13, x + 1, T[3] + 1, 'e')) if xa <= x <= xb else wege.extend([(x, cy + 13, x + 1, T[3] + 1, 'e'), (min(x, xa), cy + 13, max(x + 1, xb), cy + 14, 'e')])
    for y in rand['w']:
        yy = min(max(y, cy - 7), cy + 13); wege.append((T[0] - 1, y, xa, y + 1, 'e'))
        if yy != y: wege.append((xa, min(y, yy), xa + 1, max(y, yy) + 1, 'e'))
    for y in rand['o']:
        yy = min(max(y, cy - 7), cy + 13); wege.append((xb, y, T[2] + 1, y + 1, 'e'))
        if yy != y: wege.append((xb - 1, min(y, yy), xb, max(y, yy) + 1, 'e'))
    aufweg = [(fx, fy) for fx, fy in fest for (a, b, c, e, _) in wege if a - 0.5 <= fx <= c + 1.5 and b - 0.5 <= fy <= e + 1.5]
    plan = {name: {'region': reg, 'wege_nur_auf': ''.join(sorted(BODEN | set('ekpa'))), 'schwelle': 'e', 'haeuser': plan_h, 'neu': [],
                   'wege_weg': [(T[0], T[1], T[2], T[3], 'ek', '.', [])], 'wege': wege}}
    print(f'{name}: {len(plan_h)} von {len(haus)} Häusern, Ring x {xa}–{xb}, ankommende Wege {rand}, feste Dinge auf Gassen: {aufweg[:6]}')
    if trocken: return
    f = tempfile.NamedTemporaryFile('w', suffix='.json', delete=False); json.dump(plan, f); f.close()
    print(subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), 'ordnen.py'), name, '--plaene', f.name], capture_output=True, text=True).stdout.strip().split('\n')[-1])
    json.dump(plan, open(f'{W}/../werkzeug/welt/dorf_auto_plaene/{name}.json', 'w'), ensure_ascii=False)


main()
