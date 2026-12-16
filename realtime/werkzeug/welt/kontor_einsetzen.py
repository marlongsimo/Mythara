"""
Handelskontore des Nutzers (Gebäude-Pipeline, Lieferung 16.12.: doku/uebergabe/eingang/handelskontor/Handelskontore.zip auf claude/relaxed-sagan-erl6lf)
in die Welt übernehmen – Sandwaage (Glutsande, Eingang Süd) und Steinhag (Hochlande, Eingang Nord, im Modell um 180° gedreht).

  python3 werkzeug/welt/kontor_einsetzen.py <ausgepackter Ordner Handelskontore>      (im Ordner realtime)

Je Kontor:
- glb/meshopt/<Name>.glb (begehbar, mit Lagerflügeln) → img/objekte3d/<ort>/handelskontor.glb, <Name>_Fern.glb → handelskontor_fern.glb
- Bibliothekseintrag <ort>_kontor_01: modell3d (Fernstufe, Dach- und Innenknoten), Torflügel (Format wie baukaesten/fluegel.py), Kollision aus
  kontor.json (Kästen; Torflügel bleiben frei), Innenräume (Halle, zwei Lagerflügel), Tür, drei Großmarkt-Schalter (kunde/mitarbeiter),
  Hilfspunkte. Fußpunkt = Ursprung des Modells (Mitte des Hauptbaus). 2D-Bild (Web): vorläufig das der Sandwaage.
- Bankkiste (Wunsch des Nutzers 16.12.) im westlichen Lagerflügel, durch dessen Tür aus der Halle erreichbar, abseits der Marktschalter:
  Lage in KISTE (Modellachsen vor der Drehung); in die Welt setzen <ort>_kontor.py bzw. sandwaage.py, den Stehplatz trägt stationen_orte.json.
Kuppelteil der Sandwaage → img/objekte3d/stil/module/gemeinsam/Kuppel.glb (Kuppel für den Haus-Generator).
Achsen: Modell glTF (x Osten, y hoch, z Süden); kontor.json „kollision_lokal“ in Blender [x0, x1, y0, y1, z0, z1] (y Norden) vor der Drehung.
"""
import json, math, os, shutil, sys

RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); WURZEL = os.path.dirname(RT); W = os.path.join(RT, 'welt')
KONTORE = {
    'sandwaage_kontor_01': {'quelle': 'Handelskontor', 'ordner': 'sandwaage', 'dreh180': False, 'knoten': 'Kontor', 'name': 'Handelskontor'},
    'steinhag_kontor_01': {'quelle': 'Handelskontor_Steinhag', 'ordner': 'steinhag', 'dreh180': True, 'knoten': 'Handelskontor_Steinhag', 'name': 'Handelskontor'},
}
KISTE = {'x': -10.0, 'y': 1.5, 'kunde_y': 0.5}   # Blender-Achsen vor der Drehung: westlicher Lagerflügel, Front zum Gang von der Flügeltür (y 0)


def lies(p): return json.load(open(p, encoding='utf8'))


def welt(x, yb, d180):
    """Blender (x, y Norden) vor der Drehung → Felder relativ zum Fuß (x Osten, y Süden)"""
    return (-x, yb) if d180 else (x, -yb)


def kiste_welt(d180):
    kx, ky = welt(KISTE['x'], KISTE['y'], d180); sx, sy = welt(KISTE['x'], KISTE['kunde_y'], d180)
    return {'x': round(kx, 3), 'y': round(ky, 3), 'dreh': 180 if d180 else 0, 'kunde': [round(sx, 3), round(sy, 3)]}


def eintrag(e, id_, c, k):
    d = c['dreh180']; s = -1 if d else 1
    koerper = []
    for kq in k['kollision_lokal']:
        if 'fluegel' in kq['knoten']: continue
        x0, x1, y0, y1 = kq['quader'][:4]
        (ax, ay), (bx, by) = welt(x0, y0, d), welt(x1, y1, d)
        koerper.append({'x0': round(min(ax, bx), 3), 'x1': round(max(ax, bx), 3), 'y0': round(min(ay, by), 3), 'y1': round(max(ay, by), 3), 'voll': True})
    hp = k['hilfspunkte_gltf']   # schon in Weltlage (gedreht)
    e['kollision'] = {'art': 'gebaeude', 'koerper': koerper, 'tueren': [{'x0': -1.5, 'x1': 1.5, 'y': 7.0 * s}]}
    e['raum'] = [{'x0': -6.3, 'x1': 6.3, 'y0': -6.3, 'y1': 6.35, 'koerper': 0},
                 {'x0': -12.5, 'x1': -7.1, 'y0': -3.5, 'y1': 3.5, 'koerper': 1}, {'x0': 7.1, 'x1': 12.5, 'y0': -3.5, 'y1': 3.5, 'koerper': 2}]
    e['tueren'] = [{'x': 0, 'y': 7.6 * s}]
    e['interaktion'] = {'art': 'tuer', 'dx': 0, 'dy': 7.6 * s, 'radius': 1.6}
    ziel = f'img/objekte3d/{c["ordner"]}/'
    e['modell3d'] = {'url': ziel + 'handelskontor.glb', 'fern': ziel + 'handelskontor_fern.glb', 'fest': True, 'wind': 0,
                     'dach': [c['knoten'] + '_Dach'], 'innen': [c['knoten'] + '_Innen'], 'dreiecke': k['dreiecke']}
    # Angel in Modellachsen nach der Drehung der Wurzel (Flügel öffnen nach innen; links +, rechts −)
    q = c['quelle']
    e['fluegel'] = [{'knoten': f'{q}.fluegel_l', 'angel': [-1.5 * s, 0, round(6.848 * s, 3)], 'auf': 100},
                    {'knoten': f'{q}.fluegel_r', 'angel': [1.5 * s, 0, round(6.848 * s, 3)], 'auf': -100}]
    e['oeffnen'] = {'weit': 3.5}
    e['schalter'] = [{'kunde': [round(hp[f'schalter{i}.kunde'][0], 3), round(hp[f'schalter{i}.kunde'][2], 3)],
                      'mitarbeiter': [round(hp[f'schalter{i}.mitarbeiter'][0], 3), round(hp[f'schalter{i}.mitarbeiter'][2], 3)]} for i in (1, 2, 3)]
    e['bankkiste'] = kiste_welt(d)
    e['punkte'] = {n: [round(v[0], 3), round(v[1], 3), round(v[2], 3)] for n, v in hp.items()}
    e['herkunft'] = 'Gebäude-Pipeline des Nutzers (Handelskontor, Lieferung 16.12., eigenes Werk); 2D-Bild vorläufig aus dem Haus-Generator'
    return e


def main():
    q = sys.argv[1]
    K = lies(os.path.join(q, 'kontor.json'))
    p = os.path.join(W, 'bibliothek', 'objekte.json'); s = open(p, encoding='utf8').read(); bib = json.loads(s)
    nach_id = {o['id']: o for o in bib['objekte']}
    for id_, c in KONTORE.items():
        ziel = os.path.join(WURZEL, 'img', 'objekte3d', c['ordner']); os.makedirs(ziel, exist_ok=True)
        shutil.copy(os.path.join(q, 'glb', 'meshopt', c['quelle'] + '.glb'), os.path.join(ziel, 'handelskontor.glb'))
        shutil.copy(os.path.join(q, 'glb', 'meshopt', c['quelle'] + '_Fern.glb'), os.path.join(ziel, 'handelskontor_fern.glb'))
        if id_ not in nach_id:   # neues Kontor: Name, 2D-Bild usw. vom Sandwaage-Eintrag (vorläufig)
            neu = json.loads(json.dumps(nach_id['sandwaage_kontor_01'])); neu['id'] = id_; neu['name'] = c['name']
            bib['objekte'].insert(bib['objekte'].index(nach_id['sandwaage_kontor_01']) + 1, neu); nach_id[id_] = neu
        eintrag(nach_id[id_], id_, c, K[c['quelle']])
        print(f"{id_}: {len(nach_id[id_]['kollision']['koerper'])} Kollisionskästen, 3 Schalter, Bankkiste {nach_id[id_]['bankkiste']}, "
              f"Modell {os.path.getsize(os.path.join(ziel, 'handelskontor.glb')) // 1024} KB, Fern {os.path.getsize(os.path.join(ziel, 'handelskontor_fern.glb')) // 1024} KB")
    open(p, 'w', encoding='utf8').write(json.dumps(bib, ensure_ascii=False, indent=1) + ('\n' if s.endswith('\n') else ''))
    shutil.copy(os.path.join(q, 'glb', 'meshopt', 'Kuppelteil.glb'), os.path.join(WURZEL, 'img', 'objekte3d', 'stil', 'module', 'gemeinsam', 'Kuppel.glb'))


if __name__ == '__main__':
    main()
