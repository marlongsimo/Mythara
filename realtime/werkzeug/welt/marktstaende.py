"""
World Pipeline – Marktstände für neue Händler (Etappe 1; Leitstelle 2.12.: Händler für alle größeren Orte, vom Nutzer freigegeben).
Je Stand ein Objekt dorf_marktstand_0x auf freiem Boden nahe der Sollstelle: Händlerplatz davor (Stand + 1,2, Blick nach Norden zum Stand, wie bei den anderen
Ständen der Welt), Kundenplatz gegenüber auf der Nordseite (Stand − 2,0 = Händler − 3,2, wie laden() bei Integration, z. B. die Läden der Waldmark). Nicht auf einem Weg, außer Reichweite der Gegner (wie welt-wegsicher).
Schreibt welt/marktstaende.json (für Integration: shared/laeden.ts). Läuft in der Kette nach den Generatoren und Kleinorten, vor verdichten/wegumleitung;
entfernt zuerst seine eigenen Stände (Kennung in STAENDE): wiederholbar. Aufruf (im Ordner realtime): python3 werkzeug/welt/marktstaende.py [--entfernen]
"""
import json, os, sys, math, re
RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W = os.path.join(RT, 'welt'); C = 32
lies = lambda *p: json.load(open(os.path.join(*p), encoding='utf8'))
BIB = {o['id']: o for o in lies(W, 'bibliothek', 'objekte.json')['objekte']}
ARTEN = {a['zeichen']: a for a in lies(W, 'bibliothek', 'gelaende.json')['arten']}
# (Kennung, Ort, Händler, Laden, Objekt, Sollstelle in Weltfeldern)
STAENDE = [('heidrast_laden', 'Heidrast', 'Almut Heidkamp', 'Almuts Dorfladen', 'dorf_marktstand_01', (6588.5, 5874.5)),
           ('moewenbucht_laden', 'Möwenbucht', 'Swantje Reep', 'Swantjes Räucherkate', 'dorf_marktstand_03', (6209.5, 7162.5)),
           # Krämer-Stände in den Hauptstädten (Leitstelle 2.12., Händler trägt Integration ein); Grauwacht ohne Ausbau-Bedingung: ab der ersten Stufe sichtbar
           ('waldmark_kraemer', 'Waldmark', '', 'Krämer', 'dorf_marktstand_02', (6434.5, 6440.5)),
           ('grauwacht_kraemer', 'Grauwacht', '', 'Krämer', 'dorf_marktstand_02', (6718.5, 5746.5)),
           ('rotlehm_kraemer', 'Rotlehm', '', 'Krämer', 'dorf_marktstand_02', (6830.5, 7342.5))]
IDS = {s[0] for s in STAENDE}

REG = {}
for n in os.listdir(os.path.join(W, 'regionen')):
    p = os.path.join(W, 'regionen', n, 'region.json')
    if os.path.exists(p):
        r = lies(p)
        if not r.get('ebene') and not r.get('entwurf'): REG[n] = r
def region_bei(x, y):
    for n, r in REG.items():
        ux, uy = r['ursprung'][0] * C, r['ursprung'][1] * C
        if ux <= x < ux + r['chunks'][0] * C and uy <= y < uy + r['chunks'][1] * C: return n
def schreibe_obj(d, obj):
    with open(os.path.join(d, 'objekte.json'), 'w', encoding='utf8') as f: f.write('[\n' + ',\n'.join(' ' + json.dumps(q, ensure_ascii=False, separators=(',', ':')) for q in obj) + ('\n' if obj else '') + ']\n')
def koerper_nah(obj, x, y, r):
    for o in obj:
        k = (BIB.get(o['objekt']) or {}).get('kollision') or {}; s = o.get('s', 1)
        if k.get('art') == 'kreis':
            if math.hypot(o['x'] - x, o['y'] - y) < k['r'] * s + r: return True
            continue
        for a, b, c, d in ([(k['x'], k['y'], k['x'] + k['b'], k['y'] + k['h'])] if k.get('art') == 'rechteck' else [(q['x0'], q['y0'], q['x1'], q['y1']) for q in k.get('koerper', [])]):
            if o['x'] + min(a, c) * s - r < x < o['x'] + max(a, c) * s + r and o['y'] + b * s - r < y < o['y'] + d * s + r: return True
    return False
# Gegnerreichweite (Stand des letzten weltzonen.ts, wie wegumleitung.py): Wandern + Aggro + 2
GEFAHR = []
_zt = os.path.join(RT, 'shared', 'weltzonen.ts')
if os.path.exists(_zt):
    _cfg = open(os.path.join(RT, 'shared', 'config.ts'), encoding='utf8').read(); _ka = float(re.search(r'AGGRO:\s*([\d.]+)', _cfg).group(1)); _art = {}
    for m in re.finditer(r'^  ([a-z_0-9]+): \{ name:(.*?)(?=^  [a-z_0-9]+: \{ name:|\Z)', _cfg, re.M | re.S):
        a = re.search(r'aggroReich:\s*([\d.]+)', m.group(2)); _art[m.group(1)] = (float(a.group(1)) if a else None, bool(re.search(r'aggressiv:\s*false', m.group(2))))
    for l_ in open(_zt, encoding='utf8'):
        if not l_.strip().startswith('{"region"'): continue
        z_ = json.loads(l_.strip().rstrip(','))
        for l in z_['lager']:
            ag, fr = _art.get(l['art'], (None, False))
            if fr or l.get('streif'): continue
            GEFAHR.append((z_['x0'] + l['x'] * 2, z_['y0'] + l['y'] * 2, l.get('wandern', z_.get('wandern', 4)) + (ag if ag is not None else l.get('aggro', z_.get('aggro', _ka))) + 2))
gefahr = lambda x, y: any(math.hypot(x - a, y - b) < r for a, b, r in GEFAHR)

aenderung, liste = {}, []
for n in REG:
    d = os.path.join(W, 'regionen', n); obj = lies(d, 'objekte.json')
    if any(o.get('id') in IDS for o in obj): aenderung[n] = [o for o in obj if o.get('id') not in IDS]
if '--entfernen' not in sys.argv:
    for sid, ort, haendler, laden, objekt, (wx, wy) in STAENDE:
        n = region_bei(wx, wy); r = REG[n]; ux, uy = r['ursprung'][0] * C, r['ursprung'][1] * C; d = os.path.join(W, 'regionen', n)
        obj = aenderung.get(n) or lies(d, 'objekte.json'); ia = lies(d, 'spiel.json').get('interaktionen', [])
        z = [l for l in open(os.path.join(d, 'gelaende.txt'), encoding='utf8').read().split('\n') if l]
        zeichen = lambda x, y: z[int(y)][int(x)] if 0 <= int(y) < len(z) and 0 <= int(x) < len(z[0]) else 'X'
        geht = lambda x, y: ARTEN.get(zeichen(x, y), {}).get('begehbar') and zeichen(x, y) not in 'dhX~w'
        ziel = None
        for rr in range(0, 7):
            for dx in range(-rr, rr + 1):
                for dy in range(-rr, rr + 1):
                    if ziel or max(abs(dx), abs(dy)) != rr: continue
                    x, y = wx - ux + dx, wy - uy + dy
                    felder = [(x + i, y + j) for i in (-1, 0, 1) for j in (-2.0, 0, 1.2)]
                    if not all(geht(*f) for f in felder) or any(zeichen(x + i, y) in 'ekp' for i in (-1, 0, 1)): continue   # der Stand nicht auf einem Weg (Händler und Kunde dürfen auf Pflaster stehen)
                    if koerper_nah(obj, x, y, 1.6) or koerper_nah(obj, x, y + 1.2, 0.8) or koerper_nah(obj, x, y - 2.0, 0.8): continue
                    if any(math.hypot(i['x'] - x, i['y'] - y) < 2.5 for i in ia) or gefahr(x + ux, y + uy + 2): continue
                    ziel = (x, y)
        if not ziel: print(f'  {sid}: KEIN PLATZ bei {wx}|{wy}'); continue
        x, y = ziel; obj = obj + [{'id': sid, 'objekt': objekt, 'x': x, 'y': y}]; aenderung[n] = obj
        liste.append({'id': sid, 'ort': ort, 'laden': laden, 'haendler': haendler, 'region': n, 'stand': [x + ux, y + uy],
                      'haendler_platz': [x + ux, round(y + uy + 1.2, 1)], 'blick': [0, -1], 'kunde': [x + ux, round(y + uy - 2.0, 1)]})
for n, obj in aenderung.items(): schreibe_obj(os.path.join(W, 'regionen', n), obj)
if '--entfernen' in sys.argv: print('Marktstände: entfernt'); sys.exit(0)
json.dump({'hinweis': 'Marktstände für neue Händler (marktstaende.py, Etappe 1): Stand, Händlerplatz (Stand + 1,2, Blick nach Norden) und Kundenplatz (Stand − 2,0, gegenüber) in Weltfeldern. Für shared/laeden.ts (Integration).',
           'staende': liste}, open(os.path.join(W, 'marktstaende.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(f'Marktstände: {len(liste)} gesetzt ({", ".join(s["ort"] for s in liste)})')
