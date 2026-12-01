"""Mythara Fabrik – Lage eines Schilds am linken Unterarm suchen (für fabrik/v4_waffen_neu.py und fabrik/v4_waffen.py).

Ziel (Bug #211, Nutzer 30.11.): Der Schild liegt am Unterarm an und schneidet trotzdem Oberarm und Schulter nicht.
  anliegen  kleinster Abstand des Schilds zum Unterarmknochen in Ruhelage: ANLIEGEN_MIN … ANLIEGEN_MAX (Unterarm ≈ 4 cm dick, Riemen)
  frei      kleinster Abstand zu Oberarm- und Schulterknochen über die Bilder der Kampf- und Laufbewegungen ≥ FREI (Oberarm ≈ 5 cm + Luft)
  hand      die linke Hand samt Fingern bleibt in allen Bildern hinter dem Schild: Abstand zur Linie Handgelenk–Fingerspitze ≥ HAND_FREI
            (Nutzer 1.12.: „Warum schaut die Hand durch den Schild?“)
Gesucht werden Abstand vom Knochen, Verschiebung zur Hand, Kippen (Ellbogenseite nach außen) und – beim neuen Schild – der Drehwinkel.
"""
import math
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ANLIEGEN_MIN, ANLIEGEN_MAX, FREI, HAND_FREI = 0.035, 0.065, 0.065, 0.04


def abstand_segment(P, a, b):
    ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
    return float(np.linalg.norm(P - (a + np.outer(t, ab)), axis=1).min())


def hand(arm):
    """Handgelenk und Fingerspitze der linken Hand im aktuellen Bild (Welt): Kopf des Handknochens und sein Ende + 7 cm Finger"""
    pb = arm.pose.bones["LeftHand"]; k = arm.matrix_world @ pb.head; e = arm.matrix_world @ pb.tail
    return np.array(k), np.array(e + (e - k).normalized() * 0.07)


def flaeche(netz):
    """Schildfläche (lokale Koordinaten) für genaue Abstände zur Hand"""
    return BVHTree.FromPolygons([tuple(v.co) for v in netz.data.vertices], [tuple(p.vertices) for p in netz.data.polygons])


def suchen(rahmen, L0, basis, RUHE_LLA, KOPF4, UA4, AUSSEN4, armproben, winkel=(None,), hoehe=None, frei=FREI, bvh=None):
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
        for M, sh, oa, el, hk, hs in armproben:
            P = (M @ Lk)[:3].T; d = min(d, abstand_segment(P, oa, el), abstand_segment(P, sh, oa))
            if bvh is not None:                                               # Hand gegen die echte Fläche (nicht nur Eckpunkte): Punkte der Hand in Schild-Koordinaten
                I = Matrix((M @ RI @ np.array(Wm)).tolist()).inverted()
                for t in (0.0, 0.25, 0.5, 0.75, 1.0):
                    q = I @ Vector(hk + (hs - hk) * t); n = bvh.find_nearest(q)
                    if n[0] is not None: d = min(d, n[3] + (FREI - HAND_FREI))
            else: d = min(d, abstand_segment(P, hk, hs) + (FREI - HAND_FREI))
        return d                                                              # die Hand zählt mit ihrem eigenen Mindestabstand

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
