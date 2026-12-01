"""Mythara Fabrik – Lage eines Schilds am linken Unterarm suchen (für fabrik/v4_waffen_neu.py und fabrik/v4_waffen.py).

Ziel (Bug #211, Nutzer 30.11.): Der Schild liegt am Unterarm an und schneidet trotzdem Oberarm und Schulter nicht.
  anliegen  kleinster Abstand des Schilds zum Unterarmknochen in Ruhelage: ANLIEGEN_MIN … ANLIEGEN_MAX (Unterarm ≈ 4 cm dick, Riemen)
  frei      kleinster Abstand zu Oberarm- und Schulterknochen über die Bilder der Kampf- und Laufbewegungen ≥ FREI (Oberarm ≈ 5 cm + Luft)
Gesucht werden Abstand vom Knochen, Verschiebung zur Hand, Kippen (Ellbogenseite nach außen) und – beim neuen Schild – der Drehwinkel.
"""
import math
import numpy as np
from mathutils import Matrix, Vector

ANLIEGEN_MIN, ANLIEGEN_MAX, FREI = 0.035, 0.065, 0.065


def abstand_segment(P, a, b):
    ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
    return float(np.linalg.norm(P - (a + np.outer(t, ab)), axis=1).min())


def suchen(rahmen, L0, basis, RUHE_LLA, KOPF4, UA4, AUSSEN4, armproben, winkel=(None,), hoehe=None, frei=FREI):
    """L0: Punkte des Netzes (lokal, homogen, N×4). basis(w) → (oben-Vektor, B) mit Lage = rahmen(mitte, AUSSEN4, oben) @ B.
    Gibt (Matrix der Lage in Ruhelage, Werte-dict) zurück."""
    RI = np.array(RUHE_LLA.inverted()); ua_a, ua_b = np.array(KOPF4["LeftLowerArm"]), np.array(KOPF4["LeftHand"])
    achse = AUSSEN4.cross(UA4).normalized()
    if len(L0) > 400: L0 = L0[np.linspace(0, len(L0) - 1, 400).astype(int)]

    def lage(w, ab, vor, neig):
        oben, B = basis(w); mitte = KOPF4["LeftHand"] - UA4 * (0.02 - vor) + AUSSEN4 * ab
        M = rahmen(mitte, AUSSEN4, oben) @ B
        return Matrix.Translation(mitte) @ Matrix.Rotation(math.radians(neig), 4, achse) @ Matrix.Translation(-mitte) @ M

    def anliegen(Wm): return abstand_segment((np.array(Wm) @ L0.T)[:3].T, ua_a, ua_b)

    def freiheit(Wm):
        Lk = RI @ np.array(Wm) @ L0.T; d = 9.0
        for M, sh, oa, el in armproben:
            P = (M @ Lk)[:3].T; d = min(d, abstand_segment(P, oa, el), abstand_segment(P, sh, oa))
        return d

    beste, notfall = None, None
    for neig in (0, 10, -10, 20, -20, 30, -30, 40):
        for vor in (0.0, 0.03, 0.06, 0.09, 0.12, 0.15, 0.18, 0.21):
            for w in winkel:
                # Abstand vom Knochen so wählen, dass der Schild anliegt (in Ruhelage gemessen)
                for ab in np.arange(0.02, 0.26, 0.01):
                    Wm = lage(w, ab, vor, neig); g = anliegen(Wm)
                    if g >= ANLIEGEN_MIN: break
                if not (ANLIEGEN_MIN <= g <= ANLIEGEN_MAX + 0.02): continue
                d = freiheit(Wm); kosten = g + 0.4 * vor + 0.0015 * abs(neig) - (0.03 * hoehe(w) if hoehe and w is not None else 0)
                if d >= frei and (beste is None or kosten < beste[0]): beste = (kosten, w, ab, vor, neig, g, d)
                if notfall is None or d > notfall[-1]: notfall = (kosten, w, ab, vor, neig, g, d)
        if beste: break                                                       # kleinste Kippung, die reicht
    wahl = beste or notfall
    _, w, ab, vor, neig, g, d = wahl
    return lage(w, ab, vor, neig), {"winkel": None if w is None else int(w), "ab_m": round(float(ab), 3), "vor_m": round(float(vor), 3), "neig_grad": int(neig),
                                     "anliegen_m": round(float(g), 3), "frei_m": round(float(d), 3), "ziel_erreicht": beste is not None}
