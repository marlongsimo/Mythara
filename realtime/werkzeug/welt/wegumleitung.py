"""
World Pipeline – Wege frei machen (Issue #198, Meldung des Nutzers 28.11.): kein Objekt schneidet einen Weg ab.
Läuft in der Kette nach allen Generatoren und der Verdichtung, vor bauen.mjs; wiederholbar (Umwege im Gelände merkt es sich in welt/festland/wegumleitung_grund.json,
--entfernen am Anfang der Kette stellt das Gelände wieder her).
Für jedes Objekt (ohne Bewuchs), dessen Körper Wegfelder (Erdweg, Steinweg, Pflaster) so überdeckt, dass der Weg im Umkreis in Stücke zerfällt:
  · lose Kleinteile (Felsen, Holzstapel, Karren, Trümmer, Banner …) und kleine Stücke (Körper ≤ 1 Feld, z. B. Säulen), auf die keine Quest und kein Laden verweist → fallen weg
    (lose Kleinteile auf Erd-/Steinweg auch ohne Schnitt),
  · alles andere (Häuser, Quest-Objekte) bleibt stehen → der Weg wird um den Körper herumgeführt (ein Feld Abstand, nur Gelände),
  · Stadtmauern, Burgtürme und Tore: bewusste Ausnahme (Wege enden am Tor) – siehe AUSNAHME_OBJEKTE.
Aufruf (im Ordner realtime): python3 werkzeug/welt/wegumleitung.py [--entfernen]
"""
import json, os, sys, math, glob
RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W = os.path.join(RT, 'welt'); C = 32
lies = lambda *p: json.load(open(os.path.join(*p), encoding='utf8'))
BIB = {o['id']: o for o in lies(W, 'bibliothek', 'objekte.json')['objekte']}
ARTEN = {a['zeichen']: a for a in lies(W, 'bibliothek', 'gelaende.json')['arten']}
GRUND = os.path.join(W, 'festland', 'wegumleitung_grund.json'); grund = lies(GRUND) if os.path.exists(GRUND) else {}
LOSE = ('k_fels_klein', 'k_fels_gross', 'k_fels_breit', 'dorf_holzstapel_01', 'k_karren', 'k_karren_hoch', 'k_truemmer', 'k_banner_rot', 'k_banner_blau', 'k_kiste', 'k_faesser', 'dorf_fass_01',
        'wegrand_feldstein_1', 'wegrand_feldstein_2', 'wegrand_feldstein_3', 'wegrand_lesesteinhaufen', 'hochland_grubenholz')
AUSNAHME_OBJEKTE = ('burg_mauer', 'burg_eckturm', 'burg_tor', 'dorf_tor', 'graufurt_mauer', 'kielmund_mauer', 'steinhag_mauer')   # Präfixe: Stadtmauern und Tore
REF = ''.join(open(f, encoding='utf8').read() for f in glob.glob(os.path.join(RT, 'shared', '*.ts')) + glob.glob(os.path.join(RT, 'shared', '*.json')))

REGIONEN = {}
for n in os.listdir(os.path.join(W, 'regionen')):
    p = os.path.join(W, 'regionen', n, 'region.json')
    if os.path.exists(p):
        r = lies(p)
        if not r.get('ebene') and not r.get('entwurf'): REGIONEN[n] = r
def zeilen(n): return [list(l) for l in open(os.path.join(W, 'regionen', n, 'gelaende.txt'), encoding='utf8').read().split('\n') if l]
def schreibe(n, z): open(os.path.join(W, 'regionen', n, 'gelaende.txt'), 'w', encoding='utf8').write('\n'.join(''.join(l) for l in z) + '\n')

# ───── zurück (jeder Lauf beginnt damit) ─────
for n_, felder in grund.items():   # „region“: hier Weg gemalt (Wert: Boden vorher); „region~“: hier Weg entfernt (Wert: Boden, der statt Erdweg gemalt wurde)
    n, weg_weg = n_.rstrip('~'), n_.endswith('~')
    if n not in REGIONEN: continue
    z = zeilen(n)
    for k, c in felder.items():
        x, y = map(int, k.split(','))
        if not (0 <= y < len(z) and 0 <= x < len(z[0])): continue
        if weg_weg and z[y][x] == c: z[y][x] = 'e'
        elif not weg_weg and z[y][x] == 'e': z[y][x] = c
    schreibe(n, z)
if os.path.exists(GRUND): os.remove(GRUND)
if '--entfernen' in sys.argv: print('Wegumleitung: Gelände zurückgesetzt'); sys.exit(0)

def koerper(o):
    b = BIB.get(o['objekt']) or {}; k = o.get('kollision') or b.get('kollision') or {}; s = o.get('s', 1); f = -1 if o.get('spiegeln') else 1; x, y = o['x'], o['y']
    if k.get('art') == 'kreis': return [(x - k['r'] * s, y - k['r'] * s, x + k['r'] * s, y + k['r'] * s)]
    rs = [(k['x'], k['y'], k['x'] + k['b'], k['y'] + k['h'])] if k.get('art') == 'rechteck' else [(c['x0'], c['y0'], c['x1'], c['y1']) for c in k.get('koerper', [])]
    out = []
    for a, b_, c, d in rs:
        a, c = sorted((a * f, c * f))
        if (o.get('dreh', 0) % 180) == 90: a, b_, c, d = b_, a, d, c
        out.append((x + a * s, y + b_ * s, x + c * s, y + d * s))
    return out
def zellen(rs, rand=0.0):
    out = set()
    for a, b, c, d in rs:
        for y in range(math.floor(b - rand), math.ceil(d + rand)):
            for x in range(math.floor(a - rand), math.ceil(c + rand)):
                if x + 1 > a - rand and x < c + rand and y + 1 > b - rand and y < d + rand: out.add((x, y))
    return out
def teile(z, mindest=3, nah=()):   # Wegstücke (4er-Nachbarschaft); Splitter unter {mindest} Feldern und Reste ganz am Körper (nah: Körperfelder + 1, z. B. Weg zwischen Hauswänden) zählen nicht
    z = set(z); n = 0
    while z:
        st = [z.pop()]; k = 1; weit = st[0] not in nah
        while st:
            x, y = st.pop()
            for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if q in z: z.discard(q); st.append(q); k += 1; weit = weit or q not in nah
        n += k >= mindest and weit
    return n

# ───── ganze Welt in Weltfeldern (Wege laufen über Regionsgrenzen) ─────
Z, UR, OBJ, ZELLE = {}, {}, {}, {}   # Region → Zeilen / Ursprung / Objekte; Weltfeld → (Region, x, y)
for n in sorted(REGIONEN):
    r = REGIONEN[n]; ux, uy = r['ursprung'][0] * C, r['ursprung'][1] * C; UR[n] = (ux, uy); Z[n] = zeilen(n); OBJ[n] = lies(W, 'regionen', n, 'objekte.json')
    for y, l in enumerate(Z[n]):
        for x in range(len(l)): ZELLE.setdefault((ux + x, uy + y), (n, x, y))
zeichen = lambda q: (lambda t: Z[t[0]][t[2]][t[1]] if t else None)(ZELLE.get(q))
def setze(q, c):
    n, x, y = ZELLE[q]; Z[n][y][x] = c
WEG = {q for q in ZELLE if zeichen(q) in 'ekp'}
welt_koerper = lambda n, o: [(a + UR[n][0], b + UR[n][1], c + UR[n][0], d + UR[n][1]) for a, b, c, d in koerper(o)]
# Gefahr (KANON „Wege sind sicher“): Umwege meiden Felder, die ein Gegnerlager erreicht (Wandern + Aggro + 2, wie wegsicher.py) – Stand des letzten weltzonen.ts
GEFAHR = set()
_zt = os.path.join(RT, 'shared', 'weltzonen.ts')
if os.path.exists(_zt):
    import re
    _cfg = open(os.path.join(RT, 'shared', 'config.ts'), encoding='utf8').read(); _ka = float(re.search(r'AGGRO:\s*([\d.]+)', _cfg).group(1)); _art = {}
    for m in re.finditer(r'^  ([a-z_0-9]+): \{ name:(.*?)(?=^  [a-z_0-9]+: \{ name:|\Z)', _cfg, re.M | re.S):
        a = re.search(r'aggroReich:\s*([\d.]+)', m.group(2)); _art[m.group(1)] = (float(a.group(1)) if a else None, bool(re.search(r'aggressiv:\s*false', m.group(2))))
    for l_ in open(_zt, encoding='utf8'):
        if not l_.strip().startswith('{"region"'): continue
        z_ = json.loads(l_.strip().rstrip(','))
        if z_['region'] not in REGIONEN: continue
        for l in z_['lager']:
            ag, fr = _art.get(l['art'], (None, False))
            if fr or (z_.get('aggro') == 0 and ag is None) or l.get('streif'): continue
            r_ = (l.get('wandern', z_.get('wandern', 4)) + (ag if ag is not None else l.get('aggro', z_.get('aggro', _ka))) + 2.5); x_, y_ = z_['x0'] + l['x'] * 2, z_['y0'] + l['y'] * 2
            for yy in range(math.floor(y_ - r_), math.ceil(y_ + r_)):
                for xx in range(math.floor(x_ - r_), math.ceil(x_ + r_)):
                    if math.hypot(xx + 0.5 - x_, yy + 0.5 - y_) < r_: GEFAHR.add((xx, yy))
weg_raus, umwege, ausnahmen, neu_grund, geaendert, raus = [], [], [], {}, set(), {}
# Handkorrekturen (Regionsfelder), wo ein Umweg hässlich oder unsicher würde: Weg weg (Rechtecke x0, y0, x1, y1 einschließlich, Boden aus dem Nachbarfeld) und neu (Rechtecke)
KORREKTUREN = {
    'westmark': {'grund': 'Trampelpfad lief durch die Hütte mit dem Loch (Questort P4); westlich stehen die Banditenspäher. Der Pfad endet von Süden an der Tür und führt östlich an Hütte, Zaun und Kisten vorbei hinauf zum Waldweg.',
                 'weg': [(26, 109, 29, 119)], 'neu': [(29, 108, 37, 108), (36, 108, 37, 121), (30, 121, 37, 121)]},
}
for n, k in KORREKTUREN.items():
    if n not in Z: continue
    for x0_, y0_, x1_, y1_ in k['weg']:
        for y in range(y0_, y1_ + 1):
            for x in range(x0_, x1_ + 1):
                if Z[n][y][x] in 'ekp':
                    nb = next((Z[n][y][xx] for xx in (x0_ - 1, x1_ + 1, x0_ - 2, x1_ + 2) if 0 <= xx < len(Z[n][y]) and Z[n][y][xx] not in 'ekp'), '.')
                    neu_grund.setdefault(n + '~', {})[f'{x},{y}'] = nb; Z[n][y][x] = nb; geaendert.add(n)
    for x0_, y0_, x1_, y1_ in k['neu']:
        for y in range(y0_, y1_ + 1):
            for x in range(x0_, x1_ + 1):
                if Z[n][y][x] not in 'ekp': neu_grund.setdefault(n, {})[f'{x},{y}'] = Z[n][y][x]; Z[n][y][x] = 'e'; geaendert.add(n)
WEG = {q for q in ZELLE if zeichen(q) in 'ekp'}
from collections import deque
for durchgang in range(5):   # wiederholen, bis nichts mehr dazukommt (ein weggenommenes Teil oder ein Umweg kann ein anderes Objekt neu zum Schnitt machen)
    vorher = (sum(len(v) for v in raus.values()), sum(len(v) for v in neu_grund.values()))
    for n_, ids in raus.items(): OBJ[n_] = [o for o in OBJ[n_] if o["id"] not in ids]
    belegt, voll = {}, set()
    for n in OBJ:
        for o in OBJ[n]:   # alle Körper, auch Bäume (sie sperren im Gehraster mit)
            rs = welt_koerper(n, o)
            for q in zellen(rs): belegt.setdefault(q, []).append(o['id'])
            voll |= zellen(rs, 0.5)
    gesperrt = {q for q in WEG if q in belegt}
    def frei_z(q):
        c = zeichen(q); a = ARTEN.get(c) or {}
        return c is not None and a.get('begehbar') and not a.get('wasser') and c not in 'dhX' and q not in voll
    for n in sorted(OBJ):
        for o in OBJ[n]:
            if (BIB.get(o['objekt']) or {}).get('kategorie') == 'bewuchs' or str(o['id']).startswith('ko_'): continue
            kz = zellen(welt_koerper(n, o)); f = kz & WEG
            if not f: continue
            if o['objekt'] in LOSE and any(zeichen(q) != 'p' for q in f) and f'"{o["id"]}"' not in REF and f"'{o['id']}'" not in REF:   # loses Kleinteil auf Erd-/Steinweg: immer weg
                raus.setdefault(n, set()).add(o['id']); weg_raus.append(f"{n}/{o['id']} ({o['objekt']})"); continue
            xs = [x for x, y in f]; ys = [y for x, y in f]; x0, x1, y0, y1 = min(xs) - 10, max(xs) + 10, min(ys) - 10, max(ys) + 10
            fenster = {q for q in WEG if x0 <= q[0] <= x1 and y0 <= q[1] <= y1}
            # Nachbarn (Körper bis 2 Felder entfernt) zählen mit: zwei Stücke, die nur zusammen einen Weg sperren (Säule neben Halbmauer), sähe man einzeln nie
            rand2 = {(x + i, y + j) for x, y in kz for i in range(-2, 3) for j in range(-2, 3)}; nachbarn = {i_ for q in rand2 for i_ in belegt.get(q, [])} - {o['id']}
            andere = {q for q in fenster if q in gesperrt and q not in f and not (set(belegt.get(q, [])) & nachbarn)}
            nah = {(x + i, y + j) for x, y in kz for i in (-1, 0, 1) for j in (-1, 0, 1)}
            if teile(fenster - andere - f, nah=nah) <= teile(fenster - andere, nah=nah): continue   # schneidet nicht ab
            if o['objekt'].startswith(AUSNAHME_OBJEKTE):
                if not durchgang: ausnahmen.append(f"{n}/{o['id']}")
                continue
            klein = all(c_ - a_ <= 1.0 and d_ - b_ <= 1.0 for a_, b_, c_, d_ in welt_koerper(n, o))   # Säule, Pfahl, Stein: ein Umweg lohnt nicht
            if (o['objekt'] in LOSE or klein) and f'"{o["id"]}"' not in REF and f"'{o['id']}'" not in REF: raus.setdefault(n, set()).add(o['id']); weg_raus.append(f"{n}/{o['id']} ({o['objekt']})"); continue
            # Umweg: die Wegstücke, in die der Weg zerfällt, mit dem kürzesten freien Pfad verbinden (begehbarer Boden, kein Körper – auch kein Baum – in 0,5 Feldern)
            stuecke, rest = [], set(fenster - andere - f)
            while rest:
                st = [rest.pop()]; teil = set(st)
                while st:
                    x, y = st.pop()
                    for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                        if q in rest: rest.discard(q); teil.add(q); st.append(q)
                if len(teil) >= 3 and teil - nah: stuecke.append(teil)
            stuecke.sort(key=len, reverse=True); haupt = set(stuecke[0]); gemalt = 0
            for teil in stuecke[1:]:
                for sicher, rw in ((True, 6), (True, 16), (False, 6)):   # erst ein Umweg außer Reichweite der Gegner (nah, dann weiter), sonst irgendeiner
                    dq = deque(teil); vor = {q: None for q in teil}; ziel = None
                    while dq and ziel is None:
                        q = dq.popleft()
                        for nq in ((q[0] + 1, q[1]), (q[0] - 1, q[1]), (q[0], q[1] + 1), (q[0], q[1] - 1)):
                            if nq in vor or not (x0 - rw <= nq[0] <= x1 + rw and y0 - rw <= nq[1] <= y1 + rw): continue
                            if nq in haupt: vor[nq] = q; ziel = nq; break
                            if frei_z(nq) and not (sicher and nq in GEFAHR and zeichen(nq) not in 'ekp'): vor[nq] = q; dq.append(nq)
                    if ziel is not None: break
                if ziel is None: continue
                q = vor[ziel]
                while q is not None and q not in teil:
                    c = zeichen(q)
                    if c not in 'ekp':
                        rn, rx, ry = ZELLE[q]; neu_grund.setdefault(rn, {})[f'{rx},{ry}'] = c; setze(q, 'e'); WEG.add(q); gemalt += 1; geaendert.add(rn)
                    q = vor[q]
                haupt |= teil
            if gemalt or not durchgang: umwege.append(f"{n}/{o['id']} ({o['objekt']}): {gemalt} Felder Umweg")
    if (sum(len(v) for v in raus.values()), sum(len(v) for v in neu_grund.values())) == vorher: break
for n, ids in raus.items():   # OBJ ist schon ohne die Teile aus früheren Durchgängen, der Filter nimmt die des letzten
    with open(os.path.join(W, 'regionen', n, 'objekte.json'), 'w', encoding='utf8') as fh:
        rest = [o for o in OBJ[n] if o['id'] not in ids]; fh.write('[\n' + ',\n'.join(' ' + json.dumps(q, ensure_ascii=False, separators=(',', ':')) for q in rest) + '\n]\n')
for n in geaendert: schreibe(n, Z[n])
json.dump(neu_grund, open(GRUND, 'w', encoding='utf8'))
print(f'Wegumleitung ({durchgang + 1} Durchgänge): {len(weg_raus)} lose Teile vom Weg genommen, {len(umwege)} Umwege, {len(ausnahmen)} Ausnahmen (Mauern/Tore)')
for l in (umwege + weg_raus)[:60]: print('  ' + l)
