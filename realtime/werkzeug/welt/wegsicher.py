"""
World Pipeline – Wege sind sicher (KANON „Wege sind sicher“, Nutzer 28.11.): Auf klaren Wegen (Straßen, Feldwege, Pflaster) greift kein Gegner an.
Prüft jeden Gegner der offenen Welt aus shared/weltzonen.ts (Gegnerplätze, gebaute Lager, Streifgebiete):
  · Lager: Reichweite = Wandern (Umherstreifen ums Lager) + Aggro (Gegnerart: aggroReich, sonst Zone, sonst K.AGGRO 5,5) + Reserve (2 Felder);
    verletzt, wenn ein Wegfeld näher am Lager liegt.
  · Streifgebiet: das Tier läuft im ganzen Rechteck – verletzt, wenn ein Wegfeld im Rechteck plus Aggro + Reserve liegt.
  · Nicht aggressive Gegner (aggressiv: false, z. B. Zielscheiben, Hasen) zählen nicht. Bewusste Ausnahmen: AUSNAHMEN (z. B. Wegelagerer einer Quest).
Ausgabe: je Land die Zahl der Verstöße, die schlimmsten Stellen; schreibt welt/wegsicher.json (für Test und Umbau).
Aufruf (im Ordner realtime, nach weltzonen.py): python3 werkzeug/welt/wegsicher.py [--alle]
"""
import json, os, re, sys, math
import numpy as np
from scipy import ndimage
RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W = os.path.join(RT, 'welt'); C = 32
RESERVE = 2.0
WEG = set('ekp')                   # Erdweg, Steinweg, Pflaster
AUSNAHMEN = {}                     # Gegnerart oder Lager-Kennung → Grund (bewusst am Weg, z. B. Wegelagerer einer Quest)
cfg = open(os.path.join(RT, 'shared', 'config.ts'), encoding='utf8').read()
K_AGGRO = float(re.search(r'AGGRO:\s*([\d.]+)', cfg).group(1))
ART = {}
for m in re.finditer(r'^  ([a-z_0-9]+): \{ name:(.*?)(?=^  [a-z_0-9]+: \{ name:|\Z)', cfg, re.M | re.S):
    t = m.group(2); a = re.search(r'aggroReich:\s*([\d.]+)', t)
    ART[m.group(1)] = {'aggro': float(a.group(1)) if a else None, 'friedlich': bool(re.search(r'aggressiv:\s*false', t))}
ZONEN = [json.loads(l.strip().rstrip(',')) for l in open(os.path.join(RT, 'shared', 'weltzonen.ts'), encoding='utf8') if l.strip().startswith('{"region"')]

# Wegfelder der Oberwelt
REG = {}
for n in os.listdir(os.path.join(W, 'regionen')):
    p = os.path.join(W, 'regionen', n, 'region.json')
    if not os.path.exists(p): continue
    r = json.load(open(p, encoding='utf8'))
    if r.get('ebene') or r.get('entwurf'): continue
    REG[n] = r
X0 = min(r['ursprung'][0] for r in REG.values()) * C; Y0 = min(r['ursprung'][1] for r in REG.values()) * C
X1 = max((r['ursprung'][0] + r['chunks'][0]) for r in REG.values()) * C; Y1 = max((r['ursprung'][1] + r['chunks'][1]) for r in REG.values()) * C
weg = np.zeros((Y1 - Y0, X1 - X0), bool)
for n, r in REG.items():
    ux, uy = r['ursprung'][0] * C - X0, r['ursprung'][1] * C - Y0
    for j, z in enumerate(l for l in open(os.path.join(W, 'regionen', n, 'gelaende.txt'), encoding='utf8').read().split('\n') if l):
        for i, c in enumerate(z):
            if c in WEG: weg[uy + j, ux + i] = True
dweg = ndimage.distance_transform_edt(~weg)
def wegab(x, y):   # genau: vom Punkt zur Mitte des nächsten Wegfelds (wie test/welt-wegsicher.test.mjs)
    i, j = int(x - X0), int(y - Y0)
    if not (0 <= i < weg.shape[1] and 0 <= j < weg.shape[0]): return 999.0
    d0 = float(dweg[j, i])
    if d0 > 40: return d0
    r = int(d0) + 2; ys, xs = np.nonzero(weg[max(0, j - r):j + r + 1, max(0, i - r):i + r + 1])
    if not len(xs): return d0
    return float(np.min(np.hypot(xs + max(0, i - r) + X0 + 0.5 - x, ys + max(0, j - r) + Y0 + 0.5 - y)))

# Land je Punkt (für die Übersicht): Name des Kampfgebiets bzw. der Region
verstoesse, geprueft = [], 0
for z in ZONEN:
    if z['region'] not in REG: continue   # Instanzen und Untergrund: dort gibt es keine Wege der Oberwelt
    za = z.get('aggro')
    for l in z['lager']:
        a = ART.get(l['art'], {})
        if a.get('friedlich') or (za == 0 and a.get('aggro') is None): continue
        if l['art'] in AUSNAHMEN: continue
        aggro = a.get('aggro') if a.get('aggro') is not None else l['aggro'] if 'aggro' in l else (za if za is not None else K_AGGRO)   # wie sim.ts: Gegnerart, dann Lager, dann Zone
        wd = l.get('wandern', z.get('wandern', 4) or 0)
        hx, hy = z['x0'] + l['x'] * 2, z['y0'] + l['y'] * 2; geprueft += 1
        if l.get('streif'):
            s = l['streif']; rx0, ry0, rx1, ry1 = z['x0'] + s[0] * 2, z['y0'] + s[1] * 2, z['x0'] + s[2] * 2, z['y0'] + s[3] * 2
            r = aggro + RESERVE; a0, b0 = int(max(0, rx0 - r - X0)), int(max(0, ry0 - r - Y0)); a1, b1 = int(min(weg.shape[1], rx1 + r - X0)), int(min(weg.shape[0], ry1 + r - Y0))
            n_weg = int(weg[b0:b1, a0:a1].sum())
            if n_weg: verstoesse.append({'art': l['art'], 'zone': z['name'], 'region': z['region'], 'x': round(hx, 1), 'y': round(hy, 1), 'typ': 'streif', 'rechteck': [rx0, ry0, rx1, ry1], 'wegfelder': n_weg, 'noetig': round(r, 1), 'abstand': 0.0})
            continue
        noetig = wd + aggro + RESERVE; d = wegab(hx, hy)
        if d < noetig: verstoesse.append({'art': l['art'], 'zone': z['name'], 'region': z['region'], 'x': round(hx, 1), 'y': round(hy, 1), 'typ': 'lager', 'abstand': round(d, 1), 'noetig': round(noetig, 1), 'gp': bool(l.get('gp'))})

from collections import Counter, defaultdict
je = Counter(v['zone'] for v in verstoesse); je_typ = defaultdict(Counter)
for v in verstoesse: je_typ[v['zone']][v['typ']] += 1
ANFAENGER = ('Waldmark', 'Weidenhain', 'Der Kreuzwald', 'Die Westmark', 'Die Obstwiesen', 'Der Osthof', 'Der Nordwald', 'Die Riedwiesen', 'Der Nordsaum', 'Der Osthang', 'Rabenmoor')
json.dump({'hinweis': 'Wege sind sicher (wegsicher.py): Gegner, deren Reichweite (Wandern + Aggro + Reserve) oder Streifgebiet (+ Aggro + Reserve) ein Wegfeld erreicht. Weltfelder.',
           'reserve': RESERVE, 'geprueft': geprueft, 'verstoesse': sorted(verstoesse, key=lambda v: (v['abstand'] - v['noetig']))}, open(os.path.join(W, 'wegsicher.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(f'Wege sind sicher: {geprueft} Gegner geprüft, {len(verstoesse)} erreichen einen Weg ({sum(1 for v in verstoesse if v["typ"] == "streif")} in Streifgebieten)')
for zn, k in sorted(je.items(), key=lambda t: (-(t[0] in ANFAENGER), -t[1])): print(f'  {"★ " if zn in ANFAENGER else "  "}{zn:32} {k:4}   {dict(je_typ[zn])}')
if '--alle' in sys.argv or True:
    print('Schlimmste Stellen (Anfängergebiete zuerst):')
    for v in sorted(verstoesse, key=lambda v: (v['zone'] not in ANFAENGER, v['abstand'] - v['noetig']))[:15]:
        print(f"  {v['zone']:24} {v['art']:20} {v['x']:7}|{v['y']:<7} {v['typ']:6} Weg {v['abstand']} Felder, nötig {v['noetig']}" + (f", {v['wegfelder']} Wegfelder im Gebiet" if v['typ'] == 'streif' else ''))
