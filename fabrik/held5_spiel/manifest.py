import json, struct, sys, os
S = '/tmp/claude-0/s/744156721948/scratchpad/'; H5 = S + 'wt_h5/fabrik/assets/helden.v5/'
inhalt = json.load(open(H5 + 'inhalt.json'))
V = {'koerper.kopf': 'kopf', 'koerper.hals': 'hals', 'augen': 'augen', 'augenbrauen': 'brauen', 'koerper.rumpf': 'rumpf', 'koerper.hose': 'hose', 'koerper.fuesse': 'fuesse'}
ST = ["gewoehnlich", "selten", "episch", "legendaer", "mythisch"]
FRISUR = {'mann': {'undercut': 'slickback', 'knoten': 'simpleparted', 'stachel': 'mohawk', 'langzopf': 'ponytail', 'offen': 'dreads', 'halbglatze': 'balding', 'kurzhaar': 'buzzed'},
          'frau': {'dutt': 'buns', 'wellen': 'long', 'bob': 'bob', 'seitenzopf': 'ponytail_2', 'pferdeschwanz': 'ponytail_2', 'kurzhaar': 'buzzedfemale', 'dreads': 'longdreads'}}
BART = {'kurz': 'muttonchops', 'vollbart': 'beard', 'spitzbart': 'moustache', 'lang': 'beard', 'zoepfe': 'beard'}
ERSETZT = {
 'kopf.helm.eisenwacht': 'kopf.helm.embersteel', 'ruestung.brust.eisenwacht': 'ruestung.brust.embersteel', 'ruestung.beine.eisenschienen': 'ruestung.beine.embersteel',
 'kopf.helm.jaegerkapuze': 'kopf.helm.pirscher', 'ruestung.brust.jaeger': 'ruestung.brust.pirscher', 'ruestung.beine.jaeger': 'ruestung.beine.pirscher',
 'kopf.helm.magierkapuze': 'kopf.helm.magier', 'ruestung.brust.magier': 'ruestung.brust.magier', 'ruestung.beine.magierrock': 'ruestung.beine.magier',
 'kopf.helm.rabe': 'kopf.helm.rabenmoor', 'ruestung.brust.rabe': 'ruestung.brust.rabenmoor', 'ruestung.beine.rabe': 'ruestung.beine.rabenmoor',
 'kopf.helm.steinvogt': 'kopf.helm.bergwaechter', 'ruestung.brust.steinvogt': 'ruestung.brust.bergwaechter', 'ruestung.beine.steinvogt': 'ruestung.beine.bergwaechter',
 'kopf.helm.sturmfeder': 'kopf.helm.adlerjaeger', 'ruestung.brust.sturmfeder': 'ruestung.brust.adlerjaeger', 'ruestung.beine.sturmfeder': 'ruestung.beine.adlerjaeger',
 'kopf.helm.frostschleier': 'kopf.helm.eiswitwe', 'ruestung.brust.frostschleier': 'ruestung.brust.eiswitwe', 'ruestung.beine.frostschleier': 'ruestung.beine.eiswitwe',
 'ruestung.brust.lederpanzer': 'ruestung.brust.training', 'ruestung.brust.magiepanzer': 'ruestung.brust.training', 'ruestung.beine.trainingshose': 'ruestung.beine.trainingshose',
 'kopf.helm.fellhaube': 'kopf.helm.fellhaube', 'kopf.helm.staerkehelm': 'kopf.helm.hoernerhelm', 'kopf.helm.fernkampfhut': 'kopf.helm.federhut', 'kopf.helm.magiehut': 'kopf.helm.sternenhut'}
def j(f):
    d = open(f, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; return json.loads(d[20:20 + n])
for g in ('mann', 'frau'):
    T = json.load(open(S + f'h5s/teile/{g}/teile_{g}.json')); v4 = json.load(open(S + f'h5s/held4{g}.json'))
    teile = {}
    for name, e in sorted(T.items()):
        vd = inhalt['ruestungen'][e['set']][g]['teile'][e['slot']]['verdeckt']
        stufen = [s for s in ST if s in e['stufen']]
        teile[name] = {'art': 'huelle', 'platz': {'helm': 'helm', 'oberkoerper': 'brust', 'unterkoerper': 'beine'}[e['slot']],
            'verdeckt': [V[x] for x in vd if x in V], 'haar': 'frisur' not in vd, 'bart': 'bart' not in vd,
            'stufen': stufen or None, 'fassungen': e['stufen'], 'dreiecke': e['dreiecke'], 'set': e['set'],
            'datei': f'held5{g}.teile/{name}' + ('.<stufe>' if stufen else '') + '.glb'}
    glb = j(S + f'h5s/aus/held5{g}_a.glb')
    dauer = {a['name']: round(max(glb['accessors'][s['input']]['max'][0] for s in a['samplers']), 3) for a in glb['animations']}
    aktionen = {k.replace('-loop', ''): {'dauer': v, 'schleife': k.endswith('-loop'), 'datei_name': k} for k, v in sorted(dauer.items())}
    meshes = [m['name'] for m in glb['meshes']]
    hc = [143, 144, 141]
    m = {
      'figur': f'held5{g}', 'stand': '15.12.2026',
      'hinweis': 'Held v5 (Quaternius-Körper, 65 Knochen + Griffknochen RightHand/LeftHand/LeftLowerArm wie v4). Quelle: fabrik/assets/helden.v5. '
                 'Grundkleidung steckt im Körper als koerper.rumpf/koerper.hose/koerper.fuesse und verschwindet über "verdeckt", sobald ein Rüstungsteil den Platz belegt. '
                 'Waffen, Schilde und Werkzeuge kommen unverändert aus held4<g>.teile (Knoten RightHand/LeftHand/LeftLowerArm).',
      'koerper': {'datei': f'held5{g}.glb', 'netze': meshes, 'material_haut': 'Body', 'grundkleidung': {'brust': 'koerper.rumpf', 'beine': 'koerper.hose', 'fuesse': 'koerper.fuesse', 'farbe': 'leinen'},
                  'immer_sichtbar_ohne_ruestung': ['koerper.kopf', 'koerper.hals', 'koerper.haende', 'koerper.augen', 'koerper.brauen', 'koerper.rumpf', 'koerper.hose', 'koerper.fuesse']},
      'teile': teile,
      'waffen_aus': f'held4{g}.teile',
      'aktionen': aktionen,
      'frisuren': [{'id': fid, 'teil': f'kopf.haar.{v5}', 'gebaut': hc} for fid, v5 in FRISUR[g].items()],
      'baerte': [{'id': bid, 'teil': f'kopf.bart.{v5}', 'gebaut': hc} for bid, v5 in BART.items()] if g == 'mann' else [],
      'frisuren_v5_ohne_spielkennung': sorted(set(x[10:] for x in meshes if x.startswith('kopf.haar.')) - set(FRISUR[g].values())),
      'hautfarben': ['hell', 'mittel', 'oliv', 'braun', 'dunkel'], 'haut_textur': f'held5{g}.haut.<farbe>.webp',
      'ersetzt': ERSETZT, 'frisur_ersetzt': v4.get('frisur_ersetzt', {}), 'bart_ersetzt': v4.get('bart_ersetzt', {}),
    }
    m['haarfarbe'] = {'hinweis': 'Eine Haarfarbe für Haare, Bart und Augenbrauen (Nutzer 15.12.): alle drei grau mit gleichem Grundton gebaut, im Spiel wie bisher Farbe/gebaut multiplizieren.',
                      'netze': ['kopf.haar.*', 'kopf.bart.*', 'koerper.brauen'], 'gebaut': hc}
    PAL = {'leinen': [132, 119, 99], 'himmelblau': [70, 97, 131], 'marine': [43, 48, 72], 'schwarz': [45, 45, 44], 'senf': [119, 91, 29], 'steingrau': [96, 76, 75], 'terrakotta': [106, 58, 36], 'violett': [82, 51, 79], 'waldgruen': [61, 78, 50], 'weinrot': [101, 45, 43]}
    m['oberteil'] = {'hinweis': 'Farbe des Oberteils (Nutzer 15.12.): fertig gemalte Fassungen, im Spiel die Grundfarbtextur des Materials tauschen. Grundkleidung: Material grundkleidung im Körper (Hemd, Hose und Schuhe auf einer Textur, nur das Hemd ändert sich). Training: Material ruestung im Teil ruestung.brust.training (nur der Umhang ändert sich). Standard leinen.',
                     'standard': 'leinen', 'farben': PAL,
                     'grundkleidung': {'material': 'grundkleidung', 'netz': 'koerper.rumpf', 'textur': f'held5{g}.oberteil.grund.<farbe>.webp'},
                     'training': {'material': 'ruestung', 'teil': 'ruestung.brust.training', 'textur': f'held5{g}.oberteil.training.<farbe>.webp'},
                     'halb': f'Handy: dieselben Namen mit .halb vor .webp (512 Pixel)'}
    th = {}
    import glob as _g
    for f in sorted(_g.glob(S + f'h5s/halb/teile/{g}/*.glb')):
        jj = j(f); th[os.path.basename(f)[:-4]] = sum(jj['accessors'][p['indices']]['count'] // 3 for mm in jj['meshes'] for p in mm['primitives'])
    m['halb'] = {'hinweis': 'Handy-Fassung (iPhone): etwa halbe Dreiecke (Gesicht/Hände 70 %, Magier und Bosssets 60 %, Bergwächter-Brust 80 %), Texturen 512, gleiche Knochen, Bewegungen und Teilenamen. Dateiname = volle Datei mit .halb vor der Endung.',
                 'koerper': f'held5{g}.halb.glb', 'teile': f'held5{g}.teile/<teil>[.<stufe>].halb.glb', 'haut_textur': f'held5{g}.haut.<farbe>.halb.webp', 'dreiecke_teile': th}
    json.dump(m, open(S + f'h5s/k/held5{g}.json', 'w'), ensure_ascii=False, indent=1)
    print(g, len(teile), 'Teile', len(aktionen), 'Aktionen', 'ohne Kennung', m['frisuren_v5_ohne_spielkennung'])
