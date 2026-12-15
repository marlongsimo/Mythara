"""
Holzbrücken und Stege aus dem Brückenbaukasten (Julian, 15.12.: „mit der kurzen Brücke verbessern“).

Bisher stand jede dorf_bruecke_01 (6,4 m, Ost–West) für sich: Stege ins Wasser endeten mit einem
Brückenkopf mitten im Wasser, Ketten (Molen, Stege) hatten an jedem Stoß zwei Köpfe und Lücken.
Dieses Werkzeug fasst Brücken in derselben Zeile mit 6–7,6 m Abstand zu Ketten zusammen, legt
die Glieder auf genau 6,4 m (das Glied am Ufer bleibt stehen) und wählt je Glied die Art:

  beide Enden an Land:   einzeln dorf_bruecke_01, sonst bruecke_holz_anfang_w … _mitte … _anfang_o
  ein Ende im Wasser:    Steg ohne Geländer, Kopf am Ufer, Stegende mit Dalben im Wasser
                         (steg_holz_kurz_w/_o, steg_holz_anfang_w/_o, steg_holz_mitte, steg_holz_ende_w/_o)
  _w / _o: Ufer im Westen / Osten.

Aufruf:  python3 werkzeug/welt/bruecken_ketten.py [--trocken]
"""
import json, os, re, sys

WELT = os.path.join(os.path.dirname(__file__), '..', '..', 'welt')
WASSER = set('~woM')
LAENGE = 6.4
trocken = '--trocken' in sys.argv


def zeichen(g, x, y):
    x, y = int(x), int(y)
    return g[y][x] if 0 <= y < len(g) and 0 <= x < len(g[y]) else '#'


def ufer(g, x, y, richtung):
    """Liegt hinter dem Ende (x) in Richtung -1/+1 Land? Prüft bis 4 Felder auf der Brückenachse."""
    return any(zeichen(g, x + richtung * d, y) not in WASSER for d in (0.6, 1.6, 2.6, 3.6))


aenderungen = []
for r in sorted(os.listdir(os.path.join(WELT, 'regionen'))):
    pf = os.path.join(WELT, 'regionen', r, 'objekte.json')
    if not os.path.exists(pf):
        continue
    O = json.load(open(pf))
    g = open(os.path.join(WELT, 'regionen', r, 'gelaende.txt')).read().split('\n')
    B = sorted([o for o in O if o['objekt'] == 'dorf_bruecke_01'], key=lambda o: (round(o['y'], 1), o['x']))
    ketten = []
    for o in B:
        k = ketten[-1] if ketten else None
        if k and abs(k[-1]['y'] - o['y']) < 0.05 and 6.0 <= o['x'] - k[-1]['x'] <= 7.6:
            k.append(o)
        else:
            ketten.append([o])
    for k in ketten:
        cy = k[0]['y'] - 1.3
        west = ufer(g, k[0]['x'] - 3.2, cy, -1)
        ost = ufer(g, k[-1]['x'] + 3.2, cy, 1)
        n = len(k)
        # Abstand 6,4 m: vom Ufer aus (bei Ufer Ost von Osten her)
        if n > 1:
            if west or not ost:
                for i in range(1, n):
                    k[i]['x'] = round(k[0]['x'] + i * LAENGE, 2)
            else:
                for i in range(n - 2, -1, -1):
                    k[i]['x'] = round(k[-1]['x'] - (n - 1 - i) * LAENGE, 2)
        for i, o in enumerate(k):
            erst, letzt = i == 0, i == n - 1
            if west and ost:
                art = 'dorf_bruecke_01' if n == 1 else 'bruecke_holz_anfang_w' if erst else 'bruecke_holz_anfang_o' if letzt else 'bruecke_holz_mitte'
            elif west:
                art = 'steg_holz_kurz_w' if n == 1 else 'steg_holz_anfang_w' if erst else 'steg_holz_ende_w' if letzt else 'steg_holz_mitte'
            elif ost:
                art = 'steg_holz_kurz_o' if n == 1 else 'steg_holz_ende_o' if erst else 'steg_holz_anfang_o' if letzt else 'steg_holz_mitte'
            else:
                art = 'steg_holz_mitte'
            if art != o['objekt']:
                aenderungen.append((r, o['id'], o['objekt'], art, o['x']))
                o['objekt'] = art
    if not trocken:  # Zeilenformat der Datei behalten: nur die Zeilen der Glieder ändern
        neu = {o['id']: o for o in B}
        zeilen = open(pf).read().split('\n')
        for i, z in enumerate(zeilen):
            m = re.search(r'"id": ?"([^"]+)"', z)
            if m and m.group(1) in neu:
                o = neu[m.group(1)]
                z = re.sub(r'"objekt": ?"[^"]+"', '"objekt":"%s"' % o['objekt'], z)
                zeilen[i] = re.sub(r'"x": ?[-0-9.]+', '"x":%s' % o['x'], z)
        open(pf, 'w').write('\n'.join(zeilen))
        json.load(open(pf))
for a in aenderungen:
    print(*a)
print(len(aenderungen), 'Glieder geändert')
