"""
World Pipeline – Bibliothekseinträge für die Wall-Bauteile (PR #333, img/objekte3d/waelle/, 3,3 m hoch; Maße in LIESMICH.md dort).
Setzt/ersetzt die Einträge „wall_<farbe>_<teil>“ und „wall_planken_*“ / „wall_palisade_durchlass“ in welt/bibliothek/objekte.json. Wiederholbar.
Aufruf (im Ordner realtime): python3 werkzeug/welt/waelle_bib.py
Das 2D-Bild ist ein vorhandener Platzhalter (die Kampfwelt zeigt die 3D-Modelle); Kollision je Teil in Gebietskoordinaten, Ursprung = Mitte Boden.
"""
import json, os
RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
P = os.path.join(RT, 'welt', 'bibliothek', 'objekte.json')
B = json.load(open(P, encoding='utf8'))
FARBEN = ['grau', 'sandstein', 'dunkelstein', 'lehm', 'moosig']
SPRITE_STEIN = 'img/welt/gebaeude/kenney/burg_mauer_quer.webp'; SPRITE_HOLZ = 'img/welt/gebaeude/dorf_palisade_01.webp'
DICKE = 1.2   # Kollisionsdicke: die Wand liegt auf einer Gitterlinie, 1,2 m decken die Mitten beider Nachbarfelder (sonst Lecks im Gehraster, 1 Feld = 1 m)
# Teil: (Name, Sprite, Kollision, Bild-Größe/Anker vom Platzhalter, Pfad)
TEILE_STEIN = {
    'gerade': ('Wallmauer', {'art': 'rechteck', 'x': -1.0, 'y': -DICKE / 2, 'b': 2.0, 'h': DICKE}),
    'ecke': ('Wallmauer Ecke', {'art': 'rechteck', 'x': -DICKE / 2, 'y': -DICKE / 2, 'b': 1.0 + DICKE / 2, 'h': 1.0 + DICKE / 2}),   # nur der Eckblock; die Schenkel deckt die Nachbarmauer
    'torhaus': ('Torhaus (6 m Durchgang)', None),
    'torbogen': ('Torbogen (4 m Durchgang)', None),
    'durchlass_stein': ('Wallmauer mit Wasserdurchlass', {'art': 'rechteck', 'x': -1.0, 'y': -DICKE / 2, 'b': 2.0, 'h': DICKE}),
}
TEILE_HOLZ = {
    'planken_gerade': ('Planken-Wall', {'art': 'rechteck', 'x': -1.0, 'y': -0.6, 'b': 2.0, 'h': 1.2}),
    'planken_ecke': ('Planken-Wall Ecke', {'art': 'rechteck', 'x': -0.6, 'y': -0.6, 'b': 1.6, 'h': 1.6}),
    'planken_tor': ('Planken-Hafentor (6 m)', None),
    'durchlass_palisade': ('Palisade mit Wasserdurchlass', {'art': 'rechteck', 'x': -1.0, 'y': -0.6, 'b': 2.0, 'h': 1.2}),
}
def vorlage(sprite):
    return next(o for o in B['objekte'] if o['bild'] == sprite)
def eintrag(i, name, sprite, koll, url):
    v = vorlage(sprite)
    return {'id': i, 'name': name, 'kategorie': 'bauteil', 'bild': sprite, 'groesse': v['groesse'], 'anker': v['anker'], 'massstab': 1, 'kollision': koll, 'tiefe': 'fuss',
            'durchscheinend': True, 'interaktion': None, 'spiegelbar': False, 'herkunft': 'Figuren, PR #333: fabrik/waelle.py, img/objekte3d/waelle/ (3,3 m hoch); 2D-Bild Platzhalter',
            'modell3d': {'url': url, 'wind': 0, 'fest': True}}
neu = []
for f in FARBEN:
    for t, (n, k) in TEILE_STEIN.items(): neu.append(eintrag(f'wall_{f}_{t}', f'{n} ({f})', SPRITE_STEIN, k, f'img/objekte3d/waelle/{f}/{"mauer_" + t if t in ("gerade", "ecke") else t}.glb'))
for f in FARBEN: neu.append(eintrag(f'wall_{f}_sockel', f'Turmsockel Torhaus ({f})', SPRITE_STEIN, {'art': 'rechteck', 'x': -1.0, 'y': -1.0, 'b': 2.0, 'h': 2.0}, f'img/objekte3d/waelle/{f}/mauer_gerade.glb'))   # Kollision der Tortürme (Torhaus hat nur eine Kollision null); das Wandstück steckt unsichtbar im Turm
for t, (n, k) in TEILE_HOLZ.items(): neu.append(eintrag(f'wall_{t}', n, SPRITE_HOLZ, k, f'img/objekte3d/waelle/{t}.glb'))
ids = {o['id'] for o in neu}
B['objekte'] = [o for o in B['objekte'] if o['id'] not in ids] + neu
open(P, 'w', encoding='utf8').write(json.dumps(B, ensure_ascii=False, indent=1))
print(f'{len(neu)} Wall-Bauteile in der Bibliothek')
