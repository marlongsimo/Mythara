"""Frisuren automatisch auf den v4-Kopf anpassen: Maßstab (je Achse), Drehung vor/zurück und Lage, so dass die Haare den Schädel decken, nicht in die Kopfhaut stechen und eng anliegen."""
import bpy, sys, math, json
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from scipy.optimize import minimize
a = sys.argv[sys.argv.index("--") + 1:]; KOERPER, OUT = a[:2]; HAARE = [x.split("=") for x in a[2:]]      # name=pfad@skala
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=KOERPER); kopf = [o for o in bpy.data.objects if o.type == "MESH" and o.name.endswith("Head")][0]
KV = [kopf.matrix_world @ v.co for v in kopf.data.vertices]; KN = [(kopf.matrix_world.to_3x3() @ v.normal).normalized() for v in kopf.data.vertices]
kbvh = BVHTree.FromPolygons(KV, [tuple(p.vertices) for p in kopf.data.polygons])
# Schädelpunkte, die Haare decken sollen: Scheitel, Hinterkopf, Seiten oberhalb der Ohren
Z = np.array([v.z for v in KV]); Y = np.array([v.y for v in KV]); X = np.array([v.x for v in KV])
FACE_Z = 1.745
soll = [i for i in range(len(KV)) if (Z[i] > 1.69) or (Y[i] > 0.0 and Z[i] > 1.63)]
print("SCHAEDELPUNKTE", len(soll), "von", len(KV))
def lade(pfad):
    vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=pfad); h = [o for o in bpy.data.objects if o not in vor and o.type == "MESH"][0]
    V = np.array([v.co[:] for v in h.data.vertices], float); F = [tuple(p.vertices) for p in h.data.polygons]
    for o in [o for o in bpy.data.objects if o not in vor]: bpy.data.objects.remove(o)
    return V, F
def trafo(V, p):
    sx, sy, sz, rx, tx, ty, tz = p; c, s_ = math.cos(rx), math.sin(rx); W = V * np.array([sx, sy, sz])
    R = np.array([[1, 0, 0], [0, c, -s_], [0, s_, c]]); return W @ R.T + np.array([tx, ty, tz])
def messen(V, F, p):
    W = trafo(V, p); hb = BVHTree.FromPolygons([Vector(w) for w in W], F)
    hit = 0; ds = []; 
    for i in soll:
        o = KV[i] + KN[i] * 0.001; r = hb.ray_cast(o, KN[i], 0.08)
        if r[0] is not None: hit += 1; ds.append(r[3])
    cov = hit / len(soll); gap = float(np.mean(ds)) if ds else 0.08
    pen = 0.0; n = 0
    for w in W:
        loc, nor, idx, dist = kbvh.find_nearest(Vector(w))
        if loc is not None and (Vector(w) - loc).dot(nor) < 0: pen += dist; n += 1
    face = float(np.sum(np.where((W[:, 1] < -0.07) & (np.abs(W[:, 0]) < 0.075) & (W[:, 2] > 1.60) & (W[:, 2] < FACE_Z), FACE_Z - W[:, 2], 0.0))) / len(W)
    return cov, gap, pen / len(W), n, face
def ziel(x, V, F, p0):
    p = np.array(p0).copy(); p[0:3] = np.array(p0[0:3]) * np.exp(x[0:3]); p[3] = p0[3] + x[3]; p[4:7] = np.array(p0[4:7]) + x[4:7]
    cov, gap, pen, n, face = messen(V, F, p)
    return (1 - cov) * 6.0 + abs(gap - 0.009) * 40.0 + pen * 250.0 + face * 400.0 + 1.5 * float(np.sum(x[0:3] ** 2)) + 3.0 * x[3] ** 2 + 8.0 * float(np.sum(x[4:7] ** 2))
ergebnis = {}
for name, pf in HAARE:
    pfad, sk = pf.split("@"); sk = float(sk); V, F = lade(pfad)
    # Start: gleichmäßig skaliert, oben 1,845, Mitte y = -0,01
    W0 = V * sk; t0 = np.array([-(W0[:, 0].max() + W0[:, 0].min()) / 2, -0.01 - (W0[:, 1].max() + W0[:, 1].min()) / 2, 1.845 - W0[:, 2].max()])
    p0 = [sk, sk, sk, 0.0, *t0]
    c0, g0, pe0, n0, f0 = messen(V, F, p0); print("START", name, "Deckung %.2f Abstand %.1f mm Eindringen %.2f mm (%d Punkte) Gesicht %.2f" % (c0, g0 * 1000, pe0 * 1000, n0, f0 * 1000))
    r = minimize(ziel, np.zeros(7), args=(V, F, p0), method="Nelder-Mead", options={"xatol": 5e-4, "fatol": 1e-4, "maxiter": 700, "initial_simplex": np.vstack([np.zeros(7)] + [np.eye(7)[i] * np.array([0.10, 0.10, 0.10, 0.10, 0.010, 0.010, 0.010])[i] for i in range(7)])})
    x = r.x; p = np.array(p0).copy(); p[0:3] = np.array(p0[0:3]) * np.exp(x[0:3]); p[3] = p0[3] + x[3]; p[4:7] = np.array(p0[4:7]) + x[4:7]
    c1, g1, pe1, n1, f1 = messen(V, F, p); print("ENDE ", name, "Deckung %.2f Abstand %.1f mm Eindringen %.2f mm (%d Punkte) Gesicht %.2f" % (c1, g1 * 1000, pe1 * 1000, n1, f1 * 1000), "Skala", [round(v, 3) for v in p[0:3]], "Kippung Grad", round(math.degrees(p[3]), 1), "Lage", [round(v, 3) for v in p[4:7]])
    ergebnis[name] = {"datei": pfad, "param": [float(v) for v in p]}
json.dump(ergebnis, open(OUT, "w"), indent=1); print("FIT OK")
