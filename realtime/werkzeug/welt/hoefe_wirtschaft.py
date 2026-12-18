"""
Hof-Wirtschaft (Nutzer 10.12.: „ein Gehöft soll entweder ein Feld haben mit Hanf oder Flachs oder ein Kuhgehege“).

Jedes Gehöft (welt/ortsnamen.json, art „Gehöft“) der genannten Regionen bekommt neben dem Hof ein
umzäuntes Stück von 12 × 8 Feldern: einen Acker mit 8 Flachs- oder Hanfpflanzen oder ein Gehege mit 3 Kühen.
Die Art wechselt reihum (Flachs, Hanf, Kühe); steht schon eine Kuh am Hof, wird es ein Gehege und die Kuh zieht ein.
Ergebnis: Zaun/Deko in objekte.json, Acker in gelaende.txt, Pflanzen in shared/hof_pflanzen.json (liest shared/handwerk.ts),
Kühe in welt/lager.json (streutiere), Protokoll in welt/hoefe_wirtschaft.json (ein Hof wird nur einmal bebaut).

  python3 werkzeug/welt/hoefe_wirtschaft.py [--trocken] <xmax> <region> [<region> …]
"""
import json, math, os, re, sys

W = os.path.join(os.path.dirname(__file__), '..', '..', 'welt')
SH = os.path.join(W, '..', 'shared')
BODEN = set('.,vgtauyTlL')   # u, y: Wüstensand; T: fahle Heide der Hochlande; l, L: Lehm der Leeren Weiten
B, H = 12, 8
AUS = {'Heckenhof': 'hat schon Flachs und Hanf', 'Spukhof': 'verlassener Hof'}


def slug(n):
    for a, b in (('ä', 'ae'), ('ö', 'oe'), ('ü', 'ue'), ('ß', 'ss')): n = n.lower().replace(a, b)
    return re.sub(r'[^a-z0-9]+', '_', n).strip('_')


def main():
    arg = [a for a in sys.argv[1:] if a != '--trocken']; trocken = '--trocken' in sys.argv
    xmax = float(arg[0]); regionen = arg[1:]
    orte = [o for o in json.load(open(f'{W}/ortsnamen.json'))['orte'] if o['art'] == 'Gehöft']
    plaene = {p['id']: p for p in json.load(open(f'{W}/bibliothek/bauplaene.json'))['bauplaene']}
    lager_s = open(f'{W}/lager.json').read(); lager = json.loads(lager_s)
    gp = json.load(open(f'{W}/gegnerplaetze.json'))['plaetze']
    pf_datei = f'{SH}/hof_pflanzen.json'; pflanzen = json.load(open(pf_datei)) if os.path.exists(pf_datei) else []
    pr_datei = f'{W}/hoefe_wirtschaft.json'; prot = json.load(open(pr_datei)) if os.path.exists(pr_datei) else {'hinweis': 'Hof-Wirtschaft: welches Gehöft Acker (flachs/hanf) oder Kuhgehege hat; erzeugt von werkzeug/welt/hoefe_wirtschaft.py', 'hoefe': {}}
    reihum = ['flachs', 'hanf', 'kuh']; nr = len(prot['hoefe'])
    for r in regionen:
        d = f'{W}/regionen/{r}/'; R = json.load(open(d + 'region.json')); ox, oy = R['ursprung'][0] * 32, R['ursprung'][1] * 32
        g = [list(l) for l in open(d + 'gelaende.txt').read().split('\n')]; gb, gh = len(g[0]), len(g)
        zeilen = open(d + 'objekte.json').read().split('\n'); objs = json.loads('\n'.join(zeilen))
        sp = json.load(open(d + 'spiel.json')); punkte = [(q['x'], q['y']) for k in ('figuren', 'interaktionen', 'eingaenge', 'tueren') for q in sp.get(k, []) if isinstance(q, dict) and 'x' in q]
        koerper = []   # gesperrte Rechtecke der Gebäude (mit Vorplatz)
        for o in objs:
            p = plaene.get(o['objekt'])
            if p:
                for k in p['koerper']: koerper.append((o['x'] + k['x'] - 1.5, o['y'] - k['d'] - k['t'] - 1.5, o['x'] + k['x'] + k['b'] + 1.5, o['y'] - k['d'] + 3.5))
        neu, weg = [], set()
        for h in sorted(orte, key=lambda o: o['name']):
            hx, hy = h['x'] - ox, h['y'] - oy
            if not (0 <= hx < gb and 0 <= hy < gh) or h['x'] >= xmax or h['name'] in prot['hoefe'] or h['name'] in AUS: continue
            kuh_da = [t for t in lager['streutiere'] if t['art'] == 'kuh' and math.hypot(t['x'] - h['x'], t['y'] - h['y']) < 45
                      and not any(q['art'] == 'kuh' and q['x'] <= t['x'] <= q['x'] + q['b'] and q['y'] <= t['y'] <= q['y'] + q['h'] for q in prot['hoefe'].values())]   # Kühe aus dem Gehege des Nachbarhofs bleiben dort
            best = None
            for boden, weit, gpab in ((BODEN, 22, 14), (BODEN | set('fj'), 26, 11)):   # 2. Versuch: Waldrand roden, etwas weiter weg
                if best: break
                for ry in range(int(hy) - 26, int(hy) + 20):
                    for rx in range(int(hx) - 28, int(hx) + 18):
                        if rx < 3 or ry < 3 or rx + B > gb - 3 or ry + H > gh - 3: continue
                        cx, cy = rx + B / 2, ry + H / 2; dist = math.hypot(cx - hx, cy - hy)
                        if dist > weit or (best and dist >= best[0]): continue
                        if any(g[y][x] not in boden for y in range(ry - 2, ry + H + 2) for x in range(rx - 2, rx + B + 2)): continue
                        if any(a < rx + B + 1 and c > rx - 1 and b < ry + H + 1 and e > ry - 1 for a, b, c, e in koerper): continue
                        if any(rx - 2 <= o['x'] <= rx + B + 2 and ry - 2 <= o['y'] <= ry + H + 2 and not o['objekt'].startswith(('stil_', 'wald_baum')) for o in objs): continue
                        if any(rx - 3 <= x <= rx + B + 3 and ry - 3 <= y <= ry + H + 3 for x, y in punkte): continue
                        wx, wy = cx + ox, cy + oy
                        if any(math.hypot(p['x'] - wx, p['y'] - wy) < gpab for p in gp): continue
                        if any(math.hypot(l['x'] - wx, l['y'] - wy) < 30 for l in lager['lager'] if 'x' in l): continue
                        if any(t['art'] != 'kuh' and math.hypot(t['x'] - wx, t['y'] - wy) < 16 for t in lager['streutiere']): continue
                        best = (dist, rx, ry)
            if not best: print(f'  {h["name"]} ({r}): kein freier Platz'); continue
            _, rx, ry = best
            art = 'kuh' if kuh_da else reihum[nr % 3]; nr += 1
            s = slug(h['name']); n = 0
            for y in range(ry - 1, ry + H + 1):   # gerodeter Waldrand wird Wiese
                for x in range(rx - 1, rx + B + 1):
                    if g[y][x] in 'fj': g[y][x] = '.'
            for o in objs:   # Bäume/Büsche auf der Fläche weichen
                if rx - 1 <= o['x'] <= rx + B + 1 and ry - 1 <= o['y'] <= ry + H + 1: weg.add(o['id'])
            tor = rx + 5.5 if (ry + H / 2) < hy else None   # Lücke zum Hof hin: unten, sonst oben
            for x in [rx + 1.5 + 2 * i for i in range(B // 2 - 0)][:B // 2]:
                for y, seite in ((ry + 0.5, 'o'), (ry + H - 0.5, 'u')):
                    if x == (rx + 5.5) and ((seite == 'u') == (tor is not None)): continue
                    neu.append({'id': f'hw_{s}_z{n}', 'objekt': 'dorf_zaun_01', 'x': x, 'y': y}); n += 1
            for y in [ry + 1.5 + 2 * i for i in range((H - 2) // 2)]:
                for x in (rx + 0.5, rx + B - 0.5):
                    neu.append({'id': f'hw_{s}_z{n}', 'objekt': 'dorf_zaun_01', 'x': x, 'y': y}); n += 1
            if art == 'kuh':
                for t in kuh_da: lager['streutiere'].remove(t)
                for dx, dy in ((3, 3), (6, 5), (9, 3)): lager['streutiere'].append({'x': rx + dx + ox, 'y': ry + dy + oy, 'art': 'kuh'})
                neu.append({'id': f'hw_{s}_heu', 'objekt': 'wegrand_heuhaufen', 'x': rx + 10, 'y': ry + 6.4})
                neu.append({'id': f'hw_{s}_ballen', 'objekt': 'dorf_heuballen_01', 'x': rx + 2, 'y': ry + 6.4})
            else:
                for y in range(ry + 1, ry + H - 1):
                    for x in range(rx + 1, rx + B - 1): g[y][x] = 'a'
                i = 0
                for py in (ry + 2.5, ry + 5.5):
                    for px in (rx + 2.5, rx + 4.5, rx + 6.5, rx + 8.5):
                        i += 1; pflanzen.append({'id': f'{art}_{s}_{i}', 'art': art, 'x': px + ox, 'y': py + oy})
                neu.append({'id': f'hw_{s}_scheuche', 'objekt': 'sueden_vogelscheuche', 'x': rx + 10.3, 'y': ry + 4.2})
            prot['hoefe'][h['name']] = {'art': art, 'region': r, 'x': rx + ox, 'y': ry + oy, 'b': B, 'h': H}
            print(f'  {h["name"]} ({r}): {art} bei {rx + ox}|{ry + oy}, {best[0]:.0f} Felder vom Hof' + (f', {len(kuh_da)} Kuh zieht ein' if kuh_da and art == "kuh" else ''))
        if trocken or not neu: continue
        aus = [l for l in zeilen if not ((m := re.search(r'"id": ?"([^"]+)"', l)) and m.group(1) in weg)]
        ende = max(i for i, l in enumerate(aus) if l.strip().startswith('{'))
        aus[ende] = aus[ende].rstrip().rstrip(',') + ','
        zus = [' ' * (len(aus[ende]) - len(aus[ende].lstrip())) + json.dumps(o, ensure_ascii=False) + ',' for o in neu]; zus[-1] = zus[-1][:-1]
        aus[ende + 1:ende + 1] = zus
        json.loads('\n'.join(aus)); open(d + 'objekte.json', 'w').write('\n'.join(aus))
        open(d + 'gelaende.txt', 'w').write('\n'.join(''.join(l) for l in g))
    if trocken: return
    open(pf_datei, 'w').write('[\n' + ',\n'.join(' ' + json.dumps(p, ensure_ascii=False) for p in pflanzen) + '\n]\n')
    open(pr_datei, 'w').write(json.dumps(prot, ensure_ascii=False, indent=1) + '\n')
    lager_neu = json.dumps(lager, ensure_ascii=False, indent=0)
    open(f'{W}/lager.json', 'w').write(lager_neu + ('\n' if lager_s.endswith('\n') else ''))


main()
