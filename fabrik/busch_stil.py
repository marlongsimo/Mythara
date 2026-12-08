"""Mythara Fabrik – kantige Büsche (Stil der Spielwelt) als 3D-Spieldatei: stil_busch_01 (drei Laubballen) und stil_busch_02 (zwei Ballen mit roten Beeren).
  <blender-python> fabrik/busch_stil.py -- <ziel_ordner> [vorschau_ordner]
Schreibt busch-stil-01.glb und busch-stil-02.glb (Fuß im Ursprung, ca. 0,9 m hoch, flach schattiert, ein paar Materialien statt Textur, Dreiecke unter 700).
Zufallszahlen fest (Seed), damit die Büsche bei jedem Lauf gleich aussehen."""
import bpy, bmesh, sys, os, math, random
from mathutils import Vector
A = sys.argv[sys.argv.index("--") + 1:]; ZIEL = os.path.abspath(A[0]); VOR = os.path.abspath(A[1]) if len(A) > 1 else None
os.makedirs(ZIEL, exist_ok=True)

def lin(h):
    """#rrggbb (sRGB, wie im 2D-Bild) → lineare Farbe für Blender/glTF"""
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)

def mat(name, rgb, rauh=0.9):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1); b.inputs["Roughness"].default_value = rauh; b.inputs["Metallic"].default_value = 0
    return m

def ballen(zentrum, radius, hoehe, rnd, stufe=2, rauschen=0.14):
    """Kantiger Laubballen: Ikosphäre, unten abgeflacht, Ecken zufällig verschoben, flach schattiert."""
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=stufe, radius=1.0)
    for v in bm.verts:
        v.co.x *= radius; v.co.y *= radius; v.co.z *= hoehe
        v.co += Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))) * rauschen * radius
        if v.co.z < -hoehe * 0.35: v.co.z = -hoehe * 0.35 + (v.co.z + hoehe * 0.35) * 0.15
        v.co += Vector(zentrum)
    return bm

def beere(pos, r):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r)
    for v in bm.verts: v.co += Vector(pos)
    return bm

def objekt(name, bm, material, glatt=False):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = glatt
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(material); return o

def aufraeumen():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)

def hell(rgb, f): return tuple(min(1, c * f) for c in rgb)
GRUEN = lin("#4e9a2e"); DUNKEL = lin("#2b6a1f"); HELLGRUEN = lin("#78b944")

def busch01():
    rnd = random.Random(101); aufraeumen()
    ms = [mat("laub_hell", HELLGRUEN), mat("laub", GRUEN), mat("laub_dunkel", DUNKEL)]
    # drei Ballen: zwei vorn, einer hinten und höher – wie im 2D-Bild
    for i, (z, r, h) in enumerate([((-0.28, 0.0, 0.34), 0.42, 0.36), ((0.30, -0.05, 0.30), 0.38, 0.32), ((0.02, 0.22, 0.46), 0.40, 0.38)]):
        objekt(f"ballen{i}", ballen(z, r, h, rnd), ms[i % 3])
    return "busch-stil-01"

def busch02():
    rnd = random.Random(202); aufraeumen()
    ms = [mat("laub", GRUEN), mat("laub_dunkel", hell(DUNKEL, 1.4))]
    beer = mat("beere", lin("#c81818"), 0.45)
    zentren = [((-0.30, 0.0, 0.34), 0.48, 0.38), ((0.32, 0.02, 0.32), 0.44, 0.34)]
    for i, (z, r, h) in enumerate(zentren): objekt(f"ballen{i}", ballen(z, r, h, rnd), ms[i % 2])
    # Beeren auf der Oberfläche, vorwiegend vorn und oben
    bm = bmesh.new(); n = 0
    while n < 16:
        z, r, h = zentren[rnd.randrange(2)]
        a = rnd.uniform(-2.6, -0.5); b = rnd.uniform(0.15, 1.05)
        p = (z[0] + math.cos(a) * math.sin(b) * r * 1.02, z[1] + math.sin(a) * math.sin(b) * r * 1.02, z[2] + math.cos(b) * h * 1.02)
        if p[1] > 0.05: continue
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.045)
        for v in list(bm.verts)[-12:]: v.co += Vector(p)
        n += 1
    objekt("beeren", bm, beer)
    return "busch-stil-02"

def ausgeben(name, hoehe_soll=0.9):
    objs = [o for o in bpy.data.objects if o.type == "MESH"]
    mn = min(min((o.matrix_world @ Vector(c)).z for c in o.bound_box) for o in objs); mx = max(max((o.matrix_world @ Vector(c)).z for c in o.bound_box) for o in objs)
    for o in objs: o.location.z -= mn
    s = hoehe_soll / (mx - mn)
    for o in objs: o.scale = (s, s, s); o.location *= s
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    tris = sum(len(o.data.polygons) * (1 if len(o.data.polygons[0].vertices) == 3 else 2) for o in objs)
    bpy.ops.export_scene.gltf(filepath=os.path.join(ZIEL, name + ".glb"), export_format="GLB", use_selection=True, export_yup=True, export_apply=True)
    print("GEBAUT", name, "Dreiecke", tris)
    if VOR:
        os.makedirs(VOR, exist_ok=True); sc = bpy.context.scene; sc.render.engine = "BLENDER_EEVEE"; sc.view_settings.view_transform = "Standard"; sc.render.resolution_x = 420; sc.render.resolution_y = 320
        w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.75, 0.82, 0.70, 1)
        l = bpy.data.lights.new("s", "SUN"); l.energy = 3.5; lo = bpy.data.objects.new("s", l); bpy.context.collection.objects.link(lo); lo.rotation_euler = (0.9, 0.2, 0.6)
        c = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(co); sc.camera = co
        for k, ang in enumerate((0.0, 0.9)):
            co.location = (math.sin(ang) * 3.4, -math.cos(ang) * 3.4, 1.5); co.rotation_euler = (Vector((0, 0, 0.4)) - co.location).to_track_quat("-Z", "Y").to_euler()
            sc.render.filepath = os.path.join(VOR, f"{name}_{k}.png"); bpy.ops.render.render(write_still=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
ausgeben(busch01()); bpy.ops.wm.read_factory_settings(use_empty=True)
ausgeben(busch02())
