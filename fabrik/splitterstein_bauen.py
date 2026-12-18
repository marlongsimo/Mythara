"""Mythara Fabrik – Splitterstein für das Reisenetz (Etappe 1): alter Siegelstein der Wacht, prozedural in Blender (ohne kostenpflichtige Dienste).

  <blender-python> fabrik/splitterstein_bauen.py -- <ziel-ordner>

Schreibt <ziel-ordner>/splitterstein.glb (ungebunden: Splitter und Runen matt) und splitterstein_gebunden.glb (Splitter leuchtet grün, Runen
glimmen). Etwa 2,2 m hoch, Fuß im Ursprung, Vorderseite nach −y (Blender) bzw. +z (glTF). Aufbau (Wunsch des Nutzers 02.12.: „ausgefallener und
detailreicher“):
  · gestufter, abgeschlagener Sockel aus zwei Platten, Geröll ringsum
  · rau behauener Menhir (unregelmäßige Facetten, abgeschlagene Kuppe), Moos am Fuß
  · zwei umlaufende Runenbänder und je eine Runensäule an den Seiten (gebunden: grünes Glimmen über die Leuchttextur)
  · zwei Eisenbänder mit Nieten
  · vorn ein eingelassenes Feld mit dem Wappen der Wacht (Turm über drei Wellen) in einem Rahmen
  · darüber der Splitter in einer Eisenkrone mit Dornen, umgeben von vier kleinen Splittern
  · gebunden: drei Kristalle kreisen um den Stein (Knoten „Kristallkranz“, Animation „kreisen“, 8 s, Schleife); ungebunden liegen sie auf dem Sockel
"""
import math, os, sys
import bpy
import bmesh
import numpy as np

ZIEL = sys.argv[sys.argv.index("--") + 1:][0]
HS, H, B, T = 0.22, 1.98, 0.8, 0.52                                                         # Sockelhöhe, Menhirhöhe, Breite, Tiefe (m)
VORN_U = 0.75                                                                               # Vorderseite (−y) in den UV des Menhirs


def bild(name, rgb):
    h, w = rgb.shape[:2]; im = bpy.data.images.new(name, w, h); im.pixels.foreach_set(np.concatenate([rgb, np.ones((h, w, 1))], 2)[::-1].astype(np.float32).ravel()); im.pack(); return im


def rauschen(rng, n, glatt=3):
    a = rng.normal(0, 1, (n, n))
    for _ in range(glatt): a = (a + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 5
    return a / (a.std() + 1e-6)


def runen_maske(rng, n):
    """Eingemeißelte Runen: zwei umlaufende Bänder und zwei senkrechte Säulen an den Seiten (nicht vorn, dort ist das Wappen). Zeile 0 = oben."""
    m = np.zeros((n, n), bool); yy, xx = np.mgrid[0:n, 0:n]
    def glyphe(cx, cy, g):
        for _ in range(rng.integers(2, 4)):                                                # zwei bis drei Striche je Rune
            a = rng.choice([0, math.pi / 2, math.pi / 4, -math.pi / 4]); l = g * rng.uniform(0.5, 1.0); ox, oy = rng.uniform(-g / 3, g / 3, 2)
            x0, y0 = cx + ox - math.cos(a) * l / 2, cy + oy - math.sin(a) * l / 2
            for t in np.linspace(0, 1, int(l * 2) + 2):
                x, y = int(x0 + math.cos(a) * l * t), int(y0 + math.sin(a) * l * t); m[max(0, y - 1):y + 2, max(0, x - 1):x + 2] = True
    g = n * 0.03
    for v_band in (0.28, 0.66):                                                            # Bänder (v von oben gezählt)
        y = int(n * v_band); m[y - int(g * 0.9):y - int(g * 0.9) + 2, :] = True; m[y + int(g * 0.9):y + int(g * 0.9) + 2, :] = True
        for x in np.arange(g, n, g * 1.6):
            u = x / n
            if abs(u - VORN_U) > 0.11: glyphe(x, y, g)
    for u_saeule in (0.0 + 0.02, 0.5):                                                     # Säulen an den Seiten
        x = int(n * u_saeule)
        for y in np.arange(n * 0.36, n * 0.6, g * 1.6): glyphe(x, y, g)
    return m


def stein_bilder(rng, gebunden, n=512):
    """Granit mit Körnung, Adern, Moos am Fuß, Runen dunkel eingeschnitten; dazu die Leuchttextur (gebunden: Runen grün)"""
    v, u = np.mgrid[0:n, 0:n] / (n - 1); r1, r2 = rauschen(rng, n, 8), rauschen(rng, n, 1)
    g = 0.5 + 0.06 * r1 + 0.03 * r2; t = np.stack([g * 0.96, g * 0.98, g * 1.03], -1)
    t[np.abs(np.sin(u * 11 + r1 * 1.3)) < 0.035] *= 0.72                                    # Adern
    flechte = (rauschen(rng, n, 4) > 1.3)[..., None]; t = np.where(flechte, t * 0.6 + np.array([0.55, 0.55, 0.42]) * 0.4, t)   # helle Flechten
    moos = np.clip((v - 0.86) / 0.14 + 0.3 * r1, 0, 1)[..., None] * (r2[..., None] > 0.2) * 0.8
    t = t * (1 - moos * 0.85) + np.array([0.2, 0.3, 0.1]) * moos * 0.85
    rm = runen_maske(rng, n); t[rm] *= 0.35
    leucht = np.zeros((n, n, 3))
    if gebunden: leucht[rm] = [0.25, 1.0, 0.45]
    return np.clip(t, 0, 1), leucht


def mat(name, farbe=None, tex=None, rau=0.9, metall=0.0, glut=None, glut_stark=0.0, glut_tex=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; bs = m.node_tree.nodes["Principled BSDF"]
    bs.inputs["Roughness"].default_value = rau; bs.inputs["Metallic"].default_value = metall
    if tex is not None:
        t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = tex; m.node_tree.links.new(t.outputs["Color"], bs.inputs["Base Color"])
    else: bs.inputs["Base Color"].default_value = (*farbe, 1)
    if glut_tex is not None:
        e = m.node_tree.nodes.new("ShaderNodeTexImage"); e.image = glut_tex; m.node_tree.links.new(e.outputs["Color"], bs.inputs["Emission Color"]); bs.inputs["Emission Strength"].default_value = glut_stark
    elif glut: bs.inputs["Emission Color"].default_value = (*glut, 1); bs.inputs["Emission Strength"].default_value = glut_stark
    return m


teile = []
def neu(o, m):
    o.data.materials.clear(); o.data.materials.append(m); teile.append(o); return o


def menhir(rng, M):
    """Rau behauener Block: viele unregelmäßige Facetten, nach oben schmaler, Kuppe schräg und abgeschlagen. Gibt die Querschnitte zurück (für die Eisenbänder)."""
    bm = bmesh.new(); uv = bm.loops.layers.uv.new(); ringe = []; n, stufen = 16, 16; quer = []
    beulen = [rng.normal(0, 1, n) for _ in range(stufen + 1)]
    for i in range(stufen + 1):
        t = i / stufen; z = HS + H * t; schmal = 1 - 0.26 * t - 0.2 * max(0, t - 0.86) / 0.14
        ring = []; q = []
        for k in range(n):
            w = 2 * math.pi * (k + 0.5) / n; ab = 1 + 0.035 * beulen[i][k] + 0.03 * beulen[max(0, i - 1)][k]
            if i == stufen: z_k = z - 0.16 * (0.5 + 0.5 * math.cos(w + 0.6)) - 0.05 * rng.random()   # schräge, abgeschlagene Kuppe
            else: z_k = z
            x, y = math.cos(w) * B / 2 * schmal * ab, math.sin(w) * T / 2 * schmal * ab
            if abs(math.sin(w) + 1) < 0.25 and 0.1 < t < 0.8: y = -T / 2 * schmal * 0.97      # Vorderseite eben (für Wappen und Splitter)
            ring.append(bm.verts.new((x, y, z_k))); q.append((x, y))
        ringe.append(ring); quer.append((z, q))
    for i in range(stufen):
        for k in range(n):
            f = bm.faces.new([ringe[i][k], ringe[i][(k + 1) % n], ringe[i + 1][(k + 1) % n], ringe[i + 1][k]])
            for l, (uu, vv) in zip(f.loops, ((k / n, i / stufen), ((k + 1) / n, i / stufen), ((k + 1) / n, (i + 1) / stufen), (k / n, (i + 1) / stufen))): l[uv].uv = (uu, vv)
    for f, unten in ((bm.faces.new(ringe[-1]), False), (bm.faces.new(list(reversed(ringe[0]))), True)):
        for l in f.loops: l[uv].uv = (0.5 + l.vert.co.x / B * 0.4, 0.02 if unten else 0.97)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new("menhir"); bm.to_mesh(me); o = bpy.data.objects.new("menhir", me); bpy.context.collection.objects.link(o)
    for p in o.data.polygons: p.use_smooth = False
    neu(o, M); return quer


def platte(rng, r, hoch, z, M, n=8):
    """Sockelplatte: achteckig, Kanten abgeschlagen (unregelmäßige Ecken)"""
    bm = bmesh.new(); uv = bm.loops.layers.uv.new(); un, ob = [], []
    for k in range(n):
        w = 2 * math.pi * k / n + 0.2; rr = r * (0.93 + 0.12 * rng.random()); dz = 0.02 * rng.random()
        un.append(bm.verts.new((math.cos(w) * rr, math.sin(w) * rr * 0.9, z))); ob.append(bm.verts.new((math.cos(w) * rr * 0.96, math.sin(w) * rr * 0.86, z + hoch - dz)))
    for k in range(n):
        f = bm.faces.new([un[k], un[(k + 1) % n], ob[(k + 1) % n], ob[k]])
        for l, (uu, vv) in zip(f.loops, ((k / n, 0.02), ((k + 1) / n, 0.02), ((k + 1) / n, 0.08), (k / n, 0.08))): l[uv].uv = (uu, vv)
    for f in (bm.faces.new(ob), bm.faces.new(list(reversed(un)))):
        for l in f.loops: l[uv].uv = (0.5 + l.vert.co.x * 0.3, 0.1 + l.vert.co.y * 0.3)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new("platte"); bm.to_mesh(me); o = bpy.data.objects.new("platte", me); bpy.context.collection.objects.link(o)
    return neu(o, M)


def eisenband(quer, z_rel, E, N):
    """Eisenband um den Stein in Höhe z_rel (0–1), 7 cm hoch, 1,5 cm vorstehend; Nieten rundum"""
    z = HS + H * z_rel; i = min(range(len(quer)), key=lambda j: abs(quer[j][0] - z)); q = quer[i][1]; n = len(q)
    bm = bmesh.new(); unten, oben = [], []
    for x, y in q:
        l = math.hypot(x, y); s = (l + 0.018) / l; unten.append(bm.verts.new((x * s, y * s, z - 0.035))); oben.append(bm.verts.new((x * s, y * s, z + 0.035)))
    for k in range(n): bm.faces.new([unten[k], unten[(k + 1) % n], oben[(k + 1) % n], oben[k]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new("band"); bm.to_mesh(me); o = bpy.data.objects.new("band", me); bpy.context.collection.objects.link(o); neu(o, E)
    for k in range(0, n, 2):
        x, y = q[k]; l = math.hypot(x, y); s = (l + 0.03) / l; bpy.ops.mesh.primitive_uv_sphere_add(radius=0.016, segments=8, ring_count=5, location=(x * s, y * s, z)); neu(bpy.context.object, N)


def quader(gr, m, lage, dreh=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=lage, rotation=dreh); o = bpy.context.object; o.scale = gr; return neu(o, m)


def zyl(r, tief, m, lage, dreh=(0, 0, 0), n=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=tief, location=lage, rotation=dreh); return neu(bpy.context.object, m)


def kristall(rng, h, br, m, lage, dreh=(0, 0, 0), seiten=6):
    bm = bmesh.new(); ob = bm.verts.new((0, 0, h * 0.55)); un = bm.verts.new((0, 0, -h * 0.45)); mi = []
    for k in range(seiten):
        w = 2 * math.pi * k / seiten; r = br * (0.85 + 0.3 * rng.random()); mi.append(bm.verts.new((math.cos(w) * r, math.sin(w) * r * 0.7, 0.02 * (k % 2) * h)))
    for k in range(seiten): a, b = mi[k], mi[(k + 1) % seiten]; bm.faces.new([a, b, ob]); bm.faces.new([b, a, un])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new("splitter"); bm.to_mesh(me); o = bpy.data.objects.new("splitter", me); bpy.context.collection.objects.link(o)
    o.location = lage; o.rotation_euler = dreh; return neu(o, m)


def geroell(rng, M):
    for k in range(9):
        w = rng.uniform(0, 2 * math.pi); r = rng.uniform(0.75, 1.05); gr = rng.uniform(0.05, 0.13)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=gr, location=(math.cos(w) * r, math.sin(w) * r * 0.9, gr * 0.35)); o = bpy.context.object
        o.scale = (1, rng.uniform(0.6, 1.1), rng.uniform(0.45, 0.8)); o.rotation_euler = tuple(rng.uniform(0, 3, 3)); neu(o, M)


def kristallkranz(rng, gebunden, m, n=3, r=0.78, sek=8.0):
    """Gebunden: drei Kristalle kreisen in Brusthöhe um den Stein (Animation „kreisen“, 8 s je Umlauf, nahtlos; Knoten „Kristallkranz“, Wunsch des
    Nutzers 02.12.). Ungebunden: dieselben Kristalle liegen matt und erloschen auf dem Sockel."""
    kranz = bpy.data.objects.new("Kristallkranz", None); bpy.context.collection.objects.link(kranz)
    for k in range(n):
        w = 2 * math.pi * k / n + 0.4
        if gebunden: o = kristall(rng, 0.2, 0.05, m, (math.cos(w) * r, math.sin(w) * r, HS + 1.15 + 0.13 * (k - 1)), (0.25, 0.15 * k, w))
        else: o = kristall(rng, 0.22, 0.06, m, (math.cos(w) * 0.66, math.sin(w) * 0.58, 0.25), (1.35, 0.2 * k, w))
        o.parent = kranz
    if gebunden:
        fps = bpy.context.scene.render.fps; ende = int(round(sek * fps)); bpy.context.scene.frame_start, bpy.context.scene.frame_end = 0, ende
        kranz.rotation_mode = "XYZ"; bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"   # gleichmäßig, damit die Schleife nicht ruckt
        for f, z in ((0, 0.0), (ende, 2 * math.pi)): kranz.rotation_euler = (0, 0, z); kranz.keyframe_insert("rotation_euler", index=2, frame=f)
        akt = kranz.animation_data.action
        kurven = akt.fcurves if hasattr(akt, "fcurves") else [fc for ly in akt.layers for st in ly.strips for sl in akt.slots for fc in st.channelbag(sl).fcurves]
        for fc in kurven:
            for kp in fc.keyframe_points: kp.interpolation = "LINEAR"
        kranz.animation_data.action.name = "kreisen"
    return kranz


def bauen(gebunden):
    bpy.ops.wm.read_factory_settings(use_empty=True); teile.clear(); rng = np.random.default_rng(412)
    farbe, leucht = stein_bilder(rng, gebunden)
    S = mat("Splitterstein_Granit", tex=bild("granit", farbe), rau=0.92, glut_tex=bild("granit_leucht", leucht) if gebunden else None, glut_stark=1.4)
    P = mat("Splitterstein_Sockel", tex=bild("sockel", stein_bilder(np.random.default_rng(7), False, 256)[0] * 0.88), rau=0.95)
    D = mat("Splitterstein_Kerbe", (0.16, 0.17, 0.19), rau=0.95, glut=None, glut_stark=0)
    W = mat("Splitterstein_Relief", (0.6, 0.59, 0.56), rau=0.8)
    E = mat("Splitterstein_Eisen", (0.15, 0.15, 0.17), rau=0.42, metall=0.85)
    N = mat("Splitterstein_Niete", (0.32, 0.28, 0.22), rau=0.35, metall=0.9)
    gruen = (0.12, 0.85, 0.35)
    K = mat("Splitterstein_Splitter", gruen if gebunden else (0.27, 0.32, 0.29), rau=0.08 if gebunden else 0.6, glut=(0.2, 1.0, 0.45) if gebunden else None, glut_stark=2.2 if gebunden else 0)
    k2 = mat("Splitterstein_Splitter_klein", gruen if gebunden else (0.24, 0.28, 0.26), rau=0.1 if gebunden else 0.6, glut=(0.2, 1.0, 0.45) if gebunden else None, glut_stark=1.2 if gebunden else 0)
    # Sockel und Geröll
    platte(rng, 0.78, 0.12, 0.0, P); platte(rng, 0.62, 0.1, 0.12, P); geroell(rng, P)
    # Menhir, Eisenbänder
    quer = menhir(rng, S)
    for zr in (0.2, 0.86): eisenband(quer, zr, E, N)
    vy = -T / 2 * 0.86                                                                       # Vorderseite (eben), Feld davor
    z0 = HS + 0.78
    # Wappenfeld mit Rahmen
    quader((0.38, 0.05, 0.66), D, (0, vy + 0.012, z0))
    for z in (z0 - 0.36, z0 + 0.36): quader((0.46, 0.06, 0.05), W, (0, vy, z))
    for x in (-0.21, 0.21): quader((0.05, 0.06, 0.77), W, (x, vy, z0))
    for x in (-0.21, 0.21):
        for z in (z0 - 0.36, z0 + 0.36): bpy.ops.mesh.primitive_uv_sphere_add(radius=0.03, segments=10, ring_count=6, location=(x, vy - 0.035, z)); neu(bpy.context.object, W)
    quader((0.12, 0.05, 0.3), W, (0, vy - 0.02, z0 + 0.06))                                  # Turm
    for k in range(3): quader((0.035, 0.05, 0.045), W, (-0.042 + k * 0.042, vy - 0.02, z0 + 0.235))
    quader((0.038, 0.03, 0.07), D, (0, vy - 0.045, z0 - 0.05))                               # Tor
    quader((0.025, 0.03, 0.035), D, (0, vy - 0.045, z0 + 0.12))                              # Fenster
    for k in range(3):                                                                       # drei Wellen, durchgehend
        z = z0 - 0.15 - k * 0.065; pts = [(x, z + 0.018 * math.sin(x * 28)) for x in np.linspace(-0.15, 0.15, 13)]
        for (x1, z1), (x2, z2) in zip(pts, pts[1:]):
            l = math.hypot(x2 - x1, z2 - z1); w = math.atan2(z2 - z1, x2 - x1); quader((l * 1.15, 0.05, 0.024), W, ((x1 + x2) / 2, vy - 0.02, (z1 + z2) / 2), (0, -w, 0))
    # Splitter in einer Eisenkrone
    zs = HS + 1.43
    zyl(0.14, 0.07, E, (0, vy - 0.01, zs), (math.pi / 2, 0, 0), n=8)
    zyl(0.1, 0.08, D, (0, vy - 0.03, zs), (math.pi / 2, 0, 0), n=16)
    for k in range(8):                                                                       # Dornen der Krone
        w = k * math.pi / 4; kristall(rng, 0.11, 0.02, E, (math.cos(w) * 0.17, vy - 0.03, zs + math.sin(w) * 0.17), (math.pi / 2 if False else 0, -w + math.pi / 2, 0), seiten=4)
    for k in range(4):                                                                       # Krappen
        w = math.pi / 4 + k * math.pi / 2; quader((0.025, 0.05, 0.07), E, (math.cos(w) * 0.105, vy - 0.06, zs + math.sin(w) * 0.105), (0, -w, 0))
    kristall(rng, 0.3, 0.085, K, (0, vy - 0.09, zs))                                         # der Splitter
    for k, w in enumerate((0.6, 2.5, 3.8, 5.6)):                                             # vier kleine Splitter im Stein ringsum
        kristall(rng, 0.09, 0.025, k2, (math.cos(w) * 0.26, vy - 0.01, zs + math.sin(w) * 0.24), (0.3, -w + math.pi / 2, 0), seiten=5)
    if gebunden:                                                                             # weicher Schein vor dem Splitter
        g = mat("Splitterstein_Schein", (0.1, 0.6, 0.25), rau=1.0, glut=(0.2, 1.0, 0.45), glut_stark=0.5)
        g.blend_method = "BLEND"; g.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.12
        zyl(0.15, 0.005, g, (0, vy - 0.05, zs), (math.pi / 2, 0, 0), n=24)
    kranz = kristallkranz(rng, gebunden, k2 if gebunden else P)
    for o in teile + [kranz]: o.select_set(True)
    name = "splitterstein_gebunden" if gebunden else "splitterstein"
    os.makedirs(ZIEL, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(os.path.abspath(ZIEL), name + ".glb"), export_format="GLB", use_selection=True, export_image_format="WEBP", export_apply=True, export_yup=True, export_animations=gebunden, export_animation_mode="ACTIONS", export_force_sampling=True)
    print("splitterstein_bauen:", name, len(teile), "Teile", sum(len(o.data.polygons) for o in teile), "Flächen")


bauen(False); bauen(True)
