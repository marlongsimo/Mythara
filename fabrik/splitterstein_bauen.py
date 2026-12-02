"""Mythara Fabrik – Splitterstein für das Reisenetz (Etappe 1): alter Siegelstein der Wacht, prozedural in Blender (ohne kostenpflichtige Dienste).

  <blender-python> fabrik/splitterstein_bauen.py -- <ziel-ordner>

Schreibt <ziel-ordner>/splitterstein.glb (ungebunden: Splitter matt, stumpf grau-grün) und splitterstein_gebunden.glb (Splitter leuchtet grün,
dazu leichtes Glimmen in den Kerben des Wappens). Behauener Menhir, etwa 2,2 m hoch, Fuß im Ursprung, Vorderseite zeigt nach −y (Blender) bzw. +z (glTF).
Vorn ein eingelassenes Feld mit dem Wappen der Wacht (Turm über drei Wellen, erhaben), darüber ein in Eisen gefasster Splitter.
"""
import math, os, sys
import bpy
import bmesh
import numpy as np

ZIEL = sys.argv[sys.argv.index("--") + 1:][0]
rng = np.random.default_rng(412)
H, B, T = 2.2, 0.78, 0.5                                                                   # Höhe, Breite, Tiefe (m)


def bild(name, rgb):
    h, w = rgb.shape[:2]; im = bpy.data.images.new(name, w, h); im.pixels.foreach_set(np.concatenate([rgb, np.ones((h, w, 1))], 2)[::-1].astype(np.float32).ravel()); im.pack(); return im


def rauschen(n, glatt=3):
    a = rng.normal(0, 1, (n, n))
    for _ in range(glatt): a = (a + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 5
    return a / (a.std() + 1e-6)


def stein_tex():
    """Behauener Granit: grau mit Körnung, dunkle Adern, unten Moos"""
    n = 256; v, u = np.mgrid[0:n, 0:n] / (n - 1); r1, r2 = rauschen(n, 6), rauschen(n, 1)
    g = 0.5 + 0.05 * r1 + 0.03 * r2; t = np.stack([g * 0.97, g * 0.98, g * 1.02], -1)
    ader = np.abs(np.sin(u * 9 + r1 * 1.2)) < 0.04; t[ader] *= 0.7
    moos = np.clip((v - 0.8) / 0.2 + 0.25 * r1, 0, 1)[..., None] * (r2[..., None] > -0.2)      # Bildzeilen unten = Fuß des Steins (bild() dreht)
    t = t * (1 - moos * 0.8) + np.array([0.22, 0.30, 0.12]) * moos * 0.8
    return np.clip(t, 0, 1)


def mat(name, farbe=None, tex=None, rau=0.9, metall=0.0, glut=None, glut_stark=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; bs = m.node_tree.nodes["Principled BSDF"]
    bs.inputs["Roughness"].default_value = rau; bs.inputs["Metallic"].default_value = metall
    if tex is not None:
        t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = tex; m.node_tree.links.new(t.outputs["Color"], bs.inputs["Base Color"])
    else: bs.inputs["Base Color"].default_value = (*farbe, 1)
    if glut: bs.inputs["Emission Color"].default_value = (*glut, 1); bs.inputs["Emission Strength"].default_value = glut_stark
    return m


teile = []
def neu(o, m):
    o.data.materials.clear(); o.data.materials.append(m); teile.append(o); return o


def menhir(M):
    """Unregelmäßiger, nach oben schmaler werdender Block mit schräger, abgerundeter Kuppe (behauen: ebene Facetten)"""
    bm = bmesh.new(); uv = bm.loops.layers.uv.new(); ringe = []; n, stufen = 10, 9
    for i in range(stufen + 1):
        t = i / stufen; z = H * t * (0.93 if i < stufen else 1.0); schmal = 1 - 0.28 * t - 0.25 * max(0, t - 0.85) / 0.15
        ring = []
        for k in range(n):
            w = 2 * math.pi * (k + 0.5) / n; ex = (B / 2) * schmal * (1 + 0.06 * rng.normal()); ey = (T / 2) * schmal * (1 + 0.06 * rng.normal())
            zz = z - (0.12 * math.cos(w) if i == stufen else 0)                                 # Kuppe schräg
            ring.append(bm.verts.new((math.cos(w) * ex, math.sin(w) * ey, max(0, zz))))
        ringe.append(ring)
    for i in range(stufen):
        for k in range(n):
            f = bm.faces.new([ringe[i][k], ringe[i][(k + 1) % n], ringe[i + 1][(k + 1) % n], ringe[i + 1][k]])
            for l, (uu, vv) in zip(f.loops, ((k / n, i / stufen), ((k + 1) / n, i / stufen), ((k + 1) / n, (i + 1) / stufen), (k / n, (i + 1) / stufen))): l[uv].uv = (uu, vv)
    oben = bm.faces.new(ringe[-1])
    for l in oben.loops: l[uv].uv = (0.5 + l.vert.co.x / B, 0.95)
    unten = bm.faces.new(list(reversed(ringe[0])))
    for l in unten.loops: l[uv].uv = (0.5, 0.0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new("menhir"); bm.to_mesh(me); o = bpy.data.objects.new("menhir", me); bpy.context.collection.objects.link(o)
    for p in o.data.polygons: p.use_smooth = False
    return neu(o, M)


def quader(gr, m, lage, dreh=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=lage, rotation=dreh); o = bpy.context.object; o.scale = gr; return neu(o, m)


def zyl(r, tief, m, lage, dreh=(0, 0, 0), n=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=tief, location=lage, rotation=dreh); return neu(bpy.context.object, m)


def kristall(h, br, m, lage, seiten=6):
    bm = bmesh.new(); ob = bm.verts.new((0, 0, h * 0.55)); un = bm.verts.new((0, 0, -h * 0.45)); mi = []
    for k in range(seiten):
        w = 2 * math.pi * k / seiten; r = br * (0.85 + 0.3 * rng.random()); mi.append(bm.verts.new((math.cos(w) * r, math.sin(w) * r * 0.7, 0.02 * (k % 2))))
    for k in range(seiten): a, b = mi[k], mi[(k + 1) % seiten]; bm.faces.new([a, b, ob]); bm.faces.new([b, a, un])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new("splitter"); bm.to_mesh(me); o = bpy.data.objects.new("splitter", me); bpy.context.collection.objects.link(o)
    o.location = lage; return neu(o, m)


def bauen(gebunden):
    bpy.ops.wm.read_factory_settings(use_empty=True); teile.clear()
    S = mat("Splitterstein_Granit", tex=bild("granit", stein_tex()), rau=0.92)
    D = mat("Splitterstein_Kerbe", (0.17, 0.18, 0.2), rau=0.95, glut=(0.2, 1.0, 0.45) if gebunden else None, glut_stark=0.06 if gebunden else 0)   # vertieftes Feld; gebunden: leises grünes Glimmen
    W = mat("Splitterstein_Relief", (0.58, 0.57, 0.55), rau=0.8)                                # Wappen heller, wie frisch behauen
    E = mat("Splitterstein_Eisen", (0.16, 0.16, 0.18), rau=0.45, metall=0.85)
    K = mat("Splitterstein_Splitter", (0.12, 0.85, 0.35) if gebunden else (0.28, 0.33, 0.3), rau=0.08 if gebunden else 0.6,
            glut=(0.2, 1.0, 0.45) if gebunden else None, glut_stark=2.0 if gebunden else 0)
    menhir(S)
    vy = -T / 2 * 0.86                                                                         # Vorderseite (−y), etwas eingerückt wegen der Verjüngung
    quader((0.38, 0.05, 0.72), D, (0, vy + 0.01, 0.95))                                        # vertieftes Feld für das Wappen
    for z in (0.58, 1.32): quader((0.44, 0.06, 0.04), W, (0, vy, z))                         # Rahmen oben und unten
    for x in (-0.2, 0.2): quader((0.04, 0.06, 0.78), W, (x, vy, 0.95))
    quader((0.13, 0.05, 0.36), W, (0, vy - 0.02, 0.95))                                        # Turm
    for k in range(3): quader((0.04, 0.05, 0.05), W, (-0.045 + k * 0.045, vy - 0.02, 1.155))  # Zinnen
    quader((0.04, 0.03, 0.08), D, (0, vy - 0.045, 0.82))                                       # Tor
    for k in range(3):                                                                         # drei Wellen, durchgehend
        z = 0.74 - k * 0.075; pts = [(x, z + 0.02 * math.sin(x * 26)) for x in np.linspace(-0.15, 0.15, 13)]
        for (x1, z1), (x2, z2) in zip(pts, pts[1:]):
            l = math.hypot(x2 - x1, z2 - z1); w = math.atan2(z2 - z1, x2 - x1); quader((l * 1.15, 0.05, 0.026), W, ((x1 + x2) / 2, vy - 0.02, (z1 + z2) / 2), (0, -w, 0))
    zyl(0.11, 0.07, E, (0, vy - 0.01, 1.52), (math.pi / 2, 0, 0), n=8)                         # Eisenfassung (achteckig)
    zyl(0.075, 0.08, D, (0, vy - 0.03, 1.52), (math.pi / 2, 0, 0), n=16)
    for k in range(4):                                                                         # Krappen
        w = math.pi / 4 + k * math.pi / 2; quader((0.025, 0.05, 0.07), E, (math.cos(w) * 0.085, vy - 0.06, 1.52 + math.sin(w) * 0.085), (0, -w, 0))
    kristall(0.24, 0.07, K, (0, vy - 0.08, 1.52))                                              # der Splitter
    if gebunden:                                                                               # Glimmen: ein weiches Licht vor dem Splitter (als leuchtende Scheibe, glTF hat keine Punktlichter im Spiel)
        g = mat("Splitterstein_Schein", (0.1, 0.6, 0.25), rau=1.0, glut=(0.2, 1.0, 0.45), glut_stark=0.5)
        g.blend_method = "BLEND"; g.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.12
        zyl(0.12, 0.005, g, (0, vy - 0.045, 1.52), (math.pi / 2, 0, 0), n=24)
    for o in teile: o.select_set(True)
    name = "splitterstein_gebunden" if gebunden else "splitterstein"
    os.makedirs(ZIEL, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(os.path.abspath(ZIEL), name + ".glb"), export_format="GLB", use_selection=True, export_image_format="WEBP", export_apply=True, export_yup=True)
    print("splitterstein_bauen:", name, len(teile), "Teile")


bauen(False); bauen(True)
