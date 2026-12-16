"""
World Pipeline – Etappe 2 (live 30.12.): die Lichtergrotte (Konzept doku/konzepte/splitterbinden-minispiel.md, KANON „Etappe 2“).
  · Die Grotte ist eine eigene Untergrund-Region „lichtergrotte“ (Chunks 385|300, 64 × 32 Felder): Höhlenboden um einen stillen See, kleine Becken,
    Bindesteine, Laternen, Ankunft und Ausgang im Süden. Systeme macht daraus eine Instanz (InstanzDef, shared/bosse.ts): Rechteck feld, je Spieler eine Kopie.
  · Ohne Eingang ist die Region unerreichbar und damit harmlos. Den Eingang am Rand des Rabenmoors (Felsen, Grottenmund, Lesestelle „lichtergrotte_eingang“,
    Plätze für Liam den Weisen, die Lichtkiste und eine Bankkiste) setzt das Skript nur mit --eingang – erst zur Freigabe von Etappe 2 in die Kette nehmen.
  · Modelle von Figuren (65a0a6ed): grotten_mund, grotten_bindestein_hell/_dunkel (Systeme schaltet je id), grotten_laterne_hell/_aus, lichttruhe, leuchtmoos, stalagmit_*.
Schreibt welt/lichtergrotte.json für Systeme (alles in Weltfeldern). Entfernt zuerst die eigenen Objekte: wiederholbar.
Aufruf (im Ordner realtime): python3 werkzeug/welt/lichtergrotte.py [--eingang | --entfernen]
"""
import json, os, sys, math
RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W = os.path.join(RT, 'welt'); C = 32
lies = lambda *p: json.load(open(os.path.join(*p), encoding='utf8'))
def schreibe_obj(d, obj):
    with open(os.path.join(d, 'objekte.json'), 'w', encoding='utf8') as f: f.write('[\n' + ',\n'.join(' ' + json.dumps(q, ensure_ascii=False, separators=(',', ':')) for q in obj) + ('\n' if obj else '') + ']\n')

# ---------- die Grotte (Region) ----------
GU = (385, 300); GB, GH = 64, 32; GX0, GY0 = GU[0] * C, GU[1] * C
SEE = (32, 13.5, 10.5, 5.2)            # Mitte x, y, Halbachsen (Region)
BECKEN = [(14, 9, 3.2, 2.2), (50, 9, 3.2, 2.2), (17, 21, 2.6, 1.8), (47, 21, 2.6, 1.8)]
def in_ell(x, y, e, d=0): return ((x - e[0]) / (e[2] + d)) ** 2 + ((y - e[1]) / (e[3] + d)) ** 2 <= 1
def zeichen(x, y):
    px, py = x + 0.5, y + 0.5
    wand = 0.9 * math.sin(px / 3.1 + py / 4.7) + 0.6 * math.sin(py / 2.3 - px / 5.3)   # unruhiger Höhlenrand
    innen = ((px - 32) / (25 + wand)) ** 2 + ((py - 15) / (12.5 + wand * 0.6)) ** 2 <= 1
    gang = 29 <= px <= 35 and 24 <= py <= 31                                           # Gang zum Ausgang im Süden
    if not (innen or gang): return 'F'
    if any(in_ell(px, py, e) for e in [SEE] + BECKEN): return 'w'
    return 'h'
gel = [''.join(zeichen(x, y) for x in range(GB)) for y in range(GH)]
# Bindesteine am Seeufer (der aktive wandert, Systeme), Laternen an den Wänden, Ankunft/Ausgang im Gang
BINDE = [(32, 6.2), (19.5, 14), (44.5, 14), (25, 21.2), (39, 21.2)]
LATERNEN = [(9.5, 15), (54.5, 15), (22, 4.6), (42, 4.6), (13, 21.5), (51, 21.5)]
ANKUNFT, AUSGANG = (32, 27.5), (32, 30.2)
IRRWISCH = [(10, 10), (54, 10), (32, 24)]
def frei(x, y): return gel[int(y)][int(x)] == 'h'
for p in BINDE + LATERNEN + [ANKUNFT, AUSGANG] + IRRWISCH: assert frei(*p), f'kein Boden bei {p}'
gobj = [{'id': f'lichtergrotte_bindestein_{i + 1}', 'objekt': 'grotten_bindestein_dunkel', 'x': x, 'y': y} for i, (x, y) in enumerate(BINDE)]
gobj += [{'id': f'lichtergrotte_laterne_{i + 1}', 'objekt': 'grotten_laterne_hell', 'x': x, 'y': y} for i, (x, y) in enumerate(LATERNEN)]
gobj += [{'id': 'lichtergrotte_saeule_1', 'objekt': 'stalagmit_gross', 'x': 26, 'y': 25.5}, {'id': 'lichtergrotte_saeule_2', 'objekt': 'stalagmit_gross', 'x': 38, 'y': 25.5}]
# Leuchtmoos am Ufer, Stalagmiten an den Wänden (nur Schmuck; Figuren 65a0a6ed)
gobj += [{'id': f'lichtergrotte_moos_{i + 1}', 'objekt': 'leuchtmoos', 'x': x, 'y': y} for i, (x, y) in enumerate([(26, 8), (38, 8), (21, 18), (43, 18), (11, 12.5), (53, 12.5), (32, 22)])]
gobj += [{'id': f'lichtergrotte_stalagmit_{i + 1}', 'objekt': 'stalagmit_klein' if i % 2 else 'stalagmit_gross', 'x': x, 'y': y} for i, (x, y) in enumerate([(17, 5.5), (47, 5.5), (10, 19), (55, 17), (30, 3.6), (35, 3.8), (20, 24.5), (44, 24.5)])]
# ---------- Eingang am Rand des Rabenmoors (nur mit --eingang) ----------
TUER = (6375, 6726)                     # Grottenmund im Torf am Moorrand, westlich der Waldstraße (6381)
DRAUSSEN = (TUER[0], TUER[1] + 2.4)
EINGANG_OBJ = [('lichtergrotte_mund', 'grotten_mund', TUER[0], TUER[1] - 2.75), ('lichtergrotte_fels_1', 'k_fels_breit', TUER[0] - 4.2, TUER[1] - 1.4),
               ('lichtergrotte_moos', 'leuchtmoos', TUER[0] + 1.8, TUER[1] + 0.6),
               ('lichtergrotte_lichtkiste', 'lichttruhe', TUER[0] - 3.5, TUER[1] + 3.0), ('lichtergrotte_bankkiste', 'steinhag_bankkiste', TUER[0] - 5.5, TUER[1] + 3.0)]
E2 = 'etappe2'                          # Stufe „etappe2“ (shared/stadtstufen.ts, Server & Systeme): nur, wo Etappe 2 in der Welt an ist
LIAM = (TUER[0] + 3.0, TUER[1] + 2.6)    # Platz für Liam den Weisen (Integration), Blick nach Westen zum Mund
IDS_RM = {e[0] for e in EINGANG_OBJ} | {'lichtergrotte_fels_2', 'lichtergrotte_fels_3', 'lichtergrotte_eingang', 'lichtergrotte_lichtkiste', 'lichtergrotte_bankkiste'}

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

# eigene Objekte am Eingang zuerst entfernen (auch ohne --eingang: dann bleibt er weg)
for n in REG:
    d = os.path.join(W, 'regionen', n); obj = lies(d, 'objekte.json'); sp = lies(d, 'spiel.json')
    if any(o.get('id') in IDS_RM for o in obj) or any(i.get('id') in IDS_RM for i in sp.get('interaktionen', [])):
        obj = [o for o in obj if o.get('id') not in IDS_RM]
        for o in obj:
            if o.get('ausbau_bis') == E2: del o['ausbau_bis']   # verdrängter Bewuchs: wieder wie vorher
        schreibe_obj(d, obj)
        sp['interaktionen'] = [i for i in sp.get('interaktionen', []) if i.get('id') not in IDS_RM]
        json.dump(sp, open(os.path.join(d, 'spiel.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
# Bewuchs, den der Eingang verdrängt hat, zurückstellen (welt/lichtergrotte_bewuchs.json, wie die Lichtungen)
BW = os.path.join(W, 'lichtergrotte_bewuchs.json')
if os.path.exists(BW):
    for n, liste in lies(BW).items():
        d = os.path.join(W, 'regionen', n); obj = lies(d, 'objekte.json'); da = {o.get('id') for o in obj}
        schreibe_obj(d, obj + [o for o in liste if o.get('id') not in da])
    os.remove(BW)
gd = os.path.join(W, 'regionen', 'lichtergrotte')
if '--entfernen' in sys.argv:
    if os.path.isdir(gd):
        for f in os.listdir(gd): os.remove(os.path.join(gd, f))
        os.rmdir(gd)
    print('Lichtergrotte: entfernt'); sys.exit(0)

os.makedirs(gd, exist_ok=True)
json.dump({'id': 'lichtergrotte', 'name': 'Die Lichtergrotte', 'untertitel': 'Am Rand des Rabenmoors (Instanz)', 'ursprung': list(GU), 'chunks': [GB // C, GH // C],
           'biom': 'hoehle', 'stufe': 1, 'ebene': 'untergrund'}, open(os.path.join(gd, 'region.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
open(os.path.join(gd, 'gelaende.txt'), 'w', encoding='utf8').write('\n'.join(gel) + '\n')
schreibe_obj(gd, gobj)
ziel_draussen = [DRAUSSEN[0], DRAUSSEN[1]]
json.dump({'start': [[ANKUNFT[0], ANKUNFT[1]]], 'figuren': [], 'spawnzonen': [], 'ausgaenge': [], 'kollision': {'sperren': [], 'freigeben': []},
           'interaktionen': [{'id': 'lichtergrotte_ausgang', 'art': 'eingang', 'x': AUSGANG[0], 'y': AUSGANG[1], 'radius': 2, 'abgleich': 'keiner',
                              'daten': {'text': 'Hinaus ins Rabenmoor.', 'tat': 'lichtergrotte_ausgang', 'knopf': 'Hinaus', 'ziel': ziel_draussen}}]},
          open(os.path.join(gd, 'spiel.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)

eingang = '--eingang' in sys.argv
if eingang:
    n = region_bei(*TUER); r = REG[n]; ux, uy = r['ursprung'][0] * C, r['ursprung'][1] * C; d = os.path.join(W, 'regionen', n)
    obj = lies(d, 'objekte.json'); sp = lies(d, 'spiel.json'); BIBK = {o['id']: o.get('kategorie') for o in lies(W, 'bibliothek', 'objekte.json')['objekte']}
    # Platz vor dem Fels (Etappe 2 je Welt, 16.12.): der Bewuchs bleibt stehen, weicht aber mit Stufe „etappe2“ (ausbau_bis);
    # Grottenmund, Kisten und Interaktionen zeigen sich erst ab dort (ausbau) – in Welten ohne Etappe 2 bleibt alles wie vorher
    weg = [o for o in obj if BIBK.get(o['objekt']) == 'bewuchs' and TUER[0] - 8 - ux <= o['x'] <= TUER[0] + 6 - ux and TUER[1] - 4 - uy <= o['y'] <= TUER[1] + 6 - uy]
    for o in weg: o['ausbau_bis'] = E2
    obj += [{'id': i, 'objekt': o, 'x': round(x - ux, 2), 'y': round(y - uy, 2), 'ausbau': E2} for i, o, x, y in EINGANG_OBJ]
    sp.setdefault('interaktionen', []).extend([
        {'id': 'lichtergrotte_eingang', 'art': 'eingang', 'ausbau': E2, 'x': TUER[0] - ux, 'y': TUER[1] - uy + 1.2, 'radius': 2, 'abgleich': 'keiner',
         'daten': {'text': 'Die Lichtergrotte. Aus dem Spalt im Fels dringt ein stilles, blaues Leuchten.', 'tat': 'lichtergrotte_eingang', 'knopf': 'Hineingehen',
                   'ziel': [GX0 + ANKUNFT[0], GY0 + ANKUNFT[1]]}},
        {'id': 'lichtergrotte_lichtkiste', 'art': 'lesen', 'ausbau': E2, 'x': TUER[0] - 3.5 - ux, 'y': TUER[1] + 4.2 - uy, 'radius': 1.8, 'abgleich': 'keiner', 'daten': {'art': 'lichtkiste', 'text': 'Die Lichtkiste.'}},
        {'id': 'lichtergrotte_bankkiste', 'art': 'lesen', 'ausbau': E2, 'x': TUER[0] - 5.5 - ux, 'y': TUER[1] + 4.4 - uy, 'radius': 1.8, 'abgleich': 'keiner',
         'daten': {'text': 'Die Bankkiste an der Lichtergrotte. Was du hier einlegst, liegt auf deinem Konto.'}}])
    schreibe_obj(d, obj); json.dump(sp, open(os.path.join(d, 'spiel.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)

w = lambda p: {'x': GX0 + p[0], 'y': GY0 + p[1]}
licht = [[GX0 + e[0] - e[2] + 0.5, GY0 + e[1] - e[3] + 0.5, GX0 + e[0] + e[2] - 0.5, GY0 + e[1] + e[3] - 0.5] for e in [SEE] + BECKEN]
json.dump({'hinweis': 'Lichtergrotte (lichtergrotte.py, Etappe 2): Region lichtergrotte als Instanz-Rechteck feld; Weltfelder. Eingang/Lichtkiste/Bankkiste/Liam stehen erst mit --eingang in der Welt.',
           'region': 'lichtergrotte', 'feld': [GX0, GY0, GX0 + GB - 1, GY0 + GH - 1], 'eingang_aktiv': eingang,
           'eingang': {'x': TUER[0], 'y': TUER[1] + 1.2}, 'draussen': {'x': DRAUSSEN[0], 'y': DRAUSSEN[1]}, 'ankunft': w(ANKUNFT), 'ausgang': w(AUSGANG),
           'liam': {'x': LIAM[0], 'y': LIAM[1], 'blick': [-1, 0]}, 'lichtkiste': {'x': TUER[0] - 3.5, 'y': TUER[1] + 3.0}, 'bankkiste': {'x': TUER[0] - 5.5, 'y': TUER[1] + 3.0},
           'bindesteine': [w(p) for p in BINDE], 'laternen': [w(p) for p in LATERNEN], 'lichtfelder': licht, 'irrwisch_start': [w(p) for p in IRRWISCH]},
          open(os.path.join(W, 'lichtergrotte.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(f'Lichtergrotte: Region {GB}×{GH} bei {GX0}|{GY0}, {len(BINDE)} Bindesteine, {len(LATERNEN)} Laternen, Eingang {"gesetzt" if eingang else "aus (erst mit --eingang)"}')
