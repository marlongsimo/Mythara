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
PFAD = set('ekpd')
WASSER = set(c for c, a in ARTEN.items() if not a.get('begehbar', True) and ('wasser' in str(a.get('name', '')).lower() or 'fluss' in str(a.get('name', '')).lower() or 'see' in str(a.get('name', '')).lower()))
wasser_n = 0
D_GEAENDERT = []; WEGGEKAPPT = []
TEIL = {'Sandstein': ('wall_sandstein_', 'torhaus', 'torbogen'), 'Steinmauer': ('wall_grau_', 'torhaus', 'torbogen'), 'Lehmmauer': ('wall_lehm_', 'torhaus', 'torbogen'), 'Planken': ('wall_planken_', 'tor', 'tor')}
HALB = {'torhaus': 5.15, 'torbogen': 3.1, 'tor': 3.3}   # halbe Breite des Torteils (Torhaus 10 m, Torbogen 6 m, Planken-Tor 6 m)
def feld_setzen(x, y, ch):
    n = region_von(x, y)
    if not n: return
    r = REG[n]; j, i = int(math.floor(y)) - r['y0'], int(math.floor(x)) - r['x0']
    z = r['gel'][j]; r['gel'][j] = z[:i] + ch + z[i + 1:]; r['gel_aend'] = True
def ersatz_zeichen(x, y):
    from collections import Counter
    c = Counter(feld(x + dx, y + dy) for dx in range(-3, 4) for dy in range(-3, 4))
    for ch, _ in c.most_common():
        if ch and ch not in PFAD and ch not in SPERR: return ch
    return 'f'
def wege_pruefen(e, stuecke):
    """Wege, die eine Wandlinie kreuzen: ab 3 Feldern Breite ein Tor (in waelle.json vermerkt), schmale Pfade (1–2 Felder) werden an der Mauer gekappt (Gelände: Pfad -> Umgebung)."""
    for (ri, k, a, c) in stuecke:
        def zelle(u, d): return (u + 0.5, k + d) if ri == 'h' else (k + d, u + 0.5)
        pf = [u for u in range(int(math.floor(a)), int(math.ceil(c))) if any(feld(*zelle(u, d)) in PFAD for d in (-1.5, -0.5, 0.5, 1.5))]
        iv = []
        for u in pf:
            if iv and u - iv[-1][1] <= 2: iv[-1][1] = u + 1
            else: iv.append([u, u + 1])
        for (u0, u1) in iv:
            w = u1 - u0
            if w <= 2:     # kleiner Pfad: kappen
                for u in range(u0 - 1, u1 + 1):
                    for d in (-2.0, -1.0, 0.0, 1.0):
                        x, y = zelle(u, d)
                        if feld(x, y) in PFAD: feld_setzen(x, y, ersatz_zeichen(x, y)); WEGGEKAPPT.append(1)
            else:
                m0 = (u0 + u1) / 2; gx, gy = (m0, k) if ri == 'h' else (k, m0)
                if not any(abs(t['x'] - gx) < 3 and abs(t['y'] - gy) < 3 for t in e['tore']): e['tore'].append({'x': gx, 'y': gy, 'breite': int(math.ceil(w + 1.5)), 'auto': True}); D_GEAENDERT.append(1)
def teile_ring(e, stuecke, innen):
    pre, t_gross, t_klein = TEIL[e['material']]; planken = e['material'] == 'Planken'
    eck_id = 'wall_planken_ecke' if planken else pre + 'ecke'; ger_id = 'wall_planken_gerade' if planken else pre + 'gerade'
    # Ecken: Endpunkt eines waagerechten Laufs trifft den Endpunkt eines senkrechten
    ende = {}
    for (ri, k, a, c) in stuecke:
        for pt, richt in (((a, k) if ri == 'h' else (k, a), 'E' if ri == 'h' else 'S'), ((c, k) if ri == 'h' else (k, c), 'W' if ri == 'h' else 'N')):
            ende.setdefault(pt, set()).add(richt)
    ecken = {pt: r for pt, r in ende.items() if len(r) == 2 and (r & {'E', 'W'}) and (r & {'N', 'S'})}
    DREH = {frozenset('EN'): 0, frozenset('ES'): 90, frozenset('SW'): 180, frozenset('WN'): 270}   # Eckteil im Modell: Schenkel nach +x (Osten) und -z (Norden); Drehung im Uhrzeigersinn
    n = 0
    def setze(obj, x, y, dreh, tag):
        nonlocal n
        n += 1; rn = region_von(x, y); r = REG[rn]
        o = {'id': f"wl_{e['ort'].lower().replace('ü', 'ue').replace('ä', 'ae')}_{n:03d}", 'objekt': obj, 'x': round(x - r['x0'], 2), 'y': round(y - r['y0'], 2)}
        if dreh: o['dreh'] = dreh
        r['obj'].append(o); r['aend'] = True
    def frei(x, y, ri):
        nach = [(x + dx, y + dy) for dx, dy in ((0, 0), (-1, 0), (1, 0))] if ri == 'h' else [(x + dx, y + dy) for dx, dy in ((0, 0), (0, -1), (0, 1))]
        if not any((feld(a, b) is not None and feld(a, b) not in SPERR) for a, b in nach): return False      # Wasser/Fels: natürliche Lücke
        if any(math.hypot(x - wx, y - wy) < 1.6 for wx, wy in WAND): return False
        if any(math.hypot(x - hx, y - hy) < 2.4 for hx, hy, _ in HIND): weg.append((e['ort'], round(x), round(y), 'Gebäude')); return False
        return True
    for pt, r in ecken.items():
        if innen(pt[0] - 0.5, pt[1] - 0.5) + innen(pt[0] + 0.5, pt[1] - 0.5) + innen(pt[0] - 0.5, pt[1] + 0.5) + innen(pt[0] + 0.5, pt[1] + 0.5) == 0: continue
        if feld(*pt) is not None and not any(feld(pt[0] + dx, pt[1] + dy) not in SPERR for dx in (-1, 0) for dy in (-1, 0)): continue
        setze(eck_id, pt[0], pt[1], DREH[frozenset(r)], 'ecke')
    for (ri, k, a, c) in stuecke:
        lo = a + (1 if (((a, k) if ri == 'h' else (k, a)) in ecken) else 0); hi = c - (1 if (((c, k) if ri == 'h' else (k, c)) in ecken) else 0)
        quer = (lambda t: (abs(t['y'] - k) < t['breite'] / 2 + 1.0, t['x'])) if ri == 'h' else (lambda t: (abs(t['x'] - k) < t['breite'] / 2 + 1.0, t['y']))
        if ri == 'h': aussen = innen(a, k - 1)   # innen liegt nördlich -> Außenseite Süden
        else: aussen = innen(k - 1, a)
        dreh = (0 if aussen else 180) if ri == 'h' else (270 if aussen else 90)
        tore = sorted([(quer(t)[1], t) for t in e['tore'] if quer(t)[0] and lo - 0.5 <= quer(t)[1] <= hi + 0.5], key=lambda v: v[0])
        # Wege, die den Lauf kreuzen, bekommen von selbst ein Tor (Weg-Zeichen unter der Wandlinie: ein Feld beidseits)
        pf = [u for u in range(int(math.floor(a)), int(math.ceil(c))) if any(feld((u + 0.5, k + d)[0] if ri == 'h' else k + d, (k + d) if ri == 'h' else u + 0.5) in PFAD for d in (-1.0, -0.5, 0.5, 1.0))]
        iv = []
        for u in pf:
            if iv and u - iv[-1][1] <= 3: iv[-1][1] = u + 1
            else: iv.append([u, u + 1])
        weite = [(u0 + u1) / 2 for (u0, u1) in iv if (u1 - u0) + 1.5 > 6]
        tore = [(mm, t) for mm, t in tore if not any(abs(mm - wm) < 5 for wm in weite)]    # ein Weg breiter als ein Tor: offene Lücke statt Torhaus
        for (u0, u1) in iv:
            m0 = (u0 + u1) / 2; op = (u1 - u0) + 1.5
            if any(abs(m0 - mm) < HALB[(t_gross if t['breite'] >= 6 else t_klein)] + op / 2 for mm, t in tore): continue
            tore.append((m0, {'x': m0 if ri == 'h' else k, 'y': k if ri == 'h' else m0, 'breite': 6 if op > 4 else 4, 'offen': op}))
            gx, gy = (m0, k) if ri == 'h' else (k, m0)    # das Tor auch in welt/waelle.json vermerken (Daten, auf die sich die Tests stützen)
            for t2 in e['tore']:
                if abs(t2['x'] - gx) < 5 and abs(t2['y'] - gy) < 5 and op > 6 and t2['breite'] < math.ceil(op): t2['breite'] = int(math.ceil(op)); D_GEAENDERT.append(1)    # offene Lücke breiter als das vermerkte Tor
            if not any(abs(t2['x'] - gx) < 2 and abs(t2['y'] - gy) < 2 for t2 in e['tore']): e['tore'].append({'x': gx, 'y': gy, 'breite': int(math.ceil(op)), 'auto': True}); D_GEAENDERT.append(1)
        tore.sort(key=lambda v: v[0])
        pos = lo; luecken = []
        for (m, t) in tore:
            art = t_gross if t['breite'] >= 6 else t_klein
            if t.get('offen', 0) > 6: art = 'offen'; h = t['offen'] / 2; m = min(max(m, lo + h), hi - h); luecken.append((pos, m - h)); pos = m + h; continue
            if hi - lo < 2 * HALB[art] + 0.01 and not planken: art = t_klein    # Lauf zu kurz für das Torhaus: Torbogen
            h = HALB[art]
            if hi - lo < 2 * h: print(f"  Hinweis {e['ort']}: Lauf {ri}{k} ({lo}-{hi}) zu kurz für Tor bei {m} – offene Lücke"); h = t['breite'] / 2; art = 'offen'
            m = min(max(m, lo + h), hi - h)
            if m - h < pos - 0.01: continue    # Tore zu dicht: das zweite entfällt (Hinweis unten)
            luecken.append((pos, m - h)); gx, gy = (m, k) if ri == 'h' else (k, m)
            if art == 'offen': pass
            elif art in ('torhaus',): setze(pre + 'torhaus', gx, gy, dreh, 'tor'); [setze(pre + 'sockel', *( (gx + sg * 4.15, gy) if ri == 'h' else (gx, gy + sg * 4.15) ), 0, 'sockel') for sg in (-1, 1)]
            elif art == 'torbogen': setze(pre + 'torbogen', gx, gy, dreh, 'tor')
            else: setze('wall_planken_tor', gx, gy, dreh, 'tor')
            pos = m + h
        luecken.append((pos, hi))
        for (v0, v1) in luecken:
            L = v1 - v0
            if L < 0.5: continue
            z = max(1, math.ceil(L / 2 - 0.05)); step = L / z
            for i in range(z):
                m = v0 + step * (i + 0.5); px, py = (m, k) if ri == 'h' else (k, m)
                if frei(px, py, ri): setze(ger_id, px, py, dreh, 'gerade')
    return n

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
    wege_pruefen(e, stuecke)   # Nutzer 09.12.: Hauptwege bekommen ein Tor, kleine Pfade enden an der Mauer
    if e['material'] in TEIL:   # PR #333: echte 3,3-m-Bauteile (Ecken, Torhaus, Torbogen, Planken-Hafentor)
        n = teile_ring(e, stuecke, innen); gesamt += n
        print(f"  {e['ort']}: {n} Teile ({e['material']}, Bauteile #333), {len(e['tore'])} Tore, {len(e.get('einzuege', []))} Einzüge"); continue
    n = 0; objs = []
    def tor_nah(x, y):
        return any(abs(x - t['x']) < t['breite'] / 2 + 1.0 and abs(y - t['y']) < t['breite'] / 2 + 1.0 for t in e['tore'])
    for (ri, k, a, c) in stuecke:
        m = a + 1
        while m <= c + 0.5:   # Stücke zu 2 m, Mitte bei a+1, a+3 …
            px, py = (m, k) if ri == 'h' else (k, m)
            m += 2
            nach = [(px + dx, py + dy) for dx, dy in ((0, 0), (-1, 0), (1, 0))] if ri == 'h' else [(px + dx, py + dy) for dx, dy in ((0, 0), (0, -1), (0, 1))]
            if not any((feld(a, b) is not None and feld(a, b) not in SPERR) for a, b in nach):   # Wasser/Fels
                if fam == 'holz' and e['material'] == 'Palisade' and feld(px, py) in WASSER and not tor_nah(px, py):    # PR #333: Palisade über das Wasser mit Durchlass schließen
                    n += 1; gesamt += 1; rn = region_von(px, py); r = REG[rn]
                    o = {'id': f"wl_{e['ort'].lower().replace('ü', 'ue').replace('ä', 'ae')}_{n:03d}", 'objekt': 'wall_durchlass_palisade', 'x': round(px - r['x0'], 2), 'y': round(py - r['y0'], 2)}
                    if ri == 'v': o['dreh'] = 90
                    r['obj'].append(o); r['aend'] = True; wasser_n += 1
                continue   # Wasser/Fels über die ganze Länge: natürliche Lücke (Mühlgraben); sonst setzen, damit am Ufer keine Lücke bleibt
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
# Bäume, deren Krone eine Palisade verdeckt (Test welt-waldmark, Sichtbarkeit): in Waldmark vor dem Wall (bis 10 m südlich) entfernen – der Wall soll zu sehen sein
BAUMGONE = 0
wl = [(r['x0'] + o['x'], r['y0'] + o['y']) for r in REG.values() for o in r['obj'] if str(o.get('id', '')).startswith('wl_waldmark')]
if wl:
    for r in REG.values():
        keep = []
        for o in r['obj']:
            b = BIB.get(o.get('objekt')); wx, wy = r['x0'] + o['x'], r['y0'] + o['y']
            if b and b.get('kategorie') == 'bewuchs' and not str(o.get('id', '')).startswith('wl_') and any(abs(wx - px) < 7.0 and -0.5 < wy - py < 10.0 for px, py in wl): BAUMGONE += 1; r['aend'] = True; continue
            keep.append(o)
        r['obj'] = keep
print(f'{BAUMGONE} Bäume vor dem Waldmarker Wall entfernt')
if D_GEAENDERT: open(os.path.join(W, 'waelle.json'), 'w', encoding='utf8').write(json.dumps(D, ensure_ascii=False, indent=1))
for r in REG.values():
    if r.get('gel_aend'): open(os.path.join(r['d'], 'gelaende.txt'), 'w', encoding='utf8').write('\n'.join(r['gel']) + '\n')
for r in REG.values():
    if r.get('aend'): schreibe_obj(r['d'], r['obj'])
print(f'{len(WEGGEKAPPT)} Pfadfelder an der Mauer gekappt'); print(f'{wasser_n} Palisaden-Durchlässe (Wasser)'); print(f'{gesamt} Wallstücke gesetzt, {len(weg)} wegen Gebäuden entfallen: {weg[:12]}')
