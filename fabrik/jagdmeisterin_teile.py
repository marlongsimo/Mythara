"""Mythara Fabrik – Teile der Jagdmeisterin (Etappe 1, Leitstelle 02.12.): Fellkragen und Bogen mit Köcher auf dem Rücken. Prozedural, ohne Dienste.

  <blender-python> fabrik/jagdmeisterin_teile.py -- <teile-ordner>

Beide hängen wie ein Umhang am Brustknochen (rig.py art "umhang": Nullpunkt = Rückenmitte auf Höhe sitz × Brustknochen, Figur blickt nach −y,
+y = vom Rücken weg). Maße für den Frauenkörper aus npc.merit (Rücken y ≈ 0,15, Schultern z ≈ 1,5).
  kleidung.fellkragen.<farbe>.glb   wulstiger Fellkragen um Hals und Schultern (braun, grau, sand)
  ruecken.bogen_koecher.glb          Lederköcher mit Pfeilen (schräg, Öffnung über der rechten Schulter) und Langbogen diagonal über dem Rücken
"""
import math, os, sys
import bpy
import bmesh
import numpy as np

ZIEL = sys.argv[sys.argv.index("--") + 1:][0]; os.makedirs(ZIEL, exist_ok=True)
rng = np.random.default_rng(1210)
teile = []


def bild(name, rgb):
    h, w = rgb.shape[:2]; im = bpy.data.images.new(name, w, h); im.pixels.foreach_set(np.concatenate([rgb, np.ones((h, w, 1))], 2)[::-1].astype(np.float32).ravel()); im.pack(); return im


def mat(name, farbe=None, tex=None, rau=0.8, metall=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; bs = m.node_tree.nodes["Principled BSDF"]; bs.inputs["Roughness"].default_value = rau; bs.inputs["Metallic"].default_value = metall
    if tex is not None:
        t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = tex; m.node_tree.links.new(t.outputs["Color"], bs.inputs["Base Color"])
    else: bs.inputs["Base Color"].default_value = (*farbe, 1)
    return m


def neu(o, m):
    o.data.materials.clear(); o.data.materials.append(m); teile.append(o); return o


def fell_tex(farbe, n=256):
    """Fellsträhnen: längliche helle/dunkle Striche in Faserrichtung (v)"""
    a = rng.normal(0, 1, (n, n))
    for _ in range(6): a = (a + np.roll(a, 1, 0) + np.roll(a, 2, 0) + np.roll(a, -1, 0)) / 4                 # nur entlang v glätten → Strähnen
    a = a / a.std(); f = np.array(farbe)[None, None, :] * (0.85 + 0.2 * np.tanh(a))[..., None]
    v = np.mgrid[0:n, 0:n][0] / (n - 1); f *= (0.8 + 0.3 * v)[..., None]                                         # Spitzen heller
    return np.clip(f, 0, 1)


def ring_wulst(M, rx, ry, cy, z, dick, n=40, m=10, vorn_tiefer=0.035):
    """Wulst um den Hals: elliptischer Ring (rx, ry, Mitte y = cy), vorn etwas tiefer; Oberfläche zottig verschoben"""
    bm = bmesh.new(); uv = bm.loops.layers.uv.new(); ringe = []
    for i in range(n):
        w = 2 * math.pi * i / n; cx_, cy_ = math.cos(w) * rx, cy + math.sin(w) * ry; vorn = max(0.0, -math.sin(w)); zz = z - vorn_tiefer * vorn
        nx, ny = math.cos(w), math.sin(w); ring = []
        for k in range(m):
            u = 2 * math.pi * k / m; zot = 1 + 0.18 * rng.random(); d = dick * zot * (1.25 if math.sin(u) < 0 else 1.0)   # unten außen etwas voller
            aussen = max(0.0, math.cos(u))                                                    # Außenkante hängt über die Schultern herab (flacher Überwurf statt Wulst)
            ring.append(bm.verts.new((cx_ + nx * math.cos(u) * d * 2.0, cy_ + ny * math.cos(u) * d * 2.0, zz + math.sin(u) * d * 0.45 - aussen * d * 0.9)))
        ringe.append(ring)
    for i in range(n):
        for k in range(m):
            f = bm.faces.new([ringe[i][k], ringe[(i + 1) % n][k], ringe[(i + 1) % n][(k + 1) % m], ringe[i][(k + 1) % m]])
            for l, (uu, vv) in zip(f.loops, ((i / n, k / m), ((i + 1) / n, k / m), ((i + 1) / n, (k + 1) / m), (i / n, (k + 1) / m))): l[uv].uv = (uu * 4, vv)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new("kragen"); bm.to_mesh(me); o = bpy.data.objects.new("kragen", me); bpy.context.collection.objects.link(o)
    for p in o.data.polygons: p.use_smooth = True
    return neu(o, M)


def rohr(p, q, r0, r1, M, n=10, deckel=True):
    bm = bmesh.new(); p = np.array(p, float); q = np.array(q, float); d = q - p; L = np.linalg.norm(d); d /= L
    a = np.cross(d, [0, 0, 1] if abs(d[2]) < 0.9 else [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(d, a)
    rg = [[bm.verts.new(c + (math.cos(2 * math.pi * k / n) * a + math.sin(2 * math.pi * k / n) * b) * r) for k in range(n)] for c, r in ((p, r0), (q, r1))]
    for k in range(n): bm.faces.new([rg[0][k], rg[0][(k + 1) % n], rg[1][(k + 1) % n], rg[1][k]])
    if deckel: bm.faces.new(rg[1]); bm.faces.new(list(reversed(rg[0])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new("rohr"); bm.to_mesh(me); o = bpy.data.objects.new("rohr", me); bpy.context.collection.objects.link(o)
    for f in o.data.polygons: f.use_smooth = True
    return neu(o, M)


def export(name):
    for o in teile:
        for m in list(o.modifiers): bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.select_all(action="DESELECT")
    for o in teile: o.select_set(True)
    bpy.context.view_layer.objects.active = teile[0]; bpy.ops.object.join()
    bpy.ops.export_scene.gltf(filepath=os.path.join(os.path.abspath(ZIEL), name + ".glb"), export_format="GLB", use_selection=True, export_image_format="WEBP", export_apply=True, export_yup=True)
    print("jagdmeisterin_teile:", name, sum(len(o.data.polygons) for o in bpy.context.selected_objects), "Flächen")


def leer():
    bpy.ops.wm.read_factory_settings(use_empty=True); teile.clear()


FELL = {"braun": (0.42, 0.3, 0.19), "grau": (0.56, 0.56, 0.56), "sand": (0.78, 0.68, 0.5)}
for name, farbe in FELL.items():
    leer(); M = mat("Fellkragen_" + name, tex=bild("fell_" + name, fell_tex(farbe)), rau=0.95)
    # Nullpunkt: Rücken (y ≈ 0,13 am Körper) auf Höhe sitz – Kragen um den Hals: Mitte des Halses y ≈ 0,02 am Körper → −0,11; Schulterhöhe +0,10
    ring_wulst(M, 0.14, 0.12, -0.1, 0.11, 0.04)
    export("kleidung.fellkragen." + name)

leer()
L = mat("Koecher_Leder", (0.36, 0.21, 0.11), rau=0.75); D = mat("Koecher_Riemen", (0.22, 0.13, 0.07), rau=0.8); H = mat("Bogen_Holz", (0.45, 0.28, 0.13), rau=0.6)
S = mat("Pfeil_Schaft", (0.7, 0.58, 0.4), rau=0.7); F = mat("Pfeil_Feder", (0.85, 0.82, 0.74), rau=0.9); R = mat("Pfeil_Feder_rot", (0.6, 0.12, 0.08), rau=0.9); E = mat("Bogen_Sehne", (0.85, 0.82, 0.7), rau=0.9)
# Köcher: Öffnung über der rechten Schulter (rechts = −x), Boden zur linken Hüfte; liegt hinter dem Rücken (y > 0)
oben, unten = np.array([-0.16, 0.09, 0.28]), np.array([0.1, 0.07, -0.36]); ach = (oben - unten) / np.linalg.norm(oben - unten)
rohr(unten, oben, 0.05, 0.058, L, n=12, deckel=False); rohr(unten - ach * 0.01, unten + ach * 0.02, 0.054, 0.054, D)
for t in (0.25, 0.75): c = unten + (oben - unten) * t; rohr(c - ach * 0.012, c + ach * 0.012, 0.061, 0.061, D)
for k in range(7):                                                                          # Pfeile ragen oben heraus, leicht gefächert
    w = 2 * math.pi * k / 7; a = np.cross(ach, [0, 1, 0]); a /= np.linalg.norm(a); b = np.cross(ach, a); o_ = (math.cos(w) * a + math.sin(w) * b) * 0.03
    fuss = oben + o_ - ach * 0.25; kopf = oben + o_ + ach * (0.13 + 0.03 * rng.random()) + o_ * 0.6
    rohr(fuss, kopf, 0.005, 0.005, S, n=5)
    for j in range(2):                                                                      # Federn: zwei kleine Fahnen je Pfeil
        q = math.pi * j; d = (math.cos(q + w) * a + math.sin(q + w) * b) * 0.018
        bm = bmesh.new(); v = [bm.verts.new(kopf - ach * 0.01), bm.verts.new(kopf - ach * 0.09), bm.verts.new(kopf - ach * 0.08 + d), bm.verts.new(kopf - ach * 0.015 + d)]; bm.faces.new(v)
        me = bpy.data.meshes.new("feder"); bm.to_mesh(me); o = bpy.data.objects.new("feder", me); bpy.context.collection.objects.link(o); neu(o, R if k % 3 == 0 else F)
        sd = o.modifiers.new("d", "SOLIDIFY"); sd.thickness = 0.003
# Langbogen diagonal: oberes Ende über der linken Schulter (+x), unteres an der rechten Hüfte; Sehne zum Rücken hin
a0, a1 = np.array([0.22, 0.04, 0.42]), np.array([-0.24, 0.04, -0.62]); mitte = (a0 + a1) / 2; d = (a1 - a0) / np.linalg.norm(a1 - a0); quer = np.array([0, 1.0, 0])
pts = [a0 + (a1 - a0) * t + quer * 0.09 * math.sin(math.pi * t) for t in np.linspace(0, 1, 13)]
for i, (p, q) in enumerate(zip(pts, pts[1:])): rohr(p, q, 0.012 - 0.004 * abs(i - 5.5) / 6, 0.012 - 0.004 * abs(i + 1 - 5.5) / 6, H, n=8)
g = (pts[6] + pts[5]) / 2; rohr(g - d * 0.05, g + d * 0.05, 0.016, 0.016, D, n=8)             # Griffwicklung
rohr(a0, a1, 0.0025, 0.0025, E, n=4)                                                        # Sehne (am Rücken)
# Riemen über die rechte Schulter (nur oben sichtbar, vorn verdeckt der Kragen)
rohr(oben - ach * 0.05 + np.array([0, -0.03, 0]), np.array([-0.12, -0.12, 0.2]), 0.012, 0.012, D, n=6)
export("ruecken.bogen_koecher")
