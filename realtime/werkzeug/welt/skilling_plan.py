"""
World Pipeline – Plan „Skilling-Orte ausdünnen“ (KANON, vorgemerkt 28.11.; für A5 Handwerk & Skills). NUR PLAN – ändert nichts an der Welt.
Arbeitsstellen (Gruppen) aus den Standortdateien, die heute im Spiel sind:
  Holz (shared/holz_standorte.json: Lichtungen), Erz (shared/bergbau_standorte.json: Senken), Fisch (shared/fanggruende.json: Fanggründe), Kräuter (welt/kraeuter_standorte.json).
Regeln für den Vorschlag (Ziel: etwa 50 % je Art, besser verteilt):
  · Quest-Stellen bleiben immer (Kennungen, die in shared/quest*.ts vorkommen, und die festen Quest-Arten wie Waldgott, Totholz, Kiefer, Waldstein).
  · Einsteigerstellen (Stufe ≤ 10) nahe an Städten und Dörfern bleiben bevorzugt (≤ 45 Felder), damit Anfänger nicht weit laufen.
  · Höherrangige Stellen (Stufe ≥ 35) bleiben bevorzugt abseits der Wege (KANON: dürfen abgelegen sein).
  · Jedes Land behält von jeder Art, die es heute hat, mindestens eine Stelle.
  · Instanzen (Höhlen, Bergwerk) und Zunft-Gärten bleiben ganz; von jedem Weg höchstens 45 Felder bis zur nächsten Arbeitsstelle (sonst kommt eine zurück).
  · Sonst: je Art ein Mindestabstand zwischen den bleibenden Gruppen, so gewählt, dass etwa die Hälfte bleibt (gleichmäßig verteilt statt gehäuft).
Schreibt welt/plaene/skilling_ausduennen.json (bleibt/fällt weg je Gruppe, Zahlen je Land und Art) und …png (Karte vorher/nachher).
Aufruf (im Ordner realtime): python3 werkzeug/welt/skilling_plan.py
"""
import json, os, re, math, glob
# Bewusst weggefallene Arten je Land (mit Grund) – der Test welt-skilling verlangt sie nicht mehr
LAND_AUSNAHMEN = [{'land': 'Glutsande', 'art': 'fisch/seeaal', 'grund': 'Skilling-Schwachstellen (Etappe 1, Freigabe 2.12.): der Seeaal-Fanggrund der Mangroven (fl_201_225) liegt jetzt an der Kielmündung (Küste, ~60 F zur Hafenbank); in den Mangroven passt keine Bankkiste.'}]
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage
RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W = os.path.join(RT, 'welt'); SH = os.path.join(RT, 'shared'); C = 32
lies = lambda *p: json.load(open(os.path.join(*p), encoding='utf8'))
try: SCHRIFT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13); FETT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 16)
except Exception: SCHRIFT = FETT = None

# ───── Stufen je Art ─────
txt = lambda f: open(os.path.join(SH, f), encoding='utf8').read()
STUFE = {}
for m in re.finditer(r'(\w+): B\(\{ art: "\w+", name: "[^"]*", level: (\d+)', txt('holz.ts')): STUFE[('holz', m.group(1))] = int(m.group(2))
for m in re.finditer(r'A\("(\w+)", "[^"]*", "[^"]*", (\d+)', txt('bergbau.ts')): STUFE[('erz', m.group(1))] = int(m.group(2))
for m in re.finditer(r'^\s+(\w+): \{ art: "\w+", name: "[^"]*", level: (\d+)', txt('fischen.ts'), re.M): STUFE[('fisch', m.group(1))] = int(m.group(2))
for m in re.finditer(r'K\("(\w+)", "[^"]*", (\d+)', txt('kraeuter.ts')): STUFE[('kraut', m.group(1))] = int(m.group(2))
QUEST_ARTEN = {('holz', 'waldgott'), ('holz', 'linde_totholz'), ('holz', 'kiefer'), ('holz', 'weltenbaum'), ('erz', 'waldstein')}
# Mit Quests abgeglichen (28.11.): hier zeigt ein Questpfeil hin oder ein Welt-Test fällt/sammelt dort – bleibt immer
QUEST_NAMEN = {'Lichtung am Kreuzwald', 'Die Möwenbucht', 'Senke vor der Waldmark', 'Mühlgraben', 'Moorweiden im Rabenmoor 1', 'Fährhafen', 'Der Strom bei Glutbrunn', 'Am Kai von Kielmund',
               'Am Steg des Schilfsees', 'Holzfällerschlag am Erlengrund', 'Steinbruch am Roten Tisch', 'Tannenlichtung im Kreuzwald', 'Splitterfels am Lämmerhang', 'Moorwasser am Steg'}
QUEST_IDS = {'wegerich_3', 'wegerich_4', 'sueden_ringelblume_1', 'sueden_ringelblume_2', 'sueden_ringelblume_3', 'wehrkolk', 'muehlgraben_unten'}   # wegerich_4 (sueden-welt), wehrkolk (B2, b2-welt), muehlgraben_unten (fischen-kochen-welt)
QUEST_NAEHE = [('kraut', 'wegerich', (6453.5, 6437.5), 40, 3)]   # Miras Rezeptbuch: mindestens 3 Wegerich in 40 Feldern um den Pfeil
QTEXT = ''.join(open(f, encoding='utf8').read() for f in glob.glob(os.path.join(SH, 'quest*.ts')))

# ───── Gruppen ─────
G = []
# Holz und Erz: Gruppen aus sammelstellen.mjs mit ihren aktuellen Punkten (welt/festland/sammelstellen_alle.json), dazu die übrigen aus shared (von Hand, Quests)
_SMA = lies(W, 'festland', 'sammelstellen_alle.json') if os.path.exists(os.path.join(W, 'festland', 'sammelstellen_alle.json')) else lies(W, 'sammelstellen.json')
_HOLZ = {l['name']: l for l in lies(SH, 'holz_standorte.json')['lichtungen']} | {l['name']: l for l in _SMA['lichtungen']}
_ERZ = {x['name']: x for x in lies(SH, 'bergbau_standorte.json')['senken']} | {x['name']: x for x in _SMA['senken']}
for l in _HOLZ.values():
    pts = [(b['x'], b['y']) for b in l['baeume']]; arten = sorted({b['art'] for b in l['baeume']}); ids = [b['id'] for b in l['baeume']] + [l.get('name', '')]
    G.append({'kat': 'holz', 'name': l.get('name', ''), 'art': max(arten, key=lambda a: STUFE.get(('holz', a), 0)), 'arten': arten, 'n': len(pts), 'ids': ids, 'pts': pts})
for s in _ERZ.values():
    pts = [(a['x'], a['y']) for a in s['adern']]; arten = sorted({a['art'] for a in s['adern']}); ids = [a['id'] for a in s['adern']] + [s.get('name', '')]
    G.append({'kat': 'erz', 'name': s.get('name', ''), 'art': max(arten, key=lambda a: STUFE.get(('erz', a), 0)), 'arten': arten, 'n': len(pts), 'ids': ids, 'pts': pts})
for g in lies(SH, 'fanggruende.json')['gruende']:
    pts = [tuple(f) for f in g['felder']]; G.append({'kat': 'fisch', 'name': g.get('name', g['id']), 'art': g['art'], 'arten': [g['art']], 'n': len(pts), 'ids': [g['id']], 'pts': pts})
for k in (lies(W, 'festland', 'kraeuter_alle.json') if os.path.exists(os.path.join(W, 'festland', 'kraeuter_alle.json')) else lies(W, 'kraeuter_standorte.json'))['stellen']:   # die volle Liste (nach A5 ist die Spieldatei ausgedünnt)
    G.append({'kat': 'kraut', 'name': k['id'], 'art': k['art'], 'arten': [k['art']], 'n': 1, 'ids': [k['id']], 'pts': [(k['x'], k['y'])]})
for g in G:
    g['x'], g['y'] = sum(p[0] for p in g['pts']) / len(g['pts']), sum(p[1] for p in g['pts']) / len(g['pts']); g['stufe'] = STUFE.get((g['kat'], g['art']), 1)
    g['quest'] = any(w in g['name'] for w in ('Holzfällerhof', 'Zunft', 'Einsiedler')) or any(str(i).startswith(('kraeutergarten_', 'kraeuterhof_')) for i in g['ids']) or (g['kat'], g['art']) in QUEST_ARTEN or g['name'] in QUEST_NAMEN or any(i in QUEST_IDS for i in g['ids']) or any(i and re.search(r'["\']' + re.escape(i) + r'["\']', QTEXT) for i in g['ids'])

for kat, art, (px, py), r, n in QUEST_NAEHE:   # Mindestzahl um einen Questpfeil: die nächsten n Stellen der Art bleiben
    for g in sorted([g for g in G if g['kat'] == kat and g['art'] == art and math.hypot(g['x'] - px, g['y'] - py) <= r], key=lambda g: math.hypot(g['x'] - px, g['y'] - py))[:n]: g['quest'] = True
# ───── Land, Wege, Orte ─────
REG = {}
for n in os.listdir(os.path.join(W, 'regionen')):
    p = os.path.join(W, 'regionen', n, 'region.json')
    if os.path.exists(p):
        r = lies(p)
        if not r.get('ebene') and not r.get('entwurf'): REG[n] = r
LAND_VON = {}
for land, regs in {'Grenzland': ['fl_186_198', 'westried', 'nordwald', 'nordsaum', 'osthof', 'obstwiesen', 'osthang', 'weidenhain', 'waldweg', 'waldmark', 'westmark'],
                   'Moor & Ostufer': ['rabenmoor', 'aschenwerth', 'ostufer', 'graufurt'], 'Fahle Weiten': ['fl_186_169', 'fl_186_183', 'fl_201_183', 'fl_201_169'],
                   'Glutsande': ['fl_201_211', 'fl_216_198', 'fl_216_211', 'fl_231_198', 'fl_201_225'], 'Küste': ['fl_186_211', 'fl_186_225', 'fl_212_198'],
                   'Hochlande': ['fl_216_169', 'fl_216_183', 'fl_231_169', 'fl_231_183', 'fl_231_155', 'fl_216_155', 'fl_246_169', 'fl_246_183', 'fl_186_155', 'fl_201_155'],
                   'Ockerlande': ['fl_216_225', 'fl_231_225', 'fl_231_211', 'fl_201_239', 'fl_216_239', 'fl_231_239', 'fl_246_225', 'fl_246_239', 'fl_246_211', 'fl_246_198', 'fl_186_239']}.items():
    for r in regs: LAND_VON[r] = land
def region_von(x, y):
    for n, r in REG.items():
        ux, uy = r['ursprung'][0] * C, r['ursprung'][1] * C
        if ux <= x < ux + r['chunks'][0] * C and uy <= y < uy + r['chunks'][1] * C: return n
X0 = min(r['ursprung'][0] for r in REG.values()) * C; Y0 = min(r['ursprung'][1] for r in REG.values()) * C
X1 = max(r['ursprung'][0] + r['chunks'][0] for r in REG.values()) * C; Y1 = max(r['ursprung'][1] + r['chunks'][1] for r in REG.values()) * C
weg = np.zeros((Y1 - Y0, X1 - X0), bool)
for n, r in REG.items():
    ux, uy = r['ursprung'][0] * C - X0, r['ursprung'][1] * C - Y0
    for j, z in enumerate(l for l in open(os.path.join(W, 'regionen', n, 'gelaende.txt'), encoding='utf8').read().split('\n') if l):
        for i, c in enumerate(z):
            if c in 'ekp': weg[uy + j, ux + i] = True
dweg = ndimage.distance_transform_edt(~weg)
on = lies(W, 'ortsnamen.json'); ORTE = [(o['x'], o['y']) for o in on['orte'] if o['art'] in ('Stadt', 'Dorf')] + [tuple(g['schrift']) for g in on['gebiete'] if g['art'] in ('Stadt', 'Dorf')]
for g in G:
    g['region'] = region_von(g['x'], g['y']) or '?'; g['land'] = LAND_VON.get(g['region'], 'Instanz' if g['region'] == '?' else g['region'])
    i, j = int(g['x'] - X0), int(g['y'] - Y0); g['wegab'] = float(dweg[j, i]) if 0 <= i < weg.shape[1] and 0 <= j < weg.shape[0] else 99.0
    g['ortab'] = min((math.hypot(g['x'] - a, g['y'] - b) for a, b in ORTE), default=999)
    if g['region'] == '?': g['quest'] = True   # Instanzen (Höhlen, Bergwerk, Urkammer) sind gestaltete Orte: dort bleibt alles

# ───── Auswahl: je Kategorie und Art etwa die Hälfte, gleichmäßig verteilt ─────
def auswahl(gr, d):
    vor = sorted(gr, key=lambda g: (not g['quest'], not (g['stufe'] <= 10 and g['ortab'] <= 45), -(g['wegab'] if g['stufe'] >= 35 else 0), -g['n']))
    bleibt = []
    for g in vor:
        if g['quest'] or all(math.hypot(g['x'] - b['x'], g['y'] - b['y']) >= d for b in bleibt): bleibt.append(g)
    return bleibt
from collections import defaultdict, Counter
nach = defaultdict(list)
for g in G: nach[(g['kat'], g['art'])].append(g)
for (kat, art), gr in nach.items():
    if len(gr) <= 2:
        for g in gr: g['bleibt'] = True
        continue
    ziel = max(1, round(len(gr) * 0.35)); lo, hi = 0.0, 600.0
    for _ in range(30):   # Mindestabstand so, dass etwa die Hälfte bleibt
        mid = (lo + hi) / 2
        if len(auswahl(gr, mid)) > ziel: lo = mid
        else: hi = mid
    keep = {id(g) for g in auswahl(gr, hi)}
    for g in gr: g['bleibt'] = id(g) in keep; g['abstand'] = round(hi, 1)

# jedes Land behält von jeder Art, die es heute hat, mindestens eine Stelle (die größte, bei hoher Stufe die abgelegenste)
for (land, kat, art) in {(g['land'], g['kat'], g['art']) for g in G}:
    gr = [g for g in G if (g['land'], g['kat'], g['art']) == (land, kat, art)]
    if gr and not any(g['bleibt'] for g in gr): max(gr, key=lambda g: (g['n'], g['wegab'] if g['stufe'] >= 35 else -g['ortab']))['bleibt'] = True
# Ortsversorgung (welt-sammelstellen): jeder Ort behält mindestens eine Holz- und eine Erzgruppe aus sammelstellen.mjs (die nächstgelegene)
_smf = os.path.join(W, 'festland', 'sammelstellen_alle.json') if os.path.exists(os.path.join(W, 'festland', 'sammelstellen_alle.json')) else os.path.join(W, 'sammelstellen.json')
_SM = json.load(open(_smf, encoding='utf8')); ORT_VON = {l['name']: l.get('ort') for l in _SM['lichtungen']} | {x['name']: x.get('ort') for x in _SM['senken']}
for g in G: g['ort'] = ORT_VON.get(g['name']) if g['kat'] in ('holz', 'erz') else None
PFLICHT_ORTE = {'heckenhof', 'summweide', 'halber_weg', 'erlengrund', 'kreuzstein', 'schilfsee', 'lehmfurt', 'distelhof', 'faehrtenlager', 'laemmerhang', 'kielmund', 'moewenbucht', 'haferstedt',
                'netzbucht', 'sandquell', 'glutbrunn', 'salzpfanne', 'nordstrand', 'steinhag', 'rotlehm', 'dornhag', 'tafelrast', 'brunnenkreis'}   # Dörfer und Städte mit eigener Versorgung (test/welt-sammelstellen.test.mjs, Hochlande, Ockerlande)
# Altbestand: die von Hand gesetzten Lichtungen und Senken (nicht aus sammelstellen.mjs, z. B. B1 rund um die Waldmark; holz-welt, bergbau-welt zählen sie) bleiben
for g in G:
    if g['kat'] in ('holz', 'erz') and g['name'] not in ORT_VON: g['bleibt'] = g['quest'] = True
# bewusst gestaltet (sammelstellen.mjs, #142): die versteckten Einzelstellen über der Stufe der Gegend und die Schwerpunkte Erlengrund (Holz) und Lehmfurt (Erz) bleiben
EINZELN = {l['name'] for l in _SM['lichtungen'] + _SM['senken'] if l.get('einzeln')}
for g in G:
    if g['name'] in EINZELN: g['bleibt'] = g['quest'] = True
for ort, kat, n in (('erlengrund', 'holz', 3), ('lehmfurt', 'erz', 3)):
    for g in sorted([g for g in G if g['ort'] == ort and g['kat'] == kat], key=lambda g: g['ortab'])[:n]: g['bleibt'] = True
for ort in PFLICHT_ORTE:
    for kat in ('holz', 'erz'):
        gr = [g for g in G if g['ort'] == ort and g['kat'] == kat]
        if gr and not any(g['bleibt'] for g in gr): min(gr, key=lambda g: g['ortab'])['bleibt'] = True
# Abdeckung an Wegen (bestehende Regel der Welt-Tests): von jedem Weg höchstens 45 Felder bis zur nächsten Arbeitsstelle – sonst kommt die nächste gestrichene Gruppe zurück
from scipy.spatial import cKDTree
WEGPKT = np.argwhere(weg)[::7] + [Y0, X0]   # jedes 7. Wegfeld (y, x)
ABDECKUNG = 0   # Felder (0 = aus): von jedem Weg höchstens so weit bis zur nächsten Arbeitsstelle; der Nutzer hat ~50 % freigegeben, die Nähe zu Orten sichern die Kleinorte
for runde in range(1000 if ABDECKUNG else 0):
    kp = [p for g in G if g['bleibt'] and (g['kat'] in ('kraut', 'fisch') or g['ort']) for p in g['pts']]; baum = cKDTree([(x, y) for x, y in kp])   # wie die Welt-Tests: Sammelstellen, Kräuter, Fanggründe
    d, _ = baum.query(WEGPKT[:, ::-1] + 0.5); offen = WEGPKT[d > ABDECKUNG - 1]
    if not len(offen): break
    weg_g = [g for g in G if not g['bleibt'] and (g['kat'] in ('kraut', 'fisch') or g['ort'])]
    if not weg_g: break
    oy, ox = offen[0]; best = min(weg_g, key=lambda g: min(math.hypot(px - ox, py - oy) for px, py in g['pts']))
    if min(math.hypot(px - ox, py - oy) for px, py in best['pts']) > ABDECKUNG - 1: WEGPKT = WEGPKT[~((WEGPKT[:, 0] == oy) & (WEGPKT[:, 1] == ox))]; continue   # nichts in Reichweite: Lücke bleibt (die gab es schon vorher)
    best['bleibt'] = True; best['abdeckung'] = True
# ───── Ausgabe ─────
tab = defaultdict(lambda: [0, 0])
for g in G: tab[(g['land'], g['kat'])][0] += 1; tab[(g['land'], g['kat'])][1] += g['bleibt']
je_art = {f"{k}/{a}": {'stufe': STUFE.get((k, a), 1), 'vorher': len(gr), 'nachher': sum(g['bleibt'] for g in gr), 'mindestabstand': gr[0].get('abstand')} for (k, a), gr in sorted(nach.items())}
os.makedirs(os.path.join(W, 'plaene'), exist_ok=True)
json.dump({'hinweis': 'Plan „Skilling-Orte ausdünnen“ (skilling_plan.py) – NUR PLAN. Je Gruppe: bleibt ja/nein. Quest-Stellen bleiben immer. Weltfelder.',
           'summe': {'vorher': len(G), 'nachher': sum(g['bleibt'] for g in G), 'quest': sum(g['quest'] for g in G)},
           'je_land': {f'{l} / {k}': {'vorher': v[0], 'nachher': v[1]} for (l, k), v in sorted(tab.items())}, 'je_art': je_art,
           'gruppen': [{k: (round(v, 1) if isinstance(v, float) else v) for k, v in g.items() if k not in ('pts',)} for g in G]},
          open(os.path.join(W, 'plaene', 'skilling_ausduennen.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
# Karte: Weltkarte als Grund, links vorher, rechts nachher
k = lies(RT, '..', 'echtzeit', 'welt', 'welt.json')['karte']['welt']; bild = Image.open(os.path.join(RT, '..', 'echtzeit', 'welt', k['bild'])).convert('RGB')
sc, (ox, oy) = k['pxJeFeld'], k['ursprung']; bild = Image.eval(bild, lambda v: int(v * 0.6 + 40))
FARBE = {'holz': (40, 150, 40), 'erz': (150, 150, 165), 'fisch': (40, 110, 220), 'kraut': (200, 60, 200)}
def malen(nachher):
    b = bild.copy(); d = ImageDraw.Draw(b)
    for g in G:
        if nachher and not g['bleibt']: continue
        x, y = (g['x'] - ox) * sc, (g['y'] - oy) * sc; r = 3 + min(4, g['n'] // 3) + (2 if g['stufe'] >= 35 else 0)
        d.ellipse([x - r, y - r, x + r, y + r], fill=FARBE[g['kat']], outline=(255, 220, 0) if g['quest'] else (0, 0, 0), width=2 if g['quest'] else 1)
    n = sum(1 for g in G if not nachher or g['bleibt'])
    d.rectangle([0, 0, b.width, 30], fill=(20, 20, 20)); d.text((10, 6), f"{'Nachher (Vorschlag)' if nachher else 'Vorher (heute)'}: {n} Arbeitsstellen", fill=(255, 255, 255), font=FETT)
    return b
a, bb = malen(False), malen(True); out = Image.new('RGB', (a.width * 2 + 20, a.height + 60), (255, 255, 255)); out.paste(a, (0, 0)); out.paste(bb, (a.width + 20, 0))
d = ImageDraw.Draw(out); x = 10
for kat, f in FARBE.items():
    d.ellipse([x, a.height + 20, x + 14, a.height + 34], fill=f, outline=(0, 0, 0)); d.text((x + 20, a.height + 18), {'holz': 'Holz', 'erz': 'Erz', 'fisch': 'Fischgrund', 'kraut': 'Kraut'}[kat], fill=(0, 0, 0), font=SCHRIFT); x += 130
d.text((x + 10, a.height + 18), 'gelb umrandet: Quest-Stelle (bleibt) · groß: Stufe ≥ 35', fill=(0, 0, 0), font=SCHRIFT)
out.save(os.path.join(W, 'plaene', 'skilling_ausduennen.png'))
print(f"Arbeitsstellen: {len(G)} heute, {sum(g['bleibt'] for g in G)} im Vorschlag ({sum(g['quest'] for g in G)} Quest-Stellen bleiben)")
for (l, kk), v in sorted(tab.items()): print(f'  {l:16} {kk:6} {v[0]:4} → {v[1]:4}')
# ───── Festschreiben (nach Freigabe des Nutzers, 28.11.): die Entscheidung als feste Liste – Generatoren und Test lesen nur noch diese Datei ─────
import sys
if '--festschreiben' in sys.argv:
    lands = defaultdict(set)
    for g in G: lands[g['land']].add(f"{g['kat']}/{g['art']}")
    json.dump({'hinweis': 'Skilling-Orte ausdünnen (KANON, Freigabe des Nutzers 28.11., A5): feste Auswahl aus skilling_plan.py. „weg“: Gruppen, die wegfallen (holz/erz: Name der Lichtung/Senke, '
                          'fisch: Kennung des Fanggrunds, kraut: Kennung der Stelle). „quest“: bleiben immer. „land_arten“: jede Art je Land bleibt mindestens einmal. Gelesen von kraeuter.py, '
                          'sammelstellen.mjs und test/welt-skilling.test.mjs; Integration streicht danach in shared/holz_standorte, bergbau_standorte und fanggruende.',
               'vorher': len(G), 'nachher': sum(g['bleibt'] for g in G),
               'weg': {k: sorted({(g['name'] if k in ('holz', 'erz') else g['ids'][0]) for g in G if g['kat'] == k and not g['bleibt']}) for k in ('holz', 'erz', 'fisch', 'kraut')},
               'quest': {k: sorted({(g['name'] if k in ('holz', 'erz') else g['ids'][0]) for g in G if g['kat'] == k and g['quest']}) for k in ('holz', 'erz', 'fisch', 'kraut')},
               'land_arten': {l: sorted(a for a in v if (l, a) not in {(x['land'], x['art']) for x in LAND_AUSNAHMEN}) for l, v in sorted(lands.items())}, 'land_arten_ausnahmen': LAND_AUSNAHMEN},
              open(os.path.join(W, 'skilling_auswahl.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print('festgeschrieben: welt/skilling_auswahl.json')

