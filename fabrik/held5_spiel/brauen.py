"""Augenbrauen bekommen ein eigenes Material mit dunklem Grundton (die Haartextur ist grau und wird nur bei kopf.haar/kopf.bart im Spiel eingefärbt)."""
import json, struct, sys, copy
f = sys.argv[1]; d = open(f, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; js = json.loads(d[20:20 + n]); rest = d[20 + n:]
for m in js['meshes']:
    if m['name'] == 'koerper.brauen':
        for p in m['primitives']:
            mat = copy.deepcopy(js['materials'][p['material']]); mat['name'] = 'brauen'
            mat.setdefault('pbrMetallicRoughness', {})['baseColorFactor'] = [0.16, 0.10, 0.065, 1.0]
            js['materials'].append(mat); p['material'] = len(js['materials']) - 1
t = json.dumps(js, separators=(',', ':')).encode()
while len(t) % 4: t += b' '
out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(t) + len(rest)) + struct.pack('<II', len(t), 0x4E4F534A) + t + rest
open(f, 'wb').write(out); print('ok', f)
