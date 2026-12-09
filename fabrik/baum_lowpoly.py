"""Mythara Fabrik – Beispielbäume mit sehr wenigen Dreiecken (kantiger Stil der Spielwelt): Laubbaum (ca. 90) und Nadelbaum (ca. 60).
  <blender-python> fabrik/baum_lowpoly.py -- <ziel_ordner> [vorschau_ordner]
Schreibt baum-lowpoly-laub.glb und baum-lowpoly-nadel.glb (Stammfuß im Ursprung, 4 m hoch, flach schattiert, 3 Materialien statt Textur, Boden- und Deckflächen weggelassen)."""
import bpy, bmesh, sys, os, math, random
from mathutils import Vector
A = sys.argv[sys.argv.index("--") + 1:]; ZIEL = os.path.abspath(A[0]); VOR = os.path.abspath(A[1]) if len(A) > 1 else None
os.makedirs(ZIEL, exist_ok=True)

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)
def mat(name, hexf, rauh=0.9):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*lin(hexf), 1); b.inputs["Roughness"].default_value = rauh; b.inputs["Metallic"].default_value = 0; return m
def objekt(name, bm, material):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = False
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(material); return o

def kegel(bm, z0, z1, r0, r1, seiten, dreh=0.0):
    """Mantel eines (Stumpf-)Kegels, ohne Boden/Deckel; r1 = 0 → Spitze. Dreiecke: seiten (Spitze) bzw. 2·seiten (Stumpf)."""
    unten = [bm.verts.new((math.cos(dreh + 2 * math.pi * i / seiten) * r0, math.sin(dreh + 2 * math.pi * i / seiten) * r0, z0)) for i in range(seiten)]
    if r1 <= 0:
        spitze = bm.verts.new((0, 0, z1))
        for i in range(seiten): bm.faces.new((unten[i], unten[(i + 1) % seiten], spitze))
    else:
        oben = [bm.verts.new((math.cos(dreh + 2 * math.pi * i / seiten) * r1, math.sin(dreh + 2 * math.pi * i / seiten) * r1, z1)) for i in range(seiten)]
        for i in range(seiten):
            j = (i + 1) % seiten; bm.faces.new((unten[i], unten[j], oben[j])); bm.faces.new((unten[i], oben[j], oben[i]))

def blob(zentrum, r, h, rnd):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1.0)       # 20 Dreiecke
    for v in bm.verts:
        v.co.x *= r; v.co.y *= r; v.co.z *= h
        v.co += Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * 0.14 * r + Vector(zentrum)
    return bm

def laubbaum():
    rnd = random.Random(7)
    bm = bmesh.new(); kegel(bm, 0, 1.8, 0.22, 0.12, 6, 0.3); objekt("stamm", bm, mat("rinde", "#6b4a2b"))     # 12
    farben = [mat("laub_hell", "#7cbb45"), mat("laub", "#4e9a2e"), mat("laub_dunkel", "#2f7022")]
    for i, (z, r, h) in enumerate([((0.0, 0.0, 2.55), 1.15, 0.85), ((-0.75, 0.15, 2.15), 0.85, 0.65), ((0.7, -0.2, 2.2), 0.8, 0.6), ((0.1, 0.35, 3.15), 0.75, 0.6)]):
        objekt(f"krone{i}", blob(z, r, h, rnd), farben[i % 3])                                              # 4 × 20 = 80 → zus. 92
    return "baum-lowpoly-laub"

def eiche():
    """Baum im Stil der Bäume klassischer Online-Rollenspiele (Entwurf, eigene Form): breiter Wurzelanlauf, gegabelter Stamm mit sichtbaren Ästen,
    flache, breite Laubplatten (gedrückte Klumpen) in mattem Grün mit dunkler Unterseite, unregelmäßig und etwas schief. Etwa 150 Dreiecke."""
    rnd = random.Random(11); rinde = mat("rinde", "#6e5233")
    bm = bmesh.new(); kegel(bm, 0, 0.55, 0.50, 0.27, 7, 0.2); kegel(bm, 0.55, 2.3, 0.27, 0.15, 7, 0.2)                    # 28: Anlauf + Stamm
    for a, z0, z1, dx, dy in [(0.4, 1.5, 2.15, 0.75, 0.15), (2.7, 1.8, 2.5, -0.7, -0.25), (4.5, 2.1, 2.9, 0.1, 0.8)]:         # drei Äste: je 8
        s0 = bmesh.ops.create_cone(bm, cap_ends=False, segments=4, radius1=0.10, radius2=0.05, depth=1.0)
        vs = s0["verts"]
        for v in vs:
            t = v.co.z + 0.5; v.co = Vector((v.co.x * 1.0 + dx * t + 0.0, v.co.y + dy * t, z0 + (z1 - z0) * t))
    objekt("stamm", bm, rinde)
    hell, mitte, dunkel = mat("laub_hell", "#8aa83c"), mat("laub", "#62883a"), mat("laub_dunkel", "#3f6a2f")
    for i, (z, r, h, m) in enumerate([((0.0, 0.0, 3.25), 1.25, 0.5, hell), ((1.05, 0.15, 2.85), 0.95, 0.42, mitte), ((-1.0, -0.2, 3.0), 1.0, 0.45, mitte),
                                      ((0.1, 0.95, 2.85), 0.85, 0.40, dunkel), ((0.15, 0.1, 3.7), 0.7, 0.4, hell)]):
        objekt(f"laub{i}", blob(z, r, h, rnd), m)                                                                             # 5 × 20 = 100
    return "baum-lowpoly-eiche"

def nadelbaum():
    bm = bmesh.new(); kegel(bm, 0, 1.0, 0.18, 0.12, 6, 0.3); objekt("stamm", bm, mat("rinde", "#5b3f26"))      # 12
    t = [mat("nadel_hell", "#3f8a4a"), mat("nadel", "#2c6a39"), mat("nadel_dunkel", "#1f4f2c")]
    for i, (z0, z1, r) in enumerate([(0.7, 2.1, 1.25), (1.5, 2.9, 0.95), (2.3, 4.0, 0.65)]):
        bm = bmesh.new(); kegel(bm, z0, z1, r, 0, 8, i * 0.4); objekt(f"etage{i}", bm, t[i])                  # 3 × 8 = 24 → zus. 36 (+Stumpfstufe unten)
    bm = bmesh.new(); kegel(bm, 0.5, 1.2, 1.5, 1.05, 8, 0.2); objekt("schuerze", bm, t[2])                    # 16 → zus. 52
    return "baum-lowpoly-nadel"

def ausgeben(name):
    objs = [o for o in bpy.data.objects if o.type == "MESH"]
    mn = min(min(Vector(c).z for c in o.bound_box) for o in objs); mx = max(max(Vector(c).z for c in o.bound_box) for o in objs); s = 4.0 / (mx - mn)
    for o in objs: o.location.z -= mn; o.scale = (s, s, s); o.location *= s
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    tris = sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)
    bpy.ops.export_scene.gltf(filepath=os.path.join(ZIEL, name + ".glb"), export_format="GLB", use_selection=True, export_yup=True, export_apply=True)
    print("GEBAUT", name, "Dreiecke", tris)
    if VOR:
        os.makedirs(VOR, exist_ok=True); sc = bpy.context.scene; sc.render.engine = "BLENDER_EEVEE"; sc.view_settings.view_transform = "Standard"
        sc.render.resolution_x = 360; sc.render.resolution_y = 480
        w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.75, 0.82, 0.88, 1)
        l = bpy.data.lights.new("s", "SUN"); l.energy = 3.5; lo = bpy.data.objects.new("s", l); bpy.context.collection.objects.link(lo); lo.rotation_euler = (0.9, 0.2, 0.6)
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); [setattr(v, "co", Vector((v.co.x * 0.5, v.co.y * 0.3, v.co.z * 1.8 + 0.9)) + Vector((2.2, 0, 0))) for v in bm.verts]
        objekt("mensch", bm, mat("ref", "#b0a090"))          # Maßstab: 1,8 m großer Block neben dem Baum
        g = bpy.data.objects.new("boden", bpy.data.meshes.new("boden")); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=6); bm.to_mesh(g.data); bpy.context.collection.objects.link(g); g.data.materials.append(mat("gras", "#9bc27a"))
        c = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(co); sc.camera = co
        co.location = (4.6, -7.2, 2.6); co.rotation_euler = (Vector((0.6, 0, 1.9)) - co.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = os.path.join(VOR, name + ".png"); bpy.ops.render.render(write_still=True)

if "nur=eiche" in A:
    bpy.ops.wm.read_factory_settings(use_empty=True); ausgeben(eiche())
else:
    bpy.ops.wm.read_factory_settings(use_empty=True); ausgeben(laubbaum())
    bpy.ops.wm.read_factory_settings(use_empty=True); ausgeben(nadelbaum())
    bpy.ops.wm.read_factory_settings(use_empty=True); ausgeben(eiche())
