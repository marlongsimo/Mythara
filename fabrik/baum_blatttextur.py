"""Mythara Fabrik – Beispielbäume mit sehr wenigen Dreiecken, bei denen die Textur die Arbeit macht: kurzer dicker Stamm mit Wurzelanlauf (Rindentextur),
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
VARIANTEN = {
    "eiche":      dict(h=4.0, ringe=[(1.30, 1.50), (1.70, 1.75), (2.45, 1.50), (3.10, 0.95)], wackeln=0.26, schief=(0.0, 0.0), farbe="gruen", stamm=1.7, seed=3),
    "hoch":       dict(h=5.6, ringe=[(1.80, 1.05), (2.30, 1.30), (3.40, 1.15), (4.40, 0.70)], wackeln=0.22, schief=(0.0, 0.0), farbe="gruen", stamm=2.2, seed=8),
    "jung":       dict(h=2.6, ringe=[(0.80, 0.95), (1.10, 1.15), (1.65, 0.95), (2.10, 0.55)], wackeln=0.20, schief=(0.0, 0.0), farbe="gruen", stamm=1.0, seed=12),
    "herbst":     dict(h=4.2, ringe=[(1.30, 1.55), (1.70, 1.80), (2.50, 1.55), (3.20, 1.00)], wackeln=0.28, schief=(0.0, 0.0), farbe="herbst", stamm=1.7, seed=5),
    "schief":     dict(h=4.0, ringe=[(1.40, 1.35), (1.80, 1.65), (2.55, 1.40), (3.20, 0.90)], wackeln=0.30, schief=(0.55, -0.25), farbe="gruen", stamm=1.8, seed=21),
    "zweistufig": dict(h=4.8, ringe=[(1.30, 1.55), (1.65, 1.75), (2.15, 1.25), (2.35, 1.10), (2.55, 1.35), (3.15, 1.05), (3.75, 0.55)], wackeln=0.24, schief=(0.0, 0.0), farbe="gruen", stamm=1.7, seed=33),
}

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
    rinde.save(os.path.join(ordner, "rinde.png"))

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

def bauen(name, p, tex):
    rnd = random.Random(p["seed"]); sh = p["stamm"]
    m_blatt, m_rinde = material("laub", os.path.join(tex, f"blatt_{p['farbe']}.png")), material("rinde", os.path.join(tex, "rinde.png"))
    # Stamm: Wurzelanlauf als Stern (vier lange, vier kurze Ecken), dann ein kurzer dicker Stamm – 32 Dreiecke
    wurzel = [rnd.uniform(0.52, 0.70) if i % 2 == 0 else rnd.uniform(0.26, 0.34) for i in range(8)]
    bm = bmesh.new(); gitter(bm, [(0.0, wurzel), (0.55, [0.26] * 8), (sh, [0.21] * 8)])
    objekt("stamm", bm, m_rinde); uv_wuerfel(bpy.data.objects["stamm"], 1.0)
    # Krone: sechs Ecken je Ring mit ungleichen Radien (kantig, schief), Ringe oben leicht zur Schieflage verschoben – je Ring 12 Dreiecke
    sx, sy = p["schief"]; bm = bmesh.new(); ringe = []; n = len(p["ringe"])
    for k, (z, r) in enumerate(p["ringe"]):
        f = k / (n - 1); ringe.append((z, [r * (1 + rnd.uniform(-p["wackeln"], p["wackeln"])) for _ in range(6)]))
    ver = gitter(bm, ringe)
    for k, ring in enumerate(ver):
        f = k / (n - 1)
        for v in ring: v.co += Vector((sx * f, sy * f, rnd.uniform(-0.06, 0.06)))
    ztop = ringe[-1][0] + 0.18; oben = bm.verts.new((sx, sy, ztop))
    for i in range(6): bm.faces.new((ver[-1][i], ver[-1][(i + 1) % 6], oben))
    unten = bm.verts.new((0, 0, ringe[0][0] + 0.2))
    for i in range(6): bm.faces.new((ver[0][(i + 1) % 6], ver[0][i], unten))
    kr = objekt("krone", bm, m_blatt); uv_wuerfel(kr, 1.9)

def ausgeben(name, p):
    objs = [o for o in bpy.data.objects if o.type == "MESH"]
    mx = max(max((o.matrix_world @ Vector(c)).z for c in o.bound_box) for o in objs); s = p["h"] / mx
    for o in objs: o.scale = (s, s, s)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    tris = sum(len(q.vertices) - 2 for o in objs for q in o.data.polygons)
    bpy.ops.export_scene.gltf(filepath=os.path.join(ZIEL, f"baum-blatt-{name}.glb"), export_format="GLB", use_selection=True, export_yup=True, export_apply=True)
    print("GEBAUT", name, "Dreiecke", tris, "Höhe", p["h"])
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
        co.location = (6.2, -8.6, 3.6); co.rotation_euler = (Vector((0.6, 0, 2.0)) - co.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = os.path.join(VOR, f"{name}.png"); bpy.ops.render.render(write_still=True)

tex = os.path.join(ZIEL, "_texturen"); os.makedirs(tex, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); texturen(tex)
for name, p in VARIANTEN.items():
    bpy.ops.wm.read_factory_settings(use_empty=True); bauen(name, p, tex); ausgeben(name, p)
