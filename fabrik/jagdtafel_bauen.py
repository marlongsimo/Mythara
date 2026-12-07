"""Mythara Fabrik – Jagdtafel (Etappe 1, Auftrag der Leitstelle 02.12.): Holzbrett mit Dach, angehefteten Zetteln, Geweih und dem Wappen der Wacht;
dazu die Symbole „Jagdauftrag“ (Zettel mit Zielscheibe und Pfeil) und „Jagdmarke“ (Bronzemarke mit Pfotenabdruck). Prozedural, ohne kostenpflichtige Dienste.

  <blender-python> fabrik/jagdtafel_bauen.py -- <ziel-ordner>

Schreibt jagdtafel.glb (etwa 2,1 m hoch, Fuß im Ursprung, Vorderseite +z in glTF), jagdauftrag.glb und jagdmarke.glb (nur für die Rucksackbilder,
danach fabrik/symbol.py).
"""
import math, os, sys
import bpy
import bmesh
import numpy as np

ZIEL = sys.argv[sys.argv.index("--") + 1:][0]
rng = np.random.default_rng(1203)
teile = []


def bild(name, rgb):
    h, w = rgb.shape[:2]; im = bpy.data.images.new(name, w, h); im.pixels.foreach_set(np.concatenate([rgb, np.ones((h, w, 1))], 2)[::-1].astype(np.float32).ravel()); im.pack(); return im


def rauschen(n, glatt=2, seed=None):
    a = (np.random.default_rng(seed) if seed is not None else rng).normal(0, 1, (n, n))
    for _ in range(glatt): a = (a + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 5
    return a / (a.std() + 1e-6)


def mat(name, farbe=None, tex=None, rau=0.85, metall=0.0, glut=None, glut_stark=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; bs = m.node_tree.nodes["Principled BSDF"]
    bs.inputs["Roughness"].default_value = rau; bs.inputs["Metallic"].default_value = metall
    if tex is not None:
        t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = tex; m.node_tree.links.new(t.outputs["Color"], bs.inputs["Base Color"])
    else: bs.inputs["Base Color"].default_value = (*farbe, 1)
    if glut: bs.inputs["Emission Color"].default_value = (*glut, 1); bs.inputs["Emission Strength"].default_value = glut_stark
    return m


def holz_tex(n=256, grund=(0.42, 0.27, 0.15), bretter=6):
    """Bretter quer (v = Höhe), Maserung, dunkle Fugen"""
    v, u = np.mgrid[0:n, 0:n] / (n - 1); r = rauschen(n, 3); mas = np.sin(u * 60 + r * 2.5 + np.floor(v * bretter) * 7)
    t = np.array(grund)[None, None, :] * (0.9 + 0.08 * mas[..., None] + 0.05 * r[..., None])
    for k in range(np.floor(v * bretter).astype(int).max() + 1): t[np.floor(v * bretter) == k] *= 0.9 + 0.2 * np.random.default_rng(k).random()
    t[(v * bretter) % 1 < 0.04] *= 0.45
    return np.clip(t, 0, 1)


def zettel_tex(art, n=128):
    """Zettel: altes Papier mit Schriftzeilen; art 'ziel' Zielscheibe, 'wolf' Wolfskopf-Skizze, 'eber' Hauer, sonst nur Schrift"""
    v, u = np.mgrid[0:n, 0:n] / (n - 1); r = rauschen(n, 2)
    t = np.stack([0.86 + 0.03 * r, 0.8 + 0.03 * r, 0.62 + 0.03 * r], -1); rand = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)); t *= (0.8 + 0.2 * np.clip(rand * 12, 0, 1))[..., None]
    tinte = np.array([0.2, 0.13, 0.08]); zeilen_ab = 0.12
    if art in ("ziel", "wolf", "eber"):
        cx, cy = 0.5, 0.33; d = np.hypot(u - cx, v - cy)
        if art == "ziel":
            for rr in (0.2, 0.13, 0.06): t[np.abs(d - rr) < 0.012] = tinte
            t[d < 0.025] = [0.6, 0.1, 0.08]
        elif art == "wolf":                                                              # Wolfskopf: Dreieck mit Ohren, Augen
            k = (np.abs(u - cx) < (0.2 - (v - 0.15) * 0.55)) & (v > 0.15) & (v < 0.5); rand_k = k & ~((np.abs(u - cx) < (0.18 - (v - 0.17) * 0.55)) & (v > 0.17) & (v < 0.48)); t[rand_k] = tinte
            for s in (-1, 1): t[(np.abs(u - cx - s * 0.13) < 0.035 - (v - 0.08) * 0.3) & (v > 0.08) & (v < 0.18)] = tinte; t[np.hypot(u - cx - s * 0.06, v - 0.27) < 0.018] = tinte
        else:                                                                            # Eber: zwei Hauer
            for s in (-1, 1): t[(np.abs(np.hypot(u - cx - s * 0.08, v - 0.4) - 0.12) < 0.012) & (v < 0.4) & (s * (u - cx) > 0)] = tinte
            t[(np.abs(u - cx) < 0.1) & (np.abs(v - 0.42) < 0.06)] = tinte
        zeilen_ab = 0.6
    for z in np.arange(zeilen_ab, 0.9, 0.08):
        l = 0.55 + 0.25 * np.random.default_rng(int(z * 100)).random(); t[(np.abs(v - z) < 0.012) & (u > 0.15) & (u < 0.15 + l * 0.7) & (np.sin(u * 90) > -0.6)] = tinte * 1.3
    return np.clip(t, 0, 1)


def neu(o, m):
    o.data.materials.clear(); o.data.materials.append(m); teile.append(o); return o


def quader(gr, m, lage, dreh=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=lage, rotation=dreh); o = bpy.context.object; o.scale = gr; return neu(o, m)


def zyl(r, tief, m, lage, dreh=(0, 0, 0), n=12):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=tief, location=lage, rotation=dreh); return neu(bpy.context.object, m)


def ast(p, q, r0, r1, m, n=8):
    """Kegelstumpf von p nach q (für Geweih)"""
    bm = bmesh.new(); p = np.array(p, float); q = np.array(q, float); d = q - p; l = np.linalg.norm(d); d /= l
    a = np.cross(d, [0, 0, 1] if abs(d[2]) < 0.9 else [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(d, a); ringe = []
    for c, r in ((p, r0), (q, r1)): ringe.append([bm.verts.new(c + (math.cos(2 * math.pi * k / n) * a + math.sin(2 * math.pi * k / n) * b) * r) for k in range(n)])
    for k in range(n): bm.faces.new([ringe[0][k], ringe[0][(k + 1) % n], ringe[1][(k + 1) % n], ringe[1][k]])
    bm.faces.new(ringe[1]); bm.faces.new(list(reversed(ringe[0]))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new("ast"); bm.to_mesh(me); o = bpy.data.objects.new("ast", me); bpy.context.collection.objects.link(o); return neu(o, m)


def zettel(m, lage, gr, dreh_y):
    bpy.ops.mesh.primitive_plane_add(size=1, location=lage, rotation=(math.pi / 2, dreh_y, 0)); o = bpy.context.object; o.scale = (gr[0], gr[1], 1)
    bpy.ops.object.transform_apply(scale=True); return neu(o, m)


def geweih(m, mitte):
    """Hirschgeweih: Schädelplatte, zwei Stangen nach außen-oben, je vier Enden"""
    cx, cy, cz = mitte; quader((0.16, 0.06, 0.12), m, (cx, cy, cz))
    for s in (-1, 1):
        pkt = [(cx + s * 0.05, cy, cz + 0.03), (cx + s * 0.2, cy - 0.02, cz + 0.15), (cx + s * 0.32, cy - 0.04, cz + 0.32), (cx + s * 0.36, cy - 0.02, cz + 0.52)]
        for i, (p, q) in enumerate(zip(pkt, pkt[1:])): ast(p, q, 0.028 - i * 0.006, 0.022 - i * 0.006, m)
        for i, (p, l, w) in enumerate(((pkt[1], 0.16, 0.6), (pkt[2], 0.15, 0.3), (pkt[2], 0.12, 1.2), (pkt[3], 0.1, 0.9))):
            q = (p[0] + s * math.cos(w) * l * 0.5, p[1] - math.sin(w) * l * 0.4 - 0.03, p[2] + l * 0.85); ast(p, q, 0.016, 0.005, m)


def wappen(lage, gr=1.0):
    """Wappenschild der Wacht: blau, Goldrand, Turm über drei Wellen (erhaben)"""
    x, y, z = lage; B = mat("Wacht_Blau", (0.1, 0.22, 0.5), rau=0.5); G = mat("Wacht_Gold", (0.95, 0.72, 0.3), rau=0.35, metall=0.5)
    bm = bmesh.new(); pts = [(-0.17, 0.2), (0.17, 0.2), (0.17, -0.02), (0.1, -0.16), (0, -0.22), (-0.1, -0.16), (-0.17, -0.02)]
    vs_v = [bm.verts.new((x + px * gr, y, z + pz * gr)) for px, pz in pts]; vs_h = [bm.verts.new((x + px * gr, y + 0.03, z + pz * gr)) for px, pz in pts]
    bm.faces.new(vs_v); bm.faces.new(list(reversed(vs_h)))
    for k in range(len(pts)): bm.faces.new([vs_v[k], vs_h[k], vs_h[(k + 1) % len(pts)], vs_v[(k + 1) % len(pts)]])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new("schild"); bm.to_mesh(me); o = bpy.data.objects.new("schild", me); bpy.context.collection.objects.link(o); neu(o, B)
    for (px, pz), (qx, qz) in zip(pts, pts[1:] + pts[:1]):
        mx, mz, l = (px + qx) / 2, (pz + qz) / 2, math.hypot(qx - px, qz - pz); w = math.atan2(qz - pz, qx - px)
        quader((l * gr + 0.02, 0.025, 0.025), G, (x + mx * gr, y - 0.008, z + mz * gr), (0, -w, 0))
    quader((0.1 * gr, 0.03, 0.2 * gr), G, (x, y - 0.016, z + 0.06 * gr))
    for k in range(3): quader((0.026 * gr, 0.03, 0.035 * gr), G, (x + (-0.035 + k * 0.035) * gr, y - 0.016, z + 0.175 * gr))
    for k in range(3):
        zz = z - 0.05 * gr - k * 0.045 * gr; p_ = [(xx, zz + 0.01 * gr * math.sin(xx / gr * 40)) for xx in np.linspace(-0.1 * gr, 0.1 * gr, 9)]
        for (x1, z1), (x2, z2) in zip(p_, p_[1:]): l = math.hypot(x2 - x1, z2 - z1); w = math.atan2(z2 - z1, x2 - x1); quader((l * 1.15, 0.02, 0.014 * gr), G, (x + (x1 + x2) / 2, y - 0.012, (z1 + z2) / 2), (0, -w, 0))


def export(name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in teile: o.select_set(True)
    os.makedirs(ZIEL, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(os.path.abspath(ZIEL), name + ".glb"), export_format="GLB", use_selection=True, export_image_format="WEBP", export_apply=True, export_yup=True)
    print("jagdtafel_bauen:", name, len(teile), "Teile", sum(len(o.data.polygons) for o in teile), "Flächen")


def neu_szene():
    bpy.ops.wm.read_factory_settings(use_empty=True); teile.clear()


def tafel():
    neu_szene()
    H = mat("Tafel_Holz", tex=bild("bretter", holz_tex()), rau=0.85); P = mat("Tafel_Pfosten", tex=bild("pfosten", holz_tex(128, (0.33, 0.21, 0.12), 3)), rau=0.9)
    D = mat("Tafel_Dach", tex=bild("schindel", holz_tex(128, (0.3, 0.2, 0.14), 10)), rau=0.9); E = mat("Tafel_Eisen", (0.2, 0.2, 0.22), rau=0.45, metall=0.8)
    K = mat("Tafel_Geweih", (0.62, 0.52, 0.38), rau=0.6); S = mat("Tafel_Stein", (0.45, 0.44, 0.42), rau=0.95); L = mat("Tafel_Leder", (0.35, 0.2, 0.1), rau=0.8)
    B, T, Z0, Z1 = 1.4, 0.08, 0.62, 1.52                                                     # Brett: Breite, Dicke, unten, oben
    for x in (-0.78, 0.78):                                                                  # Pfosten auf Steinen
        quader((0.12, 0.12, 1.86), P, (x, 0, 0.93)); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.16, location=(x, 0, 0.04)); o = bpy.context.object; o.scale = (1, 1, 0.5); neu(o, S)
    quader((B, T, Z1 - Z0), H, (0, 0, (Z0 + Z1) / 2))                                       # Brett
    for z in (Z0 + 0.03, Z1 - 0.03): quader((B + 0.06, T + 0.03, 0.06), P, (0, 0, z))       # Rahmenleisten
    for x in (-0.6, 0.6):                                                                    # Eisenbeschläge mit Nieten
        for z in (Z0 + 0.12, Z1 - 0.12):
            quader((0.14, 0.012, 0.035), E, (x, -T / 2 - 0.006, z))
            for dx in (-0.05, 0.05): bpy.ops.mesh.primitive_uv_sphere_add(radius=0.012, segments=8, ring_count=5, location=(x + dx, -T / 2 - 0.014, z)); neu(bpy.context.object, E)
    # Dach: zwei schräge Flächen über die ganze Breite, Giebel nach vorn/hinten
    for s in (-1, 1): quader((1.9, 0.42, 0.04), D, (0, s * 0.18, 1.92 - 0.0), (s * 0.55, 0, 0))
    quader((1.95, 0.06, 0.06), P, (0, 0, 2.05))                                            # First
    quader((1.66, 0.1, 0.1), P, (0, 0, 1.82))                                              # Querbalken unter dem Dach
    # Zettel mit Nägeln
    arten = [("ziel", (-0.45, 1.25), 0.06), ("wolf", (-0.05, 1.02), -0.08), ("eber", (0.42, 1.22), 0.1), ("", (-0.42, 0.85), -0.12), ("", (0.36, 0.86), 0.05), ("wolf", (0.02, 1.33), 0.03)]
    for k, (art, (x, z), w) in enumerate(arten):
        Zm = mat(f"Tafel_Zettel_{k}", tex=bild(f"zettel{k}", zettel_tex(art)), rau=0.95)
        zettel(Zm, (x, -T / 2 - 0.004 - 0.001 * k, z), (0.26, 0.32), w)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.012, segments=8, ring_count=5, location=(x - math.sin(w) * 0.14, -T / 2 - 0.012, z + math.cos(w) * 0.14)); neu(bpy.context.object, E)
    wappen((0, -T / 2 - 0.03, 1.68), 0.75)                                                  # Wappen unter dem Dach, am Querbalken
    geweih(K, (0, -0.08, 2.1))                                                               # Geweih auf dem Giebel
    # Jagdhorn am rechten Pfosten
    pts = [(0.85, -0.08, 1.35 - 0.2 * t + 0.06 * math.sin(math.pi * t)) for t in np.linspace(0, 1, 6)]
    for i, (p, q) in enumerate(zip(pts, pts[1:])): ast((p[0] + 0.05 * i / 5, p[1], p[2]), (q[0] + 0.05 * (i + 1) / 5, q[1], q[2]), 0.018 + 0.01 * i, 0.018 + 0.01 * (i + 1), K)
    ast((0.85, -0.07, 1.36), (0.9, -0.07, 1.16), 0.006, 0.006, L)
    export("jagdtafel")


def auftrag():
    """Symbol Jagdauftrag: Zettel mit Zielscheibe, ein Pfeil steckt in der Mitte"""
    neu_szene(); Z = mat("Auftrag_Zettel", tex=bild("auftrag", zettel_tex("ziel", 512)), rau=0.95)
    zettel(Z, (0, 0, 0), (0.8, 1.0), 0.08)
    for o in teile[-1:]:
        so = o.modifiers.new("dicke", "SOLIDIFY"); so.thickness = 0.01
    Hz = mat("Auftrag_Schaft", (0.55, 0.38, 0.2), rau=0.7); Fe = mat("Auftrag_Feder", (0.75, 0.15, 0.1), rau=0.8)
    # Pfeil schräg von vorn in die Mitte der Scheibe (Zettel: Mitte der Scheibe bei z ≈ +0.17)
    p = np.array([0.0, -0.02, 0.17]); d = np.array([0.45, -0.75, 0.25]); d /= np.linalg.norm(d); q = p + d * 0.75
    ast(p, q, 0.016, 0.016, Hz)
    for k in range(3):
        w = 2 * math.pi * k / 3; a = np.cross(d, [0, 0, 1]); a /= np.linalg.norm(a); b = np.cross(d, a); o_ = (math.cos(w) * a + math.sin(w) * b) * 0.05
        bm = bmesh.new(); v = [bm.verts.new(q - d * 0.02), bm.verts.new(q - d * 0.2), bm.verts.new(q - d * 0.17 + o_), bm.verts.new(q + o_ * 0.8)]; bm.faces.new(v)
        me = bpy.data.meshes.new("feder"); bm.to_mesh(me); o = bpy.data.objects.new("feder", me); bpy.context.collection.objects.link(o); neu(o, Fe); s = o.modifiers.new("d", "SOLIDIFY"); s.thickness = 0.006
    export("jagdauftrag")


def marke():
    """Symbol Jagdmarke: Bronzemarke mit Rand, Pfotenabdruck erhaben, Loch für die Schnur"""
    neu_szene(); M = mat("Marke_Bronze", (0.72, 0.45, 0.2), rau=0.35, metall=0.9); D = mat("Marke_Dunkel", (0.35, 0.2, 0.09), rau=0.45, metall=0.8)
    zyl(0.5, 0.08, M, (0, 0, 0), (math.pi / 2, 0, 0), n=48)
    for f in teile[-1].data.polygons: f.use_smooth = len(f.vertices) == 4
    bpy.ops.mesh.primitive_torus_add(major_radius=0.5, minor_radius=0.04, major_segments=48, minor_segments=8, location=(0, 0, 0), rotation=(math.pi / 2, 0, 0)); neu(bpy.context.object, M)
    zyl(0.42, 0.02, D, (0, -0.04, 0), (math.pi / 2, 0, 0), n=48)
    def ballen(x, z, rx, rz):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=20, ring_count=10, location=(x, -0.05, z)); o = bpy.context.object; o.scale = (rx, 0.035, rz); neu(o, M)
        for f in o.data.polygons: f.use_smooth = True
    ballen(0, -0.12, 0.17, 0.14)
    for x, z, r in ((-0.2, 0.08, 0.065), (-0.075, 0.18, 0.07), (0.075, 0.18, 0.07), (0.2, 0.08, 0.065)): ballen(x, z, r, r * 1.2)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.08, minor_radius=0.025, major_segments=16, minor_segments=6, location=(0, 0, 0.56), rotation=(0, math.pi / 2, 0)); neu(bpy.context.object, M)
    export("jagdmarke")


tafel(); auftrag(); marke()
