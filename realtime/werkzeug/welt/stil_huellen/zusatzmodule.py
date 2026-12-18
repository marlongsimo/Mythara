#!/usr/bin/env python3
"""Zusatz-Bauteile für den Haus-Generator, die es in der Gebäudepipeline des Nutzers (noch) nicht gibt (Welt & Werkstatt 16.12.):
  gemeinsam/Kuppel.glb        – achteckige Trommel (1,5 m, 8 Bogenfenster), Kuppel Ø 10 m aus glasierten Ziegeln mit 8 Messingrippen,
                                Laterne mit Spitze. Ursprung: Mitte Trommelfuß. Der Generator streckt sie auf den gewünschten Durchmesser.
  gemeinsam/Arkade_Bogen.glb  – ein Rundbogen der Arkade, 4 m breit (je Ende ein halber Pfeiler), 4,9 m hoch, 0,5 m tief.
                                Ursprung: Mitte unten, Bogenebene z = 0. Der Generator streckt ihn in x auf die Feldbreite.
  gemeinsam/Arkade_Pfeiler.glb – Eckpfeiler 0,7 × 0,7 m, gleich hoch.
Gleiches Format wie die Module des Nutzers: Farben als Eckenfarbe (COLOR_0, linear), Materialnamen Bau_* (die Hülle wählt daraus das Muster).
Aufruf: python3 zusatzmodule.py  → schreibt nach img/objekte3d/stil/module/gemeinsam/ (danach meshopt wie die übrigen Module)."""
import json, math, os, struct, subprocess, sys

HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.abspath(os.path.join(HIER, "../../../.."))
ZIEL = os.path.join(WURZEL, "img/objekte3d/stil/module/gemeinsam")

# Farben (linear, wie in den Modulen des Nutzers gemessen bzw. aus dem Konzept handelskontor-gebaeude.md)
FARBE = {
    "Bau_Putz": (0.773, 0.607, 0.396),          # warmer Sandstein (wie Bruestung_*)
    "Bau_Stein_Hell": (0.42, 0.33, 0.22),       # Gesims, Kämpfer
    "Bau_Stein": (0.263, 0.243, 0.212),         # Sockel
    "Bau_Glas": (0.024, 0.031, 0.047),          # Fensteröffnungen
    "Bau_Ziegel_Kuppel": (0.03, 0.30, 0.31),    # glasierte Ziegel Türkis/Petrol
    "Bau_Messing": (0.58, 0.36, 0.06),          # Rippen, Laternendach, Spitze
}


class Netz:
    def __init__(self):
        self.teile = {}  # material -> (pos, nor)

    def dreieck(self, mat, a, b, c):
        ux, uy, uz = b[0] - a[0], b[1] - a[1], b[2] - a[2]
        vx, vy, vz = c[0] - a[0], c[1] - a[1], c[2] - a[2]
        n = (uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx)
        l = math.sqrt(n[0] ** 2 + n[1] ** 2 + n[2] ** 2)
        if l < 1e-9:
            return
        n = (n[0] / l, n[1] / l, n[2] / l)
        p, q = self.teile.setdefault(mat, ([], []))
        for v in (a, b, c):
            p.append(tuple(v)); q.append(n)

    def viereck(self, mat, a, b, c, d):
        """a→b→c→d gegen den Uhrzeigersinn von außen gesehen"""
        self.dreieck(mat, a, b, c); self.dreieck(mat, a, c, d)

    def quader(self, mat, x0, y0, z0, x1, y1, z1, unten=False):
        P = lambda x, y, z: (x, y, z)
        self.viereck(mat, P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1))  # +z
        self.viereck(mat, P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0))  # -z
        self.viereck(mat, P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1))  # +x
        self.viereck(mat, P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0))  # -x
        self.viereck(mat, P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0))  # oben
        if unten:
            self.viereck(mat, P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1))

    def schreiben(self, pfad, name):
        bin_ = bytearray(); acc = []; views = []; prims = []; mats = []
        def puffer(daten, ziel=None):
            while len(bin_) % 4:
                bin_.append(0)
            off = len(bin_); bin_.extend(daten)
            v = {"buffer": 0, "byteOffset": off, "byteLength": len(daten)}
            if ziel:
                v["target"] = ziel
            views.append(v); return len(views) - 1
        for mi, (mat, (p, q)) in enumerate(sorted(self.teile.items())):
            mats.append({"name": mat, "pbrMetallicRoughness": {"metallicFactor": 0, "roughnessFactor": 0.9}})
            n = len(p)
            pos = b"".join(struct.pack("<3f", *v) for v in p)
            nor = b"".join(struct.pack("<3f", *v) for v in q)
            c = FARBE[mat]
            col = struct.pack("<4B", *[round(x * 255) for x in c], 255) * n
            mn = [min(v[i] for v in p) for i in range(3)]; mx = [max(v[i] for v in p) for i in range(3)]
            a0 = len(acc); acc.append({"bufferView": puffer(pos, 34962), "componentType": 5126, "count": n, "type": "VEC3", "min": mn, "max": mx})
            acc.append({"bufferView": puffer(nor, 34962), "componentType": 5126, "count": n, "type": "VEC3"})
            acc.append({"bufferView": puffer(col, 34962), "componentType": 5121, "normalized": True, "count": n, "type": "VEC4"})
            prims.append({"attributes": {"POSITION": a0, "NORMAL": a0 + 1, "COLOR_0": a0 + 2}, "material": mi})
        while len(bin_) % 4:
            bin_.append(0)
        g = {"asset": {"version": "2.0", "generator": "Riftmere zusatzmodule.py"}, "scene": 0, "scenes": [{"name": "Scene", "nodes": [0]}],
             "nodes": [{"name": name + "_Aussen", "mesh": 0}], "meshes": [{"name": name + "_Aussen", "primitives": prims}],
             "materials": mats, "accessors": acc, "bufferViews": views, "buffers": [{"byteLength": len(bin_)}]}
        j = json.dumps(g, separators=(",", ":")).encode()
        while len(j) % 4:
            j += b" "
        with open(pfad, "wb") as f:
            f.write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(bin_)))
            f.write(struct.pack("<II", len(j), 0x4E4F534A)); f.write(j)
            f.write(struct.pack("<II", len(bin_), 0x004E4942)); f.write(bin_)
        return sum(len(p) for p, _ in self.teile.values()) // 3


def ring(n, r, y, w0=0.0):
    return [(r * math.cos(w0 + 2 * math.pi * i / n), y, -r * math.sin(w0 + 2 * math.pi * i / n)) for i in range(n)]


def mantel(m, mat, unten, oben):
    """Seitenflächen zwischen zwei gleich langen Ringen (außen sichtbar)"""
    n = len(unten)
    for i in range(n):
        j = (i + 1) % n
        m.viereck(mat, unten[i], unten[j], oben[j], oben[i])


def deckel(m, mat, ring_, mitte):
    n = len(ring_)
    for i in range(n):
        m.dreieck(mat, mitte, ring_[i], ring_[(i + 1) % n])


def bogenfenster(m, mitte, normale, rechts, breite, hoehe, schritte=6):
    """flaches Bogenfenster (dunkle Fläche) knapp vor der Wand: unten rechteckig, oben Halbkreis"""
    r = breite / 2
    def P(u, v):
        return tuple(mitte[i] + rechts[i] * u + (0, 1, 0)[i] * v + normale[i] * 0.03 for i in range(3))
    h0 = hoehe - r
    m.viereck("Bau_Glas", P(-r, 0), P(r, 0), P(r, h0), P(-r, h0))
    for k in range(schritte):
        a, b = math.pi * k / schritte, math.pi * (k + 1) / schritte
        m.dreieck("Bau_Glas", P(0, h0), P(r * math.cos(a), h0 + r * math.sin(a)), P(r * math.cos(b), h0 + r * math.sin(b)))


def kuppel():
    m = Netz()
    R8 = 5.4                      # Umkreis der Trommel (Achteck); Seitenmitte ≈ 5,0 m = Kuppelradius
    w0 = math.pi / 8              # Achteck mit Seiten nach N/O/S/W
    HT = 1.5                      # Trommelhöhe
    u = ring(8, R8, 0, w0); o = ring(8, R8, HT, w0)
    mantel(m, "Bau_Putz", u, o)
    # Gesims oben an der Trommel
    g0 = ring(8, R8 + 0.12, HT - 0.2, w0); g1 = ring(8, R8 + 0.12, HT, w0)
    mantel(m, "Bau_Stein_Hell", g0, g1)
    m_ = ring(8, R8, HT - 0.2, w0)
    for i in range(8):
        j = (i + 1) % 8
        m.viereck("Bau_Stein_Hell", m_[i], m_[j], g0[j], g0[i])
    # 8 Bogenfenster, je Seite mittig
    for i in range(8):
        a = w0 + 2 * math.pi * (i + 0.5) / 8
        ap = R8 * math.cos(math.pi / 8)
        nrm = (math.cos(a), 0, -math.sin(a)); re = (-math.sin(a), 0, -math.cos(a))
        bogenfenster(m, (ap * nrm[0], 0.35, ap * nrm[2]), nrm, re, 0.55, 0.85)
    # Kuppel: Rotationskörper, Radius 5, Höhe 3,3 über der Trommel, 32 Teile rundum
    RK, HK, N, S = 5.0, 3.3, 32, 10
    ringe = []
    for s in range(S + 1):
        t = (math.pi / 2) * s / S
        ringe.append(ring(N, RK * math.cos(t), HT + HK * math.sin(t)) if s < S else None)
    # Achteckige Deckplatte auf der Trommel (unter der Kuppel), damit zwischen Achteck und Kuppelfuß kein Spalt bleibt
    deckel(m, "Bau_Stein_Hell", ring(8, R8 + 0.12, HT + 0.001, w0), (0, HT + 0.001, 0))
    spitze = (0, HT + HK, 0)
    for s in range(S):
        if ringe[s + 1] is None:
            deckel(m, "Bau_Ziegel_Kuppel", ringe[s], spitze)
        else:
            mantel(m, "Bau_Ziegel_Kuppel", ringe[s], ringe[s + 1])
    # 8 Messingrippen, knapp über der Fläche
    for i in range(8):
        a = 2 * math.pi * i / 8 + w0
        for s in range(S):
            t0, t1 = (math.pi / 2) * s / S, (math.pi / 2) * (s + 1) / S
            if s + 1 == S:
                t1 = (math.pi / 2) * 0.93
            def P(t, d):
                r = RK * math.cos(t) + 0.05; y = HT + HK * math.sin(t) + 0.05 * math.sin(t)
                aa = a + d / max(r, 0.4)
                return (r * math.cos(aa), y, -r * math.sin(aa))
            m.viereck("Bau_Messing", P(t0, -0.1), P(t0, 0.1), P(t1, 0.1), P(t1, -0.1))
    # Laterne
    yl = HT + HK - 0.15
    lu = ring(8, 0.75, yl, w0); lo = ring(8, 0.75, yl + 0.9, w0)
    mantel(m, "Bau_Putz", lu, lo)
    for i in range(8):
        a = w0 + 2 * math.pi * (i + 0.5) / 8
        ap = 0.75 * math.cos(math.pi / 8)
        nrm = (math.cos(a), 0, -math.sin(a)); re = (-math.sin(a), 0, -math.cos(a))
        bogenfenster(m, (ap * nrm[0], yl + 0.2, ap * nrm[2]), nrm, re, 0.22, 0.55, 4)
    dach = ring(8, 0.95, yl + 0.9, w0)
    deckel(m, "Bau_Messing", dach[::-1], (0, yl + 0.9 - 0.001, 0))
    mantel_spitz = (0, yl + 0.9 + 0.6, 0)
    for i in range(8):
        m.dreieck("Bau_Messing", dach[i], dach[(i + 1) % 8], mantel_spitz)
    # Spitze mit Kugel
    st = ring(6, 0.07, yl + 1.45)
    for i in range(6):
        m.dreieck("Bau_Messing", st[i], st[(i + 1) % 6], (0, yl + 2.2, 0))
    ku = [ring(6, 0.14 * math.cos(t), yl + 1.85 + 0.14 * math.sin(t)) for t in (-1.2, -0.4, 0.4, 1.2)]
    for a, b in zip(ku, ku[1:]):
        mantel(m, "Bau_Messing", a, b)
    return m


def arkade_bogen(B=4.0, H=4.9, D=0.5, pf=0.35, kaempfer=2.7, sockel=0.3):
    """Rundbogen: halbe Pfeiler (pf) an beiden Enden, Öffnung B−2·pf, Kämpfer auf kaempfer, Halbkreis darüber, Wand bis H"""
    m = Netz()
    x0, x1 = -B / 2, B / 2
    oi = B / 2 - pf               # halbe Öffnung = Bogenradius
    z0, z1 = -D / 2, D / 2
    # Pfeiler (bis Kämpfer)
    m.quader("Bau_Putz", x0, sockel, z0, x0 + pf, kaempfer, z1)
    m.quader("Bau_Putz", x1 - pf, sockel, z0, x1, kaempfer, z1)
    m.quader("Bau_Stein", x0 - 0.02, 0, z0 - 0.04, x0 + pf + 0.04, sockel, z1 + 0.04)
    m.quader("Bau_Stein", x1 - pf - 0.04, 0, z0 - 0.04, x1 + 0.02, sockel, z1 + 0.04)
    # Kämpferplatten
    m.quader("Bau_Stein_Hell", x0 - 0.02, kaempfer - 0.12, z0 - 0.05, x0 + pf + 0.08, kaempfer, z1 + 0.05)
    m.quader("Bau_Stein_Hell", x1 - pf - 0.08, kaempfer - 0.12, z0 - 0.05, x1 + 0.02, kaempfer, z1 + 0.05)
    # Bogenzwickel vorn/hinten und Laibung
    N = 12
    pts = [(-oi * math.cos(math.pi * k / N), kaempfer + oi * math.sin(math.pi * k / N)) for k in range(N + 1)]
    oben = H - 0.3
    for z, vorn in ((z1, True), (z0, False)):
        # Streifen vom Bogen nach oben, links/rechts bis zum Pfeilerrand
        for k in range(N):
            (ax, ay), (bx, by) = pts[k], pts[k + 1]
            if vorn:
                m.viereck("Bau_Putz", (ax, ay, z), (bx, by, z), (bx, oben, z), (ax, oben, z))
            else:
                m.viereck("Bau_Putz", (bx, by, z), (ax, ay, z), (ax, oben, z), (bx, oben, z))
        for xa, xb in ((x0, -oi), (oi, x1)):
            if vorn:
                m.viereck("Bau_Putz", (xa, kaempfer, z), (xb, kaempfer, z), (xb, oben, z), (xa, oben, z))
            else:
                m.viereck("Bau_Putz", (xb, kaempfer, z), (xa, kaempfer, z), (xa, oben, z), (xb, oben, z))
    for k in range(N):
        (ax, ay), (bx, by) = pts[k], pts[k + 1]
        m.viereck("Bau_Stein_Hell", (ax, ay, z0), (bx, by, z0), (bx, by, z1), (ax, ay, z1))
    # Bogenstein (Archivolte) als schmales Band vorn
    for k in range(N):
        a, b = math.pi * k / N, math.pi * (k + 1) / N
        P = lambda w, r: (-r * math.cos(w), kaempfer + r * math.sin(w), z1 + 0.04)
        m.viereck("Bau_Stein_Hell", P(a, oi), P(b, oi), P(b, oi + 0.22), P(a, oi + 0.22))
    # Gebälk/Gesims oben
    m.quader("Bau_Stein_Hell", x0, oben, z0 - 0.08, x1, H, z1 + 0.08)
    return m


def arkade_pfeiler(H=4.9, b=0.7, sockel=0.3, kaempfer=2.7):
    m = Netz()
    h = b / 2
    m.quader("Bau_Stein", -h - 0.04, 0, -h - 0.04, h + 0.04, sockel, h + 0.04)
    m.quader("Bau_Putz", -h, sockel, -h, h, H - 0.3, h)
    m.quader("Bau_Stein_Hell", -h - 0.05, kaempfer - 0.12, -h - 0.05, h + 0.05, kaempfer, h + 0.05)
    m.quader("Bau_Stein_Hell", -h - 0.08, H - 0.3, -h - 0.08, h + 0.08, H, h + 0.08)
    return m


def main():
    os.makedirs(ZIEL, exist_ok=True)
    gt = os.environ.get("GLTF_TRANSFORM", "npx --yes @gltf-transform/cli@4").split()
    for name, netz in (("Kuppel", kuppel()), ("Arkade_Bogen", arkade_bogen()), ("Arkade_Pfeiler", arkade_pfeiler())):
        roh = os.path.join(ZIEL, name + ".roh.glb"); ziel = os.path.join(ZIEL, name + ".glb")
        n = netz.schreiben(roh, name)
        if "--roh" in sys.argv:
            os.replace(roh, ziel)
        else:
            subprocess.run(gt + ["meshopt", roh, ziel], check=True, stdout=subprocess.DEVNULL)
            os.remove(roh)
        print(name, n, "Dreiecke,", os.path.getsize(ziel), "Bytes")


if __name__ == "__main__":
    main()
