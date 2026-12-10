"""
World Pipeline – Inselbrücke (Nutzer 09.12.): eingestürzte Steinbrücke zur grünen Insel östlich der Glutsande (Plan: doku/welt/lagerplan/tabelle.md, Abschnitt Inselbrücke).
Modelle der Figuren: img/objekte3d/inselbruecke/ (fabrik/inselbruecke.py, 3 m hohe Fahrbahn). Weil die Fahrbahn in 3 m Höhe liegt und die Spielfigur der Bodenhöhe folgt, ist die Brücke nur Kulisse:
Brückenkopf und Inselkopf versperren ihre Fläche, die Bruchkante ist nicht erreichbar. Der Lore-Haken („untersuchen“) steht am Fuß der Treppe auf dem Festland.
Setzt/ersetzt die Bibliothekseinträge „insel_bruecke_*“, die Objekte „ib_*“ in fl_231_211 und die Interaktion „insel_bruecke_lesen“ (Bibliothek, objekte.json, spiel.json). Wiederholbar.
Aufruf (im Ordner realtime): python3 werkzeug/welt/inselbruecke.py   danach bauen.mjs fl_231_211
"""
import json, os
RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W = os.path.join(RT, 'welt')
REG = os.path.join(W, 'regionen', 'fl_231_211'); X0, Y0 = 7392, 6752
SPRITE = 'img/welt/stil/hochland_bruecke_kopf_w.webp'   # Platzhalter (2D), vorhandenes Brückenbild
TEILE = {   # Teil: (Name, Kollision, (x, y) in Weltfeldern). Maße aus den Modellen (x Ost, z Süd, Ursprung nicht mittig): kopf x -5…3,2 (Treppe nach Westen), z ±2,62; bruch x -2,25…2,68, z ±2,13;
    # truemmer_a x -3,73…0,77; truemmer_b x -2,34…2,4; kopf_insel x -3,35…2,1, z -2,63…4,16. Alle Teile auf einer Achse (y 6848), Stoßkanten aneinander (kopf Ostrand 7616 = bruch Westrand 7616).
    'kopf': ('Brückenkopf der Wacht', {'art': 'rechteck', 'x': -3.0, 'y': -2.62, 'b': 6.2, 'h': 5.24}, (7613, 6848)),
    'bruch': ('Eingestürzte Brücke', {'art': 'rechteck', 'x': -2.25, 'y': -2.13, 'b': 4.93, 'h': 4.26}, (7618.25, 6848)),
    'truemmer_a': ('Brückenpfeiler im Wasser', None, (7624, 6848)),
    'truemmer_b': ('Gestürzter Brückenbogen', None, (7627.2, 6848)),
    'kopf_insel': ('Brückenkopf der Insel', {'art': 'rechteck', 'x': -3.35, 'y': -2.63, 'b': 5.45, 'h': 6.79}, (7633, 6848)),
}
TEXT = 'Die Brücke der Wacht. Seit dem Himmelsriss endet sie hier. Im letzten Stein ein Turm über drei Wellen, das Zeichen der Wacht. Südlich am Ufer liegt der Versunkene Turm.'
# Bibliothek
P = os.path.join(W, 'bibliothek', 'objekte.json'); B = json.load(open(P, encoding='utf8'))
v = next(o for o in B['objekte'] if o['bild'] == SPRITE)
neu = [{'id': f'insel_bruecke_{t}', 'name': n, 'kategorie': 'sonderort', 'bild': SPRITE, 'groesse': v['groesse'], 'anker': v['anker'], 'massstab': 1, 'kollision': k, 'tiefe': 'fuss', 'durchscheinend': True,
        'interaktion': None, 'spiegelbar': False, 'herkunft': 'Figuren: fabrik/inselbruecke.py, img/objekte3d/inselbruecke/; 2D-Bild Platzhalter',
        'modell3d': {'url': f'img/objekte3d/inselbruecke/{t}.glb', 'wind': 0, 'fest': True}} for t, (n, k, _) in TEILE.items()]
ids = {o['id'] for o in neu}; B['objekte'] = [o for o in B['objekte'] if o['id'] not in ids] + neu
open(P, 'w', encoding='utf8').write(json.dumps(B, ensure_ascii=False, indent=1))
# Objekte im Gebiet
PO = os.path.join(REG, 'objekte.json'); obj = [o for o in json.load(open(PO, encoding='utf8')) if not o['id'].startswith('ib_')]
for t, (n, k, (x, y)) in TEILE.items(): obj.append({'id': f'ib_{t}', 'objekt': f'insel_bruecke_{t}', 'x': round(x - X0, 2), 'y': round(y - Y0, 2)})
open(PO, 'w', encoding='utf8').write('[\n' + ',\n'.join(' ' + json.dumps(q, ensure_ascii=False, separators=(',', ':')) for q in obj) + '\n]\n')
# Lore-Haken
PS = os.path.join(REG, 'spiel.json'); ROH = open(PS, encoding='utf8').read(); S = json.loads(ROH)
S['interaktionen'] = [i for i in S['interaktionen'] if i['id'] != 'insel_bruecke_lesen'] + [{'id': 'insel_bruecke_lesen', 'art': 'lesen', 'x': round(7606.5 - X0, 2), 'y': round(6848 - Y0, 2), 'radius': 2.5, 'abgleich': 'keiner', 'daten': {'text': TEXT}}]
open(PS, 'w', encoding='utf8').write(json.dumps(S, ensure_ascii=False, indent=1) if ROH.startswith('{\n ') else json.dumps(S, ensure_ascii=False, separators=(',', ':')))
print('Inselbrücke: 5 Objekte, 1 Lore-Haken in fl_231_211')
