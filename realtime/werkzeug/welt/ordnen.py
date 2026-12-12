"""
Ortschaften ordnen (Welt-Leitfaden, doku/welt/WELTLEITFADEN.md): Häuser in Reihen an Straßen stellen.
Ein Haus wandert mit allem, was dazugehört: Möbel und Kleinteile am Haus, Figuren, Bedienpunkte,
Stationen und alle festen Koordinaten in shared/ und welt/ (Läden, Bank, Quests ...).

  python3 werkzeug/welt/ordnen.py <ort>          (Plan steht in werkzeug/welt/ordnen_plaene.py)
"""
import json, re, sys, glob, os
from ordnen_plaene import PLAENE

WELT = os.path.join(os.path.dirname(__file__), '..', '..', 'welt')
RT = os.path.join(os.path.dirname(__file__), '..', '..')
WEG = set('ekp')

def lade(p): return json.load(open(p, encoding='utf8'))
def schreibe(p, d): open(p, 'w', encoding='utf8').write(json.dumps(d, ensure_ascii=False, indent=1) + '\n')

def main(ort):
    plan = PLAENE[ort]
    reg = os.path.join(WELT, 'regionen', plan['region'])
    R = lade(os.path.join(reg, 'region.json')); X0, Y0 = R['ursprung'][0] * 32, R['ursprung'][1] * 32
    bib = {o['id']: o for o in lade(os.path.join(WELT, 'bibliothek', 'objekte.json'))['objekte']}
    objekte = lade(os.path.join(reg, 'objekte.json'))
    nach_id = {o['id']: o for o in objekte}

    def koerper(o, x=None, y=None):
        x = o['x'] if x is None else x; y = o['y'] if y is None else y
        ks = bib[o['objekt']]['kollision']['koerper']
        return (x + min(k['x0'] for k in ks), y + min(k['y0'] for k in ks), x + max(k['x1'] for k in ks), y + max(k['y1'] for k in ks))

    # 1) Zuordnung: was gehört zu welchem Haus (altes Rechteck mit Rand und Türvorplatz)
    haeuser = []
    for hid, (nx, ny) in plan['haeuser'].items():
        o = nach_id[hid]; a = koerper(o)
        haeuser.append(dict(id=hid, alt=(o['x'], o['y']), neu=(nx, ny), rect=(a[0] - 1.0, a[1] - 1.0, a[2] + 1.0, a[3] + 1.7), dx=nx - o['x'], dy=ny - o['y']))
    punkte = plan.get('punkte', [])     # einzelne Verlegungen: (altX, altY, neuX, neuY), Regionskoordinaten

    def ziel(x, y):
        """Regionskoordinate → neue Regionskoordinate (oder None, wenn nichts wandert)"""
        for ax, ay, bx, by in punkte:
            if abs(x - ax) < 0.06 and abs(y - ay) < 0.06: return (bx, by)
        best = None
        for h in haeuser:
            r = h['rect']
            if r[0] <= x <= r[2] and r[1] <= y <= r[3]:
                d = abs(x - h['alt'][0]) + abs(y - h['alt'][1])
                if best is None or d < best[0]: best = (d, h)
        if best and (best[1]['dx'] or best[1]['dy']): return (round(x + best[1]['dx'], 3), round(y + best[1]['dy'], 3))
        return None

    # 2) Objekte der Region
    neue_koerper = []
    for h in haeuser:
        o = nach_id[h['id']]; neue_koerper.append(koerper(o, *h['neu']))
    neu_haeuser = [n for n in plan.get('neu', []) if bib.get(n['objekt'], {}).get('kategorie') == 'gebaeude']
    for n in neu_haeuser: neue_koerper.append(koerper(n))
    wege = set()
    for (x0, y0, x1, y1, z) in plan['wege']:
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1): wege.add((x, y))
    def belegt(x, y, rand=0.6):
        return any(k[0] - rand <= x <= k[2] + rand and k[1] - rand <= y <= k[3] + rand for k in neue_koerper)
    ring = plan.get('innen') or (0, 0, 10**6, 10**6)
    bleibt = []; weg_n = 0; verlegt = 0
    for o in objekte:
        kat = bib.get(o['objekt'], {}).get('kategorie')
        z = ziel(o['x'], o['y']) if kat != 'bewuchs' and not o['id'].startswith('wl_') else None
        if o['id'] in plan['haeuser']: z = plan['haeuser'][o['id']]
        if z: o['x'], o['y'] = z; verlegt += 1; bleibt.append(o); continue
        innen = ring[0] <= o['x'] <= ring[2] and ring[1] <= o['y'] <= ring[3]
        if innen and kat in ('bewuchs', 'kleinteil') and o['id'] not in plan.get('fest', ()) and (belegt(o['x'], o['y'], 2.2 if kat == 'bewuchs' and bib[o['objekt']].get('groesse', [0, 0])[1] > 300 else 0.6) or ((kat == 'bewuchs' or o['id'].startswith('ort_d_')) and (int(o['x']), int(o['y'])) in wege)):
            weg_n += 1; continue
        bleibt.append(o)
    bleibt = [o for o in bleibt if not any(o['id'].startswith(a) and b in o['objekt'] for a, b in plan.get('entfernen', []))]
    vorhanden = {o['id'] for o in bleibt}
    for n in plan.get('neu', []):
        if n['id'] not in vorhanden: bleibt.append(dict(n))
    if plan.get('wall'):
        wp = os.path.join(WELT, 'waelle.json'); W = lade(wp)
        for w in W:
            if w['ort'] == plan['wall']['ort']:
                w['ring'][3] = plan['wall']['ring_y1']
                for t in w['tore']:
                    if t['y'] == plan['wall']['tor_y'][0]: t['y'] = plan['wall']['tor_y'][1]
        schreibe(wp, W)
    open(os.path.join(reg, 'objekte.json'), 'w', encoding='utf8').write('[\n' + ',\n'.join(' ' + json.dumps(o, ensure_ascii=False, separators=(',', ':')) for o in bleibt) + '\n]\n')

    # 3) spiel.json (Figuren, Bedienpunkte, Sperren)
    sp_p = os.path.join(reg, 'spiel.json'); sp = lade(sp_p); n_sp = 0
    def gehe(d):
        nonlocal n_sp
        if isinstance(d, dict):
            if isinstance(d.get('x'), (int, float)) and isinstance(d.get('y'), (int, float)):
                z = ziel(d['x'], d['y'])
                if z: d['x'], d['y'] = z; n_sp += 1
            if all(isinstance(d.get(k), (int, float)) for k in ('x0', 'y0', 'x1', 'y1')):
                z = ziel((d['x0'] + d['x1']) / 2, (d['y0'] + d['y1']) / 2)
                if z:
                    dx = z[0] - (d['x0'] + d['x1']) / 2; dy = z[1] - (d['y0'] + d['y1']) / 2
                    d['x0'] += dx; d['x1'] += dx; d['y0'] += dy; d['y1'] += dy; n_sp += 1
            for v in d.values(): gehe(v)
        elif isinstance(d, list):
            for v in d: gehe(v)
    gehe(sp); schreibe(sp_p, sp)

    # 4) Gelände: alte Wege im Ort zu Wiese, neue Wege malen, Boden unter Häusern frei
    gp = os.path.join(reg, 'gelaende.txt'); g = [list(l) for l in open(gp, encoding='utf8').read().split('\n')]
    for (x0, y0, x1, y1, von, nach, ausser) in plan.get('wege_weg', []):   # alte Wege gezielt tilgen (z. B. zu Sand), 'ausser'-Rechtecke bleiben
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if g[y][x] in von and not any(a <= x <= c and b <= y <= e for a, b, c, e in ausser): g[y][x] = nach
    if plan.get('innen'):
        for y in range(ring[1], ring[3] + 1):
            for x in range(ring[0], ring[2] + 1):
                if g[y][x] in WEG: g[y][x] = '.'
    nur = plan.get('wege_nur_auf')      # Wege nur auf diese Bodenzeichen malen (Wasser, Platz und Moor bleiben)
    for k in neue_koerper:
        for y in range(int(k[1]) - 1, int(k[3]) + 2):
            for x in range(int(k[0]) - 1, int(k[2]) + 2):
                if g[y][x] in 'fw' and not nur: g[y][x] = '.'
                elif nur and g[y][x] == 'f': g[y][x] = '.'
    for (x0, y0, x1, y1, z) in plan['wege']:
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if not nur or g[y][x] in nur: g[y][x] = z
    for h in haeuser + [dict(id=None, neu=(n['x'], n['y']), o=n) for n in neu_haeuser]:       # Türschwelle bis zur Straße
        o = h.get('o') or nach_id[h['id']]
        for t in bib[o['objekt']].get('tueren', []):
            tx, ty = int(h['neu'][0] + t['x']), int(h['neu'][1] + 0.6)
            for y in range(ty, ty + 3):
                if g[y][tx] in WEG or (nur and g[y][tx] not in nur): break
                g[y][tx] = plan.get('schwelle', 'e')
    open(gp, 'w', encoding='utf8').write('\n'.join(''.join(l) for l in g))

    # 5) feste Weltkoordinaten in shared/, server/, welt/ nachziehen
    def zielw(x, y):
        z = ziel(x - X0, y - Y0)
        return (round(z[0] + X0, 3), round(z[1] + Y0, 3)) if z else None
    def zahl(v): return str(int(v)) if float(v).is_integer() else str(v)
    n_txt = 0
    for p in sorted(glob.glob(os.path.join(RT, 'shared', '*.ts')) + glob.glob(os.path.join(RT, 'server', 'src', '*.ts'))):
        if os.path.basename(p) == 'weltzonen.ts': continue
        s = open(p, encoding='utf8').read(); alt = s
        def e1(m):
            nonlocal n_txt
            z = zielw(float(m.group(2)), float(m.group(4)))
            if not z: return m.group(0)
            n_txt += 1; return f"{m.group(1)}{zahl(z[0])}{m.group(3)}{zahl(z[1])}"
        s = re.sub(r'(\bx: ?)(6[0-9]{3}(?:\.[0-9]+)?)(, ?y: ?)(6[0-9]{3}(?:\.[0-9]+)?)', e1, s)
        s = re.sub(r'(\[)(6[0-9]{3}(?:\.[0-9]+)?)(, ?)(6[0-9]{3}(?:\.[0-9]+)?)(?=\])', e1, s)
        if s != alt: open(p, 'w', encoding='utf8').write(s); print('  Text:', os.path.relpath(p, RT))
    n_js = 0
    for p in sorted(glob.glob(os.path.join(WELT, '*.json')) + glob.glob(os.path.join(RT, 'shared', '*.json'))):
        if os.path.basename(p) in ('waelle.json',): continue
        roh = open(p, encoding='utf8').read()
        try: d = json.loads(roh)
        except Exception: continue
        c = [0]
        def gw(d):
            if isinstance(d, dict):
                if isinstance(d.get('x'), (int, float)) and isinstance(d.get('y'), (int, float)):
                    z = zielw(d['x'], d['y'])
                    if z: d['x'], d['y'] = z; c[0] += 1
                for v in d.values(): gw(v)
            elif isinstance(d, list):
                if len(d) == 2 and all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in d):
                    z = zielw(d[0], d[1])
                    if z: d[0], d[1] = z; c[0] += 1
                else:
                    for v in d: gw(v)
        gw(d)
        if c[0]:
            n_js += c[0]; ein = 1 if roh.startswith('{\n "') or roh.startswith('[\n {') else 2 if '\n  ' in roh[:40] else None
            open(p, 'w', encoding='utf8').write(json.dumps(d, ensure_ascii=False, indent=ein) + '\n'); print('  JSON:', os.path.relpath(p, RT), c[0])
    print(f'{ort}: {len(haeuser)} Häuser gestellt, {verlegt} Objekte mitgewandert, {weg_n} Bäume/Kleinteile im Weg entfernt, {n_sp} Punkte in spiel.json, {n_txt} Koordinaten in Texten, {n_js} in JSON')

if __name__ == '__main__':
    if '--plaene' in sys.argv:      # zusätzliche Pläne aus einer JSON-Datei (hoefe_ordnen.py)
        for k, v in json.load(open(sys.argv[sys.argv.index('--plaene') + 1])).items():
            v['haeuser'] = {i: tuple(q) for i, q in v['haeuser'].items()}; v['wege'] = [tuple(q) for q in v['wege']]; PLAENE[k] = v
    main(sys.argv[1])
