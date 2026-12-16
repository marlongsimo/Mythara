"""
Sandwaage (Großmarkt, Nutzer 16.12.: Platz nordöstlich von Glutbrunn in den Dünen, ca. 7240|6668; Konzept doku/konzepte/handelskontor.md
und handelskontor-gebaeude.md): kleine Karawanen-Raststätte mit dem Handelskontor (Kuppel, Haus-Generator) in der Mitte.

Setzt in Weltfeldern (Gebiet fl_216_198):
  - Kontor (sandwaage_kontor_01, Eingang Süd), davor ein gepflasterter Platz mit Ziehbrunnen, Bank (West), Gasthaus (Ost),
    drei Marktstände, Karawanenhof mit Stellplatz, Zelte; Splitterstein vor dem Westtor an der Karawanenstraße
  - ebnet die Dünen im Ring (Höhen weich auf die mittlere Höhe), räumt Büsche und Steine, malt Platz (p) und Straße (e)
  - Name „Sandwaage“ (ortsnamen.json, Art Dorf) und einen Ruhekreis (gegnerplaetze.json: ausnahmen), Gegnerplätze im Kreis rücken hinaus
Den Sandsteinwall mit zwei Toren setzt waelle.py (Eintrag „Sandwaage“ in welt/waelle.json).

  python3 werkzeug/welt/sandwaage.py [--entfernen]      (im Ordner realtime; danach waelle.py und bauen.mjs fl_216_198)
Wiederholbar: alle Objekte heißen „sw_…“ und werden vorher entfernt; Höhen und Boden werden nur im Ring verändert.
"""
import json, math, os, re, sys

RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W = os.path.join(RT, 'welt')
REG = 'fl_216_198'; D = os.path.join(W, 'regionen', REG)
R = json.load(open(os.path.join(D, 'region.json'))); OX, OY = R['ursprung'][0] * 32, R['ursprung'][1] * 32
BREITE, HOEHE = R['chunks'][0] * 32, R['chunks'][1] * 32

NAME = 'Sandwaage'; MITTE = (7240, 6664); RUHE_R = 46
RING = (7206, 6630, 7276, 6696)          # wie in waelle.json
PLATZ = (7226, 6653, 7254, 6677)         # gepflastert
# Straße: Westtor → Platz, Platz → Osttor (die Karawanenstraße läuft von Südwest nach Nordost durch die Siedlung)
STRASSE = [((7190, 6684), (7206, 6680)), ((7206, 6680), (7226, 6676)), ((7254, 6656), (7276, 6656)), ((7276, 6656), (7288, 6652))]

# (id, objekt, x, y, dreh) – x, y in Weltfeldern (Fußpunkt); dreh wie in den Gebieten (270: Tür nach Osten, 90: Tür nach Westen)
OBJEKTE = [
    ('sw_kontor', 'sandwaage_kontor_01', 7240, 6641, 0),   # Fuß = Mitte unter der Kuppel (Modell des Nutzers)
    ('sw_bankkiste', 'steinhag_bankkiste', 7230, 6639.5, 0),   # Bankkiste im westlichen Lagerflügel des Kontors (Nutzer 16.12.); Stehplatz in stationen_orte.json
    ('sw_brunnen', 'ocker_ziehbrunnen', 7240, 6665, 0),
    ('sw_bank', 'wueste_bank_01', 7223, 6668, 270),
    ('sw_gasthaus', 'wueste_taverne_01', 7257, 6667, 90),
    ('sw_stand_1', 'dorf_marktstand_01', 7231, 6674.5, 0),
    ('sw_stand_2', 'dorf_marktstand_03', 7249, 6674.5, 0),
    ('sw_stand_3', 'dorf_marktstand_02', 7229.5, 6658, 90),
    ('sw_karawanenhof', 'ocker_karawanenhof_01', 7265, 6647, 0),
    ('sw_zelt_1', 'ocker_zelt_gross', 7214, 6636, 0),
    ('sw_zelt_2', 'ocker_zelt_rund', 7215, 6645, 0),
    ('sw_zelt_3', 'ocker_zelt_rund', 7221, 6638, 0),
    ('sw_zelt_4', 'ocker_zelt_gross', 7222, 6689, 0),
    ('sw_zelt_5', 'ocker_zelt_rund', 7258, 6688, 0),
    ('sw_zelt_6', 'ocker_zelt_rund', 7266, 6684, 0),
    ('sw_splitterstein', 'splitterstein', 7195, 6683, 0),
]
WEG_ZEICHEN = 'e'; PLATZ_ZEICHEN = 'p'


def schreibe_obj(obj):
    with open(os.path.join(D, 'objekte.json'), 'w', encoding='utf8') as f:
        f.write('[\n' + ',\n'.join(' ' + json.dumps(q, ensure_ascii=False, separators=(',', ':')) for q in obj) + ('\n' if obj else '') + ']\n')


def main():
    entfernen = '--entfernen' in sys.argv
    bib = {o['id']: o for o in json.load(open(os.path.join(W, 'bibliothek', 'objekte.json')))['objekte']}
    obj = [o for o in json.load(open(os.path.join(D, 'objekte.json'))) if not str(o.get('id', '')).startswith('sw_')]
    if entfernen:
        schreibe_obj(obj); print('Sandwaage: Objekte entfernt (Boden, Höhen, Name bitte über git zurücknehmen)'); return
    x0, y0, x1, y1 = RING
    im_ring = lambda x, y, m=0: x0 - m <= x <= x1 + m and y0 - m <= y <= y1 + m
    # Bewuchs, Steine und Kleinteile im Ring (und 2 Felder davor) räumen
    vorher = len(obj)
    obj = [o for o in obj if not (im_ring(OX + o['x'], OY + o['y'], 2) and (bib.get(o.get('objekt')) or {}).get('kategorie') in ('bewuchs', 'kleinteil', 'fels', 'deko', None))]
    obj = [o for o in obj if not (math.hypot(OX + o['x'] - 7195, OY + o['y'] - 6683) < 4)]   # Platz für den Splitterstein
    geraeumt = vorher - len(obj)
    for i, ob, x, y, dreh in OBJEKTE:
        assert ob in bib, ob
        o = {'id': i, 'objekt': ob, 'x': round(x - OX, 2), 'y': round(y - OY, 2)}
        if dreh: o['dreh'] = dreh
        obj.append(o)
    schreibe_obj(obj)

    # Boden: Platz pflastern, Straße malen (zwei Felder breit)
    g = [list(l) for l in open(os.path.join(D, 'gelaende.txt')).read().split('\n')]
    def setz(x, y, ch):
        lx, ly = int(x - OX), int(y - OY)
        if 0 <= ly < len(g) and 0 <= lx < len(g[ly]) and g[ly][lx] not in '~w': g[ly][lx] = ch
    # alte Pfade im Ort und bis 4 Felder vor dem Wall zu Sand: nur die Karawanenstraße führt durch zwei Tore (Nutzer: Wall mit zwei Toren);
    # kleine Pfade draußen enden so vor dem Wall und bekommen kein eigenes Tor
    for y in range(y0 - 4, y1 + 5):
        for x in range(x0 - 4, x1 + 5):
            lx, ly = x - OX, y - OY
            if 0 <= ly < len(g) and 0 <= lx < len(g[ly]) and g[ly][lx] in 'ekp': g[ly][lx] = 'u'
    for y in range(PLATZ[1], PLATZ[3]):
        for x in range(PLATZ[0], PLATZ[2]):
            setz(x, y, PLATZ_ZEICHEN)
    for (ax, ay), (bx, by) in STRASSE:
        n = int(max(abs(bx - ax), abs(by - ay)) * 2) + 1
        for k in range(n + 1):
            t = k / n; x, y = ax + (bx - ax) * t, ay + (by - ay) * t
            for dx in (-1, 0):
                for dy in (-1, 0):
                    setz(x + dx, y + dy, WEG_ZEICHEN)
    open(os.path.join(D, 'gelaende.txt'), 'w').write('\n'.join(''.join(l) for l in g))

    # Höhen: im Ring eben (mittlere Höhe), 8 Felder Übergang nach außen
    hp = os.path.join(D, 'hoehen.json'); H = json.load(open(hp)); v = H['werte']; WB = BREITE + 1
    innen = [v[(y - OY) * WB + (x - OX)] for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]
    ziel = round(sum(innen) / len(innen))
    UE = 8
    for y in range(y0 - UE, y1 + UE + 1):
        for x in range(x0 - UE, x1 + UE + 1):
            dx = max(x0 - x, 0, x - x1); dy = max(y0 - y, 0, y - y1); d = math.hypot(dx, dy)
            if d >= UE: continue
            i = (y - OY) * WB + (x - OX)
            w = 1.0 if d == 0 else 0.5 - 0.5 * math.cos(math.pi * (1 - d / UE))   # weich auslaufen
            v[i] = round(v[i] * (1 - w) + ziel * w)
    open(hp, 'w').write(json.dumps(H, separators=(',', ':')))   # Format wie vorher: eine Zeile, ASCII

    # Name und Ruhekreis (Format wie siedeln.py)
    p = os.path.join(W, 'ortsnamen.json'); s = open(p).read()
    if not any(o['name'] == NAME for o in json.loads(s)['orte']):
        add = ',\n  {\n   "name": "%s",\n   "art": "%s",\n   "x": %s,\n   "y": %s\n  }' % (NAME, 'Dorf', MITTE[0], MITTE[1])
        i = s.rindex('  }\n ]'); s = s[:i + 3] + add + s[i + 3:]; json.loads(s); open(p, 'w').write(s)
    p = os.path.join(W, 'gegnerplaetze.json'); s = open(p).read(); G = json.loads(s)
    if not any(NAME in str(q.get('grund')) for q in G['ausnahmen']):
        add = ',\n  {\n   "x": %s,\n   "y": %s,\n   "r": %d,\n   "grund": "Dorf %s (Großmarkt)"\n  }' % (MITTE[0], MITTE[1], RUHE_R, NAME)
        i = s.rindex('  }\n ]'); s = s[:i + 3] + add + s[i + 3:]; G = json.loads(s)
    # Gegnerplätze im Ruhekreis nach außen schieben: auf festen Sand/Fels, nicht in den Kreisen anderer Orte, ≥ 3 Felder neben Wegen
    kreise = [(a['x'], a['y'], a['r']) for a in G['ausnahmen'] if 'x' in a and not str(a.get('grund', '')).startswith('Questkampf')]
    def zeichen(x, y):
        lx, ly = int(x - OX), int(y - OY)
        return g[ly][lx] if 0 <= ly < len(g) and 0 <= lx < len(g[ly]) else None
    def frei_gp(x, y):
        if any(math.hypot(x - a, y - b) <= r + 1.5 for a, b, r in kreise): return False
        if zeichen(x, y) not in set('uy.,g'): return False
        return not any(zeichen(x + dx, y + dy) in set('ekp') for dx in range(-3, 4) for dy in range(-3, 4))
    def suche(x, y, gut):
        w0 = math.atan2(y - MITTE[1], x - MITTE[0])
        for rad in range(0, 40, 2):
            for k in range(0, 24):
                w = w0 + (k // 2 + 1) * (math.pi / 12) * (1 if k % 2 else -1) if k else w0
                nx = round(MITTE[0] + (RUHE_R + 4 + rad) * math.cos(w)) + 0.5; ny = round(MITTE[1] + (RUHE_R + 4 + rad) * math.sin(w)) + 0.5
                if gut(nx, ny): return nx, ny
        return None
    n = 0
    for q in G['plaetze']:
        d = math.hypot(q['x'] - MITTE[0], q['y'] - MITTE[1])
        if d > RUHE_R + 2: continue
        z = suche(q['x'], q['y'], frei_gp)
        if not z: print('  kein freier Platz für', q['id']); continue
        nx, ny = z
        i = s.index('"' + q['id'] + '"'); j = s.index('}', i); blk = s[i:j]
        b2 = re.sub(r'("x":\s*)[0-9.]+', lambda m: m.group(1) + str(nx), blk, count=1); b2 = re.sub(r'("y":\s*)[0-9.]+', lambda m: m.group(1) + str(ny), b2, count=1)
        s = s[:i] + b2 + s[j:]; n += 1; print(f"  Gegnerplatz {q['id']} {q['x']}|{q['y']} -> {nx}|{ny}")
    json.loads(s); open(p, 'w').write(s)
    # Streutiere im Ruhekreis ebenso
    p = os.path.join(W, 'lager.json'); L = json.load(open(p)); m = 0
    for t in L['streutiere']:
        d = math.hypot(t['x'] - MITTE[0], t['y'] - MITTE[1])
        if d <= RUHE_R + 4:
            f = (RUHE_R + 8) / max(d, 1); t['x'], t['y'] = int(MITTE[0] + (t['x'] - MITTE[0]) * f), int(MITTE[1] + (t['y'] - MITTE[1]) * f); m += 1
    # Lager: ≥ 60 Felder von jedem Ort (Stadt, Dorf, Gehöft; Test welt-lager) und ≥ 12 vom Wall – zu nahe Lager rücken vom Ort weg
    O = json.load(open(os.path.join(W, 'ortsnamen.json')))
    orte = [(o['x'], o['y']) for o in O['orte'] if o['art'] in ('Stadt', 'Dorf')] + [tuple(gb['schrift']) for gb in O.get('gebiete', []) if gb.get('art') in ('Stadt', 'Dorf', 'Gehöft')]
    def frei_lager(x, y):
        if any(math.hypot(x - a, y - b) < 64 for a, b in orte): return False
        if x0 - 12 <= x <= x1 + 12 and y0 - 12 <= y <= y1 + 12: return False
        return zeichen(x, y) in set('uy.,g') and not any(zeichen(x + dx, y + dy) in set('ekp') for dx in range(-4, 5, 2) for dy in range(-4, 5, 2))
    for l in L['lager']:
        if 'x' in l and math.hypot(l['x'] - MITTE[0], l['y'] - MITTE[1]) < 62:
            z = suche(l['x'], l['y'], lambda a, b: frei_lager(a, b) and math.hypot(a - MITTE[0], b - MITTE[1]) >= 64)
            if z:
                print(f"  Lager {l['nr']} {l.get('name')} {l['x']}|{l['y']} -> {int(z[0])}|{int(z[1])}"); l['x'], l['y'] = int(z[0]), int(z[1]); m += 1
            else:
                print(f"  ACHTUNG Lager {l.get('name')} {l['x']}|{l['y']} nur {math.hypot(l['x'] - MITTE[0], l['y'] - MITTE[1]):.0f} Felder entfernt, kein freier Platz")
    if m: open(p, 'w').write(json.dumps(L, ensure_ascii=False, indent=0))
    print(f'Sandwaage: {len(OBJEKTE)} Objekte gesetzt, {geraeumt} Büsche/Steine geräumt, Boden eben auf {ziel / 100:.2f}, {n} Gegnerplätze abgerückt')


if __name__ == '__main__':
    main()
