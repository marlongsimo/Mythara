"""Mythara Fabrik – Truhen für die Gaunerei (Big Update, Säule B „Truhen knacken“, doku/konzepte/big-update/trickserei.md 4.2), Etappe 4a.

  <blender-python> fabrik/truhen.py -- <art|alle> <zielordner>      → <zielordner>/<art>.glb (geschlossen) und <art>_offen.glb

Maßstab 1 = 1 m, Ursprung Mitte Boden, vorn (Schloss) = -y. Der Deckel hängt hinten oben am Scharnier; „offen“ = Deckel 105° zurückgeklappt,
innen sieht man den Inhalt. Sparsam (wenige hundert Dreiecke), Farben je Material, Leuchten nur bei Splittern.
  holzkiste            Bretterkiste mit Strickgriffen (Stufe 1)
  beschlagene_truhe    Holztruhe mit Eisenbändern, gewölbtem Deckel und Schlossblech (Stufe 10)
  fischerkiste         verwitterte Kiste, Netz darübergelegt, Korkschwimmer, Tau (Stufe 15)
  eisentruhe           ganz aus Eisen, Nieten, Vorhängeschloss (Stufe 20)
  kassette             kleine verzierte Kassette mit Messingecken und Schlüsselloch (Stufe 30)
  gnomenkiste          Gnomen-Truhe: Holz mit Messing, gewölbter Kapuzendeckel, violette Splitter (Stufe 40–55)
"""
import math, os, random, sys
import bpy
from mathutils import Vector, Matrix

a_ = sys.argv[sys.argv.index("--") + 1:]; WAS, ORDNER = a_[0], a_[1]
ALLE = ["holzkiste", "beschlagene_truhe", "fischerkiste", "eisentruhe", "kassette", "gnomenkiste"]

def mat(n, c, r=0.85, gl=0.0, leucht=0.0):
    m = bpy.data.materials.get(n)
    if m: return m
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; f = (*[(x / 255) ** 2.2 for x in c], 1)
    b.inputs["Base Color"].default_value = f; b.inputs["Roughness"].default_value = r; b.inputs["Metallic"].default_value = gl
    if leucht: b.inputs["Emission Color"].default_value = f; b.inputs["Emission Strength"].default_value = leucht
    return m
def farben():
    global HOLZ, HOLZ2, HOLZG, EIS, EIS2, MESS, GOLD, DUNKEL, STROH, SEIL, NETZ, KORK, KRIST, BROT, STOFF
    HOLZ = mat("holz", (128, 88, 52)); HOLZ2 = mat("holz_dunkel", (88, 60, 38)); HOLZG = mat("holz_grau", (120, 116, 104)); EIS = mat("eisen", (78, 76, 82), 0.5, 0.6)
    EIS2 = mat("eisen_hell", (120, 118, 124), 0.45, 0.7); MESS = mat("messing", (196, 152, 70), 0.35, 0.8); GOLD = mat("gold", (232, 186, 74), 0.3, 0.9)
    DUNKEL = mat("innen", (32, 26, 22), 1.0); STROH = mat("stroh", (184, 156, 92)); SEIL = mat("seil", (156, 132, 92)); NETZ = mat("netz", (92, 104, 96))
    KORK = mat("kork", (196, 150, 96)); KRIST = mat("splitter", (180, 70, 225), 0.2, 0, 1.0); BROT = mat("brot", (176, 118, 58)); STOFF = mat("stoff", (128, 40, 36))

TEILE = []                                                                                           # (objekt, ist_deckel)
def neu(o, m, deckel=False): o.data.materials.append(m); TEILE.append((o, deckel)); return o
def klotz(ort, gr, m, rot=(0, 0, 0), deckel=False):
    bpy.ops.mesh.primitive_cube_add(size=1, location=ort, rotation=rot); o = bpy.context.object; o.scale = gr; return neu(o, m, deckel)
def walze(ort, r, l, m, n=8, achse="x", deckel=False, halb=False, sk=(1, 1, 1)):
    rot = (0, math.pi / 2, 0) if achse == "x" else (math.pi / 2, 0, 0) if achse == "y" else (0, 0, 0)
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=l, location=ort, rotation=rot); o = bpy.context.object; o.scale = sk
    if halb:                                                                                         # untere Hälfte weg (gewölbter Deckel)
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="DESELECT"); bpy.ops.object.mode_set(mode="OBJECT")
        mw = o.matrix_world
        for v in o.data.vertices: v.select = (mw @ v.co).z < ort[2] - 1e-4
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.delete(type="VERT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.edge_face_add(); bpy.ops.object.mode_set(mode="OBJECT")
    return neu(o, m, deckel)
def kugel(ort, r, m, n=6, sk=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n, ring_count=max(3, n // 2), radius=r, location=ort); o = bpy.context.object; o.scale = sk; return neu(o, m)
def splitter(ort, h, m=None, kipp=(0, 0)):
    bpy.ops.mesh.primitive_cone_add(vertices=5, radius1=h * 0.22, radius2=0, depth=h, location=ort, rotation=(kipp[0], kipp[1], random.uniform(0, 3))); return neu(bpy.context.object, m or KRIST)
def w(s): return random.uniform(-s, s)

def kasten(B, T, H, m, wand=0.05, innen=True):
    """offener Kasten (Boden, 4 Wände), innen dunkel – Deckel kommt extra"""
    klotz((0, 0, 0.04), (B, T, 0.08), m)
    for sy in (-1, 1): klotz((0, sy * (T / 2 - wand / 2), H / 2), (B, wand, H), m)
    for sx in (-1, 1): klotz((sx * (B / 2 - wand / 2), 0, H / 2), (wand, T - 2 * wand, H), m)
    if innen: klotz((0, 0, 0.085), (B - 2 * wand, T - 2 * wand, 0.01), DUNKEL)
def inhalt_muenzen(B, T, H, n=7):
    """Polster, darauf ein Goldhaufen mit einzelnen Münzen – Oberkante knapp unter dem Rand"""
    klotz((0, 0, H * 0.33), (B * 0.85, T * 0.8, H * 0.56), STOFF)
    kugel((0, 0.02, H * 0.62), 0.5, GOLD, 8, (B * 0.32, T * 0.3, H * 0.22))
    for i in range(n): walze((w(B * 0.3), w(T * 0.22), H * 0.78 + w(0.02)), 0.035, 0.008, GOLD, 8, "z").rotation_euler = (w(0.5), w(0.5), 0)

def b_holzkiste(offen):
    B, T, H = 0.9, 0.6, 0.5
    for k in range(3): klotz((0, -T / 2 + 0.01, 0.09 + k * 0.16), (B + 0.01, 0.03, 0.14), HOLZ if k % 2 else HOLZ2)   # Bretter vorn
    kasten(B, T, H, HOLZ)
    for sx in (-1, 1): klotz((sx * (B / 2 - 0.04), -T / 2 - 0.005, H / 2), (0.07, 0.03, H), HOLZ2)                    # Eckleisten
    for sx in (-1, 1): walze((sx * (B / 2 + 0.02), 0, H * 0.7), 0.06, 0.02, SEIL, 8, "x")                              # Strickgriffe
    if offen:
        klotz((0, 0, H * 0.35), (B * 0.85, T * 0.8, H * 0.6), STROH); kugel((0.15, 0.02, H * 0.68), 0.09, BROT, 6, (1.4, 1, 0.7)); kugel((-0.2, -0.06, H * 0.67), 0.06, BROT, 6)
        inhalt_muenzen(B, T, H * 1.15, 4)
    deckel_flach(B, T, H, [HOLZ, HOLZ2, HOLZ], 0.05)

def deckel_flach(B, T, H, mats, d):
    n = len(mats)
    for i, m in enumerate(mats): klotz((0, -T / 2 + T * (i + 0.5) / n, H + d / 2), (B + 0.03, T / n - 0.008, d), m, deckel=True)
def b_beschlagene_truhe(offen):
    B, T, H = 0.95, 0.6, 0.48
    kasten(B, T, H, HOLZ)
    for x in (-0.33, 0.33):                                                                            # Eisenbänder um den Kasten
        klotz((x, -T / 2 - 0.01, H / 2), (0.06, 0.02, H), EIS); klotz((x, T / 2 + 0.01, H / 2), (0.06, 0.02, H), EIS)
    for sx in (-1, 1):
        for sy in (-1, 1): klotz((sx * (B / 2), sy * (T / 2), H / 2), (0.05, 0.05, H + 0.02), EIS)
    klotz((0, -T / 2 - 0.02, H - 0.08), (0.14, 0.02, 0.16), EIS2); klotz((0, -T / 2 - 0.032, H - 0.1), (0.02, 0.01, 0.05), DUNKEL)   # Schlossblech
    if offen: inhalt_muenzen(B, T, H)
    walze((0, 0, H), T / 2, B, HOLZ2, 10, "x", deckel=True, halb=True)                               # gewölbter Deckel
    for x in (-0.33, 0.33): walze((x, 0, H), T / 2 + 0.012, 0.06, EIS, 10, "x", deckel=True, halb=True)
def b_fischerkiste(offen):
    B, T, H = 0.85, 0.55, 0.45; random.seed(4)
    kasten(B, T, H, HOLZG)
    for k in range(3): klotz((w(0.01), -T / 2 - 0.006, 0.08 + k * 0.15), (B, 0.02, 0.12), HOLZG if k % 2 else HOLZ2)
    for sx in (-1, 1): walze((sx * (B / 2 + 0.02), 0, H * 0.65), 0.05, 0.025, SEIL, 8, "x")
    if offen:
        klotz((0, 0, H * 0.35), (B * 0.85, T * 0.8, H * 0.55), NETZ)
        for i in range(3): kugel((w(0.25), w(0.12), H * 0.66), 0.05, KORK, 6, (1.4, 1, 1))
        inhalt_muenzen(B, T, H * 1.1, 3)
    deckel_flach(B, T, H, [HOLZG, HOLZ2, HOLZG], 0.045)
    klotz((0.05, -0.05, H + 0.06), (B * 0.7, T * 0.9, 0.012), NETZ, (0.05, 0.08, 0.1), deckel=True)            # Netz über dem Deckel
    for i, x in enumerate((-0.25, 0.08, 0.3)): kugel((x, -T / 2 + 0.05, H + 0.07), 0.05, KORK, 6, (1.4, 1, 1)).location.z += 0
    for o, _ in TEILE[-3:]: TEILE[TEILE.index((o, False))] = (o, True)                                # Schwimmer liegen auf dem Deckel
    walze((B / 2 - 0.1, T / 2 - 0.12, H + 0.07), 0.08, 0.05, SEIL, 10, "z", deckel=True)                  # Taurolle
def b_eisentruhe(offen):
    B, T, H = 0.9, 0.58, 0.5
    kasten(B, T, H, EIS, 0.04)
    for x in (-0.3, 0.0, 0.3): klotz((x, -T / 2 - 0.01, H / 2), (0.05, 0.02, H), EIS2)
    for x in (-0.42, 0.42):
        for z in (0.1, 0.4): kugel((x, -T / 2 - 0.02, z), 0.018, EIS2, 6)                              # Nieten
    klotz((0, -T / 2 - 0.05, H - 0.12), (0.13, 0.04, 0.12), MESS); walze((0, -T / 2 - 0.05, H - 0.03), 0.045, 0.02, EIS2, 8, "y")   # Vorhängeschloss
    if offen: inhalt_muenzen(B, T, H, 9)
    klotz((0, 0, H + 0.04), (B + 0.04, T + 0.04, 0.08), EIS, deckel=True); klotz((0, 0, H + 0.1), (B - 0.1, T - 0.1, 0.05), EIS2, deckel=True)
def b_kassette(offen):
    B, T, H = 0.5, 0.34, 0.22
    kasten(B, T, H, HOLZ2, 0.03)
    for sx in (-1, 1):
        for sy in (-1, 1): klotz((sx * B / 2, sy * T / 2, H / 2), (0.04, 0.04, H + 0.01), MESS)
    klotz((0, -T / 2 - 0.01, H * 0.6), (0.08, 0.015, 0.08), MESS); klotz((0, -T / 2 - 0.02, H * 0.58), (0.012, 0.01, 0.03), DUNKEL)
    if offen:
        klotz((0, 0, H * 0.4), (B * 0.85, T * 0.8, H * 0.6), STOFF)
        for i in range(3): kugel((w(0.12), w(0.06), H * 0.75), 0.02, KRIST, 5)                         # Seelenstaub (Splitterbinden)
        walze((0.08, 0.02, H * 0.72), 0.04, 0.012, GOLD, 10, "z")
    klotz((0, 0, H + 0.025), (B + 0.02, T + 0.02, 0.05), HOLZ2, deckel=True); klotz((0, 0, H + 0.055), (B - 0.08, T - 0.08, 0.02), MESS, deckel=True)
def b_gnomenkiste(offen):
    B, T, H = 0.85, 0.55, 0.42; random.seed(9)
    kasten(B, T, H, HOLZ)
    for sx in (-1, 1):
        for sy in (-1, 1): klotz((sx * B / 2, sy * T / 2, H / 2), (0.05, 0.05, H + 0.01), MESS)
    klotz((0, -T / 2 - 0.005, 0.06), (B, 0.02, 0.05), MESS)
    klotz((0, -T / 2 - 0.02, H * 0.55), (0.2, 0.02, 0.14), MESS); splitter((0, -T / 2 - 0.06, H * 0.52), 0.16, KRIST, (math.pi / 2, 0))   # Kristall im Schlossblech
    for x in (-0.28, 0.28): splitter((x, -T / 2 - 0.03, H * 0.55), 0.13, KRIST, (math.pi / 2, 0))
    if offen:
        klotz((0, 0, H * 0.4), (B * 0.85, T * 0.8, H * 0.6), STOFF)
        for i in range(6): splitter((w(0.3), w(0.15), H * 0.68), random.uniform(0.12, 0.2), KRIST, (w(0.5), w(0.5)))
        inhalt_muenzen(B, T, H * 1.25, 5)
    walze((0, 0, H), T / 2, B, HOLZ2, 10, "x", deckel=True, halb=True, sk=(1, 1, 1))                   # Kapuzendeckel: gewölbt, oben ein Splitter
    for x in (-0.38, 0.38): walze((x, 0, H), T / 2 + 0.012, 0.05, MESS, 10, "x", deckel=True, halb=True)
    s_ = splitter((0, 0, H + T / 2 + 0.08), 0.24, KRIST); TEILE[-1] = (s_, True)

def bauen(art, offen, ziel):
    bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(sum(map(ord, art))); farben(); TEILE.clear()
    globals()["b_" + art](offen)
    # Deckel: Scharnier hinten oben, offen um 105° zurückklappen
    deckel = [o for o, d in TEILE if d]
    if offen and deckel:
        bpy.context.view_layer.update()
        hy = max((o.matrix_world @ Vector(c)).y for o in deckel for c in o.bound_box); hz = min((o.matrix_world @ Vector(c)).z for o in deckel for c in o.bound_box)
        M = Matrix.Translation((0, hy, hz)) @ Matrix.Rotation(math.radians(-105), 4, "X") @ Matrix.Translation((0, -hy, -hz))
        for o in deckel: o.matrix_world = M @ o.matrix_world
    objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o = bpy.context.object; o.name = art + ("_offen" if offen else "")
    for p in o.data.polygons: p.use_smooth = False
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(ziel), export_format="GLB", use_selection=True)
    o.data.calc_loop_triangles(); return len(o.data.loop_triangles)

os.makedirs(ORDNER, exist_ok=True)
for art in (ALLE if WAS == "alle" else WAS.split(",")):
    for offen in (False, True):
        n = art + ("_offen" if offen else ""); print("Objekt:", n, bauen(art, offen, os.path.join(ORDNER, n + ".glb")), "Dreiecke")
