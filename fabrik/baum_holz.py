"""Mythara Fabrik – die sechs Holzfällerei-Bäume (Eiche, Tanne, Eibe, Moorweide, Kernbaum, Weltenbaum-Setzling) samt Stümpfen.
Vorgaben: höchstens 200 Dreiecke, 2,5 m hoch, höchstens 1 m breit (wird am Ende exakt eingepasst), kantig, Textur trägt die Arbeit.
Blaue Adern in Rinde und Laub: der Shader in client/welt3d/sammeln3d.ts lässt alles Blaue (Farbton ~210°) pulsieren und beim Kernschlag aufglühen.
  <blender-python> fabrik/baum_holz.py -- <ziel_ordner> [vorschau_ordner]
Schreibt holz-<art>-neu.glb und holz-<art>-neu-stumpf.glb (Texturen eingebettet)."""
import bpy, bmesh, sys, os, math, random
from mathutils import Vector
A = sys.argv[sys.argv.index("--") + 1:]; ZIEL = os.path.abspath(A[0]); VOR = os.path.abspath(A[1]) if len(A) > 1 else None
os.makedirs(ZIEL, exist_ok=True)
HOEHE, BREITE, MAXTRIS = 2.5, 1.0, 200
ADER = "#2f9bff"

# Farben je Art: Laub (Grund, Farben, Blattbreite), Rinde (Grund, Striche), Schnittfläche (hell, Ringe)
ARTEN = {
    "eiche":      dict(laub=("#2b4620", ["#37591f", "#456b28", "#557f31", "#678f3a", "#243c1a"], 0.35), rinde=("#7a5b38", ["#5f4528", "#6b4e2e", "#8a6a43", "#523a21"]), schnitt=("#b98d55", "#8a5f33")),
    "tanne":      dict(laub=("#17301f", ["#1f3d2a", "#274a33", "#2f5a3c", "#14281a", "#35603f"], 0.12), rinde=("#5a4030", ["#46301f", "#523826", "#6a4c38", "#3c281a"]), schnitt=("#c9a06a", "#8f6a3c")),
    "eibe":       dict(laub=("#16281a", ["#1f3622", "#27442a", "#315533", "#12220f", "#3a5a38"], 0.30), rinde=("#6b3a2a", ["#552c20", "#7a4634", "#8c5440", "#47241a"]), schnitt=("#c26b4a", "#7a3a22")),
    "moorweide":  dict(laub=("#5d6b3a", ["#7a8a4c", "#6a7b40", "#8d9a5a", "#53603a", "#a2ad70"], 0.14), rinde=("#6a655a", ["#555046", "#7a7468", "#8c8678", "#47433a"]), schnitt=("#d4c9a8", "#8c8466")),
    "kernbaum":   dict(laub=("#5a3a14", ["#8a5a1c", "#a46a20", "#c0842a", "#6e4a18", "#d29a3a"], 0.32), rinde=("#4a3320", ["#382514", "#5a4028", "#6a4c30", "#2c1c10"]), schnitt=("#e0a24a", "#9a5a1c")),
    "weltenbaum": dict(laub=("#2f6a5c", ["#3d8a74", "#56b095", "#7fd0b0", "#2a5a4c", "#9be0c4"], 0.30), rinde=("#b8b2a2", ["#9c9686", "#c8c2b2", "#d8d2c2", "#8a8474"]), schnitt=("#efe6c8", "#b0a070")),
}

def texturen(art, ordner):
    from PIL import Image, ImageDraw
    p = ARTEN[art]; rnd = random.Random(5); N = 256
    grund, farben, breite = p["laub"]
    blatt = Image.new("RGB", (N, N), grund); d = ImageDraw.Draw(blatt)
    for größe, anzahl in ((18, 260), (9, 700)):
        for _ in range(anzahl):
            x, y = rnd.uniform(0, N), rnd.uniform(0, N); l = rnd.uniform(0.7, 1.3) * größe; w = l * rnd.uniform(breite * 0.8, breite * 1.2); a = rnd.uniform(0, math.pi)
            pts = [(l * math.cos(t) * math.cos(a) - w * math.sin(t) * math.sin(a), l * math.cos(t) * math.sin(a) + w * math.sin(t) * math.cos(a)) for t in [i * math.pi / 5 for i in range(10)]]
            c = rnd.choice(farben)
            for ox in (-N, 0, N):
                for oy in (-N, 0, N): d.polygon([(x + px + ox, y + py + oy) for px, py in pts], fill=c)
    for _ in range(7):                                                    # blaue Adern im Laub
        x, y = rnd.uniform(0, N), rnd.uniform(0, N); pts = [(x, y)]
        for _k in range(5): x += rnd.uniform(-10, 10); y += rnd.uniform(10, 18); pts.append((x, y))
        d.line(pts, fill=ADER, width=3, joint="curve")
    blatt.save(os.path.join(ordner, f"blatt_{art}.png"))
    rg, striche = p["rinde"]; rinde = Image.new("RGB", (128, 128), rg); d = ImageDraw.Draw(rinde)
    for _ in range(70):
        x = rnd.uniform(0, 128); h = rnd.uniform(30, 90); y = rnd.uniform(0, 128); c = rnd.choice(striche)
        for oy in (-128, 0, 128): d.line([(x, y + oy), (x + rnd.uniform(-3, 3), y + h + oy)], fill=c, width=rnd.choice([2, 3, 4]))
    for x0 in (14, 46, 82, 112):                                           # blaue Adern an der Rinde
        pts = []; x = x0
        for y in range(-4, 134, 6): x += rnd.uniform(-3, 3); pts.append((x, y))
        d.line(pts, fill=ADER, width=3, joint="curve")
    rinde.save(os.path.join(ordner, f"rinde_{art}.png"))
    hell, ring = p["schnitt"]; sch = Image.new("RGB", (64, 64), hell); dd = ImageDraw.Draw(sch)
    for r in (28, 21, 14, 7): dd.ellipse([32 - r, 32 - r, 32 + r, 32 + r], outline=ring, width=2)
    sch.save(os.path.join(ordner, f"schnitt_{art}.png"))

def material(name, bild):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(bild); t.image.pack()
    m.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.95; b.inputs["Metallic"].default_value = 0; return m

def gitter(bm, ringe, drehung=0.2, mitte=(0, 0)):
    liste = []
    for z, rad in ringe:
        n = len(rad); liste.append([bm.verts.new((mitte[0] + math.cos(2 * math.pi * i / n + drehung) * r, mitte[1] + math.sin(2 * math.pi * i / n + drehung) * r, z)) for i, r in enumerate(rad)])
    for a, b in zip(liste, liste[1:]):
        n = len(a)
        for i in range(n):
            j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j])); bm.faces.new((a[i], b[j], b[i]))
    return liste

def objekt(name, bm, mat):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = False
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(mat); return o

def uv_wuerfel(o, groesse):
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.cube_project(cube_size=groesse); bpy.ops.object.mode_set(mode="OBJECT")

def stern(rnd, n, lang, kurz):
    return [rnd.uniform(*lang) if i % 2 == 0 else rnd.uniform(*kurz) for i in range(n)]

def krone(bm, rnd, ringe, n, wack, mitte=(0, 0), oben=None, unten=None, dreh=0.35, ruettel=0.06):
    ver = gitter(bm, [(z, [r * (1 + rnd.uniform(-wack, wack)) for _ in range(n)]) for z, r in ringe], dreh, mitte)
    for ring in ver:
        for v in ring: v.co.z += rnd.uniform(-ruettel, ruettel)
    if oben is not None:
        t = bm.verts.new((mitte[0], mitte[1], oben))
        for i in range(n): bm.faces.new((ver[-1][i], ver[-1][(i + 1) % n], t))
    if unten is not None:
        t = bm.verts.new((mitte[0], mitte[1], unten))
        for i in range(n): bm.faces.new((ver[0][(i + 1) % n], ver[0][i], t))
    return ver

def ast(mat, name, a, b, r0, r1):
    bm = bmesh.new(); ring = lambda p, r: [bm.verts.new((p[0] + math.cos(i * math.pi / 2) * r, p[1] + math.sin(i * math.pi / 2) * r, p[2])) for i in range(4)]
    u, o = ring(a, r0), ring(b, r1)
    for i in range(4): j = (i + 1) % 4; bm.faces.new((u[i], u[j], o[j])); bm.faces.new((u[i], o[j], o[i]))
    ob = objekt(name, bm, mat); uv_wuerfel(ob, 1.0)

def kegel(bm, n, z0, z1, r, mitte=(0, 0), rnd=None):
    ring = [bm.verts.new((mitte[0] + math.cos(2 * math.pi * i / n + 0.2) * r * (1 + (rnd.uniform(-0.15, 0.15) if rnd else 0)), mitte[1] + math.sin(2 * math.pi * i / n + 0.2) * r * (1 + (rnd.uniform(-0.15, 0.15) if rnd else 0)), z0)) for i in range(n)]
    spitze = bm.verts.new((mitte[0], mitte[1], z1)); fuss = bm.verts.new((mitte[0], mitte[1], z0 + 0.04))
    for i in range(n): j = (i + 1) % n; bm.faces.new((ring[i], ring[j], spitze)); bm.faces.new((ring[j], ring[i], fuss))

def bauen(art):
    rnd = random.Random(sum(map(ord, art))); T = os.path.join(ZIEL, "_texturen")
    ml, mr = material("laub", os.path.join(T, f"blatt_{art}.png")), material("rinde", os.path.join(T, f"rinde_{art}.png"))
    def teil(name, bm, mat, uv): o = objekt(name, bm, mat); uv_wuerfel(o, uv)
    def wurzeln(r, h, k=3):                                           # kräftige Wurzelrippen am Stammfuß, je 8 Dreiecke
        for i in range(k):
            w = i * 2 * math.pi / k + rnd.uniform(0, 1); ast(mr, f"wurzel{i}", (math.cos(w) * r * .4, math.sin(w) * r * .4, h), (math.cos(w) * r * 1.5, math.sin(w) * r * 1.5, 0.0), r * .35, r * .1)
    if art == "eiche":
        bm = bmesh.new(); v = gitter(bm, [(0, stern(rnd, 8, (.24, .3), (.13, .16))), (.2, [.14] * 8), (.7, [.11] * 8), (1.35, [.085] * 8)])
        for x in v[-1]: x.co.x += 0.05
        teil("stamm", bm, mr, 1.0)
        ast(mr, "ast0", (0, 0, .8), (.38, .12, 1.4), .06, .03); ast(mr, "ast1", (0, 0, .95), (-.32, -.16, 1.55), .06, .03); ast(mr, "ast2", (0, 0, 1.1), (.05, .3, 1.7), .05, .025)
        bm = bmesh.new(); krone(bm, rnd, [(0.95, .26), (1.2, .42), (1.55, .48), (1.95, .42), (2.25, .28)], 9, .16, (0.05, 0), oben=2.5, unten=0.9); teil("krone", bm, ml, 1.0)
        bm = bmesh.new(); krone(bm, rnd, [(1.35, .14), (1.6, .24)], 6, .15, (.4, .1), oben=1.85, unten=1.3); teil("krone2", bm, ml, 1.0)
    elif art == "tanne":
        bm = bmesh.new(); gitter(bm, [(0, stern(rnd, 6, (.15, .2), (.08, .1))), (.25, [.085] * 6), (.55, [.075] * 6), (.9, [.065] * 6)]); teil("stamm", bm, mr, 1.0)
        wurzeln(.1, .3, 2)
        bm = bmesh.new()
        for k in range(7): kegel(bm, 9, .45 + .32 * k, .45 + .32 * k + .62, .5 - .065 * k, rnd=rnd)
        teil("krone", bm, ml, 1.0)
    elif art == "eibe":
        bm = bmesh.new(); v = gitter(bm, [(0, stern(rnd, 7, (.3, .4), (.17, .2))), (.2, [.18] * 7), (.5, [.2] * 7), (.85, [.17] * 7), (1.2, [.14] * 7)])
        for i, x in enumerate(v[1:]):
            for y in x: y.co.x -= 0.03 * (i + 1)
        teil("stamm", bm, mr, 1.0)
        ast(mr, "ast0", (-.05, 0, .9), (.4, -.1, 1.35), .07, .035); ast(mr, "ast1", (-.1, 0, 1.0), (-.35, .2, 1.5), .06, .03)
        bm = bmesh.new(); krone(bm, rnd, [(0.75, .3), (1.05, .46), (1.4, .5), (1.8, .44), (2.15, .3)], 8, .15, (-0.05, 0.03), oben=2.45, unten=0.72); teil("krone", bm, ml, 1.0)
        bm = bmesh.new(); krone(bm, rnd, [(1.05, .16), (1.3, .26), (1.55, .2)], 6, .15, (.34, -.2), oben=1.75, unten=1.0); teil("krone2", bm, ml, 1.0)
    elif art == "moorweide":
        bm = bmesh.new(); v = gitter(bm, [(0, stern(rnd, 7, (.2, .27), (.1, .13))), (.25, [.11] * 7), (.8, [.09] * 7), (1.3, [.085] * 7), (1.75, [.07] * 7)])
        for i, x in enumerate(v):
            for y in x: y.co.x += 0.05 * i
        teil("stamm", bm, mr, 1.0)
        ast(mr, "ast0", (.15, 0, 1.3), (.5, .1, 1.9), .05, .025); ast(mr, "ast1", (.15, 0, 1.4), (-.3, -.2, 1.95), .05, .025)
        bm = bmesh.new(); ver = krone(bm, rnd, [(1.95, .28), (2.2, .46), (2.4, .38), (2.55, .18)], 8, .1, (.18, 0), oben=2.65)
        for lage, tief in ((1, (0.65, 1.15)), (2, (1.1, 1.6))):             # hängende Zweige in zwei Reihen
            ring = ver[lage]
            for i in range(len(ring)):
                a, b = ring[i], ring[(i + 1) % len(ring)]; m = (a.co + b.co) / 2; sp = bm.verts.new((m.x * 1.03, m.y * 1.03, rnd.uniform(*tief)))
                bm.faces.new((a, sp, b))
        teil("krone", bm, ml, 1.0)
    elif art == "kernbaum":
        bm = bmesh.new(); gitter(bm, [(0, stern(rnd, 8, (.42, .5), (.24, .3))), (.25, [.27] * 8), (.65, [.25] * 8), (1.05, [.23] * 8), (1.4, [.2] * 8), (1.7, [.17] * 8)]); teil("stamm", bm, mr, 1.0)
        ast(mr, "ast0", (0, 0, 1.3), (.42, .1, 1.8), .1, .04); ast(mr, "ast1", (0, 0, 1.4), (-.38, -.2, 1.85), .1, .04); ast(mr, "ast2", (0, 0, 1.5), (.02, .38, 1.95), .08, .035)
        bm = bmesh.new(); krone(bm, rnd, [(1.6, .3), (1.9, .46), (2.2, .42), (2.4, .26)], 8, .16, (0, 0), oben=2.5, unten=1.5); teil("krone", bm, ml, 1.0)
        bm = bmesh.new(); krone(bm, rnd, [(1.75, .14), (2.0, .22)], 6, .15, (.4, .1), oben=2.2, unten=1.7); teil("krone2", bm, ml, 1.0)
    else:  # weltenbaum
        bm = bmesh.new(); gitter(bm, [(0, stern(rnd, 6, (.16, .22), (.09, .11))), (.25, [.09] * 6), (.7, [.085] * 6), (1.2, [.075] * 6), (1.6, [.065] * 6), (1.95, [.055] * 6)]); teil("stamm", bm, mr, 1.0)
        ast(mr, "ast0", (0, 0, 1.1), (.32, .1, 1.6), .05, .025); ast(mr, "ast1", (0, 0, 1.3), (-.3, -.12, 1.9), .05, .025); ast(mr, "ast2", (0, 0, 1.5), (.05, .3, 2.0), .04, .02)
        bm = bmesh.new(); krone(bm, rnd, [(1.35, .14), (1.65, .32), (1.95, .42), (2.25, .34), (2.45, .18)], 8, .2, (0, 0), oben=2.5, unten=1.25, ruettel=.09); teil("krone", bm, ml, 1.0)
        bm = bmesh.new(); krone(bm, rnd, [(1.7, .12), (1.9, .2)], 5, .15, (.42, .12), oben=2.05, unten=1.6); teil("krone2", bm, ml, 1.0)

def stumpf(art):
    rnd = random.Random(sum(map(ord, art)) + 1); T = os.path.join(ZIEL, "_texturen")
    mr, mh = material("rinde", os.path.join(T, f"rinde_{art}.png")), material("holz", os.path.join(T, f"schnitt_{art}.png"))
    r = {"eiche": .33, "tanne": .17, "eibe": .36, "moorweide": .25, "kernbaum": .46, "weltenbaum": .2}[art]
    n = 10; bm = bmesh.new(); v = gitter(bm, [(0, stern(rnd, n, (r * 1.3, r * 1.5), (r * .75, r * .85))), (.12, [r * .88] * n), (.24, [r * .8] * n), (.34, [r * .74] * n)])
    mitte = bm.verts.new((0, 0, .36))
    for i in range(n): bm.faces.new((v[-1][i], v[-1][(i + 1) % n], mitte)).material_index = 1
    me = bpy.data.meshes.new("stumpf"); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = False
    o = bpy.data.objects.new("stumpf", me); bpy.context.collection.objects.link(o); me.materials.append(mr); me.materials.append(mh); uv_wuerfel(o, 1.0)

def einpassen(hoehe):
    objs = [o for o in bpy.data.objects if o.type == "MESH"]
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    zmin, zmax = min(p.z for p in pts), max(p.z for p in pts)
    cx, cy = (min(p.x for p in pts) + max(p.x for p in pts)) / 2, (min(p.y for p in pts) + max(p.y for p in pts)) / 2
    br = max(max(p.x for p in pts) - min(p.x for p in pts), max(p.y for p in pts) - min(p.y for p in pts))
    sxy = min(1.0, BREITE / br)
    for o in objs:
        for v in o.data.vertices: v.co = Vector(((v.co.x + o.location.x - cx) * sxy, (v.co.y + o.location.y - cy) * sxy, (v.co.z - zmin)))
        o.location = (0, 0, 0)
    return objs

def ausgeben(art, ist_stumpf):
    objs = einpassen(0 if ist_stumpf else HOEHE)
    if not ist_stumpf:                                              # Höhe exakt 2,5 m (nur z strecken/stauchen)
        zmax = max((o.matrix_world @ Vector(c)).z for o in objs for c in o.bound_box); s = HOEHE / zmax
        for o in objs:
            for v in o.data.vertices: v.co.z *= s
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True); bpy.context.view_layer.objects.active = o
    tris = sum(len(q.vertices) - 2 for o in objs for q in o.data.polygons); assert tris <= MAXTRIS, (art, tris)
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    name = f"holz-{art}-neu" + ("-stumpf" if ist_stumpf else "")
    bpy.ops.export_scene.gltf(filepath=os.path.join(ZIEL, name + ".glb"), export_format="GLB", use_selection=True, export_yup=True, export_apply=True)
    print("GEBAUT", name, "Dreiecke", tris, "Höhe %.2f" % max(p.z for p in pts), "Breite %.2f x %.2f" % (max(p.x for p in pts) - min(p.x for p in pts), max(p.y for p in pts) - min(p.y for p in pts)))
    if VOR:
        os.makedirs(VOR, exist_ok=True); sc = bpy.context.scene; sc.render.engine = "BLENDER_EEVEE"; sc.view_settings.view_transform = "Standard"
        sc.render.resolution_x = 300; sc.render.resolution_y = 380
        w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.70, 0.78, 0.86, 1)
        l = bpy.data.lights.new("s", "SUN"); l.energy = 3.0; lo = bpy.data.objects.new("s", l); bpy.context.collection.objects.link(lo); lo.rotation_euler = (0.9, 0.2, 0.6)
        gm = bpy.data.materials.new("gras"); gm.use_nodes = True; gm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.18, 0.40, 0.10, 1)
        bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=9); objekt("boden", bm, gm)
        fm = bpy.data.materials.new("feld"); fm.use_nodes = True; fm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.55, 0.62, 0.30, 1)
        bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
        for v in bm.verts: v.co.z = 0.01
        objekt("feld", bm, fm)                                       # 1 m x 1 m Bezugsfläche
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts: v.co = Vector((v.co.x * 0.4, v.co.y * 0.25, v.co.z * 1.8 + 0.9)) + Vector((1.1, -0.2, 0))
        objekt("mensch", bm, gm)
        c = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(co); sc.camera = co
        co.location = (3.0, -4.6, 2.3) if not ist_stumpf else (1.8, -2.4, 1.0)
        co.rotation_euler = (Vector((0.2, 0, 1.15 if not ist_stumpf else 0.15)) - co.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = os.path.join(VOR, name + ".png"); bpy.ops.render.render(write_still=True)

T = os.path.join(ZIEL, "_texturen"); os.makedirs(T, exist_ok=True)
for art in ARTEN:
    texturen(art, T)
    bpy.ops.wm.read_factory_settings(use_empty=True); bauen(art); ausgeben(art, False)
    bpy.ops.wm.read_factory_settings(use_empty=True); stumpf(art); ausgeben(art, True)
