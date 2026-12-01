"""Mythara Fabrik – Todeshaufen (A3, doku/konzepte/tod.md): die Habseligkeiten eines Gefallenen an der Todesstelle.
Ein verschnürtes Stoffbündel (≈ 0,45 m breit), daneben ein Beutel, ein angelehnter Rundschild und ein Schwert, das schräg dahinter steckt,
und ein kleiner Splitter, der schräg im Bündel steckt und türkis leuchtet (das Splitter-Leuchten). Kein Grabstein, kein Kreuz.

  <blender-python> fabrik/todeshaufen.py -- <ziel.glb>
Ausgabe: eine glb ohne Skelett (Ursprung Mitte unten, Vorderseite -y); wenige Flächen. Danach realtime/werkzeug/modelle_komprimieren.mjs.
Das Leuchten ist Emission im Material des Splitters (glTF emissive); ein Pulsieren kann das Spiel selbst machen.
"""
import math, os, random, sys
import bpy, bmesh
from mathutils import Euler, Vector

ZIEL = sys.argv[sys.argv.index("--") + 1]; random.seed(9)
bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n, c, r=0.85, metall=0.0, leucht=0.0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; f = (*[(x / 255) ** 2.2 for x in c], 1)
    b.inputs["Base Color"].default_value = f; b.inputs["Roughness"].default_value = r; b.inputs["Metallic"].default_value = metall
    if leucht: b.inputs["Emission Color"].default_value = f; b.inputs["Emission Strength"].default_value = leucht
    return m
STOFF, STRICK, LEDER, HOLZ = mat("stoff", (92, 70, 54)), mat("strick", (150, 118, 72)), mat("leder", (110, 72, 40)), mat("holz", (120, 84, 48))
EISEN, MESSING = mat("eisen", (150, 152, 158), 0.4, 0.9), mat("messing", (196, 150, 70), 0.35, 0.9)
SPLITTER = mat("splitter", (80, 230, 230), 0.15, 0.0, 4.0)
def netz(bm, m, name, ort=(0, 0, 0), dreh=(0, 0, 0), gross=(1, 1, 1)):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.location = ort; o.rotation_euler = Euler([math.radians(x) for x in dreh]); o.scale = gross; o.data.materials.append(m); return o
def kugel(r, u=14, v=9): bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r); return bm
def kegel(r1, r2, h, n=10): bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r1, radius2=r2, depth=h); return bm
def kiste(x, y, z): bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, "co", Vector((v.co.x * x, v.co.y * y, v.co.z * z))) for v in bm.verts]; return bm
# Bündel: plattgedrückte Kugel mit Falten, oben zu einem Knoten zusammengerafft
bm = kugel(0.2, 18, 11)
for v in bm.verts:
    z = v.co.z / 0.2; w = math.atan2(v.co.y, v.co.x)
    eng = 1.0 - 0.62 * max(0.0, z - 0.35) / 0.65; falte = 1 + 0.07 * math.sin(7 * w + 4 * z) * (1 - abs(z)) + 0.03 * math.sin(13 * w)
    v.co.x *= 1.1 * eng * falte; v.co.y *= 0.95 * eng * falte; v.co.z = max(-0.15, v.co.z) * 1.05 + 0.16
netz(bm, STOFF, "buendel")
netz(kugel(0.05, 10, 6), STOFF, "knoten", (0, 0, 0.385), gross=(1.2, 1, 0.8))
for k, a in enumerate((-35, 30, 160)):                                                             # Zipfel des Knotens
    netz(kegel(0.035, 0.004, 0.11, 8), STOFF, "zipfel", (0.045 * math.cos(math.radians(a)), 0.045 * math.sin(math.radians(a)), 0.425), (0, 50 - 20 * k, a))
netz(kegel(0.068, 0.068, 0.025, 14), STRICK, "strick", (0, 0, 0.345))                                 # Strick um den Hals
netz(kegel(0.203, 0.203, 0.022, 24), STRICK, "strick2", (0, 0, 0.17), gross=(1.1, 0.95, 1))          # Strick um den Bauch
# Habseligkeiten: Schildrand hinten links, Schwertgriff rechts, Beutel vorn rechts
netz(kegel(0.13, 0.13, 0.025, 18), HOLZ, "schild", (-0.17, 0.16, 0.15), (68, 0, 25)); netz(kegel(0.134, 0.134, 0.012, 18), EISEN, "schildrand", (-0.17, 0.16, 0.15), (68, 0, 25), (1, 1, 1.6))
netz(kegel(0.035, 0.035, 0.035, 10), MESSING, "buckel", (-0.178, 0.145, 0.165), (68, 0, 25))
# Schwert schräg hinter dem Bündel: Klinge, Parierstange, Griff, Knauf (entlang einer Achse)
ach = Vector((0.55, 0.15, 0.82)).normalized(); fuss = Vector((0.02, 0.1, 0.02)); q = ach.to_track_quat("Z", "Y")
def entlang(bm, m, name, t):
    o = netz(bm, m, name, fuss + ach * t); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = q; return o
entlang(kiste(0.045, 0.008, 0.34), EISEN, "klinge", 0.17); entlang(kiste(0.13, 0.025, 0.022), MESSING, "parier", 0.35)
entlang(kegel(0.014, 0.014, 0.09, 8), LEDER, "griff", 0.405); entlang(kugel(0.024, 8, 6), MESSING, "knauf", 0.46)
bm = kugel(0.09, 12, 8)
for v in bm.verts: v.co.z = max(v.co.z, -0.06) * (1.25 if v.co.z > 0 else 1)
netz(bm, LEDER, "beutel", (0.15, -0.2, 0.07)); netz(kegel(0.035, 0.03, 0.04, 8), STRICK, "beutelband", (0.15, -0.2, 0.17))
# Splitter: schlanker, sechskantiger Kristall, schräg im Bündel, mit weichem Schein um die Spitze
bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=0.04, radius2=0.0, depth=0.24)
for v in bm.verts:
    if v.co.z < -0.09: v.co.z -= 0.03                                                              # unten stumpf
netz(bm, SPLITTER, "splitter", (-0.07, -0.1, 0.38), (-25, 18, 15))
bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=0.02, radius2=0.0, depth=0.1); netz(bm, SPLITTER, "splitter2", (-0.02, -0.12, 0.3), (-40, -10, 40))
for o in bpy.data.objects: o.select_set(True)
bpy.context.view_layer.objects.active = bpy.data.objects["buendel"]; bpy.ops.object.shade_smooth()
for n in ("splitter", "splitter2", "schild", "schildrand", "klinge", "parier"): bpy.data.objects[n].data.polygons.foreach_set("use_smooth", [False] * len(bpy.data.objects[n].data.polygons))
bpy.ops.object.join(); o = bpy.context.object; o.name = "todeshaufen"
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
z0 = min(v.co.z for v in o.data.vertices)
for v in o.data.vertices: v.co.z -= z0
os.makedirs(os.path.dirname(os.path.abspath(ZIEL)), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(ZIEL), export_format="GLB", use_selection=False)
print(f"todeshaufen: {len(o.data.polygons)} Flächen, Höhe {max(v.co.z for v in o.data.vertices):.2f} m · {os.path.getsize(ZIEL) // 1024} KB")
