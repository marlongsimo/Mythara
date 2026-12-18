"""
World Pipeline – Bankkisten an den Skilling-Schwachstellen (Etappe 1; Wunsch des Nutzers über die Leitstelle 2.12., Liste von Systeme, freigegeben):
keine Kisten im Nichts, nur dort, wo es zur Welt passt (Weiler, Lager, Hütte, Zunft, Gehöft); ein Fußweg zum Sammelplatz bleibt (Ziel: Banken etwa 70–80 % der XP/h
vom Fallenlassen). Modell und Lesestelle wie die vorhandenen Bankkisten (steinhag_bankkiste, „Was du hier einlegst, liegt auf deinem Konto.“).
Schreibt welt/bankkisten.json (für Integration: Bankliste). Läuft in der Kette nach den Generatoren und Kleinorten, vor verdichten/wegumleitung;
entfernt zuerst seine eigenen Kisten (Kennung in KISTEN): wiederholbar. Aufruf (im Ordner realtime): python3 werkzeug/welt/bankkisten.py [--entfernen]
"""
import json, os, sys, math
RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W = os.path.join(RT, 'welt'); C = 32
lies = lambda *p: json.load(open(os.path.join(*p), encoding='utf8'))
BIB = {o['id']: o for o in lies(W, 'bibliothek', 'objekte.json')['objekte']}
ARTEN = {a['zeichen']: a for a in lies(W, 'bibliothek', 'gelaende.json')['arten']}
# (Kennung, Ort für den Text, Weltfeld der Kiste, Sammelplatz, für den sie da ist)
KISTEN = [('hirsehof_bankkiste', 'Hirsehof', (7574.5, 7562.5), 'Roter Tisch (Ureisen)'),
          ('kamelwarte_bankkiste', 'Kamelwarte', (6836.5, 7700.5), 'Ockerstrom-Mündung (Glutwels)'),
          ('sturmlager_bankkiste', 'Sturmlager', (7294.5, 5354.5), 'Nordklippen (Klippenbarsch, Adern)'),
          ('alm_bankkiste', 'Hohe Alm', (7188.5, 6001.5), 'Kernbäume an der Hohen Alm'),
          ('einsiedelei_bankkiste', 'Einsiedelei', (7342.5, 5666.5), 'Spiegelsee (Bäume, Welse)'),
          ('passwacht_bankkiste', 'Passwacht', (6960.5, 5606.5), 'Hochlande-Kräuter (Eisenhut, Nebelkraut)'),
          ('kraeuterhof_bankkiste', 'Kräuterhof', (6416.5, 7066.5), 'Beete am Kräuterhof')]
IDS = {k[0] for k in KISTEN}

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
def koerper_nah(obj, x, y, r):   # lokale Felder; ein Körper (ohne Bewuchs-Kronen über 1 Feld) näher als r?
    for o in obj:
        k = (BIB.get(o['objekt']) or {}).get('kollision') or {}; s = o.get('s', 1)
        if k.get('art') == 'kreis':
            if math.hypot(o['x'] - x, o['y'] - y) < k['r'] * s + r: return True
            continue
        for a, b, c, d in ([(k['x'], k['y'], k['x'] + k['b'], k['y'] + k['h'])] if k.get('art') == 'rechteck' else [(q['x0'], q['y0'], q['x1'], q['y1']) for q in k.get('koerper', [])]):
            if o['x'] + min(a, c) * s - r < x < o['x'] + max(a, c) * s + r and o['y'] + b * s - r < y < o['y'] + d * s + r: return True
    return False

aenderung, liste = {}, []
for n in REG:   # zuerst die eigenen entfernen
    d = os.path.join(W, 'regionen', n); obj = lies(d, 'objekte.json'); sp = lies(d, 'spiel.json')
    if any(o.get('id') in IDS for o in obj) or any(i.get('id') in IDS for i in sp.get('interaktionen', [])):
        aenderung[n] = ([o for o in obj if o.get('id') not in IDS], {**sp, 'interaktionen': [i for i in sp.get('interaktionen', []) if i.get('id') not in IDS]})
if '--entfernen' not in sys.argv:
    for kid, ort, (wx, wy), fuer in KISTEN:
        n = region_bei(wx, wy); r = REG[n]; ux, uy = r['ursprung'][0] * C, r['ursprung'][1] * C; d = os.path.join(W, 'regionen', n)
        obj, sp = aenderung.get(n) or (lies(d, 'objekte.json'), lies(d, 'spiel.json'))
        z = [l for l in open(os.path.join(d, 'gelaende.txt'), encoding='utf8').read().split('\n') if l]
        geht = lambda x, y: 0 <= int(y) < len(z) and 0 <= int(x) < len(z[0]) and ARTEN.get(z[int(y)][int(x)], {}).get('begehbar') and z[int(y)][int(x)] not in 'ekpdhX~w'
        ziel = None   # Sollplatz, sonst das nächste freie Feld (bis 4 Felder): begehbar, nicht auf einem Weg, kein Körper in 1 Feld, vorn (Süden) frei zum Bedienen
        for rr in range(0, 5):
            for dx in range(-rr, rr + 1):
                for dy in range(-rr, rr + 1):
                    if ziel or max(abs(dx), abs(dy)) != rr: continue
                    x, y = wx - ux + dx, wy - uy + dy
                    if geht(x, y) and geht(x, y + 1.4) and not koerper_nah(obj, x, y, 1.0) and not koerper_nah(obj, x, y + 1.4, 0.6): ziel = (x, y)
        if not ziel: print(f'  {kid}: KEIN PLATZ bei {wx}|{wy}'); continue
        x, y = ziel
        obj = obj + [{'id': kid, 'objekt': 'steinhag_bankkiste', 'x': x, 'y': y}]
        ia = sp.get('interaktionen', []) + [{'id': kid, 'art': 'lesen', 'x': x, 'y': round(y + 1.4, 2), 'radius': 1.8, 'abgleich': 'keiner',
                                             'daten': {'text': f'Die Bankkiste von {ort}. Was du hier einlegst, liegt auf deinem Konto.'}}]
        aenderung[n] = (obj, {**sp, 'interaktionen': ia})
        liste.append({'id': kid, 'ort': ort, 'region': n, 'kiste': [x + ux, y + uy], 'stehplatz': [x + ux, round(y + uy + 1.4, 2)], 'fuer': fuer})
for n, (obj, sp) in aenderung.items():
    d = os.path.join(W, 'regionen', n); schreibe_obj(d, obj); json.dump(sp, open(os.path.join(d, 'spiel.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
if '--entfernen' in sys.argv: print('Bankkisten: entfernt'); sys.exit(0)
json.dump({'hinweis': 'Bankkisten an Skilling-Schwachstellen (bankkisten.py, Etappe 1): Kiste und Stehplatz in Weltfeldern, Lesestelle mit gleicher Kennung. Für die Bankliste (Integration).',
           'kisten': liste}, open(os.path.join(W, 'bankkisten.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(f'Bankkisten: {len(liste)} gesetzt ({", ".join(k["ort"] for k in liste)})')
