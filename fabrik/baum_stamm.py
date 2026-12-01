"""Mythara Fabrik – Stamm eines Holzfäller-Baums mittig setzen bzw. schlanker machen (Bug #216). Ohne Blender: ändert nur die Eckpunkte.

  python3 fabrik/baum_stamm.py <baum.glb> <stumpf.glb> <ziel-ordner> <höhe im Spiel> [schlank=<radius>] [krone=<höhe>] [nur_messen=1]

Die .glb müssen entpackt sein (ohne Meshopt/Quantisierung: npx @gltf-transform/cli@4 dequantize …); danach im Ordner realtime
node werkzeug/modelle_komprimieren.mjs. Alle Längen in Spiel-Feldern (Baum auf <höhe im Spiel> skaliert wie in client/src/welt3d/sammeln3d.ts).

  mittig    die Stammachse (dort, wo der größte Stammradius in 0,8–1,2 m Höhe am kleinsten ist) wird auf den Ursprung gesetzt – Baum und Stumpf gleich verschoben.
  schlank   Stamm und Wurzeln unterhalb der Krone radial zur Achse gestaucht, bis der Stamm (Strahl von außen, 16 Richtungen) höchstens
            <radius> Felder misst (am Boden bis 1,5 × radius für die Wurzeln); oberhalb <krone> unverändert, dazwischen weich übergeblendet.
Gemessen wird wie in #216 (Bugs): 16 waagerechte Strahlen von außen zur Stammachse, erster Treffer = äußere Rinde.
"""
import json, struct, sys
import numpy as np

a = sys.argv[1:]; BAUM, STUMPF, ZIEL, HOEHE = a[0], a[1], a[2], float(a[3]); opt = dict(x.split("=", 1) for x in a[4:] if "=" in x)
SCHLANK = float(opt["schlank"]) if "schlank" in opt else None; KRONE = float(opt.get("krone", 2.0))


class Glb:
    def __init__(self, pfad):
        d = open(pfad, "rb").read(); n = struct.unpack("<I", d[12:16])[0]; self.j = json.loads(d[20:20 + n])
        m = 20 + n; bl = struct.unpack("<I", d[m:m + 4])[0]; self.bin = bytearray(d[m + 8:m + 8 + bl])
        node = next(x for x in self.j["nodes"] if "mesh" in x); self.t = np.array(node.get("translation", [0, 0, 0]), float)
        sk = node.get("scale", [1, 1, 1]); assert "rotation" not in node and abs(sk[0] - sk[1]) < 1e-6 and abs(sk[0] - sk[2]) < 1e-6, "nur Verschiebung und gleichmäßige Skalierung"
        self.s = float(sk[0]); self.prims = [p for mesh in self.j["meshes"] for p in mesh["primitives"]]
    def _acc(self, i):
        A = self.j["accessors"][i]; V = self.j["bufferViews"][A["bufferView"]]; assert A["componentType"] in (5126, 5125, 5123)
        stride = V.get("byteStride", 0); off = V.get("byteOffset", 0) + A.get("byteOffset", 0); return A, V, stride, off
    def pos(self, p):
        A, V, st, off = self._acc(p["attributes"]["POSITION"]); assert A["componentType"] == 5126; st = st or 12
        out = np.array([struct.unpack_from("<3f", self.bin, off + k * st) for k in range(A["count"])]); return out * self.s + self.t
    def setze(self, p, welt):
        A, V, st, off = self._acc(p["attributes"]["POSITION"]); st = st or 12; lok = (welt - self.t) / self.s
        for k in range(A["count"]): struct.pack_into("<3f", self.bin, off + k * st, *lok[k])
        A["min"] = lok.min(0).tolist(); A["max"] = lok.max(0).tolist()
    def dreiecke(self, p):
        A, V, st, off = self._acc(p["indices"]); fmt = {5125: "I", 5123: "H"}[A["componentType"]]; g = struct.calcsize(fmt)
        return np.array(struct.unpack_from("<%d%s" % (A["count"], fmt), self.bin, off)).reshape(-1, 3)
    def schreiben(self, pfad):
        t = json.dumps(self.j, separators=(",", ":")).encode(); t += b" " * ((4 - len(t) % 4) % 4); b = bytes(self.bin); b += b"\0" * ((4 - len(b) % 4) % 4)
        ges = 12 + 8 + len(t) + 8 + len(b); open(pfad, "wb").write(struct.pack("<III", 0x46546C67, 2, ges) + struct.pack("<I", len(t)) + b"JSON" + t + struct.pack("<I", len(b)) + b"BIN\0" + b)


def strahlen(T, ursprung, richtungen):
    """Möller–Trumbore: kürzester Treffer je Richtung (oder nan)"""
    v0, v1, v2 = T[:, 0], T[:, 1], T[:, 2]; e1, e2 = v1 - v0, v2 - v0; out = []
    for r in richtungen:
        h = np.cross(r, e2); a_ = (e1 * h).sum(1); ok = np.abs(a_) > 1e-12; f = np.where(ok, 1 / np.where(ok, a_, 1), 0); s_ = ursprung - v0
        u = f * (s_ * h).sum(1); q = np.cross(s_, e1); v = f * (q @ r); t = f * (e2 * q).sum(1)
        tr = ok & (u >= 0) & (u <= 1) & (v >= 0) & (u + v <= 1) & (t > 1e-6); out.append(t[tr].min() if tr.any() else np.nan)
    return np.array(out)


RICHT = np.array([[np.cos(w), 0, np.sin(w)] for w in np.linspace(0, 2 * np.pi, 16, endpoint=False)])
baum, stumpf = Glb(BAUM), Glb(STUMPF)
P = np.concatenate([baum.pos(p) for p in baum.prims]); y0 = P[:, 1].min(); M = HOEHE / (P[:, 1].max() - y0)   # Modell → Felder
T = np.concatenate([baum.pos(p)[baum.dreiecke(p)] for p in baum.prims])


AUSSEN = 4.0   # Felder: Strahlen starten außen und laufen zur Achse; erster Treffer = äußere Rinde (innen liegende Adern zählen nicht)
def rinde(T_, c, h):
    o = np.array([c[0], y0 + h / M, c[1]]); R = AUSSEN / M; d = np.array([strahlen(T_, o + r * R, -r[None, :])[0] for r in RICHT]); return (R - d) * M   # Radius je Richtung (nan = nichts)
def profil(c, T_, hoehen):
    return {h: rinde(T_, c, h) for h in hoehen}


def bericht(titel, c, T_):
    pr = profil(c, T_, (0.3, 0.6, 1.0, 1.5, 2.0))
    print(titel, " ".join("%.1fm %.2f–%.2f" % (h, np.nanmin(r), np.nanmax(r)) for h, r in pr.items()))


def mitte(c, T_):
    pts = []
    for h in np.arange(0.6, 1.41, 0.2):
        o = np.array([c[0], y0 + h / M, c[1]]); d = rinde(T_, c, h) / M
        for di, r in zip(d, RICHT):
            if not np.isnan(di): pts.append(o + r * di)
    return np.array(pts)[:, [0, 2]].mean(0) if pts else np.array(c)


def groesster(c, T_): return max(np.nanmax(np.r_[rinde(T_, c, h), 0]) for h in (0.8, 1.0, 1.2))
c = np.zeros(2); bericht("vorher (um den Ursprung):", c, T)
for _ in range(3): c = mitte(c, T)
for schritt in (0.08, 0.04, 0.02):                                            # Mitte so, dass der größte Stammradius in Hüfthöhe am kleinsten ist
    schritt_m = schritt / M; besser = True
    while besser:
        besser = False; g0 = groesster(c, T)
        for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = c + np.array([dx, dz]) * schritt_m; g = groesster(n, T)
            if g < g0 - 1e-3: c, g0, besser = n, g, True
print("Stammachse bei %.2f, %.2f Feldern" % (c[0] * M, c[1] * M))
if "nur_messen" in opt: sys.exit()

# 1) mittig: Achse auf den Ursprung
verschiebung = np.array([-c[0], 0, -c[1]])
# 2) schlank: Stauchung je Höhe aus dem Strahlprofil (um die neue Achse = Ursprung)
hoehen = np.arange(0.0, KRONE + 0.61, 0.05)
def k_von(h_arr): return np.ones_like(h_arr)
if SCHLANK:
    T0 = T + verschiebung; rmax = np.array([np.nanmax(np.r_[rinde(T0, (0, 0), h), 0]) for h in hoehen])
    ziel = np.where(hoehen < 0.5, SCHLANK * (1.5 - hoehen), SCHLANK)
    k = np.minimum(1, ziel / np.maximum(rmax, 1e-3))
    k = np.array([k[max(0, i - 3):i + 4].min() for i in range(len(k))]); k = np.convolve(np.pad(k, 3, mode="edge"), np.ones(7) / 7, mode="valid")   # sicher und weich
    blend = np.clip((hoehen - KRONE) / 0.6, 0, 1); k = k * (1 - blend) + blend
    def k_von(h_arr): return np.interp(h_arr, hoehen, k, right=1.0)
    print("Stauchung:", " ".join("%.1fm×%.2f" % (h, kk) for h, kk in zip(hoehen[::6], k[::6])))


def umformen(g):
    for p in g.prims:
        W = g.pos(p) + verschiebung; h = (W[:, 1] - y0) * M; f = k_von(h); W[:, 0] *= f; W[:, 2] *= f; g.setze(p, W)


umformen(baum); umformen(stumpf)
import os
os.makedirs(ZIEL, exist_ok=True); baum.schreiben(os.path.join(ZIEL, os.path.basename(BAUM))); stumpf.schreiben(os.path.join(ZIEL, os.path.basename(STUMPF)))
T2 = np.concatenate([baum.pos(p)[baum.dreiecke(p)] for p in baum.prims]); bericht("nachher (um den Ursprung):", np.zeros(2), T2)
