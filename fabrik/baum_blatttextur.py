"""Mythara Fabrik – Beispielbaum mit sehr wenigen Dreiecken, bei dem die Textur die Arbeit macht: kurzer dicker Stamm mit Wurzelanlauf (Rindentextur),
eine einzige große Krone aus einem abgerundeten Kegel (kachelnde Blatttextur, dunkle Unterseite). Etwa 75 Dreiecke, eigene Form und eigene Textur.
  <blender-python> fabrik/baum_blatttextur.py -- <ziel_ordner> [vorschau_ordner] [hoehe=4.0] [farbe=gruen|herbst]
Schreibt baum-blatt-01.glb (Textur eingebettet). Die Texturen werden mit PIL erzeugt (kachelnd, fester Seed)."""
import bpy, bmesh, sys, os, math, random
from mathutils import Vector
A = sys.argv[sys.argv.index("--") + 1:]; ZIEL = os.path.abspath(A[0]); VOR = os.path.abspath(A[1]) if len(A) > 1 and "=" not in A[1] else None
OPT = dict(a.split("=") for a in A if "=" in a); HOEHE = float(OPT.get("hoehe", 4.0)); FARBE = OPT.get("farbe", "gruen")
os.makedirs(ZIEL, exist_ok=True)

def texturen(ordner):
    from PIL import Image, ImageDraw
    pal = {"gruen": ("#2b4620", ["#37591f", "#456b28", "#557f31", "#678f3a", "#243c1a"]),
           "herbst": ("#4a3418", ["#8a5a1c", "#a46a20", "#6e4a18", "#b9822a", "#5a3c14"])}[FARBE]
    rnd = random.Random(5); N = 256; blatt = Image.new("RGB", (N, N), pal[0]); d = ImageDraw.Draw(blatt)
    for _ in range(900):
        x, y = rnd.uniform(0, N), rnd.uniform(0, N); l = rnd.uniform(7, 14); w = l * rnd.uniform(0.3, 0.45); a = rnd.uniform(0, math.pi)
        pts = [(l * math.cos(t) * math.cos(a) - w * math.sin(t) * math.sin(a), l * math.cos(t) * math.sin(a) + w * math.sin(t) * math.cos(a)) for t in [i * math.pi / 5 for i in range(10)]]
        c = rnd.choice(pal[1])
        for ox in (-N, 0, N):
            for oy in (-N, 0, N): d.polygon([(x + px + ox, y + py + oy) for px, py in pts], fill=c)
    blatt.save(os.path.join(ordner, "blatt.png"))
    rinde = Image.new("RGB", (128, 128), "#7a5b38"); d = ImageDraw.Draw(rinde)
    for _ in range(70):
        x = rnd.uniform(0, 128); h = rnd.uniform(30, 90); y = rnd.uniform(0, 128); c = rnd.choice(["#5f4528", "#6b4e2e", "#8a6a43", "#523a21"])
        for oy in (-128, 0, 128): d.line([(x, y + oy), (x + rnd.uniform(-3, 3), y + h + oy)], fill=c, width=rnd.choice([2, 3, 4]))
    rinde.save(os.path.join(ordner, "rinde.png"))

def material(name, bild, uv_rauh=0.95):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(bild); t.image.pack()
    m.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = uv_rauh; b.inputs["Metallic"].default_value = 0; return m

def gitter(bm, ringe):
    """ringe: Liste (z, [Radien je Ecke]) von unten nach oben; verbindet benachbarte Ringe mit Dreiecken, gibt die Eckenlisten zurück."""
    liste = []
    for z, rad in ringe:
        n = len(rad); liste.append([bm.verts.new((math.cos(2 * math.pi * i / n + 0.2) * r, math.sin(2 * math.pi * i / n + 0.2) * r, z)) for i, r in enumerate(rad)])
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

def bauen(tex):
    rnd = random.Random(3)
    m_blatt, m_rinde = material("laub", os.path.join(tex, "blatt.png")), material("rinde", os.path.join(tex, "rinde.png"))
    # Stamm: Wurzelanlauf als Stern (vier lange Wurzeln, vier kurze Ecken), dann ein kurzer dicker Stamm
    bm = bmesh.new(); gitter(bm, [(0.0, [0.62, 0.30, 0.55, 0.28, 0.60, 0.30, 0.52, 0.28]), (0.55, [0.26] * 8), (1.75, [0.22] * 8)])    # 32 Dreiecke
    st = objekt("stamm", bm, m_rinde); uv_wuerfel(st, 1.0)
    # Krone: abgerundeter Kegel (Rock hängt über), flacher Deckel; Unterseite als Fächer, dunkel durch Texturstreifen
    bm = bmesh.new(); r = gitter(bm, [(1.35, [1.55] * 7), (1.65, [1.70] * 7), (2.5, [1.45] * 7), (3.25, [0.85] * 7)])                       # 42 Dreiecke
    for ring in r:
        for v in ring: v.co += Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * 0.07
    oben = bm.verts.new((0, 0, 3.4))
    for i in range(7): bm.faces.new((r[-1][i], r[-1][(i + 1) % 7], oben))                                                                     # +7 Deckel
    unten = bm.verts.new((0, 0, 1.55))
    for i in range(7): bm.faces.new((r[0][(i + 1) % 7], r[0][i], unten))                                                                      # +7 Unterseite
    kr = objekt("krone", bm, m_blatt); uv_wuerfel(kr, 1.7)
    return "baum-blatt-01"

def ausgeben(name):
    objs = [o for o in bpy.data.objects if o.type == "MESH"]
    mx = max(max(Vector(c).z for c in o.bound_box) for o in objs); s = HOEHE / mx
    for o in objs: o.scale = (s, s, s)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    tris = sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)
    bpy.ops.export_scene.gltf(filepath=os.path.join(ZIEL, name + ".glb"), export_format="GLB", use_selection=True, export_yup=True, export_apply=True)
    print("GEBAUT", name, "Dreiecke", tris)
    if VOR:
        os.makedirs(VOR, exist_ok=True); sc = bpy.context.scene; sc.render.engine = "BLENDER_EEVEE"; sc.view_settings.view_transform = "Standard"
        sc.render.resolution_x = 600; sc.render.resolution_y = 420
        w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.70, 0.78, 0.86, 1)
        l = bpy.data.lights.new("s", "SUN"); l.energy = 3.0; lo = bpy.data.objects.new("s", l); bpy.context.collection.objects.link(lo); lo.rotation_euler = (0.9, 0.2, 0.6)
        g = bpy.data.objects.new("boden", bpy.data.meshes.new("boden")); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=7); bm.to_mesh(g.data)
        bpy.context.collection.objects.link(g); gm = bpy.data.materials.new("gras"); gm.use_nodes = True; gm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.18, 0.40, 0.10, 1); g.data.materials.append(gm)
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts: v.co = Vector((v.co.x * 0.5, v.co.y * 0.3, v.co.z * 1.8 + 0.9)) + Vector((2.6, -0.4, 0))
        objekt("mensch", bm, gm)
        c = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(co); sc.camera = co
        for k, (pos, ziel) in enumerate([((5.5, -7.0, 4.2), (0.3, 0, 1.7)), ((4.0, -3.6, 6.2), (0, 0, 1.8))]):
            co.location = pos; co.rotation_euler = (Vector(ziel) - co.location).to_track_quat("-Z", "Y").to_euler()
            sc.render.filepath = os.path.join(VOR, f"{name}_{k}.png"); bpy.ops.render.render(write_still=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
tex = os.path.join(ZIEL, "_texturen"); os.makedirs(tex, exist_ok=True); texturen(tex)
ausgeben(bauen(tex))
