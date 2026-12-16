"""
Palisaden automatisch schließen (Nutzer 16.12.: „Kann man Palisadenringe nicht automatisch schließen lassen?“; Wort des Nutzers 15.12.: alle Ringe mit Toren schließen,
Ein- und Ausgänge bleiben frei, Wände nie mit Lücken).

  python3 werkzeug/welt/palisaden_schliessen.py [--trocken]      (im Ordner realtime; danach bauen.mjs der Gebiete + drei.mjs)

Findet in allen Gebieten die freien Enden der Palisadenreihen (dorf_palisade_01/02, palisade_2m – Eckpfosten und Tore zählen als geschlossene Enden)
und schließt kleine Lücken bis GRENZE (2,2 m): an Ecken ein Eckpfosten (palisade_ecke) am Schnittpunkt beider Reihen, bei gerader Lücke ein auf die Lücke
gedehntes 2-m-Stück. Größere Lücken sind Ein- und Ausgänge (Tore, Wasser) und bleiben offen; sie werden nur gemeldet. Objekte heißen „pz_…“; wiederholbar
(vorhandene pz_ werden zuerst entfernt). Prüfung: test/welt-palisaden.test.mjs (keine freie Lücke unter GRENZE).
"""
import json, math, os, sys

RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W = os.path.join(RT, 'welt')
GRENZE = 2.2          # Lücken bis hierhin werden geschlossen, größere sind Ein- und Ausgänge
TOL_QUER = 0.6        # so weit dürfen zwei Reihen seitlich versetzt sein und gelten als eine Linie
REIHE = ('dorf_palisade_01', 'dorf_palisade_02', 'palisade_2m')
PFOSTEN = 'palisade_ecke'
ZU = ('palisade_ecke', 'palisade_tor_4m', 'palisade_tor_8m', 'wall_durchlass_palisade')


def lade():
    reg = {}
    for n in sorted(os.listdir(os.path.join(W, 'regionen'))):
        try:
            r = json.load(open(os.path.join(W, 'regionen', n, 'region.json')))
            o = json.load(open(os.path.join(W, 'regionen', n, 'objekte.json'), encoding='utf8'))
        except (OSError, ValueError):
            continue
        if r.get('ebene') or r.get('entwurf'):
            continue
        reg[n] = {'ox': r['ursprung'][0] * 32, 'oy': r['ursprung'][1] * 32, 'b': r['chunks'][0] * 32, 'h': r['chunks'][1] * 32, 'obj': o, 'neu': False}
    return reg


def schreibe(n, d):
    with open(os.path.join(W, 'regionen', n, 'objekte.json'), 'w', encoding='utf8') as f:
        f.write('[\n' + ',\n'.join(' ' + json.dumps(q, ensure_ascii=False, separators=(',', ':')) for q in d['obj']) + ('\n' if d['obj'] else '') + ']\n')


def region_bei(reg, x, y):
    """Gebiet, in dessen Rechteck der Punkt liegt (Rand: das erste, das ihn mit Spielraum 4 enthält)"""
    for n, d in reg.items():
        if d['ox'] <= x < d['ox'] + d['b'] and d['oy'] <= y < d['oy'] + d['h']:
            return n
    for n, d in reg.items():
        if d['ox'] - 4 <= x < d['ox'] + d['b'] + 4 and d['oy'] - 4 <= y < d['oy'] + d['h'] + 4:
            return n


def main():
    trocken = '--trocken' in sys.argv
    reg = lade()
    vorhanden = {(n, o['objekt'], round(d['ox'] + o['x'], 1), round(d['oy'] + o['y'], 1)) for n, d in reg.items() for o in d['obj'] if str(o.get('id', '')).startswith('pz_')}
    for n, d in reg.items():          # frühere Läufe zuerst entfernen
        k = [o for o in d['obj'] if not str(o.get('id', '')).startswith('pz_')]
        if len(k) != len(d['obj']): d['obj'] = k; d['neu'] = True
    teile = []
    for n, d in reg.items():
        for o in d['obj']:
            k = o['objekt']
            if k in REIHE:
                a = 0 if (o.get('dreh', 0) % 180) == 0 else 1           # 0: waagerecht (x), 1: senkrecht (y)
                y = d['oy'] + o['y'] - (0.35 if (k.startswith('dorf') and a == 0) else 0)   # waelle.py setzt Querstücke 0,35 tiefer
                teile.append({'x': d['ox'] + o['x'], 'y': y, 'a': a, 'reg': n, 'id': o['id']})
            elif k in ZU:
                a = 0 if (o.get('dreh', 0) % 180) == 0 else 1
                L = {'palisade_ecke': 0.35, 'palisade_tor_4m': 2.05, 'palisade_tor_8m': 4.05, 'wall_durchlass_palisade': 1.0}[k]
                teile.append({'x': d['ox'] + o['x'], 'y': d['oy'] + o['y'], 'a': a, 'reg': n, 'id': o['id'], 'zu': L})
    # Enden
    enden = []
    for t in teile:
        L = t.get('zu', 1.0)
        for s in (-1, 1):
            e = (t['x'] + s * L, t['y']) if t['a'] == 0 else (t['x'], t['y'] + s * L)
            enden.append({'p': e, 'a': t['a'], 't': t, 's': s})
    def frei(e):
        if e['t'].get('zu') and e['t']['id'].startswith(('palisade_tor', 'x')) and False:
            return False
        if 'zu' in e['t'] and e['t']['zu'] <= 0.35:     # Eckpfosten: Ende gilt als geschlossen
            return False
        return not any(f is not e and f['t'] is not e['t'] and math.hypot(f['p'][0] - e['p'][0], f['p'][1] - e['p'][1]) < 0.5 for f in enden) \
            and not any(t is not e['t'] and 'zu' in t and t['zu'] <= 0.35 and math.hypot(t['x'] - e['p'][0], t['y'] - e['p'][1]) < 0.9 for t in teile)
    offen = [e for e in enden if 'zu' not in e['t'] and frei(e)]
    print(f'{len(teile)} Teile, {len(offen)} freie Enden an Reihen')
    neu = []; erledigt = set(); gross = []
    pid = 0
    def setze(objekt, x, y, dreh=0, s=None):
        nonlocal pid
        n = region_bei(reg, x, y); d = reg[n]; pid += 1
        o = {'id': f'pz_{pid:03d}', 'objekt': objekt, 'x': round(x - d['ox'], 2), 'y': round(y - d['oy'], 2)}
        if dreh: o['dreh'] = dreh
        if s and abs(s - 1) > 0.02: o['s'] = round(s, 2)
        d['obj'].append(o); d['neu'] = True; neu.append((n, objekt, round(d['ox'] + o['x'], 1), round(d['oy'] + o['y'], 1)))
    for i, e in enumerate(offen):
        if i in erledigt: continue
        besser = None
        for j, f in enumerate(offen):
            if j <= i or j in erledigt or f['t'] is e['t']: continue
            dx, dy = f['p'][0] - e['p'][0], f['p'][1] - e['p'][1]; dist = math.hypot(dx, dy)
            if e['a'] == f['a']:      # gleiche Richtung: gerade Lücke (quer versetzt ≤ TOL)
                quer = abs(dy) if e['a'] == 0 else abs(dx); laengs = abs(dx) if e['a'] == 0 else abs(dy)
                if quer <= TOL_QUER and laengs <= GRENZE: cand = ('gerade', laengs)
                else: continue
            else:                      # Ecke: Schnittpunkt der beiden Achsen
                ex, ey = (f['p'][0], e['p'][1]) if e['a'] == 0 else (e['p'][0], f['p'][1])   # waagerechte Reihe von e läuft auf x, senkrechte von f auf y
                if e['a'] == 0: cx, cy = f['p'][0], e['p'][1]
                else: cx, cy = e['p'][0], f['p'][1]
                de = math.hypot(cx - e['p'][0], cy - e['p'][1]); df = math.hypot(cx - f['p'][0], cy - f['p'][1])
                if de <= GRENZE and df <= GRENZE: cand = ('ecke', max(de, df), cx, cy, de, df)
                else: continue
            if besser is None or cand[1] < besser[1][1]: besser = (j, cand)
        if besser is None:
            gross.append(e); continue
        j, c = besser; f = offen[j]; erledigt |= {i, j}
        if c[0] == 'gerade':
            mx, my = (e['p'][0] + f['p'][0]) / 2, (e['p'][1] + f['p'][1]) / 2
            if c[1] > 0.7: setze('palisade_2m', mx, my, 0 if e['a'] == 0 else 90, c[1] / 2)
            else: setze(PFOSTEN, mx, my)
        else:
            _, _, cx, cy, de, df = c
            setze(PFOSTEN, cx, cy)
            for q, dd in ((e, de), (f, df)):    # Beine zwischen Ende und Eckpfosten
                if dd > 0.7 + 0.35:
                    mx, my = (q['p'][0] + cx) / 2, (q['p'][1] + cy) / 2
                    setze('palisade_2m', mx, my, 0 if q['a'] == 0 else 90, (dd - 0.35) / 2)
    for n, o, x, y in neu: print(f'  {n}: {o} bei {x:.1f}|{y:.1f}')
    rest = [e for i, e in enumerate(offen) if i not in erledigt]
    if trocken: neu = [q for q in neu if q not in vorhanden]   # Probelauf: nur, was noch fehlt (schon gesetzte pz_-Stücke zählen nicht)
    print(f'{len(neu)} Stücke gesetzt; {len(rest)} freie Enden bleiben (Ein- und Ausgänge, Lücken > {GRENZE} m)')
    for e in rest[:60]: print(f"  offen: {e['t']['reg']} {e['p'][0]:.1f}|{e['p'][1]:.1f}")
    if not trocken:
        for n, d in reg.items():
            if d['neu']: schreibe(n, d)


if __name__ == '__main__':
    main()
