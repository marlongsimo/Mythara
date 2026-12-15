"""Fügt dem v5-Skelett die Griffknochen RightHand/LeftHand (wie v4) hinzu: Kinder von hand_r/hand_l, so ausgerichtet,
dass v4-Waffen (Knoten 'RightHand'/'LeftHand') in derselben Lage in der Hand sitzen. Rechnet im glTF-Raum (Bewegung 'ruhe', Bild 0)."""
import json, struct, sys
import numpy as np
V4, V5, AUS = sys.argv[1:4]
def lesen(f):
    d = open(f, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; js = json.loads(d[20:20 + n])
    o = 20 + n; bl = struct.unpack('<I', d[o:o + 4])[0]; return js, bytearray(d[o + 8:o + 8 + bl])
CT = {5126: ('f', 4), 5123: ('H', 2), 5122: ('h', 2), 5121: ('B', 1), 5120: ('b', 1)}
NK = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def acc(js, b, i):
    a = js['accessors'][i]; bv = js['bufferViews'][a['bufferView']]; c, s = CT[a['componentType']]; k = NK[a['type']]
    st = bv.get('byteStride', s * k); off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    r = np.array([struct.unpack_from('<' + c * k, b, off + st * j) for j in range(a['count'])], dtype=float)
    if a.get('normalized'): r = r / {5123: 65535, 5122: 32767, 5121: 255, 5120: 127}[a['componentType']]; r = np.maximum(r, -1)
    return r
def q2m(q):
    x, y, z, w = q; return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
def m2q(m):
    t = np.trace(m)
    if t > 0: s = np.sqrt(t + 1) * 2; return np.array([(m[2,1]-m[1,2])/s, (m[0,2]-m[2,0])/s, (m[1,0]-m[0,1])/s, s/4])
    i = int(np.argmax(np.diag(m)))
    if i == 0: s = np.sqrt(1+m[0,0]-m[1,1]-m[2,2])*2; return np.array([s/4, (m[0,1]+m[1,0])/s, (m[0,2]+m[2,0])/s, (m[2,1]-m[1,2])/s])
    if i == 1: s = np.sqrt(1+m[1,1]-m[0,0]-m[2,2])*2; return np.array([(m[0,1]+m[1,0])/s, s/4, (m[1,2]+m[2,1])/s, (m[0,2]-m[2,0])/s])
    s = np.sqrt(1+m[2,2]-m[0,0]-m[1,1])*2; return np.array([(m[0,2]+m[2,0])/s, (m[1,2]+m[2,1])/s, s/4, (m[1,0]-m[0,1])/s])
def lokal(n, ueber=None):
    t = np.array(n.get('translation', [0, 0, 0]), float); r = np.array(n.get('rotation', [0, 0, 0, 1]), float); s = np.array(n.get('scale', [1, 1, 1]), float)
    if ueber:
        t = ueber.get('translation', t); r = ueber.get('rotation', r); s = ueber.get('scale', s)
    M = np.eye(4); M[:3, :3] = q2m(r / np.linalg.norm(r)) * s; M[:3, 3] = t
    if 'matrix' in n: M = np.array(n['matrix']).reshape(4, 4).T
    return M
def welt(js, b, klip):
    ueb = {}
    if klip:
        an = [a for a in js['animations'] if a['name'] == klip][0]
        for ch in an['channels']:
            sm = an['samplers'][ch['sampler']]; v = acc(js, b, sm['output'])[0]
            ueb.setdefault(ch['target']['node'], {})[ch['target']['path']] = v
    eltern = {}
    for i, n in enumerate(js['nodes']):
        for c in n.get('children', []): eltern[c] = i
    W = {}
    def w(i):
        if i in W: return W[i]
        M = lokal(js['nodes'][i], ueb.get(i)); W[i] = (w(eltern[i]) @ M) if i in eltern else M; return W[i]
    for i in range(len(js['nodes'])): w(i)
    return W, eltern
def idx(js, name): return [i for i, n in enumerate(js['nodes']) if n.get('name') == name][0]
def rot(M): R = M[:3, :3]; return R / np.linalg.norm(R, axis=0)
def hoehe(js, b, kopf):
    W, _ = welt(js, b, None); return W[idx(js, kopf)][1, 3]
j4, b4 = lesen(V4); j5, b5 = lesen(V5)
W4, _ = welt(j4, b4, 'ruhe'); W5, _ = welt(j5, b5, 'ruhe'); R5, _ = welt(j5, b5, None)
skala = hoehe(j5, b5, 'Head') / hoehe(j4, b4, 'Head')
print('SKALA v5/v4', round(skala, 3))
# Weltskala der Knochen (Armatur-Knoten können skalieren)
neue = []
# Bezugspunkt: Handflächenmitte (Handwurzel..Mittelfinger-Grundgelenk) bzw. Unterarmmitte; der v4-Punkt im Griffrahmen soll auf den v5-Punkt fallen
BEZUG = {'RightHand': (('RightHand', 'RightMiddle1'), ('hand_r', 'middle_01_r')), 'LeftHand': (('LeftHand', 'LeftMiddle1'), ('hand_l', 'middle_01_l')),
         'LeftLowerArm': (('LeftLowerArm', 'LeftHand'), ('lowerarm_l', 'hand_l'))}
def mitte(W, js, a, b): return (W[idx(js, a)][:3, 3] + W[idx(js, b)][:3, 3]) / 2
for v4n, v5n in (('RightHand', 'hand_r'), ('LeftHand', 'hand_l'), ('LeftLowerArm', 'lowerarm_l')):
    h = idx(j5, v5n); g4 = W4[idx(j4, v4n)]; RL = rot(W5[h]).T @ rot(g4)
    s_welt = np.linalg.norm(W5[h][:3, 0]); s4 = np.linalg.norm(g4[:3, 0]); sk_ = float(skala * s4 / s_welt)
    (a4, b4_), (a5, b5_) = BEZUG[v4n]
    p4 = np.linalg.inv(g4) @ np.append(mitte(W4, j4, a4, b4_), 1)          # Bezugspunkt im v4-Griffrahmen
    p5 = np.linalg.inv(W5[h]) @ np.append(mitte(W5, j5, a5, b5_), 1)       # Bezugspunkt im v5-Knochenrahmen
    t = p5[:3] - RL @ (sk_ * p4[:3])
    node = {'name': v4n, 'rotation': [float(x) for x in m2q(RL)], 'translation': [float(x) for x in t], 'scale': [sk_] * 3}
    j5['nodes'].append(node); ni = len(j5['nodes']) - 1; j5['nodes'][h].setdefault('children', []).append(ni)
    Mr = R5[h] @ lokal(node); neue.append((ni, np.linalg.inv(Mr)))
    print('GRIFF', v4n, 'an', v5n, 'versatz', [round(x, 3) for x in t], 'skala', round(sk_, 3))
sk = j5['skins'][0]; alt = acc(j5, b5, sk['inverseBindMatrices'])
neu = np.vstack([alt] + [m.T.reshape(1, 16) for _, m in neue]).astype('<f4')
while len(b5) % 4: b5.append(0)
off = len(b5); b5 += neu.tobytes()
j5['bufferViews'].append({'buffer': 0, 'byteOffset': off, 'byteLength': neu.nbytes})
j5['accessors'].append({'bufferView': len(j5['bufferViews']) - 1, 'componentType': 5126, 'count': len(neu), 'type': 'MAT4'})
sk['inverseBindMatrices'] = len(j5['accessors']) - 1; sk['joints'] += [ni for ni, _ in neue]
while len(b5) % 4: b5.append(0)
j5['buffers'][0]['byteLength'] = len(b5)
t = json.dumps(j5, separators=(',', ':')).encode()
while len(t) % 4: t += b' '
out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(t) + 8 + len(b5)) + struct.pack('<II', len(t), 0x4E4F534A) + t + struct.pack('<II', len(b5), 0x004E4942) + bytes(b5)
open(AUS, 'wb').write(out); print('FERTIG', len(sk['joints']), 'Knochen')
