"""
World Pipeline – Wälle um die großen Orte (Nutzer 09.12.: „Wall ist sehr gut“; Plan: doku/welt/waelle/plan.md).
Liest welt/waelle.json (je Ort: Rechteck `ring` [x0,y0,x1,y1] in Weltfeldern, `einzuege` = Rechtecke, die aus dem Ring herausgeschnitten werden – Sammelstellen bleiben draußen –,
`tore` = offene Lücken (Mitte, Breite 4 oder 6) auf allen Wegen) und setzt Mauerstücke zu 2 Metern als Weltobjekte („wl_<ort>_<nr>“) in die Gebiete.
Material: Palisade (dorf_palisade_01/02, Planken in Rotbucht ebenso) oder Steinmauer (burg_mauer_quer/laengs, Eckturm an den vier Ecken; Sandstein und Lehm vorerst auch Stein,
bis Figuren die Teile liefert). Torhäuser, Planken-Wall, Wasserdurchlass und Abkürzungsmarker folgen von Figuren – heute: offene Tore, Wasser/Fels als natürliche Lücke,
Abkürzungsstellen sind normale Mauer.
Stücke, die ein Gebäude, einen Turm oder ein Bauteil berühren, entfallen (Hinweis). Bäume bleiben.
Wiederholbar: `--entfernen` nimmt alle „wl_“-Objekte heraus. Danach bauen.mjs der betroffenen Gebiete.
Aufruf (im Ordner realtime): python3 werkzeug/welt/waelle.py [--entfernen]
"""
import json, os, sys, math
RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W = os.path.join(RT, 'welt'); C = 32
lies = lambda *p: json.load(open(os.path.join(*p), encoding='utf8'))
BIB = {o['id']: o for o in lies(W, 'bibliothek', 'objekte.json')['objekte']}
ARTEN = {a['zeichen']: a for a in lies(W, 'bibliothek', 'gelaende.json')['arten']}
SPERR = set(c for c, a in ARTEN.items() if not a.get('begehbar', True))
FAMILIE = {'Palisade': 'holz', 'Planken': 'holz', 'Steinmauer': 'stein', 'Sandstein': 'stein', 'Lehmmauer': 'stein'}
STOERT = ('gebaeude',)   # Kategorien, die ein Mauerstück verdrängen (Zäune, Zelte, Palisaden anderer Herkunft überlappen, damit keine Lücke bleibt)

def schreibe_obj(d, obj):
    with open(os.path.join(d, 'objekte.json'), 'w', encoding='utf8') as f:
        f.write('[\n' + ',\n'.join(' ' + json.dumps(q, ensure_ascii=False, separators=(',', ':')) for q in obj) + ('\n' if obj else '') + ']\n')

REG = {}
for n in sorted(os.listdir(os.path.join(W, 'regionen'))):
    p = os.path.join(W, 'regionen', n, 'region.json')
    if not os.path.exists(p): continue
    r = lies(p)
    if r.get('ebene') == 'untergrund' or r.get('entwurf'): continue
    d = os.path.join(W, 'regionen', n); z = [l for l in open(os.path.join(d, 'gelaende.txt'), encoding='utf8').read().split('\n') if l]
    REG[n] = {'d': d, 'x0': r['ursprung'][0] * C, 'y0': r['ursprung'][1] * C, 'b': r['chunks'][0] * C, 'h': r['chunks'][1] * C, 'gel': z, 'obj': lies(d, 'objekte.json')}

def region_von(x, y):
    for n, r in REG.items():
        if r['x0'] <= x < r['x0'] + r['b'] and r['y0'] <= y < r['y0'] + r['h']: return n
def feld(x, y):
    n = region_von(x, y)
    if not n: return None
    r = REG[n]; j, i = int(math.floor(y)) - r['y0'], int(math.floor(x)) - r['x0']
    return r['gel'][j][i] if j < len(r['gel']) and i < len(r['gel'][j]) else None

# alte Wälle entfernen
entfernt = 0
for n, r in REG.items():
    neu = [o for o in r['obj'] if not str(o.get('id', '')).startswith('wl_')]
    if len(neu) != len(r['obj']): entfernt += len(r['obj']) - len(neu); r['obj'] = neu; r['aend'] = True
if '--entfernen' in sys.argv:
    for r in REG.values():
        if r.get('aend'): schreibe_obj(r['d'], r['obj'])
    print(f'{entfernt} Wallstücke entfernt'); sys.exit(0)

def schluessel(o): return o['id'] if 'id' in o else None
# Hindernisse: Gebäude, Bauteile, Sonderorte (Weltkoordinaten)
HIND = []
for n, r in REG.items():
    for o in r['obj']:
        b = BIB.get(o.get('objekt'))
        if b and b.get('kategorie') in STOERT: HIND.append((r['x0'] + o['x'], r['y0'] + o['y'], o['objekt']))

D = lies(W, 'waelle.json'); gesamt = 0; weg = []
WAND = [(r['x0'] + o['x'], r['y0'] + o['y']) for r in REG.values() for o in r['obj'] if any(k in str(o.get('objekt')) for k in ('palisade', 'mauer'))]   # schon vorhandene Wände (Zäune zählen nicht: sie sind klein und lassen Lücken)
for e in D:
    if e.get('bestehend'): print(f"  {e['ort']}: Mauerring schon vorhanden (Burgmauer mit Torhäusern) – unverändert"); continue
    x0, y0, x1, y1 = e['ring']; fam = FAMILIE[e['material']]
    innen = lambda x, y: x0 <= x < x1 and y0 <= y < y1 and not any(a <= x < c and b <= y < d for (a, b, c, d) in (z['rect'] for z in e.get('einzuege', [])))
    # Kanten zwischen innen/außen: waagerecht (Linie y=k, Zellen x) und senkrecht (Linie x=k, Zellen y)
    stuecke = []
    for k in range(y0 - 2, y1 + 3):
        x = x0 - 2
        while x <= x1 + 2:
            if innen(x, k - 1) != innen(x, k):
                a = x
                while x <= x1 + 2 and innen(x, k - 1) != innen(x, k): x += 1
                stuecke.append(('h', k, a, x))
            else: x += 1
    for k in range(x0 - 2, x1 + 3):
        y = y0 - 2
        while y <= y1 + 2:
            if innen(k - 1, y) != innen(k, y):
                a = y
                while y <= y1 + 2 and innen(k - 1, y) != innen(k, y): y += 1
                stuecke.append(('v', k, a, y))
            else: y += 1
    n = 0; objs = []
    def tor_nah(x, y):
        return any(abs(x - t['x']) < t['breite'] / 2 + 1.0 and abs(y - t['y']) < t['breite'] / 2 + 1.0 for t in e['tore'])
    for (ri, k, a, c) in stuecke:
        m = a + 1
        while m <= c + 0.5:   # Stücke zu 2 m, Mitte bei a+1, a+3 …
            px, py = (m, k) if ri == 'h' else (k, m)
            m += 2
            nach = [(px + dx, py + dy) for dx, dy in ((0, 0), (-1, 0), (1, 0))] if ri == 'h' else [(px + dx, py + dy) for dx, dy in ((0, 0), (0, -1), (0, 1))]
            if not any((feld(a, b) is not None and feld(a, b) not in SPERR) for a, b in nach): continue   # Wasser/Fels über die ganze Länge: natürliche Lücke (Mühlgraben); sonst setzen, damit am Ufer keine Lücke bleibt
            if tor_nah(px, py): continue                                            # offenes Tor
            if any(math.hypot(px - wx, py - wy) < 1.6 for wx, wy in WAND): continue         # dort steht schon eine Wand (Waldmark Süd)
            if any(math.hypot(px - hx, py - hy) < 2.4 for hx, hy, _ in HIND): weg.append((e['ort'], round(px), round(py), [h[2] for h in HIND if math.hypot(px - h[0], py - h[1]) < 2.4])); continue
            if fam == 'holz':
                obj = 'dorf_palisade_01' if n % 2 == 0 else 'dorf_palisade_02'; dreh = 0 if ri == 'h' else 90; fy = py + (0.35 if ri == 'h' else 0)
                fx = px if ri == 'h' else px
            else:
                obj = 'burg_mauer_quer' if ri == 'h' else 'burg_mauer_laengs'; dreh = 0; fy = py + 1 if ri == 'h' else py + 1; fx = px if ri == 'h' else px
            n += 1; gesamt += 1
            rn = region_von(px, py); r = REG[rn]
            o = {'id': f"wl_{e['ort'].lower().replace('ü', 'ue').replace('ä', 'ae')}_{n:03d}", 'objekt': obj, 'x': round(fx - r['x0'], 2), 'y': round(fy - r['y0'], 2)}
            if dreh: o['dreh'] = dreh
            r['obj'].append(o); r['aend'] = True
    print(f"  {e['ort']}: {n} Stücke ({e['material']}), {len(e['tore'])} Tore, {len(e.get('einzuege', []))} Einzüge")
for r in REG.values():
    if r.get('aend'): schreibe_obj(r['d'], r['obj'])
print(f'{gesamt} Wallstücke gesetzt, {len(weg)} wegen Gebäuden entfallen: {weg[:12]}')
