"""
World Pipeline – Etappe 2: Arenen der Skilling-Bosse (Konzept doku/konzepte/skilling-bosse.md; Maße Systeme 7.12.: 24 × 24, Boss ~3 × 3, freier Ring ≥ 2,
Deckung/Felsbögen 6–9 Felder vom Boss, Gruppen bis 4).
  · „Der Kranke Kernbaum“: Waldlichtung als eigene Region „kernbaum_hain“ (draußen, Chunk 387|300); Zugang am Holzfällerhof in Erlengrund (östlich der Hecke).
  · „Der Bohrwurm“: Höhle als eigene Region „bohrwurm_kaverne“ (Untergrund, Chunk 388|300); Zugang im Stollen der Bergmannszunft in Steinhag (Westkammer).
  Systeme macht beide zu Instanzen (InstanzDef, Rechteck feld). Ohne Zugang sind die Regionen unerreichbar; die Zugänge setzt das Skript nur mit --eingang
  (erst zur Freigabe – die Boss-Modelle baut der Nutzer; kommen sie nicht bis etwa 15.12., rücken die Bosse in Etappe 3). Platzhalter-Objekte aus der Bibliothek.
Schreibt welt/skillingbosse.json für Systeme (Weltfelder). Entfernt zuerst die eigenen Objekte: wiederholbar.
Aufruf (im Ordner realtime): python3 werkzeug/welt/skillingbosse.py [--eingang | --entfernen]
"""
import json, os, sys, math
RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W = os.path.join(RT, 'welt'); C = 32
lies = lambda *p: json.load(open(os.path.join(*p), encoding='utf8'))
def schreibe_obj(d, obj):
    with open(os.path.join(d, 'objekte.json'), 'w', encoding='utf8') as f: f.write('[\n' + ',\n'.join(' ' + json.dumps(q, ensure_ascii=False, separators=(',', ':')) for q in obj) + ('\n' if obj else '') + ']\n')
def schreibe(d, datei, daten): json.dump(daten, open(os.path.join(d, datei), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
ring = lambda cx, cy, r, n, a0=0: [(round(cx + r * math.cos(a0 + i * 2 * math.pi / n), 1), round(cy + r * math.sin(a0 + i * 2 * math.pi / n), 1)) for i in range(n)]

E2 = 'etappe2'                                   # Stufe der Scheinstadt „etappe2“ (shared/stadtstufen.ts): Zugänge zeigen sich nur, wo Etappe 2 in der Welt an ist
BM = (16, 14)                                    # Boss-Mitte in beiden Arenen (Region)
ARENEN = {
 'kernbaum': dict(region='kernbaum_hain', name='Der Hain des Kranken Kernbaums', unter='Hinter dem Holzfällerhof in Erlengrund (Instanz)', u=(387, 300), ebene='draussen', biom='wald',
                  boden='f', rand='F', stufe=20,
                  zugang=('kernbaum_hain_eingang', 6415.5, 7016.6, 'Ein schmaler Pfad führt hinter dem Holzfällerhof in einen stillen Hain. Die Bäume dort knarren, ohne dass Wind geht.', 'Hineingehen'),
                  zregion='fl_186_211', zugang_obj=[('kernbaum_hain_schild', 'welt_wegweiser_01', 6414.2, 7015.6)], draussen=(6416, 7018.2), hinaus='Zurück zum Holzfällerhof.'),
 'bohrwurm': dict(region='bohrwurm_kaverne', name='Die Kaverne des Bohrwurms', unter='Tief im Stollen der Bergmannszunft (Instanz)', u=(388, 300), ebene='untergrund', biom='hoehle',
                  boden='h', rand='F', stufe=20,
                  zugang=('bohrwurm_kaverne_eingang', 11848.5, 9618.2, 'Ein frischer Durchbruch in der Wand. Dahinter dröhnt und mahlt etwas Großes durch den Fels.', 'Hindurchkriechen'),
                  zregion='steinhag_zunftstollen', zugang_obj=[('bohrwurm_kaverne_durchbruch', 'hoehle_tuer_01', 11848.5, 9617.0)], draussen=(11848.5, 9619.4), hinaus='Zurück in den Stollen.'),
}
IDS_ZUGANG = {a['zugang'][0] for a in ARENEN.values()} | {o[0] for a in ARENEN.values() for o in a['zugang_obj']}

def gelaende(a):
    def z(x, y):
        px, py = x + 0.5, y + 0.5; w = 0.8 * math.sin(px / 2.7 + py / 3.9) + 0.5 * math.sin(py / 2.1 - px / 4.3)
        if math.hypot(px - BM[0], py - BM[1]) <= 12.6 + w: return a['boden']                    # Rund von gut 24 Feldern
        if 14 <= px <= 18 and 25 <= py <= 31: return a['boden']                                 # Zugang im Süden
        return a['rand']
    return [''.join(z(x, y) for x in range(C)) for y in range(C)]
ANKUNFT, AUSGANG = (16, 28), (16, 30.2)

REG = {}
for n in os.listdir(os.path.join(W, 'regionen')):
    p = os.path.join(W, 'regionen', n, 'region.json')
    if os.path.exists(p):
        r = lies(p)
        if not r.get('entwurf'): REG[n] = r

for n in REG:   # eigene Zugänge entfernen (auch ohne --eingang)
    d = os.path.join(W, 'regionen', n); obj = lies(d, 'objekte.json'); sp = lies(d, 'spiel.json')
    if any(o.get('id') in IDS_ZUGANG for o in obj) or any(i.get('id') in IDS_ZUGANG for i in sp.get('interaktionen', [])):
        schreibe_obj(d, [o for o in obj if o.get('id') not in IDS_ZUGANG]); sp['interaktionen'] = [i for i in sp.get('interaktionen', []) if i.get('id') not in IDS_ZUGANG]; schreibe(d, 'spiel.json', sp)
if '--entfernen' in sys.argv:
    for a in ARENEN.values():
        d = os.path.join(W, 'regionen', a['region'])
        if os.path.isdir(d):
            for f in os.listdir(d): os.remove(os.path.join(d, f))
            os.rmdir(d)
    print('Skilling-Bosse: entfernt'); sys.exit(0)

eingang = '--eingang' in sys.argv; aus = {'hinweis': 'Arenen der Skilling-Bosse (skillingbosse.py, Etappe 2): je Region ein Instanz-Rechteck feld; Weltfelder. Zugänge erst mit --eingang.', 'eingang_aktiv': eingang}
for key, a in ARENEN.items():
    gx, gy = a['u'][0] * C, a['u'][1] * C; d = os.path.join(W, 'regionen', a['region']); os.makedirs(d, exist_ok=True)
    gel = gelaende(a); frei = lambda x, y: gel[int(y)][int(x)] == a['boden']
    schreibe(d, 'region.json', {'id': a['region'], 'name': a['name'], 'untertitel': a['unter'], 'ursprung': list(a['u']), 'chunks': [1, 1], 'biom': a['biom'], 'stufe': a['stufe'], 'ebene': a['ebene']})
    open(os.path.join(d, 'gelaende.txt'), 'w', encoding='utf8').write('\n'.join(gel) + '\n')
    w = lambda p: {'x': gx + p[0], 'y': gy + p[1]}
    if key == 'kernbaum':
        platten, aeste, deckung = ring(*BM, 2.2, 3, -math.pi / 2), ring(*BM, 4.8, 5, 0.3), ring(*BM, 7.5, 4, math.pi / 4)
        obj = [{'id': 'kernbaum_hain_baum', 'objekt': 'holz_kernbaum_01', 'x': BM[0], 'y': BM[1], 's': 1.6}]   # Platzhalter für den Boss (Modell vom Nutzer)
        obj += [{'id': f'kernbaum_hain_stamm_{i + 1}', 'objekt': 'wald_baumstamm_01' if i % 2 else 'wald_baumstamm_02', 'x': x, 'y': y} for i, (x, y) in enumerate(deckung)]
        teil = {'boss': w(BM), 'platten': [w(p) for p in platten], 'aeste': [w(p) for p in aeste], 'wurzel': w((BM[0], BM[1] + 3.2)), 'deckung': [w(p) for p in deckung]}
        pruef = aeste + deckung + [(BM[0], BM[1] + 3.2)]
    else:
        platten, boegen, adern = ring(*BM, 2.2, 4, math.pi / 4), ring(*BM, 7.5, 4, 0), ring(*BM, 10.2, 5, -math.pi / 2 + 0.4)
        obj = [{'id': f'bohrwurm_kaverne_bogen_{i + 1}', 'objekt': 'felsbogen', 'x': x, 'y': y} for i, (x, y) in enumerate(boegen)]   # Felsbogen von Figuren (65a0a6ed), darunter sicher
        teil = {'boss': w(BM), 'platten': [w(p) for p in platten], 'felsboegen': [{**w(p), 'r': 1.5} for p in boegen], 'adern': [w(p) for p in adern]}
        pruef = boegen + adern
    for p in pruef + [ANKUNFT, AUSGANG]: assert frei(*p), f'{key}: kein Boden bei {p}'
    schreibe_obj(d, obj)
    zx, zy = a['draussen']
    schreibe(d, 'spiel.json', {'start': [list(ANKUNFT)], 'figuren': [], 'spawnzonen': [], 'ausgaenge': [], 'kollision': {'sperren': [], 'freigeben': []},
                               'interaktionen': [{'id': a['region'] + '_ausgang', 'art': 'eingang', 'x': AUSGANG[0], 'y': AUSGANG[1], 'radius': 2, 'abgleich': 'keiner',
                                                  'daten': {'text': a['hinaus'], 'tat': a['region'] + '_ausgang', 'knopf': 'Hinaus', 'ziel': [zx, zy]}}]})
    zid, ex, ey, text, knopf = a['zugang']
    if eingang:
        n = a['zregion']; r = REG[n]; ux, uy = r['ursprung'][0] * C, r['ursprung'][1] * C; dz = os.path.join(W, 'regionen', n)
        zo = lies(dz, 'objekte.json') + [{'id': i, 'objekt': o, 'x': round(x - ux, 2), 'y': round(y - uy, 2), 'ausbau': E2} for i, o, x, y in a['zugang_obj']]
        sp = lies(dz, 'spiel.json'); sp.setdefault('interaktionen', []).append({'id': zid, 'art': 'eingang', 'ausbau': E2, 'x': round(ex - ux, 2), 'y': round(ey - uy, 2), 'radius': 2, 'abgleich': 'keiner',
                                                                                'daten': {'text': text, 'tat': zid, 'knopf': knopf, 'ziel': [gx + ANKUNFT[0], gy + ANKUNFT[1]]}})
        schreibe_obj(dz, zo); schreibe(dz, 'spiel.json', sp)
    aus[key] = {'region': a['region'], 'feld': [gx, gy, gx + C - 1, gy + C - 1], 'eingang': {'x': ex, 'y': ey, 'id': zid}, 'draussen': {'x': zx, 'y': zy},
                'ankunft': w(ANKUNFT), 'ausgang': w(AUSGANG), **teil}
json.dump(aus, open(os.path.join(W, 'skillingbosse.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(f'Skilling-Bosse: Hain des Kernbaums und Kaverne des Bohrwurms, Zugänge {"gesetzt" if eingang else "aus (erst mit --eingang)"}')
