"""Bausteine für Objekte im Stil „Klar“ (flach schattiert, Farbe je Fläche, keine Texturen) und ein kleiner glb-Schreiber.
Koordinaten: x nach Osten, y nach oben, z nach Süden; Ursprung = Fuß des Objekts."""
import json, struct
import numpy as np

rng = np.random.default_rng(7)

def lin(hexf):
    c = np.array([int(hexf[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

def wahl(*farben):
    return farben[rng.integers(len(farben))]

class Netz:
    def __init__(self, art=0.0):
        # art: Materialcode im Alphakanal der Vertexfarbe (Shader legt passende Körnung darüber):
        # 0 ohne, 0.1 Holz, 0.3 Stein, 0.5 Putz, 0.7 Dachdeckung, 0.85 Stroh, 1.0 Licht
        self.p, self.n, self.c = [], [], []
        self.art = art

    def tri(self, a, b, c, farbe):
        a, b, c = (np.asarray(v, np.float32) for v in (a, b, c))
        n = np.cross(b - a, c - a); l = np.linalg.norm(n)
        if l < 1e-9: return
        n /= l
        f4 = np.array([farbe[0], farbe[1], farbe[2], self.art], np.float32)
        for v in (a, b, c):
            self.p.append(v); self.n.append(n); self.c.append(f4)

    def quad(self, a, b, c, d, farbe):
        self.tri(a, b, c, farbe); self.tri(a, c, d, farbe)

    def box(self, x0, x1, y0, y1, z0, z1, hexf, streu=0.06, seiten="osnwue"):
        f = lin(hexf) * (1 + rng.uniform(-streu, streu))
        P = lambda x, y, z: (x, y, z)
        if "o" in seiten: self.quad(P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), f)
        if "u" in seiten: self.quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), f * 0.8)
        if "s" in seiten: self.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), f)
        if "n" in seiten: self.quad(P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), f * 0.92)
        if "e" in seiten: self.quad(P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), f * 0.96)
        if "w" in seiten: self.quad(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), f * 0.96)

    def fasenbox(self, x0, x1, y0, y1, z0, z1, hexf, streu=0.05, f=0.025):
        """Quader mit abgeschrägten Längskanten (Achteck-Querschnitt längs der längsten Seite): fängt Licht an den Kanten"""
        F = lin(hexf) * (1 + rng.uniform(-streu, streu))
        L = [x1 - x0, y1 - y0, z1 - z0]; ax = int(np.argmax(L))
        lo, hi = [x0, y0, z0], [x1, y1, z1]
        a, b = [i for i in range(3) if i != ax]
        f = min(f, (hi[a] - lo[a]) / 3, (hi[b] - lo[b]) / 3)
        q = [(lo[a] + f, lo[b]), (hi[a] - f, lo[b]), (hi[a], lo[b] + f), (hi[a], hi[b] - f), (hi[a] - f, hi[b]), (lo[a] + f, hi[b]), (lo[a], hi[b] - f), (lo[a], lo[b] + f)]
        def P(t, qa, qb):
            v = [0.0, 0.0, 0.0]; v[ax] = t; v[a] = qa; v[b] = qb; return v
        # Umlaufsinn: gegen den Uhrzeigersinn von außen gesehen, je nach Achse
        flip = (ax == 1)
        for i in range(8):
            j = (i + 1) % 8
            p0, p1, p2, p3 = P(lo[ax], *q[i]), P(lo[ax], *q[j]), P(hi[ax], *q[j]), P(hi[ax], *q[i])
            mitte = np.array(P(0, (q[i][0] + q[j][0]) / 2, (q[i][1] + q[j][1]) / 2)); mitte[ax] = 0
            n_soll = mitte - np.array(P(0, (lo[a] + hi[a]) / 2, (lo[b] + hi[b]) / 2))
            hell = 0.82 + 0.18 * max(0.0, float(n_soll[1]) / (np.linalg.norm(n_soll) + 1e-6)) + (0.06 if i % 2 else 0.0)
            n = np.cross(np.array(p1) - np.array(p0), np.array(p3) - np.array(p0))
            if np.dot(n, n_soll) < 0: self.quad(p0, p3, p2, p1, F * hell)
            else: self.quad(p0, p1, p2, p3, F * hell)
        for t, s_ in ((lo[ax], -1), (hi[ax], 1)):
            c = P(t, (lo[a] + hi[a]) / 2, (lo[b] + hi[b]) / 2)
            for i in range(8):
                j = (i + 1) % 8
                A_, B_ = P(t, *q[i]), P(t, *q[j])
                n = np.cross(np.array(A_) - np.array(c), np.array(B_) - np.array(c))
                if n[ax] * s_ < 0: self.tri(c, B_, A_, F * 0.9)
                else: self.tri(c, A_, B_, F * 0.9)

    def platte(self, ecken, dicke, hexf, streu=0.05, unten=True):
        """schräge Platte: 4 Ecken der Oberseite (gegen den Uhrzeigersinn von oben), nach unten verdickt"""
        f = lin(hexf) * (1 + rng.uniform(-streu, streu))
        a, b, c, d = (np.asarray(v, np.float32) for v in ecken)
        n = np.cross(b - a, d - a); n /= np.linalg.norm(n)
        A, B, C, D = (v - n * dicke for v in (a, b, c, d))
        self.quad(a, b, c, d, f)
        if unten: self.quad(B, A, D, C, f * 0.7)
        for (p, q, P_, Q) in (((a, b, A, B), (b, c, B, C), (c, d, C, D), (d, a, D, A)) if unten else ((a, b, A, B), (b, c, B, C), (d, a, D, A))):
            self.quad(P_, Q, q, p, f * 0.82)

    def ring(self, mx, mz, r0, r1, y0, y1, n, hexf, streu=0.06, a0=0.0, oben=True, innen=True, farben=None):
        """Mauerring aus n Blöcken (z. B. Brunnen): Außenradius r1, Innenradius r0"""
        for i in range(n):
            w0 = a0 + 2 * np.pi * i / n + 0.02; w1 = a0 + 2 * np.pi * (i + 1) / n - 0.02
            f = lin(farben[rng.integers(len(farben))] if farben else hexf) * (1 + rng.uniform(-streu, streu))
            pa = lambda r, w, y: (mx + np.cos(w) * r, y, mz + np.sin(w) * r)
            self.quad(pa(r1, w1, y0), pa(r1, w0, y0), pa(r1, w0, y1), pa(r1, w1, y1), f)                      # außen
            if innen: self.quad(pa(r0, w0, y0), pa(r0, w1, y0), pa(r0, w1, y1), pa(r0, w0, y1), f * 0.6)       # innen
            if oben: self.quad(pa(r0, w0, y1), pa(r0, w1, y1), pa(r1, w1, y1), pa(r1, w0, y1), f * 1.05)
            self.quad(pa(r0, w0, y0), pa(r1, w0, y0), pa(r1, w0, y1), pa(r0, w0, y1), f * 0.85)               # Stirnseiten
            self.quad(pa(r1, w1, y0), pa(r0, w1, y0), pa(r0, w1, y1), pa(r1, w1, y1), f * 0.85)

    def walze(self, a, b, r, n, hexf, streu=0.04, deckel=True):
        """Zylinder zwischen den Punkten a und b"""
        a, b = np.asarray(a, np.float32), np.asarray(b, np.float32)
        ach = b - a; ach /= np.linalg.norm(ach)
        hilf = np.array([0, 1, 0], np.float32) if abs(ach[1]) < 0.9 else np.array([1, 0, 0], np.float32)
        u = np.cross(ach, hilf); u /= np.linalg.norm(u); v = np.cross(ach, u)
        f = lin(hexf) * (1 + rng.uniform(-streu, streu))
        for i in range(n):
            w0, w1 = 2 * np.pi * i / n, 2 * np.pi * (i + 1) / n
            o0 = (np.cos(w0) * u + np.sin(w0) * v) * r; o1 = (np.cos(w1) * u + np.sin(w1) * v) * r
            self.quad(a + o0, a + o1, b + o1, b + o0, f * (0.85 + 0.15 * np.cos(w0)))
            if deckel:
                self.tri(b, b + o0, b + o1, f * 1.05); self.tri(a, a + o1, a + o0, f * 0.8)

    def kugel(self, m, r, hexf, streu=0.08, platt=1.0, seg=7, ringe=4):
        """runde Low-Poly-Kugel (Apfel, Kohl, Sack …): seg Segmente, ringe Breitenkreise"""
        m = np.asarray(m, np.float32)
        f = lin(hexf) * (1 + rng.uniform(-streu, streu))
        def p(i, j):
            t = np.pi * j / ringe; w = 2 * np.pi * i / seg
            return m + np.array([np.sin(t) * np.cos(w) * r, np.cos(t) * r * platt, np.sin(t) * np.sin(w) * r], np.float32)
        for j in range(ringe):
            hell = 1.08 - 0.3 * j / ringe
            for i in range(seg):
                a, b, c, d = p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)
                if j == 0: self.tri(a, c, d, f * hell)
                elif j == ringe - 1: self.tri(a, b, d, f * hell)
                else: self.quad(a, b, c, d, f * hell)

def glb(ziel, teile, emissiv=(1.0, 0.72, 0.32)):
    bin_ = b""; acc = []; views = []; prims = []
    def add(arr, typ, comp, ziel_=None, mm=False, norm=False):
        nonlocal bin_
        while len(bin_) % 4: bin_ += b"\0"
        off = len(bin_); bin_ += arr.tobytes()
        views.append({"buffer": 0, "byteOffset": off, "byteLength": arr.nbytes, **({"target": ziel_} if ziel_ else {})})
        a = {"bufferView": len(views) - 1, "componentType": comp, "count": int(arr.shape[0]), "type": typ}
        if mm: a["min"] = arr.min(0).tolist(); a["max"] = arr.max(0).tolist()
        if norm: a["normalized"] = True
        acc.append(a); return len(acc) - 1
    mats = [{"name": "flaechen", "pbrMetallicRoughness": {"baseColorFactor": [1, 1, 1, 1], "metallicFactor": 0, "roughnessFactor": 1}},
            {"name": "licht", "pbrMetallicRoughness": {"baseColorFactor": [1, 1, 1, 1], "metallicFactor": 0, "roughnessFactor": 1}, "emissiveFactor": list(emissiv)}]
    for mi, n in enumerate(teile):
        if not n.p: continue
        P = np.array(n.p, np.float32); N = np.array(n.n, np.float32)
        C = np.clip(np.array(n.c, np.float32), 0, 1)
        I = np.arange(len(P), dtype=np.uint32)
        prims.append({"attributes": {"POSITION": add(P, "VEC3", 5126, 34962, True), "NORMAL": add(N, "VEC3", 5126, 34962), "COLOR_0": add(C, "VEC4", 5126, 34962)},
                      "indices": add(I, "SCALAR", 5125, 34963), "material": mi})
    gl = {"asset": {"version": "2.0", "generator": "riftmere klar_bau.py"}, "scene": 0, "scenes": [{"nodes": [0]}],
          "nodes": [{"mesh": 0, "name": ziel.split("/")[-1].replace(".glb", "")}], "meshes": [{"primitives": prims}],
          "materials": mats, "accessors": acc, "bufferViews": views, "buffers": [{"byteLength": len(bin_)}]}
    js = json.dumps(gl).encode(); js += b" " * ((4 - len(js) % 4) % 4)
    while len(bin_) % 4: bin_ += b"\0"
    out = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(bin_), 0x004E4942) + bin_
    open(ziel, "wb").write(out)
    print(ziel, "Dreiecke:", sum(len(n.p) // 3 for n in teile), "Größe:", len(out) // 1024, "KB")


def glb2(ziel, knoten, emissiv=(1.0, 0.72, 0.32), kompakt=False):
    """glb mit mehreren benannten Knoten: knoten = [(name, [Netz, Netz, ...]), ...] – Netz 0 Flächen, Netz 1 Licht (leuchtet)"""
    bin_ = b""; acc = []; views = []; meshes = []; nodes = []
    def add(arr, typ, comp, ziel_=None, mm=False, norm=False):
        nonlocal bin_
        while len(bin_) % 4: bin_ += b"\0"
        off = len(bin_); bin_ += arr.tobytes()
        views.append({"buffer": 0, "byteOffset": off, "byteLength": arr.nbytes, **({"target": ziel_} if ziel_ else {})})
        a = {"bufferView": len(views) - 1, "componentType": comp, "count": int(arr.shape[0]), "type": typ}
        if mm: a["min"] = arr.min(0).tolist(); a["max"] = arr.max(0).tolist()
        if norm: a["normalized"] = True
        acc.append(a); return len(acc) - 1
    mats = [{"name": "flaechen", "pbrMetallicRoughness": {"baseColorFactor": [1, 1, 1, 1], "metallicFactor": 0, "roughnessFactor": 1}},
            {"name": "licht", "pbrMetallicRoughness": {"baseColorFactor": [1, 1, 1, 1], "metallicFactor": 0, "roughnessFactor": 1}, "emissiveFactor": list(emissiv)}]
    total = 0
    for name, netze in knoten:
        prims = []
        for mi, n in enumerate(netze):
            if not n.p: continue
            P = np.array(n.p, np.float32)
            C = np.clip(np.array(n.c, np.float32), 0, 1)
            if kompakt:   # flach schattierte Häuser: keine Normalen (Godot erzeugt sie beim Import flach), Farbe als normierte Bytes, kein Indexpuffer -> etwa ein Drittel der Größe
                prims.append({"attributes": {"POSITION": add(P, "VEC3", 5126, 34962, True), "COLOR_0": add(np.round(C * 255).astype(np.uint8), "VEC4", 5121, 34962, False, True)},
                              "material": min(mi, 1)})
            else:
                N = np.array(n.n, np.float32); I = np.arange(len(P), dtype=np.uint32)
                prims.append({"attributes": {"POSITION": add(P, "VEC3", 5126, 34962, True), "NORMAL": add(N, "VEC3", 5126, 34962), "COLOR_0": add(C, "VEC4", 5126, 34962)},
                              "indices": add(I, "SCALAR", 5125, 34963), "material": min(mi, 1)})
            total += len(P) // 3
        if not prims: continue
        meshes.append({"primitives": prims}); nodes.append({"mesh": len(meshes) - 1, "name": name})
    gl = {"asset": {"version": "2.0", "generator": "riftmere klar_bau.py"}, "scene": 0, "scenes": [{"nodes": list(range(len(nodes)))}],
          "nodes": nodes, "meshes": meshes, "materials": mats, "accessors": acc, "bufferViews": views, "buffers": [{"byteLength": len(bin_)}]}
    js = json.dumps(gl).encode(); js += b" " * ((4 - len(js) % 4) % 4)
    while len(bin_) % 4: bin_ += b"\0"
    out = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(bin_), 0x004E4942) + bin_
    open(ziel, "wb").write(out)
    print(ziel, "Dreiecke:", total, "Größe:", len(out) // 1024, "KB")
