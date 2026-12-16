"""
Handelskontor des Nutzers (Gebäude-Pipeline, Lieferung 16.12.: doku/uebergabe/eingang/handelskontor/Handelskontor.zip auf claude/relaxed-sagan-erl6lf)
in die Welt übernehmen – statt des Nachbaus mit dem Haus-Generator (Leitstelle 16.12.).

  python3 werkzeug/welt/kontor_einsetzen.py <ausgepackter Ordner Handelskontor>      (im Ordner realtime)

- glb/meshopt/Handelskontor.glb (begehbar, mit Lagerflügeln) → img/objekte3d/sandwaage/handelskontor.glb,
  glb/meshopt/Handelskontor_Fern.glb → handelskontor_fern.glb (Fernstufe, 3.639 Dreiecke)
- glb/meshopt/Kuppelteil.glb → img/objekte3d/stil/module/gemeinsam/Kuppel.glb (Kuppel für den Haus-Generator)
- Bibliothekseintrag sandwaage_kontor_01: modell3d (Fernstufe, Dach- und Innenknoten), Torflügel (Format wie baukaesten/fluegel.py),
  Kollision aus kontor.json (Kästen; die Torflügel bleiben frei), Innenraum, Tür, die drei Schalter (kunde/mitarbeiter), Preisbrett, Lichter.
  Fußpunkt ist der Ursprung des Modells (Mitte unter der Kuppel); die 2D-Bilder (Web) bekommen dazu Anker und Tiefen versetzt.
- Bauplan und Hülle des Nachbaus (sandwaage_kontor_01@glutsande) fallen weg.
Koordinaten: Modell in glTF (x Osten, y hoch, z Süden); kontor.json „quader“ in Blender [x0, x1, y0, y1, z0, z1] (y Norden) → Welt y = −Blender y.
"""
import json, os, shutil, sys

RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); WURZEL = os.path.dirname(RT); W = os.path.join(RT, 'welt')
ID = 'sandwaage_kontor_01'
VERSATZ_D = 11.0          # alter Fuß (Vorderkante der Vorhalle) liegt 11 Felder südlich der Kuppelmitte
KX, F = 0.32, 48          # Projektion der 2D-Bilder (gebaeude.py)


def lies(p): return json.load(open(p, encoding='utf8'))


def main():
    q = sys.argv[1]
    k = lies(os.path.join(q, 'kontor.json'))['Handelskontor']
    ziel = os.path.join(WURZEL, 'img', 'objekte3d', 'sandwaage'); os.makedirs(ziel, exist_ok=True)
    shutil.copy(os.path.join(q, 'glb', 'meshopt', 'Handelskontor.glb'), os.path.join(ziel, 'handelskontor.glb'))
    shutil.copy(os.path.join(q, 'glb', 'meshopt', 'Handelskontor_Fern.glb'), os.path.join(ziel, 'handelskontor_fern.glb'))
    shutil.copy(os.path.join(q, 'glb', 'meshopt', 'Kuppelteil.glb'), os.path.join(WURZEL, 'img', 'objekte3d', 'stil', 'module', 'gemeinsam', 'Kuppel.glb'))

    # Kollision: alle Kästen außer den Torflügeln als volle Körper (Welt-Felder relativ zum Fuß, y nach Süden)
    koerper = []
    for kq in k['kollision']:
        if 'fluegel' in kq['knoten']: continue
        x0, x1, y0, y1 = kq['quader'][:4]
        koerper.append({'x0': round(x0, 3), 'x1': round(x1, 3), 'y0': round(-y1, 3), 'y1': round(-y0, 3), 'voll': True})
    hp = k['hilfspunkte_gltf']
    punkte = {n: [round(v[0], 3), round(v[1], 3), round(v[2], 3)] for n, v in hp.items()}
    schalter = [{'kunde': [round(hp[f'schalter{i}.kunde'][0], 3), round(hp[f'schalter{i}.kunde'][2], 3)],
                 'mitarbeiter': [round(hp[f'schalter{i}.mitarbeiter'][0], 3), round(hp[f'schalter{i}.mitarbeiter'][2], 3)]} for i in (1, 2, 3)]

    p = os.path.join(W, 'bibliothek', 'objekte.json'); s = open(p, encoding='utf8').read(); bib = json.loads(s)
    e = next(o for o in bib['objekte'] if o['id'] == ID)
    # 2D-Bilder (Web): Fuß von der Vorhallenkante zur Kuppelmitte
    b, h = e['groesse']
    e['anker'] = [round((e['anker'][0] * b + KX * VERSATZ_D * F) / b, 4), round((e['anker'][1] * h - VERSATZ_D * F) / h, 4)]
    for eb in e.get('ebenen', []):
        if eb.get('rolle') != 'schatten': eb['tiefe'] = round(eb['tiefe'] + VERSATZ_D, 3)
    e['kollision'] = {'art': 'gebaeude', 'koerper': koerper, 'tueren': [{'x0': -1.5, 'x1': 1.5, 'y': 7.0}]}
    e['raum'] = [{'x0': -6.3, 'x1': 6.3, 'y0': -6.3, 'y1': 6.35, 'koerper': 0}]
    e['tueren'] = [{'x': 0, 'y': 7.6}]
    e['interaktion'] = {'art': 'tuer', 'dx': 0, 'dy': 7.6, 'radius': 1.6}
    e['modell3d'] = {'url': 'img/objekte3d/sandwaage/handelskontor.glb', 'fern': 'img/objekte3d/sandwaage/handelskontor_fern.glb',
                     'fest': True, 'wind': 0, 'dach': ['Kontor_Dach'], 'innen': ['Kontor_Innen'], 'dreiecke': k['dreiecke']}
    e['fluegel'] = [{'knoten': 'Handelskontor.fluegel_l', 'angel': [-1.5, 0, 6.848], 'auf': 100},
                    {'knoten': 'Handelskontor.fluegel_r', 'angel': [1.5, 0, 6.848], 'auf': -100}]
    e['oeffnen'] = {'weit': 3.5}
    e['schalter'] = schalter          # Großmarkt: Stehplätze (kunde) und Schreiber (mitarbeiter), Felder relativ zum Fuß (x Osten, y Süden)
    e['punkte'] = punkte              # Hilfspunkte des Modells in glTF-Achsen (Lichter, Preisbrett, Karte, Lichtsäule)
    e['herkunft'] = 'Gebäude-Pipeline des Nutzers (Handelskontor, Lieferung 16.12., eigenes Werk); 2D-Bild vorläufig aus dem Haus-Generator'
    open(p, 'w', encoding='utf8').write(json.dumps(bib, ensure_ascii=False, indent=1) + ('\n' if s.endswith('\n') else ''))

    # Nachbau entfernen: Bauplan und Hülle
    p = os.path.join(W, 'bibliothek', 'bauplaene.json'); s = open(p, encoding='utf8').read(); bp = json.loads(s)
    bp['bauplaene'] = [x for x in bp['bauplaene'] if x['id'] != ID]
    open(p, 'w', encoding='utf8').write(json.dumps(bp, ensure_ascii=False, indent=1) + ('\n' if s.endswith('\n') else ''))
    p = os.path.join(WURZEL, 'img', 'objekte3d', 'stil', 'huellen.json'); s = open(p, encoding='utf8').read(); hj = json.loads(s)
    hj['plaene'] = [x for x in hj['plaene'] if not x.startswith(ID + '@')]
    hj['tueren'] = {a: v for a, v in hj['tueren'].items() if not a.startswith(ID + '@')}
    open(p, 'w', encoding='utf8').write(json.dumps(hj, ensure_ascii=False, indent=1) + ('\n' if s.endswith('\n') else ''))
    for f in os.listdir(os.path.join(WURZEL, 'img', 'objekte3d', 'stil')):
        if f.startswith(ID + '@'): os.remove(os.path.join(WURZEL, 'img', 'objekte3d', 'stil', f))
    print(f'Kontor übernommen: {len(koerper)} Kollisionskästen, 3 Schalter, Modell {os.path.getsize(os.path.join(ziel, "handelskontor.glb")) // 1024} KB, Fern {os.path.getsize(os.path.join(ziel, "handelskontor_fern.glb")) // 1024} KB')


if __name__ == '__main__':
    main()
