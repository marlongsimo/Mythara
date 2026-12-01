"""Mythara Fabrik – offene Augen als Ebene über die Gesichtstextur eines Grundkörpers malen (#219: der Mann hatte nur schmale Schlitze).

  python3 fabrik/augen_malen.py <ziel.png> [groesse=2048] [laenge=21] [breite=8] [iris=72,88,104]

Die Ebene (RGBA, Größe der Körpertextur) legt fabrik/hautfarben.py mit augen=<ziel.png> vor dem Einfärben über die Textur.
Die beiden Augen liegen an verschiedenen Stellen der Textur (nicht gespiegelt) und gedreht. AUGEN: je Auge Mitte, Längsrichtung
(innerer → äußerer Augenwinkel) und Querrichtung (Oberlid → Unterlid) in Bildpunkten der 2048er-Textur. Das erste Auge sitzt in der
Öffnung der Vorlage; das zweite ist über das 3D-Modell gespiegelt bestimmt (Kopfnetz, x → −x, Texturkoordinaten am gespiegelten Punkt).
"""
import sys
import numpy as np
from PIL import Image

a = sys.argv[1:]; ZIEL = a[0]; opt = dict(x.split("=", 1) for x in a[1:] if "=" in x)
G = int(opt.get("groesse", 2048)); LA, BR = float(opt.get("laenge", 21)), float(opt.get("breite", 8))
IRIS = np.array([float(v) for v in opt.get("iris", "72,88,104").split(",")]) / 255
AUGEN = [((1458.0, 80.0), (0.0, 1.0), (1.0, 0.0)),                              # Mann: Auge in der Vorlage
         ((1563.0, 1976.7), (-0.456, -0.922), (0.928, -0.44))]                  # Mann: das andere Auge (gespiegelt bestimmt)
y, x = np.mgrid[0:G, 0:G].astype(np.float32); farbe = np.zeros((G, G, 3), np.float32); alpha = np.zeros((G, G), np.float32)
for (cx, cy), L, Q in AUGEN:
    M = np.linalg.inv(np.array([[L[0], Q[0]], [L[1], Q[1]]]) * [LA, BR])     # Bildpunkt → (u längs, v quer), je −1 … 1
    dx, dy = x - cx, y - cy; u = M[0, 0] * dx + M[0, 1] * dy; v = M[1, 0] * dx + M[1, 1] * dy
    rand = np.where(v < 0, 1.0, 0.8) * np.clip(1 - u ** 2, 0, None) ** 0.75   # Mandel: Oberlid stärker gewölbt
    weich = np.clip((rand - np.abs(v)) * BR / 1.2, 0, 1) * (np.abs(u) < 1)
    f = np.zeros((G, G, 3), np.float32); f[:] = [0.86, 0.84, 0.80]; f *= (1 - np.clip(-v, 0, 1) * 0.3)[..., None]   # Augapfel, Schatten unter dem Oberlid
    di = np.hypot((u - 0.05) * LA / (BR * 0.95), (v + 0.05)); iris = np.clip((1 - di) * 6, 0, 1); ring = np.clip((di - 0.7) * 4, 0, 1) * iris
    f = f * (1 - iris[..., None]) + IRIS[None, None, :] * (1 - 0.5 * ring[..., None]) * iris[..., None]
    pup = np.clip((0.45 - di) * 12, 0, 1); f = f * (1 - pup[..., None]) + np.array([0.05, 0.04, 0.04]) * pup[..., None]
    licht = np.clip((0.2 - np.hypot((u + 0.12) * LA / BR, v + 0.35)) * 14, 0, 1); f = f * (1 - licht[..., None]) + 0.95 * licht[..., None]
    lid = np.clip(1 - np.abs(v + rand) * BR / 1.4, 0, 1) * (np.abs(u) < 1) * (v < 0.2)   # dunkle Oberlidlinie
    f = f * (1 - 0.85 * lid[..., None]) + np.array([0.12, 0.07, 0.05]) * 0.85 * lid[..., None]
    al = np.maximum(weich, lid * 0.85); farbe = farbe * (1 - al[..., None]) + f * al[..., None]; alpha = np.maximum(alpha, al)
Image.fromarray((np.dstack([np.clip(farbe, 0, 1), alpha]) * 255).astype(np.uint8), "RGBA").save(ZIEL)
print("augen_malen:", ZIEL, len(AUGEN), "Augen, Halbachsen", (LA, BR))
