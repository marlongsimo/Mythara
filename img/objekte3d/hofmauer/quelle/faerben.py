"""Farbvarianten: tauscht in jedem glb aus teile/ die eingebetteten Bilder „stein“ und „farben“ gegen die einer Variante.
Aufruf:  python3 faerben.py            -> varianten/<variante>/<teil>.glb für alle Varianten in texturen/
         python3 faerben.py rotziegel  -> nur diese Variante
Die Geometrie bleibt Byte für Byte gleich; nur die beiden Bilder ändern sich.
"""
import json, os, struct, sys, glob

D = os.path.dirname(os.path.abspath(__file__))

def lesen(p):
    b = open(p, 'rb').read(); o = 12; ch = []
    while o < len(b):
        l, t = struct.unpack('<II', b[o:o + 8]); ch.append((t, b[o + 8:o + 8 + l])); o += 8 + l
    return json.loads(ch[0][1]), ch[1][1]

def schreiben(p, j, binr):
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); binr += b'\0' * (-len(binr) % 4)
    out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(binr)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(binr), 0x004E4942) + binr
    open(p, 'wb').write(out)

def umfaerben(src, dst, bilder):
    j, binr = lesen(src); bv = j['bufferViews']
    tausch = {}
    for im in j.get('images', []):
        art = 'stein' if 'stein' in im.get('name', '') else 'farben'
        tausch[im['bufferView']] = bilder[art]
    neu = bytearray(); for_views = []
    for i, v in enumerate(bv):
        daten = tausch.get(i, binr[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])
        neu += b'\0' * (-len(neu) % 4); v['byteOffset'] = len(neu); v['byteLength'] = len(daten); neu += daten
    j['buffers'][0]['byteLength'] = len(neu)
    schreiben(dst, j, bytes(neu))

def main():
    varianten = sys.argv[1:] or sorted(os.path.basename(p)[6:-4] for p in glob.glob(os.path.join(D, 'texturen', 'stein_*.png')))
    for v in varianten:
        bilder = {a: open(os.path.join(D, 'texturen', f'{a}_{v}.png'), 'rb').read() for a in ('stein', 'farben')}
        ziel = os.path.join(D, 'varianten', v); os.makedirs(ziel, exist_ok=True)
        for src in sorted(glob.glob(os.path.join(D, 'teile', '*.glb'))):
            umfaerben(src, os.path.join(ziel, os.path.basename(src)), bilder)
        print(v, len(glob.glob(os.path.join(ziel, '*.glb'))), 'Teile')

main()
