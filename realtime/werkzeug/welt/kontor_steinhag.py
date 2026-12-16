"""
Handelskontor bei Steinhag (Nutzer 16.12.: Wiese südlich der Stadtmauer, Mitte ca. 6995|5992, Eingang nach Norden zur Stadt, KEIN Südtor;
Modell des Nutzers, Eintrag steinhag_kontor_01 aus kontor_einsetzen.py).

Setzt in Weltfeldern (Gebiet fl_216_183):
  - das Kontor (Fuß = Mitte des Hauptbaus, Modell schaut schon nach Norden), die Bankkiste im westlichen Lagerflügel (Modell gedreht: Ostseite der Welt)
  - einen gepflasterten Vorplatz (p) vor der Vorhalle und einen Weg (e) zum Pfad am Westtor
  - räumt Bewuchs und Steine auf dem Platz, ebnet die Höhen, Ruhekreis „Handelskontor Steinhag“, rückt Gegnerplätze im Kreis hinaus
  - Stehplatz der Bankkiste in welt/stationen_orte.json (bankkisten.ws_steinhag_kontor_bankkiste – neue Stationen brauchen „ws_“); die Sandwaage-Kiste ebenso
Sammelstellen (Bäume am Weg, Kupfer und Eisen) und der Brunnen von Eisenborn bleiben.

  python3 werkzeug/welt/kontor_steinhag.py      (im Ordner realtime; danach bauen.mjs fl_216_183 fl_216_198, drei.mjs)
Wiederholbar: Objekte „sk_…“ werden vorher entfernt.
"""
import json, math, os, re

RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W = os.path.join(RT, 'welt')
REG = 'fl_216_183'; D = os.path.join(W, 'regionen', REG)
R = json.load(open(os.path.join(D, 'region.json'))); OX, OY = R['ursprung'][0] * 32, R['ursprung'][1] * 32; BREITE = R['chunks'][0] * 32
MITTE = (6995, 5992)                      # Mitte des Hauptbaus
FLAECHE = (6981, 5980, 7009, 6000)        # Kontor mit Flügeln und Vorhalle (x ±13,3, Vorhalle bis −11,5 nach Norden)
PLATZ = (6988, 5970, 7002, 5980)          # Vorplatz vor der Vorhalle (Abstand zu den Sammelstellen)
WEG = [((6995, 5970), (6992, 5962))]      # vom Vorplatz zum Pfad, der am Westtor beginnt
RUHE = (6995, 5985, 26)


def schreibe_obj(obj):
    with open(os.path.join(D, 'objekte.json'), 'w', encoding='utf8') as f:
        f.write('[\n' + ',\n'.join(' ' + json.dumps(q, ensure_ascii=False, separators=(',', ':')) for q in obj) + ('\n' if obj else '') + ']\n')


def main():
    bib = {o['id']: o for o in json.load(open(os.path.join(W, 'bibliothek', 'objekte.json')))['objekte']}
    e = bib['steinhag_kontor_01']; kiste = e['bankkiste']
    obj = [o for o in json.load(open(os.path.join(D, 'objekte.json'))) if not str(o.get('id', '')).startswith('sk_')]
    inn = lambda x, y, r, m=1: r[0] - m <= x <= r[2] + m and r[1] - m <= y <= r[3] + m
    vorher = len(obj)
    obj = [o for o in obj if not ((inn(OX + o['x'], OY + o['y'], FLAECHE) or inn(OX + o['x'], OY + o['y'], PLATZ)) and (bib.get(o['objekt']) or {}).get('kategorie') in ('bewuchs', 'fels', 'kleinteil', 'deko'))]
    def am_weg(x, y):   # Kleinteile auf dem neuen Weg (Heukarren am Pfad)
        return any(abs((by - ay) * (x - ax) - (bx - ax) * (y - ay)) / math.hypot(bx - ax, by - ay) < 2.5 and min(ay, by) - 2 <= y <= max(ay, by) + 2 for (ax, ay), (bx, by) in WEG)
    obj = [o for o in obj if not (am_weg(OX + o['x'], OY + o['y']) and (bib.get(o['objekt']) or {}).get('kategorie') in ('bewuchs', 'fels', 'kleinteil', 'deko', 'bauteil'))]
    geraeumt = vorher - len(obj)
    obj.append({'id': 'sk_kontor', 'objekt': 'steinhag_kontor_01', 'x': MITTE[0] - OX, 'y': MITTE[1] - OY})
    o = {'id': 'sk_bankkiste', 'objekt': 'steinhag_bankkiste', 'x': round(MITTE[0] + kiste['x'] - OX, 2), 'y': round(MITTE[1] + kiste['y'] - OY, 2)}
    if kiste['dreh']: o['dreh'] = kiste['dreh']
    obj.append(o)
    schreibe_obj(obj)

    g = [list(l) for l in open(os.path.join(D, 'gelaende.txt')).read().split('\n')]
    def setz(x, y, ch):
        lx, ly = int(x - OX), int(y - OY)
        if 0 <= ly < len(g) and 0 <= lx < len(g[ly]) and g[ly][lx] not in '~w': g[ly][lx] = ch
    for y in range(PLATZ[1], PLATZ[3]):
        for x in range(PLATZ[0], PLATZ[2]): setz(x, y, 'p')
    for (ax, ay), (bx, by) in WEG:
        n = int(max(abs(bx - ax), abs(by - ay)) * 2) + 1
        for k in range(n + 1):
            t = k / n
            for dx in (-1, 0):
                for dy in (-1, 0): setz(ax + (bx - ax) * t + dx, ay + (by - ay) * t + dy, 'e')
    open(os.path.join(D, 'gelaende.txt'), 'w').write('\n'.join(''.join(l) for l in g))

    hp = os.path.join(D, 'hoehen.json'); H = json.load(open(hp)); v = H['werte']; WB = BREITE + 1
    x0, y0, x1, y1 = FLAECHE[0], PLATZ[1], FLAECHE[2], FLAECHE[3]
    innen = [v[(y - OY) * WB + (x - OX)] for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]; ziel = round(sum(innen) / len(innen)); UE = 6
    for y in range(y0 - UE, y1 + UE + 1):
        for x in range(x0 - UE, x1 + UE + 1):
            d = math.hypot(max(x0 - x, 0, x - x1), max(y0 - y, 0, y - y1))
            if d >= UE: continue
            w = 1.0 if d == 0 else 0.5 - 0.5 * math.cos(math.pi * (1 - d / UE)); i = (y - OY) * WB + (x - OX); v[i] = round(v[i] * (1 - w) + ziel * w)
    open(hp, 'w').write(json.dumps(H, separators=(',', ':')))

    p = os.path.join(W, 'gegnerplaetze.json'); s = open(p).read(); G = json.loads(s); grund = 'Handelskontor Steinhag'
    if not any(grund in str(q.get('grund')) for q in G['ausnahmen']):
        add = ',\n  {\n   "x": %s,\n   "y": %s,\n   "r": %d,\n   "grund": "%s"\n  }' % (RUHE[0], RUHE[1], RUHE[2], grund)
        i = s.rindex('  }\n ]'); s = s[:i + 3] + add + s[i + 3:]; G = json.loads(s)
    kreise = [(a['x'], a['y'], a['r']) for a in G['ausnahmen'] if 'x' in a and not str(a.get('grund', '')).startswith('Questkampf')]
    def frei(x, y):
        lx, ly = int(x - OX), int(y - OY)
        c = g[ly][lx] if 0 <= ly < len(g) and 0 <= lx < len(g[ly]) else None
        return c in set('.,fgT') and not any(math.hypot(x - a, y - b) <= r + 1.5 for a, b, r in kreise)
    n = 0
    for q in G['plaetze']:
        if math.hypot(q['x'] - RUHE[0], q['y'] - RUHE[1]) > RUHE[2] + 1: continue
        w0 = math.atan2(q['y'] - RUHE[1], q['x'] - RUHE[0]); z = None
        for rad in range(RUHE[2] + 3, RUHE[2] + 40, 2):
            for k in range(24):
                w = w0 + (k // 2 + 1) * (math.pi / 12) * (1 if k % 2 else -1) if k else w0
                nx, ny = round(RUHE[0] + rad * math.cos(w)) + 0.5, round(RUHE[1] + rad * math.sin(w)) + 0.5
                if frei(nx, ny): z = (nx, ny); break
            if z: break
        if not z: print('  kein freier Platz für', q['id']); continue
        i = s.index('"' + q['id'] + '"'); j = s.index('}', i); blk = s[i:j]
        b2 = re.sub(r'("x":\s*)[0-9.]+', lambda m: m.group(1) + str(z[0]), blk, count=1); b2 = re.sub(r'("y":\s*)[0-9.]+', lambda m: m.group(1) + str(z[1]), b2, count=1)
        s = s[:i] + b2 + s[j:]; n += 1; print(f"  Gegnerplatz {q['id']} {q['x']}|{q['y']} -> {z[0]}|{z[1]}")
    json.loads(s); open(p, 'w').write(s)

    # Stehplätze der Bankkisten (beide Kontore) in stationen_orte.json – Zeilenformat wie dort
    p = os.path.join(W, 'stationen_orte.json'); s = open(p).read()
    sw = [o for o in json.load(open(os.path.join(W, 'regionen', 'fl_216_198', 'objekte.json'))) if o.get('id') == 'sw_kontor'][0]
    kw = bib['sandwaage_kontor_01']['bankkiste']; sx, sy = 216 * 32 + sw['x'], 198 * 32 + sw['y']
    for key, (x, y) in (('ws_sandwaage_kontor_bankkiste', (sx + kw['kunde'][0], sy + kw['kunde'][1])), ('ws_steinhag_kontor_bankkiste', (MITTE[0] + kiste['kunde'][0], MITTE[1] + kiste['kunde'][1]))):
        zeile = '  "%s": {"x":%s,"y":%s}' % (key, round(x, 2), round(y, 2))
        if f'"{key}"' in s: s = re.sub(r'  "%s": \{[^}]*\}' % key, zeile, s)
        else: i = s.index('"bankkisten": {') + len('"bankkisten": {'); s = s[:i] + '\n' + zeile + ',' + s[i:]
    json.loads(s); open(p, 'w').write(s)
    print(f'Handelskontor Steinhag: gesetzt, {geraeumt} Büsche/Steine geräumt, Boden auf {ziel / 100:.2f}, {n} Gegnerplätze abgerückt; Bankkisten-Stehplätze eingetragen')


if __name__ == '__main__':
    main()
