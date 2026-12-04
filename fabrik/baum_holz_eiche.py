"""Mythara Fabrik – Holzfällerei-Eiche (Stufe 1) mit unter 200 Dreiecken plus Stumpf; Grundlage: baum_blatttextur.py. Frühere Doku: Beispielbäume mit sehr wenigen Dreiecken, bei denen die Textur die Arbeit macht: kurzer dicker Stamm mit Wurzelanlauf (Rindentextur),
eine große kantige Krone aus Sechsecken-Ringen (kachelnde Blatttextur mit zwei Blattgrößen, dunkle Unterseite). 70–110 Dreiecke, eigene Form und eigene Textur.
  <blender-python> fabrik/baum_blatttextur.py -- <ziel_ordner> [vorschau_ordner]
Schreibt je Variante baum-blatt-<name>.glb (Textur eingebettet): eiche, hoch, jung, herbst, schief, zweistufig. Die Texturen entstehen mit PIL (kachelnd, fester Seed)."""
import bpy, bmesh, sys, os, math, random
from mathutils import Vector
A = sys.argv[sys.argv.index("--") + 1:]; ZIEL = os.path.abspath(A[0]); VOR = os.path.abspath(A[1]) if len(A) > 1 else None
os.makedirs(ZIEL, exist_ok=True)

PALETTEN = {"gruen": ("#2b4620", ["#37591f", "#456b28", "#557f31", "#678f3a", "#243c1a"]),
            "herbst": ("#4a3418", ["#8a5a1c", "#a46a20", "#6e4a18", "#b9822a", "#5a3c14", "#8c3a16"])}
# Variante: Gesamthöhe m, Ringe der Krone (z, Radius) von unten nach oben (Höhen relativ zur Gesamthöhe 4,0), Wackeln der Ecken, Schieflage der Krone (x, y), Farbe, Stammhöhe
VARIANTEN = {}

def texturen(ordner):
    from PIL import Image, ImageDraw
    rnd = random.Random(5); N = 256
    for farbe, (grund, farben) in PALETTEN.items():
        blatt = Image.new("RGB", (N, N), grund); d = ImageDraw.Draw(blatt)
        for größe, anzahl in ((18, 260), (9, 700)):                       # zwei Blattgrößen: große Büschel, dazwischen kleines Laub
            for _ in range(anzahl):
                x, y = rnd.uniform(0, N), rnd.uniform(0, N); l = rnd.uniform(0.7, 1.3) * größe; w = l * rnd.uniform(0.28, 0.42); a = rnd.uniform(0, math.pi)
                pts = [(l * math.cos(t) * math.cos(a) - w * math.sin(t) * math.sin(a), l * math.cos(t) * math.sin(a) + w * math.sin(t) * math.cos(a)) for t in [i * math.pi / 5 for i in range(10)]]
                c = rnd.choice(farben)
                for ox in (-N, 0, N):
                    for oy in (-N, 0, N): d.polygon([(x + px + ox, y + py + oy) for px, py in pts], fill=c)
        blatt.save(os.path.join(ordner, f"blatt_{farbe}.png"))
    rinde = Image.new("RGB", (128, 128), "#7a5b38"); d = ImageDraw.Draw(rinde)
    for _ in range(70):
        x = rnd.uniform(0, 128); h = rnd.uniform(30, 90); y = rnd.uniform(0, 128); c = rnd.choice(["#5f4528", "#6b4e2e", "#8a6a43", "#523a21"])
        for oy in (-128, 0, 128): d.line([(x, y + oy), (x + rnd.uniform(-3, 3), y + h + oy)], fill=c, width=rnd.choice([2, 3, 4]))
    # blaue Adern: der Shader (client/welt3d/sammeln3d.ts) lässt alles Blaue (Farbton ~210°, kräftig, hell) pulsieren und beim Kernschlag aufglühen
    for x0 in (14, 46, 82, 112):
        pts = []; x = x0
        for y in range(-4, 134, 6): x += rnd.uniform(-3, 3); pts.append((x, y))
        d.line(pts, fill="#2f9bff", width=3, joint="curve")
    rinde.save(os.path.join(ordner, "rinde.png"))
    # Krone: eigene Kopie des Laubs mit wenigen Adern dazwischen
    from PIL import Image as _I
    b = _I.open(os.path.join(ordner, "blatt_gruen.png")).copy(); d2 = ImageDraw.Draw(b)
    for _ in range(7):
        x, y = rnd.uniform(0, N), rnd.uniform(0, N); pts = [(x, y)]
        for _k in range(5): x += rnd.uniform(-10, 10); y += rnd.uniform(10, 18); pts.append((x, y))
        d2.line(pts, fill="#2f9bff", width=3, joint="curve")
    b.save(os.path.join(ordner, "blatt_ader.png"))

def material(name, bild):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(bild); t.image.pack()
    m.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.95; b.inputs["Metallic"].default_value = 0; return m

def gitter(bm, ringe, drehung=0.2, mitte=(0, 0)):
    """ringe: Liste (z, [Radien je Ecke]) von unten nach oben; verbindet benachbarte Ringe mit Dreiecken."""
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


def bauen_eiche():
    rnd = random.Random(7)
    m_blatt, m_rinde = material("laub", os.path.join(tex, "blatt_ader.png")), material("rinde", os.path.join(tex, "rinde.png"))
    # Stamm: Wurzelanlauf als Stern (8 Ecken), leicht gebogen – 3 Bänder = 48 Dreiecke
    wurzel = [rnd.uniform(0.55, 0.75) if i % 2 == 0 else rnd.uniform(0.30, 0.38) for i in range(8)]
    bm = bmesh.new(); ver = gitter(bm, [(0.0, wurzel), (0.5, [0.30] * 8), (1.6, [0.24] * 8), (2.4, [0.20] * 8)])
    for v in ver[-1]: v.co.x += 0.10
    objekt("stamm", bm, m_rinde); uv_wuerfel(bpy.data.objects["stamm"], 1.0)
    # zwei Äste: vierseitig, spitz zulaufend – je 8 Dreiecke
    for k, (z, w, ex, ey, ez) in enumerate([(1.7, -1, 0.9, 0.3, 2.7), (2.0, 1, -0.8, -0.4, 3.1)]):
        bm = bmesh.new(); ring = lambda x, y, z, r: [bm.verts.new((x + math.cos(i * math.pi / 2) * r, y + math.sin(i * math.pi / 2) * r, z)) for i in range(4)]
        a, b = ring(0, 0, z, 0.13), ring(ex, ey, ez, 0.06)
        for i in range(4): j = (i + 1) % 4; bm.faces.new((a[i], a[j], b[j])); bm.faces.new((a[i], b[j], b[i]))
        o = objekt(f"ast{k}", bm, m_rinde); uv_wuerfel(o, 1.0)
    # Krone: 9 Ecken, 5 Ringe, ungleiche Radien (kantig), Deckel – 4 Bänder à 18 + 9 oben + 9 unten = 90 Dreiecke
    ringe = [(2.2, 1.00), (2.7, 1.65), (3.5, 1.85), (4.4, 1.35), (5.1, 0.70)]
    n = 9; bm = bmesh.new(); rr = []
    for z, r in ringe: rr.append((z, [r * (1 + rnd.uniform(-0.24, 0.24)) for _ in range(n)]))
    ver = gitter(bm, rr, drehung=0.35, mitte=(0.10, 0.0))
    for ring in ver:
        for v in ring: v.co.z += rnd.uniform(-0.08, 0.08)
    oben = bm.verts.new((0.18, 0.0, 5.5))
    for i in range(n): bm.faces.new((ver[-1][i], ver[-1][(i + 1) % n], oben))
    unten = bm.verts.new((0.10, 0.0, 2.1))
    for i in range(n): bm.faces.new((ver[0][(i + 1) % n], ver[0][i], unten))
    kr = objekt("krone", bm, m_blatt); uv_wuerfel(kr, 1.9)

def bauen_stumpf():
    rnd = random.Random(7)
    m_rinde = material("rinde", os.path.join(tex, "rinde.png")); m_holz = material("holz", os.path.join(tex, "schnitt.png"))
    wurzel = [rnd.uniform(0.55, 0.75) if i % 2 == 0 else rnd.uniform(0.30, 0.38) for i in range(8)]
    bm = bmesh.new(); ver = gitter(bm, [(0.0, wurzel), (0.4, [0.31] * 8), (0.6, [0.29] * 8)])
    mitte = bm.verts.new((0, 0, 0.62))
    # Schnittfläche als eigener Fächer (anderes Material)
    for i in range(8): bm.faces.new((ver[-1][i], ver[-1][(i + 1) % 8], mitte)).material_index = 1
    me = bpy.data.meshes.new("stumpf"); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = False
    o = bpy.data.objects.new("stumpf", me); bpy.context.collection.objects.link(o); me.materials.append(m_rinde); me.materials.append(m_holz)
    uv_wuerfel(o, 1.0)

def ausgeben(name, hoehe=None):
    objs = [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True); bpy.context.view_layer.objects.active = o
    tris = sum(len(q.vertices) - 2 for o in objs for q in o.data.polygons)
    bpy.ops.export_scene.gltf(filepath=os.path.join(ZIEL, f"{name}.glb"), export_format="GLB", use_selection=True, export_yup=True, export_apply=True)
    print("GEBAUT", name, "Dreiecke", tris)
    if VOR:
        os.makedirs(VOR, exist_ok=True); sc = bpy.context.scene; sc.render.engine = "BLENDER_EEVEE"; sc.view_settings.view_transform = "Standard"
        sc.render.resolution_x = 360; sc.render.resolution_y = 400
        w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.70, 0.78, 0.86, 1)
        l = bpy.data.lights.new("s", "SUN"); l.energy = 3.0; lo = bpy.data.objects.new("s", l); bpy.context.collection.objects.link(lo); lo.rotation_euler = (0.9, 0.2, 0.6)
        g = bpy.data.objects.new("boden", bpy.data.meshes.new("boden")); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=9); bm.to_mesh(g.data)
        bpy.context.collection.objects.link(g); gm = bpy.data.materials.new("gras"); gm.use_nodes = True; gm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.18, 0.40, 0.10, 1); g.data.materials.append(gm)
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts: v.co = Vector((v.co.x * 0.5, v.co.y * 0.3, v.co.z * 1.8 + 0.9)) + Vector((3.0, -0.6, 0))
        objekt("mensch", bm, gm)
        c = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(co); sc.camera = co
        co.location = (6.2, -8.6, 3.6) if name == "eiche" else (3.5, -4.5, 1.8); co.rotation_euler = (Vector((0.6, 0, 2.0 if name == "eiche" else 0.3)) - co.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = os.path.join(VOR, f"{name}.png"); bpy.ops.render.render(write_still=True)

tex = os.path.join(ZIEL, "_texturen"); os.makedirs(tex, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); texturen(tex)
from PIL import Image, ImageDraw
sch = Image.new("RGB", (64, 64), "#b98d55"); dd = ImageDraw.Draw(sch)
for r in (28, 21, 14, 7): dd.ellipse([32 - r, 32 - r, 32 + r, 32 + r], outline="#8a5f33", width=2)
sch.save(os.path.join(tex, "schnitt.png"))
bpy.ops.wm.read_factory_settings(use_empty=True); bauen_eiche(); ausgeben("eiche")
bpy.ops.wm.read_factory_settings(use_empty=True); bauen_stumpf(); ausgeben("eiche-stumpf")
