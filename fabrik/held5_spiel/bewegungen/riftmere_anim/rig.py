"""Rechenkern: Skelett als Datenmodell, Vorwärtskinematik, Welt- und Knochenraum, Zwei-Knochen-IK.

Konventionen (wie alle Riftmere-Pipelines): Blender-Raum, Z oben, Blick nach -Y, +X ist die linke Seite
der Figur, Meter. Posen sind Blender-Pose-Werte (Ort + Quaternion relativ zur Ruhelage im Knochenraum).

Formeln:
    W_b = W_p · (R_p⁻¹ · R_b) · T(ort) · Rot(q)          (R = Ruhematrix im Armature-Raum)
    Weltdelta D_b = W_b · R_b⁻¹  (Drehung von Ruhe- zu Posenlage im Armature-Raum)
    Eine Drehung E in Figurachsen, die mit dem Elternknochen mitgeht:  q = R_b⁻¹ · E · R_b
"""
import math
import numpy as np
from mathutils import Matrix, Quaternion, Vector

LINKS, RECHTS = '_l', '_r'


def spiegel_name(n):
    if n.endswith('_l'):
        return n[:-2] + '_r'
    if n.endswith('_r'):
        return n[:-2] + '_l'
    if n.startswith('Left'):
        return 'Right' + n[4:]
    if n.startswith('Right'):
        return 'Left' + n[5:]
    return n


def spiegel_quat(q):
    """Drehung an der YZ-Ebene spiegeln (Figur links <-> rechts)."""
    return Quaternion((q.w, q.x, -q.y, -q.z))


def von_bis(a, b):
    """Kürzeste Drehung, die Richtung a auf Richtung b legt."""
    return Vector(a).normalized().rotation_difference(Vector(b).normalized())


def rahmen(u, v):
    """Orthonormaler Rahmen aus Hauptachse u und Hilfsrichtung v (als Matrix-Spalten u, v', u×v')."""
    u = Vector(u).normalized()
    v = Vector(v)
    v = (v - u * u.dot(v))
    if v.length < 1e-9:
        v = u.orthogonal()
    v.normalize()
    w = u.cross(v)
    return Matrix((u, v, w)).transposed()


class Rig:
    """Skelett einer Armature als reine Daten (keine Abhängigkeit von Frame-Auswertung)."""

    def __init__(self, arm):
        self.arm = arm
        bones = arm.data.bones
        namen, gesehen = [], set()

        def besuch(b):
            namen.append(b.name)
            gesehen.add(b.name)
            for c in b.children:
                besuch(c)
        for b in bones:
            if b.parent is None:
                besuch(b)
        self.namen = namen
        self.index = {n: i for i, n in enumerate(namen)}
        self.eltern = {b.name: (b.parent.name if b.parent else None) for b in bones}
        self.kinder = {n: [c.name for c in bones[n].children] for n in namen}
        self.rest = {b.name: b.matrix_local.copy() for b in bones}
        self.rest_rot = {n: m.to_quaternion() for n, m in self.rest.items()}
        self.rest_rel = {}
        for n in namen:
            p = self.eltern[n]
            self.rest_rel[n] = (self.rest[p].inverted() @ self.rest[n]) if p else self.rest[n].copy()
        self.laenge = {b.name: b.length for b in bones}
        self.kopf = {n: self.rest[n].translation.copy() for n in namen}

    # ---------- Posen ----------
    def ruhepose(self):
        return {n: (Vector((0, 0, 0)), Quaternion()) for n in self.namen}

    def welt(self, pose):
        """Vorwärtskinematik: dict Name -> 4x4 im Armature-Raum."""
        W = {}
        for n in self.namen:
            ort, q = pose.get(n, (Vector((0, 0, 0)), Quaternion()))
            B = Matrix.Translation(ort) @ q.to_matrix().to_4x4()
            p = self.eltern[n]
            W[n] = (W[p] @ self.rest_rel[n] @ B) if p else (self.rest_rel[n] @ B)
        return W

    def kopf_welt(self, W, n):
        return W[n].translation.copy()

    def spitze_welt(self, W, n):
        return W[n] @ Vector((0, self.laenge[n], 0))

    def basis_aus_welt(self, W, n, Wziel):
        """Pose-Basis (ort, q) für Knochen n, damit er die Weltmatrix Wziel erhält (Eltern aus W)."""
        p = self.eltern[n]
        Wp = (W[p] @ self.rest_rel[n]) if p else self.rest_rel[n]
        B = Wp.inverted() @ Wziel
        ort, q, _ = B.decompose()
        return ort, q

    def setze_welt_delta(self, pose, W, n, D, ort_welt=None):
        """Setzt Knochen n so, dass seine Weltdrehung D · R_n ist (optional Kopfposition ort_welt).
        Aktualisiert W für n und alle Nachfolger."""
        Wz = (D.to_matrix().to_4x4() @ self.rest_rot[n].to_matrix().to_4x4())
        Wz.translation = ort_welt if ort_welt is not None else W[n].translation
        ort, q = self.basis_aus_welt(W, n, Wz)
        alt_ort = pose[n][0]
        # Kinder mit Verbindung (connected) ignorieren Ort; nur Wurzelknochen/Becken bekommen Ort
        if ort_welt is None:
            ort = alt_ort
        pose[n] = (ort, q)
        self._aktualisiere(pose, W, n)

    def _aktualisiere(self, pose, W, n):
        stapel = [n]
        while stapel:
            k = stapel.pop()
            ort, q = pose[k]
            B = Matrix.Translation(ort) @ q.to_matrix().to_4x4()
            p = self.eltern[k]
            W[k] = (W[p] @ self.rest_rel[k] @ B) if p else (self.rest_rel[k] @ B)
            stapel.extend(self.kinder[k])

    def welt_delta(self, W, n):
        return W[n].to_quaternion() @ self.rest_rot[n].inverted()

    def figur_drehung(self, n, E):
        """Pose-Quaternion für eine Drehung E in Figurachsen (geht mit dem Elternknochen mit)."""
        R = self.rest_rot[n]
        return R.inverted() @ E @ R

    # ---------- IK ----------
    def zwei_knochen_ik(self, pose, W, oben, unten, ziel, pol, gewicht=1.0):
        """Analytische IK für zwei Knochen (Oberschenkel/Unterschenkel, Oberarm/Unterarm).
        ziel: Weltposition für den Kopf des Knochens nach 'unten' (Knöchel/Handgelenk).
        pol: Weltpunkt, zu dem das Mittelgelenk zeigen soll. Liefert die fehlende Reichweite (m)."""
        ende = self.kinder_kette_ende(oben, unten)
        H = W[oben].translation.copy()
        l1 = (self.kopf[unten] - self.kopf[oben]).length
        l2 = (self.kopf[ende] - self.kopf[unten]).length
        d = Vector(ziel) - H
        dist = d.length
        fehlt = max(0.0, dist - (l1 + l2) * 0.9999)
        dist_c = min(max(dist, abs(l1 - l2) + 1e-4), (l1 + l2) * 0.9999)
        u = d.normalized()
        pv = Vector(pol) - H
        pv = pv - u * u.dot(pv)
        if pv.length < 1e-6:
            pv = u.orthogonal()
        pv.normalize()
        a = (l1 * l1 + dist_c * dist_c - l2 * l2) / (2 * l1 * dist_c)
        a = max(-1.0, min(1.0, a))
        K = H + u * (l1 * a) + pv * (l1 * math.sqrt(max(0.0, 1 - a * a)))
        A = H + u * dist_c
        # kleinste Drehungen von der aktuellen Lage aus: die Eigendrehung (Twist) der Knochen bleibt erhalten,
        # dadurch ist die Lösung stetig, wenn die Zielverschiebung gegen 0 geht
        for kn, nxt, neu_ziel in ((oben, unten, K), (unten, ende, A)):
            start = W[kn].translation
            jetzt = W[nxt].translation - start
            soll = neu_ziel - start
            R = jetzt.rotation_difference(soll)
            D = R @ self.welt_delta(W, kn)
            if gewicht < 1.0:
                D = self.welt_delta(W, kn).slerp(D, gewicht)
            self.setze_welt_delta(pose, W, kn, D)
        return fehlt

    def kinder_kette_ende(self, oben, unten):
        # Kind von 'unten', das am weitesten von unten entfernt liegt und kein Griff-/Blattknochen ist
        kandidaten = [c for c in self.kinder[unten]]
        haupt = {'calf_l': 'foot_l', 'calf_r': 'foot_r', 'lowerarm_l': 'hand_l', 'lowerarm_r': 'hand_r'}
        if unten in haupt and haupt[unten] in self.index:
            return haupt[unten]
        return max(kandidaten, key=lambda c: (self.kopf[c] - self.kopf[unten]).length)

    def _ruhe_pol(self, oben, unten, ende):
        """Polrichtung in Ruhelage: Richtung, in die das Mittelgelenk zeigt."""
        H, K, A = self.kopf[oben], self.kopf[unten], self.kopf[ende]
        m = H + (A - H) * ((K - H).dot(A - H) / max((A - H).length_squared, 1e-12))
        v = K - m
        if v.length > 1e-3:
            return v
        # gestrecktes Glied: Knie nach vorn (-Y), Ellbogen nach hinten (+Y)
        return Vector((0, -1, 0)) if 'thigh' in oben or 'calf' in unten else Vector((0, 1, 0))


# ---------- Hilfen für Clip-Arrays ----------
def pose_aus_reihe(rig, reihe):
    """reihe: np.array [B, 7] (ort xyz, quat wxyz) -> dict."""
    return {n: (Vector(reihe[i, :3]), Quaternion(reihe[i, 3:7])) for i, n in enumerate(rig.namen)}


def reihe_aus_pose(rig, pose):
    r = np.zeros((len(rig.namen), 7))
    for i, n in enumerate(rig.namen):
        o, q = pose[n]
        r[i, :3] = o
        r[i, 3:] = (q.w, q.x, q.y, q.z)
    return r
