"""Mythara Fabrik – Werkstück zum Schnitzen (#221): ein Stück Stamm für die linke Hand, prozedural in Blender (ohne kostenpflichtige Dienste).

  <blender-python> fabrik/werkstueck_bauen.py -- <ziel.glb>

Ein Stamm, egal was geschnitzt wird (Entscheidung des Nutzers 1.12.): 0,3 m lang, Rinde ringsum, helle Schnittflächen mit Jahresringen,
das obere Ende schon angeschnitzt (helles Holz, verjüngt). Mitte im Ursprung, Längsachse oben (+Y im glTF) – Quelle für fabrik/v4_waffen_neu.py
(Einzelstück, Befestigung „links“: in der linken Faust, Achse wie ein Bogen in der Bewegung „schnitzen“).
"""
import math, os, sys
import bpy
import bmesh
import numpy as np

ZIEL = sys.argv[sys.argv.index("--") + 1:][0]
bpy.ops.wm.read_factory_settings(use_empty=True)
L, R, N = 0.30, 0.024, 14
rng = np.random.default_rng(2211)


def bild(name, rgb):
    h, w = rgb.shape[:2]; im = bpy.data.images.new(name, w, h); px = np.concatenate([rgb, np.ones((h, w, 1))], axis=2)[::-1].astype(np.float32)
    im.pixels.foreach_set(px.ravel()); im.pack(); return im


# Textur 256 × 256: links Rinde (u 0–0,5), rechts oben Schnittfläche mit Ringen (u 0,5–1, v 0,5–1), rechts unten geschnitztes Holz
T = np.zeros((256, 256, 3))
v, u = np.mgrid[0:256, 0:128] / 255.0
furche = np.abs(np.sin(u * 2 * np.pi * 11 + np.sin(v * 9) * 0.8 + rng.normal(0, 0.2, (256, 128)).cumsum(0) * 0.01))
T[:, :128] = np.stack([0.24 + 0.10 * furche, 0.16 + 0.07 * furche, 0.10 + 0.04 * furche], -1) * (0.85 + 0.15 * rng.random((256, 128, 1)))
yy, xx = np.mgrid[0:128, 0:128] - 64; r = np.hypot(yy, xx) / 64
ringe = 0.5 + 0.5 * np.sin(r * 2 * np.pi * 6 + rng.normal(0, 0.05, (128, 128)))
T[:128, 128:] = np.where((r < 0.86)[..., None], np.stack([0.78 - 0.08 * ringe, 0.62 - 0.07 * ringe, 0.40 - 0.05 * ringe], -1), np.array([0.30, 0.20, 0.12]))   # Rand = Rinde
T[128:, 128:] = np.stack([0.80, 0.64, 0.42], -1) * (0.92 + 0.08 * np.sin(np.mgrid[0:128, 0:128][1] / 6.0)[..., None])
m = bpy.data.materials.new("Werkstueck_Holz"); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.85
t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = bild("werkstueck_holz", T.clip(0, 1)); m.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"])

bm = bmesh.new(); uv = bm.loops.layers.uv.new()
# Ringe entlang der Achse: unten Rinde bis 0,7 L, darüber verjüngt (geschnitzt)
stufen = [(-L / 2, 1.0, 0.0), (-L / 4, 1.03, 0.0), (0.0, 0.97, 0.0), (L * 0.2, 1.0, 0.0), (L * 0.2 + 0.004, 0.93, 1.0), (L * 0.35, 0.75, 1.0), (L / 2, 0.55, 1.0)]
ringe_v = []
for z, f, schnitz in stufen:
    ring = []
    for k in range(N):
        w = 2 * math.pi * k / N; rr = R * f * (1 + 0.04 * math.sin(3 * w + z * 40))
        if schnitz: rr *= 1 - 0.06 * (k % 2)                                  # Schnittfacetten
        ring.append(bm.verts.new((math.cos(w) * rr, math.sin(w) * rr, z)))
    ringe_v.append((ring, schnitz))
for i in range(len(stufen) - 1):
    (a_, _), (b_, s1) = ringe_v[i], ringe_v[i + 1]
    for k in range(N):
        f = bm.faces.new([a_[k], a_[(k + 1) % N], b_[(k + 1) % N], b_[k]]); zs = (i / (len(stufen) - 1), (i + 1) / (len(stufen) - 1))
        for l, (uu, vv) in zip(f.loops, ((k / N, zs[0]), ((k + 1) / N, zs[0]), ((k + 1) / N, zs[1]), (k / N, zs[1]))):
            l[uv].uv = ((0.5 + uu * 0.5) if s1 else uu * 0.5, (vv * 0.5) if s1 else vv)   # Rinde links, Geschnitztes rechts unten
for (ring, _), oben in ((ringe_v[0], False), (ringe_v[-1], True)):
    f = bm.faces.new(ring if oben else list(reversed(ring)))
    for l in f.loops:
        p = l.vert.co; l[uv].uv = (0.75 + p.x / (R * 2.2) * 0.25, 0.75 + p.y / (R * 2.2) * 0.25)   # Schnittfläche mit Jahresringen
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
me = bpy.data.meshes.new("werkstueck"); bm.to_mesh(me); o = bpy.data.objects.new("werkstueck", me); bpy.context.collection.objects.link(o); o.data.materials.append(m)
bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); os.makedirs(os.path.dirname(os.path.abspath(ZIEL)), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(ZIEL), export_format="GLB", use_selection=True, export_image_format="WEBP", export_yup=True)
print("werkstueck_bauen:", ZIEL, len(me.polygons), "Flächen")
