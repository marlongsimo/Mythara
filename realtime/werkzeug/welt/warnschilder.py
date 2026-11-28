"""
World Pipeline – Warnschilder an den Boss-Eingängen (Tod-Konzept, A3; Texte doku/quests/warnschilder.md von Quests, Einstufung vorläufig bis zur Entscheidung des Nutzers).
Je Eingang eine Lesestelle „warn_<eingang>“ 1–2,5 Felder neben der Eingangs-Interaktion auf freiem Boden, dazu ein kleiner Stein (vorhandenes Objekt, kein neues Modell).
  SICHER:     „Stein der Wacht“ – wer hier fällt, erwacht in der Waldmark und behält alles.
  GEFÄHRLICH: „Rotes Mal“ – wer hier fällt, lässt alles Tauschbare zurück (+ Hinweis auf die Bank).
Läuft in der Kette nach den Generatoren (sie schreiben die Regionen neu) und entfernt zuerst seine eigenen Schilder: wiederholbar.
Aufruf (im Ordner realtime): python3 werkzeug/welt/warnschilder.py
"""
import json, os, math
RT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); W = os.path.join(RT, 'welt'); C = 32
lies = lambda *p: json.load(open(os.path.join(*p), encoding='utf8'))
BIB = {o['id']: o for o in lies(W, 'bibliothek', 'objekte.json')['objekte']}
ARTEN = {a['zeichen']: a for a in lies(W, 'bibliothek', 'gelaende.json')['arten']}
SICHER = ('Stein der Wacht', 'In diesen Stein ist das Zeichen der Wacht geschlagen. Wer hier fällt, erwacht in der Waldmark – und behält alles, was er trug.')
GEFAEHRLICH = ('Rotes Mal', 'Jemand hat das Zeichen der Wacht durchgestrichen, mit roter Farbe, die nicht trocknet. Hier schützt dich niemand mehr. Wer hier fällt, lässt alles zurück, '
               'was sich tauschen lässt – Splitter, Waffen, Beute.\nWas du nicht verlieren willst, bring vorher zur Bank.')
# (Region, Eingang-Interaktion oder lokaler Punkt, Einstufung, Boss) – Liste von Integration (28.11.)
SCHILDER = [('unterschlupf', 'kammer_tuer', 'sicher', 'Rotmantel'), ('aschenwerth', 'federmutter_abstieg', 'sicher', 'Federmutter'), ('klippenhoehlen', 'kajuete_tuer', 'sicher', 'Wrackkapitän'),
            ('hauptmann_grab', 'hauptmann_gruft_tor', 'gefaehrlich', 'Grauer Hauptmann'), ('rabengrund', 'thronsaal_tor', 'gefaehrlich', 'Oberster Rabenpriester'),
            ('tempel', 'kammer_tor', 'gefaehrlich', 'Sandmutter'), ('hochlande_bergwerk', (11599 - 362 * C, 9626 - 300 * C), 'gefaehrlich', 'Grumhold'),
            ('fl_216_169', 'horst_aufstieg', 'gefaehrlich', 'Sturmschwinge'), ('fl_216_169', 'eishoehle_eingang', 'gefaehrlich', 'Frostwitwe')]
STEIN = {'sicher': 'moor_menhir_02', 'gefaehrlich': 'moor_menhir_01'}

def schreibe_obj(d, obj):
    with open(os.path.join(d, 'objekte.json'), 'w', encoding='utf8') as f: f.write('[\n' + ',\n'.join(' ' + json.dumps(q, ensure_ascii=False, separators=(',', ':')) for q in obj) + ('\n' if obj else '') + ']\n')
def koerper_nah(obj, x, y, r):
    for o in obj:
        k = (BIB.get(o['objekt']) or {}).get('kollision') or {}; s = o.get('s', 1)
        if k.get('art') == 'kreis' and math.hypot(o['x'] - x, o['y'] - y) < k['r'] * s + r: return True
        rects = [(k['x'], k['y'], k['x'] + k['b'], k['y'] + k['h'])] if k.get('art') == 'rechteck' else [(b['x0'], b['y0'], b['x1'], b['y1']) for b in k.get('koerper', [])]
        for a, b, c, d in rects:
            if o['x'] + a * s - r < x < o['x'] + c * s + r and o['y'] + b * s - r < y < o['y'] + d * s + r: return True
    return False

gesetzt, fehlt = [], []
for region in sorted({s[0] for s in SCHILDER}):
    d = os.path.join(W, 'regionen', region); obj = [o for o in lies(d, 'objekte.json') if not str(o.get('id', '')).startswith('warn_')]
    sp = lies(d, 'spiel.json'); ia = [i for i in sp.get('interaktionen', []) if not str(i.get('id', '')).startswith('warn_')]
    Z = [l for l in open(os.path.join(d, 'gelaende.txt'), encoding='utf8').read().split('\n') if l]
    frei = lambda x, y: 0 <= int(y) < len(Z) and 0 <= int(x) < len(Z[0]) and ARTEN.get(Z[int(y)][int(x)], {}).get('begehbar') and not ARTEN.get(Z[int(y)][int(x)], {}).get('wasser')
    for reg, ziel, stufe, boss in [s for s in SCHILDER if s[0] == region]:
        if isinstance(ziel, str):
            e = next((i for i in ia if i['id'] == ziel), None)
            if not e: fehlt.append(f'{region}/{ziel}'); continue
            ex, ey, name = e['x'], e['y'], ziel
        else: ex, ey = ziel; name = f'{region}_{int(ex)}_{int(ey)}'
        platz = None
        for r in (1.6, 2.0, 2.5, 3.0):
            for t in (0, 180, 30, 150, 330, 210, 60, 120, 300, 240, 90, 270):   # seitlich zuerst: der Eingang selbst bleibt frei
                sx, sy = ex + math.cos(math.radians(t)) * r, ey + math.sin(math.radians(t)) * r; lx, ly = sx, sy + 0.9   # Stein und davor die Lesestelle
                if frei(sx, sy) and frei(lx, ly) and not koerper_nah(obj, sx, sy, 0.6) and not koerper_nah(obj, lx, ly, 0.5) and math.hypot(lx - ex, ly - ey) > 1.2: platz = (sx, sy, lx, ly); break
            if platz: break
        if not platz: fehlt.append(f'{region}/{name}: kein freier Platz'); continue
        sx, sy, lx, ly = platz; titel, text = SICHER if stufe == 'sicher' else GEFAEHRLICH
        obj.append({'id': f'warn_{name}_stein', 'objekt': STEIN[stufe], 'x': round(sx, 2), 'y': round(sy, 2), 's': 0.6})
        ia.append({'id': f'warn_{name}', 'art': 'lesen', 'x': round(lx, 2), 'y': round(ly, 2), 'radius': 1.6, 'abgleich': 'keiner',
                   'daten': {'text': f'{titel}. {text}', 'warnung': stufe, 'boss': boss}})
        gesetzt.append(f'{region}/{name} ({stufe}, {boss})')
    schreibe_obj(d, obj); sp['interaktionen'] = ia; json.dump(sp, open(os.path.join(d, 'spiel.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
print(f'Warnschilder: {len(gesetzt)} gesetzt' + (f', FEHLT: {fehlt}' if fehlt else ''))
for g in gesetzt: print('  ' + g)
if fehlt: raise SystemExit(1)
