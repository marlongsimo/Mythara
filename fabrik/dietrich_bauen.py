"""Mythara Fabrik – Dietrich für die Gaunerei (Big Update, Säule B „Truhen knacken“), Werkzeug in Stufen wie Holzbeil und Spitzhacke.

  <blender-python> fabrik/dietrich_bauen.py -- <boden-ordner> <hand-ordner> [stufen=training,gewoehnlich,selten,episch]

boden-ordner/dietrich[.<stufe>].glb   wie die übrigen Utensilien (img/objekte3d/skilling/utensilien): Griffende im Ursprung, Spitze oben (+Y im glTF), 0,25 m lang;
                                      Stufe „selten“ ohne Zusatz (wie holzbeil.glb)
hand-ordner/Weapon_Lockpick_<Stufe>.glb  Quelle für fabrik/v4_waffen_neu.py (Einzelstück, Befestigung „hand“): Griffmitte im Ursprung, Spitze oben, Haken nach +X
Stufen (Farben wie die Seltenheiten im Spiel):
  training      Holzgriff, schlichter Hakendietrich aus grauem Eisen
  gewoehnlich   Eisengriff mit Ring, Hakendietrich
  selten        Messinggriff mit grünem Stein, Haken und Harke (zwei Spitzen)
  episch        dunkler Stahl, blau leuchtende Rille im Griff, Haken und Harke
"""
import math, os, sys
import bpy
from mathutils import Vector

a = sys.argv[sys.argv.index("--") + 1:]; BODEN, HAND = a[0], a[1]; opt = dict(x.split("=", 1) for x in a[2:] if "=" in x)
STUFEN = opt.get("stufen", "training,gewoehnlich,selten,episch").split(",")
NAME = {"training": "Training", "gewoehnlich": "Gewoehnlich", "selten": "Selten", "episch": "Episch", "legendaer": "Legendaer", "mythisch": "Mythisch"}

def mat(n, c, r=0.6, gl=0.0, leucht=0.0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; f = (*[(x / 255) ** 2.2 for x in c], 1)
    b.inputs["Base Color"].default_value = f; b.inputs["Roughness"].default_value = r; b.inputs["Metallic"].default_value = gl
    if leucht: b.inputs["Emission Color"].default_value = f; b.inputs["Emission Strength"].default_value = leucht
    return m
def klotz(ort, gr, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=ort, rotation=rot); o = bpy.context.object; o.scale = gr; o.data.materials.append(m); return o
def walze(ort, r, l, m, n=8, rot=(0, 0, 0), r1=None):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r1 is None else r1, depth=l, location=ort, rotation=rot); o = bpy.context.object; o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o
def ring(ort, r, d, m, rot=(0, math.pi / 2, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=d, location=ort, rotation=rot, major_segments=12, minor_segments=5); o = bpy.context.object; o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o

def haken(z0, L, m, x=0.0, y=0.0):
    """Hakendietrich: flacher Schaft, oben ein kurzer Haken nach +X"""
    klotz((x, y, z0 + L / 2), (0.006, 0.0025, L), m)
    klotz((x + 0.006, y, z0 + L - 0.004), (0.014, 0.0025, 0.006), m, (0, math.radians(-25), 0))
def harke(z0, L, m, x=0.0, y=0.0):
    """Harke: Schaft mit drei Zacken an der Spitze"""
    klotz((x, y, z0 + L / 2), (0.006, 0.0025, L), m)
    for k in range(3): klotz((x + 0.005, y, z0 + L - 0.006 - k * 0.012), (0.008, 0.0025, 0.005), m, (0, math.radians(-40), 0))

def bauen(stufe):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    EIS = mat("eisen", (120, 120, 126), 0.45, 0.8); HOLZ = mat("holz", (112, 74, 44), 0.8); MESS = mat("messing", (200, 156, 72), 0.35, 0.9)
    DUNKEL = mat("stahl_dunkel", (52, 56, 66), 0.35, 0.9); GRUEN = mat("stein_gruen", (60, 190, 90), 0.2, 0.0, 0.6); BLAU = mat("rune_blau", (90, 130, 255), 0.2, 0.0, 2.0)
    G = 0.10                                                                                             # Grifflänge
    if stufe == "training":
        walze((0, 0, G / 2), 0.012, G, HOLZ, 8, r1=0.010); walze((0, 0, G + 0.004), 0.008, 0.008, EIS, 8)
        haken(G + 0.008, 0.13, EIS)
    elif stufe == "gewoehnlich":
        walze((0, 0, G / 2 + 0.01), 0.010, G - 0.02, EIS, 8); ring((0, 0, -0.008), 0.016, 0.0035, EIS)
        for z in (0.03, 0.06): walze((0, 0, z), 0.0115, 0.006, EIS, 8)
        haken(G, 0.14, EIS)
    elif stufe == "selten":
        walze((0, 0, G / 2 + 0.01), 0.011, G - 0.02, MESS, 8); ring((0, 0, -0.008), 0.017, 0.0035, MESS)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.008, location=(0, -0.011, 0.05)); bpy.context.object.data.materials.append(GRUEN)
        haken(G, 0.14, EIS, x=-0.004); harke(G, 0.12, EIS, x=0.005)
    else:                                                                                                 # episch
        walze((0, 0, G / 2 + 0.01), 0.011, G - 0.02, DUNKEL, 8); ring((0, 0, -0.008), 0.017, 0.0035, DUNKEL)
        klotz((0, -0.0105, G / 2 + 0.01), (0.003, 0.002, G - 0.035), BLAU)                             # Rune/Rille leuchtet blau
        haken(G, 0.15, DUNKEL, x=-0.004); harke(G, 0.13, DUNKEL, x=0.005); klotz((0, 0, G + 0.003), (0.02, 0.006, 0.006), BLAU)
    objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o = bpy.context.object; o.name = "dietrich"
    for p in o.data.polygons: p.use_smooth = False
    os.makedirs(BODEN, exist_ok=True); os.makedirs(HAND, exist_ok=True)
    b = os.path.join(BODEN, "dietrich" + ("" if stufe == "selten" else "." + stufe) + ".glb")
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(b), export_format="GLB", use_selection=True, export_yup=True)
    for v in o.data.vertices: v.co.z -= 0.05                                                             # Hand: Griffmitte in den Ursprung
    h = os.path.join(HAND, "Weapon_Lockpick_" + NAME[stufe] + ".glb")
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(h), export_format="GLB", use_selection=True, export_yup=True)
    o.data.calc_loop_triangles(); print("Dietrich:", stufe, len(o.data.loop_triangles), "Dreiecke →", b, h)

for s in STUFEN: bauen(s)
