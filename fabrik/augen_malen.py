"""Mythara Fabrik – offene Augen als Ebene über die Gesichtstextur eines Grundkörpers malen (#219: der Mann hatte nur schmale Schlitze).

  python3 fabrik/augen_malen.py <ziel.png> [groesse=2048] [laenge=18] [breite=6.5] [iris=70,44,30] [neigung=-12]

Die Ebene (RGBA, Größe der Körpertextur) legt fabrik/hautfarben.py mit augen=<ziel.png> vor dem Einfärben über die Textur.
Die beiden Augen liegen an verschiedenen Stellen der Textur (nicht gespiegelt) und gedreht. AUGEN: je Auge Mitte, Längsrichtung
(innerer → äußerer Augenwinkel) und Querrichtung (Oberlid → Unterlid) in Bildpunkten der 2048er-Textur. Das erste Auge sitzt in der
Öffnung der Vorlage; das zweite ist über das 3D-Modell gespiegelt bestimmt (Kopfnetz, x → −x, Texturkoordinaten am gespiegelten Punkt).
"""
import sys
import numpy as np
from PIL import Image

a = sys.argv[1:]; ZIEL = a[0]; opt = dict(x.split("=", 1) for x in a[1:] if "=" in x)
G = int(opt.get("groesse", 2048)); LA, BR = float(opt.get("laenge", 18)), float(opt.get("breite", 6.5))
IRIS = np.array([float(v) for v in opt.get("iris", "70,44,30").split(",")]) / 255
AUGEN = [((1458.0, 80.0), (0.159, 0.987), (0.93, -0.368)),                # Mann: Auge in der Vorlage
         ((1562.8, 1976.7), (0.281, 0.96), (0.997, -0.071))]               # Mann: das andere Auge (gespiegelt bestimmt; Längsrichtung zeigt hier nach außen, Nutzer 1.12.: „links und rechts vertauscht“)
# Richtungen aus dem 3D-Modell (Kopfnetz): längs = im Gesicht waagerecht nach außen, quer = senkrecht nach unten – sonst stehen die Augen schräg (Nutzer 1.12.)
y, x = np.mgrid[0:G, 0:G].astype(np.float32); farbe = np.zeros((G, G, 3), np.float32); alpha = np.zeros((G, G), np.float32)
NEIG = float(opt.get("neigung", -12))                                         # Grad: Drehung der Längsachse – gleicht die Form der Augenhöhle aus, damit die Augen waagerecht wirken (Nutzer 1.12.: „nicht so schräg“)
for nr, ((cx, cy), L, Q) in enumerate(AUGEN):
    INNEN = 0.15 if nr == 0 else -0.35                                       # Iris zur Nase hin (Nutzer 1.12.: die Iris am rechten Auge im Bild weiter zur Nase)
    LICHT_U = 0.3 if nr == 0 else -0.3                                       # Lichtpunkt bei beiden Augen auf derselben Seite im Bild (wie eine Lichtquelle)
    L = np.array(L) - np.tan(np.radians(NEIG if nr == 0 else -NEIG)) * np.array(Q); L = L / np.linalg.norm(L)   # gespiegelt: beim zweiten Auge Gegenrichtung
    M = np.linalg.inv(np.array([[L[0], Q[0]], [L[1], Q[1]]]) * [LA, BR])     # Bildpunkt → (u längs, v quer), je −1 … 1
    dx, dy = x - cx, y - cy; u = M[0, 0] * dx + M[0, 1] * dy; v = M[1, 0] * dx + M[1, 1] * dy
    rand = np.where(v < 0, 1.0, 0.8) * np.clip(1 - u ** 2, 0, None) ** 0.75   # Mandel: Oberlid stärker gewölbt
    weich = np.clip((rand - np.abs(v)) * BR / 1.2, 0, 1) * (np.abs(u) < 1)
    f = np.zeros((G, G, 3), np.float32); f[:] = [0.74, 0.66, 0.60]; f *= (1 - np.clip(-v, 0, 1) * 0.35)[..., None]   # Augapfel gedämpft (wie bei der Frau kaum Weiß), Schatten unter dem Oberlid
    di = np.hypot((u + INNEN) * LA / (BR * 1.15), (v + 0.1) / 1.15); iris = np.clip((1 - di) * 5, 0, 1); ring = np.clip((di - 0.7) * 4, 0, 1) * iris   # große dunkle Iris, leicht zur Nase hin (Blick geradeaus)
    f = f * (1 - iris[..., None]) + IRIS[None, None, :] * (1 - 0.5 * ring[..., None]) * iris[..., None]
    pup = np.clip((0.45 - di) * 12, 0, 1); f = f * (1 - pup[..., None]) + np.array([0.05, 0.04, 0.04]) * pup[..., None]
    licht = np.clip((0.16 - np.hypot((u + INNEN - LICHT_U * 0.5) * LA / BR, v + 0.3)) * 16, 0, 1); f = f * (1 - licht[..., None]) + 0.92 * licht[..., None]
    lid = np.clip(1 - np.abs(v + rand) * BR / 2.2, 0, 1) * (np.abs(u) < 1.05) * (v < 0.25)   # kräftige dunkle Oberlid- und Wimpernlinie
    f = f * (1 - 0.92 * lid[..., None]) + np.array([0.10, 0.06, 0.04]) * 0.92 * lid[..., None]
    al = np.maximum(weich, lid * 0.92); farbe = farbe * (1 - al[..., None]) + f * al[..., None]; alpha = np.maximum(alpha, al)
Image.fromarray((np.dstack([np.clip(farbe, 0, 1), alpha]) * 255).astype(np.uint8), "RGBA").save(ZIEL)
print("augen_malen:", ZIEL, len(AUGEN), "Augen, Halbachsen", (LA, BR))
