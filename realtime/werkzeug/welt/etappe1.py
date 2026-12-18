"""
World Pipeline – Etappe 1 (live 14.12.): Splittersteine vor den Orten und Jagdtafeln.
  · 9 Splittersteine (Vorgabe des Nutzers 2.12.: etwas außerhalb der Orte am Hauptweg). Die Stellen sind fest mit Systeme abgestimmt
    (shared/splitternetz.ts: Ankunft = Stein + 2 Felder nach Süden) – darum ohne Ausweichen. Objekt „splitterstein“ (ungebunden; die Oberfläche
    schaltet je Spieler auf „splitterstein_gebunden“), Interaktion „splitterstein_<id>“ (art lesen – das Weltformat shared/welt/form.ts kennt keine eigene Art –,
    daten.art splitterstein, daten.stein) vor dem Stein.
  · 3 Jagdtafeln (Weidenhain, Grauwacht, Glutbrunn; Stellen mit Quests/Integration abgestimmt), Interaktion art lesen, daten.art jagdtafel, daten.tafel.
Schreibt welt/etappe1_orte.json. Läuft in der Kette nach marktstaende.py, vor verdichten/wegumleitung; entfernt zuerst die eigenen Objekte: wiederholbar.
Aufruf (im Ordner realtime): python3 werkzeug/welt/etappe1.py [--entfernen]
"""
import json, os, sys
RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W = os.path.join(RT, 'welt'); C = 32
lies = lambda *p: json.load(open(os.path.join(*p), encoding='utf8'))
STEINE = [('graufurt', 'Graufurt', 6613.5, 6507.5), ('nordsaum', 'Nordsaum', 6699.5, 6381.5), ('erlengrund', 'Erlengrund', 6446.5, 7004.5),
          ('grauwacht', 'Grauwacht', 6740.5, 5804.5), ('huegelgrund', 'Hügelgrund', 6208.5, 5839.5), ('hochpass', 'Hochpass', 6958.5, 5641.5),
          ('glutbrunn', 'Glutbrunn', 7093.5, 6931.5), ('rotlehm', 'Rotlehm', 6825.5, 7268.5), ('tafelrast', 'Tafelrast', 7442.5, 7490.5),
          # Weidenhain (Nutzer 4.12. „Ja bitte“): auf dem Platz an der Linde neben dem Bindestein; die Ankunft bleibt die der Quest (6452.5|6684.5), 2,8 Felder entfernt
          ('weidenhain_linde', 'Weidenhain', 6454.5, 6682.5)]
ANKUNFT = {'weidenhain_linde': [6452.5, 6684.5]}   # sonst Stein + 2 nach Süden (shared/splitternetz.ts)
# Interaktion der Jagdtafel AUF dem Brett (Fehler Build 2.2, 18.12.: 1,2 Felder davor war das Brett selbst nicht antippbar und die
# Mühlentür in Weidenhain lag näher; Grundsatz Leitstelle: Klickflächen aus den Daten, nicht aus festen Abständen im Code)
TAFEL_VOR = 0.0
TAFELN = [('jagdtafel_weidenhain', 'Weidenhain', 6460.5, 6690.5), ('jagdtafel_grauwacht', 'Grauwacht', 6712.5, 5754.5), ('jagdtafel_glutbrunn', 'Glutbrunn', 7154.5, 6956.5)]
# Quest-Steine des Netzes (bestehende Wegsteine der Generatoren): bekommen das Splitterstein-Modell und die Umschalt-Marken; Weidenhain hat an der Linde
# einen Bindestein (andere Station) und bleibt wie er ist
QUEST_STEINE = [('kielmund', 'fl_186_225', 'kielmund_wegstein'), ('steinhag', 'fl_216_183', 'steinhag_wegstein')]
IDS = {'splitterstein_' + s[0] for s in STEINE} | {'splitterstein_' + s[0] + '_gebunden' for s in STEINE} | {t[0] for t in TAFELN} | {q[2] + '_gebunden' for q in QUEST_STEINE} | {q[2] + '_splitter' for q in QUEST_STEINE}
# Sichtbar erst mit Etappe 1 (Systeme 8d5852db: Scheinstadt „etappe1“ an ETAPPE1_AN): neue Objekte ausbau „etappe1“, was mit Etappe 1 weicht, ausbau_bis „etappe1“.
# Die Lesestellen tragen objekt (Kennung der Platzierung) und erben so die Stufe; die der Steine setzen ausbau selbst, damit sie nach dem Binden nicht mit verschwinden.
E1 = 'etappe1'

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

daten = {}
def region_daten(n):
    if n not in daten:
        d = os.path.join(W, 'regionen', n); sp = lies(d, 'spiel.json')
        obj = [o for o in lies(d, 'objekte.json') if o.get('id') not in IDS]
        for o in obj:   # Quest-Steine: alter Wegstein zurück (bis Etappe 1 sichtbar)
            if o.get('id') in {q[2] for q in QUEST_STEINE}: o['objekt'] = 'moor_menhir_02'; o.pop('ausbau', None); o.pop('ausbau_bis', None)
        daten[n] = [obj, {**sp, 'interaktionen': [i for i in sp.get('interaktionen', []) if i.get('id') not in IDS]}]
    return daten[n]
for n in REG:   # zuerst die eigenen entfernen (auch in Regionen, in die nichts mehr kommt)
    d = os.path.join(W, 'regionen', n)
    if any(o.get('id') in IDS or o.get('id') in {q[2] for q in QUEST_STEINE} for o in lies(d, 'objekte.json')): region_daten(n)
liste = {'steine': [], 'tafeln': []}
if '--entfernen' not in sys.argv:
    for sid, ort, wx, wy in STEINE:
        n = region_bei(wx, wy); ux, uy = REG[n]['ursprung'][0] * C, REG[n]['ursprung'][1] * C; obj, sp = region_daten(n); kid = 'splitterstein_' + sid
        # Modellwechsel je Spieler (Oberfläche 4.12., ausbau-Prinzip der Stadtstufen): ungebunden bis zum Binden, danach die gebundene Fassung an derselben Stelle
        obj.append({'id': kid, 'objekt': 'splitterstein', 'x': wx - ux, 'y': wy - uy, 'ausbau': E1, 'ausbau_bis': kid})
        obj.append({'id': kid + '_gebunden', 'objekt': 'splitterstein_gebunden', 'x': wx - ux, 'y': wy - uy, 'ausbau': kid})
        sp['interaktionen'].append({'id': kid, 'art': 'lesen', 'objekt': kid, 'ausbau': E1, 'x': wx - ux, 'y': wy - uy + 1.6, 'radius': 1.8, 'abgleich': 'keiner',   # Weltformat kennt nur lesen …; die Art steht in daten.art
                                    'daten': {'art': 'splitterstein', 'stein': sid, 'text': f'Der Splitterstein von {ort}.'}})
        liste['steine'].append({'id': sid, 'ort': ort, 'region': n, 'stein': [wx, wy], 'ankunft': ANKUNFT.get(sid, [wx, wy + 2]), 'interaktion': [wx, wy + 1.6]})
    for sid, n, oid in QUEST_STEINE:
        obj, sp = region_daten(n); o = next((o for o in obj if o.get('id') == oid), None)
        if not o: print(f'  Quest-Stein {oid} fehlt in {n}'); continue
        o['ausbau_bis'] = E1   # der alte Wegstein weicht mit Etappe 1 dem Splitterstein an derselben Stelle
        obj.append({'id': oid + '_splitter', 'objekt': 'splitterstein', 'x': o['x'], 'y': o['y'], 'ausbau': E1, 'ausbau_bis': 'splitterstein_' + sid})
        obj.append({'id': oid + '_gebunden', 'objekt': 'splitterstein_gebunden', 'x': o['x'], 'y': o['y'], 'ausbau': 'splitterstein_' + sid})
        liste['steine'].append({'id': sid, 'quest_stein': oid, 'region': n, 'stein': [o['x'] + REG[n]['ursprung'][0] * C, o['y'] + REG[n]['ursprung'][1] * C]})
    for tid, ort, wx, wy in TAFELN:
        n = region_bei(wx, wy); ux, uy = REG[n]['ursprung'][0] * C, REG[n]['ursprung'][1] * C; obj, sp = region_daten(n)
        obj.append({'id': tid, 'objekt': 'jagdtafel', 'x': wx - ux, 'y': wy - uy, 'ausbau': E1})
        sp['interaktionen'].append({'id': tid, 'art': 'lesen', 'objekt': tid, 'x': wx - ux, 'y': wy - uy + TAFEL_VOR, 'radius': 1.8, 'abgleich': 'keiner',
                                    'daten': {'art': 'jagdtafel', 'tafel': tid, 'text': f'Die Jagdtafel von {ort}.'}})
        liste['tafeln'].append({'id': tid, 'ort': ort, 'region': n, 'tafel': [wx, wy], 'interaktion': [wx, wy + TAFEL_VOR]})
for n, (obj, sp) in daten.items():
    d = os.path.join(W, 'regionen', n); schreibe_obj(d, obj); json.dump(sp, open(os.path.join(d, 'spiel.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
if '--entfernen' in sys.argv: print('Etappe 1: entfernt'); sys.exit(0)
json.dump({'hinweis': 'Etappe 1 (etappe1.py): Splittersteine (Ankunft = Stein + 2, wie shared/splitternetz.ts) und Jagdtafeln mit ihren Interaktionen; Weltfelder.', **liste},
          open(os.path.join(W, 'etappe1_orte.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(f'Etappe 1: {len(liste["steine"])} Splittersteine, {len(liste["tafeln"])} Jagdtafeln')
