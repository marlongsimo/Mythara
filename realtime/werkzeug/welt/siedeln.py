"""
Siedeln (Welt-Leitfaden): neue Dörfer, Gehöfte und gerade Landstraßen in leere Landstriche setzen.

Liest einen Plan (werkzeug/welt/siedeln_plaene/<name>.json) in Weltfeldern:
  strassen: [{"zeichen": "k", "punkte": [[x, y], …]}]      achsparallele Stücke, zwei Felder breit, über Kartenstücke hinweg
  doerfer:  [{"name", "id", "x", "y", "reihen": [[objekt, …], …], "extras": [{"id","objekt","dx","dy"}]}]   x, y = Dorfmitte
  hoefe:    [{"name", "id", "x", "y", "bauten": [objekt, …]}]                        x, y = linke Ecke der Hofgasse
Häuser stellt ordnen.py (Schwellen, Bewuchs räumen); Straßen malt dieses Werkzeug selbst und nur auf festen Boden –
Wasser und Fels meldet es als Lücke. Danach: Namen in ortsnamen.json, Ruhekreise in gegnerplaetze.json, Gegnerplätze
und Streutiere rücken aus den Kreisen und von den neuen Straßen ab (KANON „Wege sind sicher“).

  python3 werkzeug/welt/siedeln.py <name> [--trocken]
"""
import json, math, os, re, subprocess, sys, tempfile

HIER = os.path.dirname(os.path.abspath(__file__)); W = os.path.join(HIER, '..', '..', 'welt')
FEST = set('.,vgtTSfjuylLase')      # darauf darf eine Straße liegen
WEG = set('ekp'); WALD = set('fj')
ABSTAND_WEG = 14; R_DORF, R_HOF = 28, 18


def lade():
    reg = {}
    for r in sorted(os.listdir(f'{W}/regionen')):
        try: R = json.load(open(f'{W}/regionen/{r}/region.json')); g = open(f'{W}/regionen/{r}/gelaende.txt').read().split('\n')
        except Exception: continue
        if len(g[0]) < 200: continue
        reg[r] = {'ox': R['ursprung'][0] * 32, 'oy': R['ursprung'][1] * 32, 'g': [list(l) for l in g], 'neu': False}
    return reg


def main():
    name = [a for a in sys.argv[1:] if not a.startswith('--')][0]; trocken = '--trocken' in sys.argv
    plan = json.load(open(f'{HIER}/siedeln_plaene/{name}.json'))
    bib = {o['id']: o for o in json.load(open(f'{W}/bibliothek/objekte.json'))['objekte']}
    reg = lade()

    def wo(x, y):
        for r, d in reg.items():
            if d['ox'] <= x < d['ox'] + len(d['g'][0]) and d['oy'] <= y < d['oy'] + len(d['g']) and x - d['ox'] < len(d['g'][int(y - d['oy'])]): return r, d
        return None, None

    def zeichen(x, y):
        r, d = wo(x, y); return d['g'][int(y - d['oy'])][int(x - d['ox'])] if d else 'M'

    def kp(obj):
        ks = bib[obj]['kollision']['koerper']
        return min(k['x0'] for k in ks), min(k['y0'] for k in ks), max(k['x1'] for k in ks), max(k['y1'] for k in ks)

    # ---- Häuser: Pläne für ordnen.py je Kartenstück
    plaene = {}; orte = []; meld = []

    def setze(r, d, pid, neu, wege, wald):
        lok = lambda q: (q[0] - d['ox'], q[1] - d['oy'], q[2] - d['ox'], q[3] - d['oy'], q[4])
        w = [lok(q) for q in wege]
        if wald: w = [lok(wald + ['.'])] + w
        plaene[pid] = {'region': r, 'wege_nur_auf': ''.join(sorted(FEST | WEG)), 'schwelle': 'e', 'haeuser': {},
                       'neu': [{'id': n['id'], 'objekt': n['objekt'], 'x': n['x'] - d['ox'], 'y': n['y'] - d['oy']} for n in neu], 'wege': w}

    for D in plan.get('doerfer', []):
        r, d = wo(D['x'], D['y']); neu = []; wege = []
        breite = int(math.ceil(max(sum(kp(o)[2] - kp(o)[0] for o in reihe) + 3 * (len(reihe) - 1) for reihe in D['reihen']))) + 1
        x0 = int(D['x'] - breite / 2); nrow = len(D['reihen']); y0 = int(D['y'] - (nrow * 9) / 2) + 6
        for i, reihe in enumerate(D['reihen']):
            cur = x0; by = y0 + i * 9
            for j, o in enumerate(reihe):
                a, _, b, _ = kp(o); neu.append({'id': f"{D['id']}_{i + 1}{j + 1}", 'objekt': o, 'x': cur - a, 'y': by}); cur = int(math.ceil(cur - a + b)) + 3
            wege.append([x0 - 4, by + 1, x0 + breite + 4, by + 2, 'e'])
        yo, yu = y0 + 1, y0 + (nrow - 1) * 9 + 2
        wege += [[x0 - 4, yo, x0 - 3, yu, 'e'], [x0 + breite + 3, yo, x0 + breite + 4, yu, 'e']]
        for e in D.get('extras', []): neu.append({'id': e['id'], 'objekt': e['objekt'], 'x': D['x'] + e['dx'], 'y': D['y'] + e['dy']})
        for q in D.get('gassen', []): wege.append(q + ['e'])
        rand = [x0 - 10, y0 - 12, x0 + breite + 10, yu + 6]
        assert wo(rand[0], rand[1])[0] == r and wo(rand[2], rand[3])[0] == r, f"{D['name']} liegt auf einer Naht"
        wald = rand if sum(zeichen(x, y) in WALD for x in range(rand[0], rand[2], 3) for y in range(rand[1], rand[3], 3)) > 20 else None
        setze(r, d, D['id'], neu, wege, wald); orte.append((D['name'], 'Dorf', float(D['x']), float(D['y']), R_DORF))
        meld.append(f"Dorf {D['name']}: {len(neu)} Bauten, Gassen x {x0 - 4}–{x0 + breite + 4}, y {yo}–{yu}")
    for Hf in plan.get('hoefe', []):
        r, d = wo(Hf['x'], Hf['y']); neu = []; cur = Hf['x'] + 3; by = Hf['y'] - 1
        for j, o in enumerate(Hf['bauten']):
            a, _, b, _ = kp(o); neu.append({'id': f"{Hf['id']}_{j + 1}", 'objekt': o, 'x': cur - a, 'y': by}); cur = int(math.ceil(cur - a + b)) + 2
        neu.append({'id': f"{Hf['id']}_brunnen", 'objekt': 'dorf_brunnen_01', 'x': Hf['x'] + 8, 'y': Hf['y'] + 4.5})
        wege = [[Hf['x'], Hf['y'], cur + 1, Hf['y'] + 1, 'e']] + [q + ['e'] for q in Hf.get('gassen', [])]
        rand = [Hf['x'] - 6, Hf['y'] - 10, cur + 6, Hf['y'] + 8]
        assert wo(rand[0], rand[1])[0] == r and wo(rand[2], rand[3])[0] == r, f"{Hf['name']} liegt auf einer Naht"
        wald = rand if sum(zeichen(x, y) in WALD for x in range(rand[0], rand[2], 3) for y in range(rand[1], rand[3], 3)) > 8 else None
        setze(r, d, Hf['id'], neu, wege, wald); orte.append((Hf['name'], 'Gehöft', float(Hf['x'] + 8), float(Hf['y'] - 3), R_HOF))
        meld.append(f"Gehöft {Hf['name']}: Hofgasse x {Hf['x']}–{cur + 1}, y {Hf['y']}")

    # ---- Straßen: Felder sammeln, Lücken melden
    str_felder = {}; luecken = []
    for S in plan.get('strassen', []):
        P = S['punkte']
        for (ax, ay), (bx, by) in zip(P, P[1:]):
            assert ax == bx or ay == by, 'Straßenstücke müssen achsparallel sein'
            for x in range(min(ax, bx), max(ax, bx) + 2):
                for y in range(min(ay, by), max(ay, by) + 2):
                    c = zeichen(x, y)
                    if c in WEG: str_felder[(x, y)] = None
                    elif c in FEST: str_felder[(x, y)] = S.get('zeichen', 'k')
                    else: luecken.append((x, y, c))
    if luecken:
        print('LÜCKEN (Wasser/Fels) – Straße dort nicht gemalt:', len(luecken), sorted(set((x // 4 * 4, y // 4 * 4, c) for x, y, c in luecken))[:30])
    for m in meld: print(' ', m)
    print(f'  Straßenfelder neu: {sum(1 for v in str_felder.values() if v)}, schon Weg: {sum(1 for v in str_felder.values() if not v)}')
    if trocken: return

    tmp = tempfile.NamedTemporaryFile('w', suffix='.json', delete=False); json.dump(plaene, tmp); tmp.close()
    for pid in plaene:
        aus = subprocess.run([sys.executable, f'{HIER}/ordnen.py', pid, '--plaene', tmp.name], capture_output=True, text=True)
        print('  ' + (aus.stdout.strip().split('\n')[-1] if aus.stdout.strip() else aus.stderr[-400:]))
    os.unlink(tmp.name)
    reg = lade()      # ordnen.py hat Gelände geschrieben
    for (x, y), c in str_felder.items():
        if c:
            r, d = wo(x, y)
            if d['g'][y - d['oy']][x - d['ox']] not in WEG: d['g'][y - d['oy']][x - d['ox']] = c; d['neu'] = True
    weg_n = 0
    for r, d in reg.items():
        if not d['neu']: continue
        open(f'{W}/regionen/{r}/gelaende.txt', 'w').write('\n'.join(''.join(l) for l in d['g']))
        p = f'{W}/regionen/{r}/objekte.json'; L = open(p).read().split('\n'); out = []
        for l in L:
            m = re.search(r'"objekt":\s*"([a-z0-9_]+)"', l)
            if m and bib.get(m.group(1), {}).get('kategorie') in ('bewuchs', 'fels', 'kleinteil'):
                o = json.loads(l.strip().rstrip(','))
                if any(str_felder.get((int(o['x'] + d['ox']) + dx, int(o['y'] + d['oy']) + dy)) for dx in (-1, 0, 1) for dy in (-1, 0, 1)): weg_n += 1; continue
            out.append(l)
        t = '\n'.join(out); t = re.sub(r',(\s*\])', r'\1', t); json.loads(t); open(p, 'w').write(t)
    print(f'  {weg_n} Bäume/Felsen/Kleinteile auf der Straße entfernt')

    # ---- Namen, Ruhekreise, Gegner abrücken
    p = f'{W}/ortsnamen.json'; s = open(p).read(); vorh = {o['name'] for o in json.loads(s)['orte']}
    add = ''.join(',\n  {\n   "name": "%s",\n   "art": "%s",\n   "x": %s,\n   "y": %s\n  }' % (n, a, x, y) for n, a, x, y, _ in orte if n not in vorh)
    i = s.rindex('  }\n ]'); s = s[:i + 3] + add + s[i + 3:]; json.loads(s); open(p, 'w').write(s)
    p = f'{W}/gegnerplaetze.json'; s = open(p).read(); G = json.loads(s)
    add = ''.join(',\n  {\n   "x": %s,\n   "y": %s,\n   "r": %d,\n   "grund": "%s %s"\n  }' % (x, y, rr, a, n) for n, a, x, y, rr in orte if not any(n in str(q.get('grund')) for q in G['ausnahmen']))
    i = s.rindex('  }\n ]'); s = s[:i + 3] + add + s[i + 3:]; G = json.loads(s)
    kreise = [(a['x'], a['y'], a['r']) for a in G['ausnahmen'] if 'x' in a and not str(a.get('grund', '')).startswith('Questkampf')]
    neu_weg = {k for k, v in str_felder.items() if v}
    for pid, P in plaene.items():
        d = reg[P['region']]
        for (a, b, c, e, z) in P['wege']:
            if z in WEG: neu_weg |= {(x + d['ox'], y + d['oy']) for x in range(int(a), int(c) + 1) for y in range(int(b), int(e) + 1)}
    grob = {}
    for (x, y) in neu_weg: grob.setdefault((x // 16, y // 16), []).append((x, y))

    def nah_weg(x, y, lim):
        return any(abs(a - x) <= lim and abs(b - y) <= lim for dx in (-1, 0, 1) for dy in (-1, 0, 1) for a, b in grob.get((int(x) // 16 + dx, int(y) // 16 + dy), []))

    def schlecht(x, y): return any(math.hypot(x - a, y - b) <= rr + 1 for a, b, rr in kreise) or nah_weg(x, y, ABSTAND_WEG)

    def frei(x, y):
        for rad in range(2, 60, 2):
            for w in range(0, 360, 15):
                nx, ny = round(x + rad * math.cos(math.radians(w))) + 0.5, round(y + rad * math.sin(math.radians(w))) + 0.5
                if zeichen(nx, ny) in (FEST - {'a'}) and not schlecht(nx, ny): return nx, ny
        return None
    n = 0
    for q in G['plaetze']:
        if q.get('quelle') == 'Süden #120' or not schlecht(q['x'], q['y']) or not any(abs(q['x'] - a) < 400 and abs(q['y'] - b) < 400 for _, _, a, b, _ in orte): continue
        if not (nah_weg(q['x'], q['y'], ABSTAND_WEG) or any(math.hypot(q['x'] - a, q['y'] - b) <= rr + 1 for _, _, a, b, rr in orte)): continue
        z = frei(q['x'], q['y'])
        if not z: print('  kein freier Platz für', q['id']); continue
        i = s.index('"' + q['id'] + '"'); j = s.index('}', i); blk = s[i:j]
        b2 = re.sub(r'("x":\s*)[0-9.]+', lambda m: m.group(1) + str(z[0]), blk, count=1); b2 = re.sub(r'("y":\s*)[0-9.]+', lambda m: m.group(1) + str(z[1]), b2, count=1)
        s = s[:i] + b2 + s[j:]; n += 1
    json.loads(s); open(p, 'w').write(s)
    p = f'{W}/lager.json'; L = json.load(open(p)); m = 0
    for t in L['streutiere']:
        if nah_weg(t['x'], t['y'], ABSTAND_WEG) or any(math.hypot(t['x'] - a, t['y'] - b) <= rr + 4 for _, _, a, b, rr in orte):
            z = frei(t['x'], t['y'])
            if z: t['x'], t['y'] = int(z[0]), int(z[1]); m += 1
    open(p, 'w').write(json.dumps(L, ensure_ascii=False, indent=0))
    for l in L['lager']:
        if 'x' not in l: continue
        for nme, a, x, y, rr in orte:
            dd = math.hypot(l['x'] - x, l['y'] - y)
            if dd < 62: print(f"  ACHTUNG Lager {l.get('name')} nur {dd:.0f} Felder von {nme}")
        if nah_weg(l['x'], l['y'], 30): print(f"  ACHTUNG Lager {l.get('name')} näher als 30 Felder an einer neuen Straße")
    print(f'  {len(orte)} Orte eingetragen, {n} Gegnerplätze und {m} Streutiere abgerückt')


if __name__ == '__main__':
    main()
