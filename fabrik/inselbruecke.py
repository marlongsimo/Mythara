"""Mythara Fabrik – die eingestürzte Steinbrücke zur unerreichbaren Insel östlich der Glutsande (Wunsch des Nutzers 09.12.).
Edler heller Stein aus besseren Zeiten, verwittert und bemoost; Zeichen der Wacht (Turm über drei Wellen) auf verblasstem Blau.

  <blender-python> fabrik/inselbruecke.py -- <art|alle> <zielordner>        → <zielordner>/<art>.glb

Maßstab 1 = 1 m. Die Brücke läuft entlang +x (Festland im Westen, Insel im Osten). z = 0 ist der Boden am Festland bzw. die Wasserlinie;
die Fahrbahn liegt auf 3,0 m. Pfeiler reichen bis 3 m unter z = 0 (Wassertiefe), Ursprung jeweils Mitte, Boden.
  kopf          Brückenkopf am Festland: Plattform 6 × 6 m (x = -3 … 3), Treppe nach Westen hinab, zwei Pfeiler mit Wächterstatuen am Ostrand
  bogen         Bogenstück 4,5 m (x = -2,25 … 2,25), Fahrbahn 3,2 m breit, Geländer mit Balustern, je ein halber Pfeiler an den Enden – kachelbar
  bruch         Bogenstück, das nach gut 4 m abbricht: zackige Kante, herabhängende Steine, zerbrochenes Geländer (Anschluss wie bogen bei x = -2,25)
  truemmer_a    halb versunkener Pfeiler mit Bogenansatz, schräg gekippt (in Linie Richtung Insel setzen)
  truemmer_b    gestürztes Bogenstück, das schräg aus dem Wasser ragt, mit Brocken
  kopf_insel    Rest des Brückenkopfs am Inselufer: Plattform, ein stehender Pfeiler mit Statue, ein gebrochener, Bogenansatz nach Westen
"""
import math, os, random, sys
import bpy
from mathutils import Vector

a_ = sys.argv[sys.argv.index("--") + 1:]; WAS, ORDNER = a_[0], a_[1]
ALLE = ["kopf", "bogen", "bruch", "truemmer_a", "truemmer_b", "kopf_insel"]
FB = 3.0; BR = 1.6; L = 4.5                                                                       # Fahrbahnhöhe, halbe Breite, Stücklänge

def mat(n, c, r=0.85, gl=0.0, leucht=0.0):
    m = bpy.data.materials.get(n)
    if m: return m
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; f = (*[(x / 255) ** 2.2 for x in c], 1)
    b.inputs["Base Color"].default_value = f; b.inputs["Roughness"].default_value = r; b.inputs["Metallic"].default_value = gl
    if leucht: b.inputs["Emission Color"].default_value = f; b.inputs["Emission Strength"].default_value = leucht
    return m
def farben():
    global STEIN, STEIN2, STEIN3, MOOS, BLAU, GOLD, DUNKEL
    STEIN = mat("stein_hell", (214, 204, 182), 0.9); STEIN2 = mat("stein_kante", (186, 174, 150), 0.9); STEIN3 = mat("stein_alt", (150, 142, 126), 0.95)
    MOOS = mat("moos", (92, 112, 64), 1.0); BLAU = mat("wacht_blau", (66, 92, 120), 0.8); GOLD = mat("wacht_gold", (196, 164, 98), 0.5, 0.4); DUNKEL = mat("fuge", (60, 56, 50), 1.0)
def neu(o, m): o.data.materials.append(m); return o
def klotz(ort, gr, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=ort, rotation=rot); o = bpy.context.object; o.scale = gr; return neu(o, m)
def saeule(p0, p1, r, m, n=8, r1=None):
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r1 is None else r1, depth=d.length, location=(p0 + p1) / 2, end_fill_type="NGON")
    o = bpy.context.object; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized()); return neu(o, m)
def w(s=0.05): return random.uniform(-s, s)

def bogenleib(x0, x1, mit_fahrbahn=True, bis=None, gel=True):
    """Ein Bogenfeld von x0 bis x1: Bogen (Halbrund aus Keilsteinen), Zwickelmauer bis zur Fahrbahn, Fahrbahn, Gesims, Geländer.
    bis: Fahrbahn/Geländer nur bis zu diesem x (Bruch)."""
    m = (x0 + x1) / 2; sp = (x1 - x0) - 0.8; R = sp / 2; zk = FB - 0.3 - 0.35 - R                # Kämpfer so, dass der Scheitel 0,35 m unter der Fahrbahnplatte liegt
    xe = x1 if bis is None else min(x1, bis)
    # Bogenmasse: Stirnwände mit halbrunder Öffnung, als ein Netz (vorn, hinten, Laibung), oben bis unter die Fahrbahnplatte
    N = 12; pts = []
    for i in range(N + 1):
        an = math.pi * (1 - i / N); px = m + math.cos(an) * R; pz = zk + math.sin(an) * R
        if px <= xe + 1e-6: pts.append((px, pz))
    pts = [(x0, zk - 0.6)] + [(x0 + 0.4, zk)] + pts                                               # Pfeileransatz links
    if bis is None: pts += [(x1 - 0.4, zk), (x1, zk - 0.6)]
    vs, fs = [], []; top = FB - 0.3; Y = BR - 0.02
    for (px, pz) in pts: vs += [(px, -Y, pz), (px, -Y, top), (px, Y, pz), (px, Y, top)]
    for i in range(len(pts) - 1):
        a0 = 4 * i; a1 = 4 * (i + 1)
        fs += [(a0, a1, a1 + 1, a0 + 1), (a0 + 2, a0 + 3, a1 + 3, a1 + 2), (a0, a0 + 2, a1 + 2, a1)]   # vorn, hinten, Laibung
    e = 4 * (len(pts) - 1); fs += [(0, 1, 3, 2), (e, e + 2, e + 3, e + 1)]                       # Stirnseiten
    me = bpy.data.meshes.new("bogen"); me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new("bogen", me); bpy.context.collection.objects.link(o); neu(o, STEIN)
    # Bogenring (Archivolte): helleres Band aus Keilsteinen vorn und hinten, leicht vorstehend
    for sy in (-1, 1):
        for i in range(N):
            an0 = math.pi * (1 - i / N); an1 = math.pi * (1 - (i + 1) / N); am = (an0 + an1) / 2
            cx = m + math.cos(am) * (R + 0.17); cz = zk + math.sin(am) * (R + 0.17)
            if cx > xe: continue
            klotz((cx, sy * (Y + 0.03), cz), (R * (an0 - an1) + 0.03, 0.08, 0.34), STEIN2 if i % 2 else STEIN3, (0, -(am - math.pi / 2), 0))
    if mit_fahrbahn:
        klotz(((x0 + xe) / 2, 0, FB - 0.15), (xe - x0, 2 * BR, 0.3), STEIN2)                   # Fahrbahnplatte
        for sy in (-1, 1): klotz(((x0 + xe) / 2, sy * (BR + 0.05), FB - 0.32), (xe - x0, 0.14, 0.14), STEIN3)   # Gesims
    if gel:
        for sy in (-1, 1):                                                                        # Geländer: Handlauf auf Balustern, Eckpfosten
            klotz(((x0 + xe) / 2, sy * (BR - 0.12), FB + 0.95), (xe - x0, 0.26, 0.12), STEIN)
            klotz(((x0 + xe) / 2, sy * (BR - 0.12), FB + 0.06), (xe - x0, 0.24, 0.12), STEIN2)
            n = max(1, int((xe - x0) / 0.45))
            for k in range(n):
                xx = x0 + (k + 0.5) * (xe - x0) / n
                saeule((xx, sy * (BR - 0.12), FB + 0.12), (xx, sy * (BR - 0.12), FB + 0.89), 0.07, STEIN, 5, 0.05)
    return zk, R

def halbpfeiler(x, seite, unten=-3.0):
    """halber Pfeiler am Stückende (seite = -1: links des x, +1: rechts) – zwei Stücke ergeben einen ganzen Pfeiler mit Wellenbrecher"""
    klotz((x + seite * 0.2, 0, (unten + FB - 0.3) / 2), (0.4, 2 * BR - 0.05, FB - 0.3 - unten), STEIN3 if seite < 0 else STEIN)
    for sy in (-1, 1):                                                                            # Wellenbrecher (spitz zulaufend), nur unten
        klotz((x + seite * 0.2, sy * (BR + 0.25), 0.2), (0.4, 0.55, 2.8), STEIN3, (0, 0, 0))

def wacht_zeichen(ort, gr=1.0, achse="x", verblasst=True):
    """Zeichen der Wacht als Relief: Platte (verblasstes Blau), Turm mit Zinnen und drei Wellen (Gold) – zeigt nach -x oder -y"""
    x, y, z = ort; s = gr
    def P(dv, dq, dz): return (x + dv, y + dq, z + dz) if achse == "x" else (x + dq, y + dv, z + dz)
    def G(a, b, c): return (a, b, c) if achse == "x" else (b, a, c)
    klotz(P(0, 0, 0), G(0.06, 0.7 * s, 0.9 * s), BLAU)
    klotz(P(-0.04, 0, 0.12 * s), G(0.05, 0.18 * s, 0.4 * s), GOLD)
    for k in (-1, 0, 1): klotz(P(-0.04, k * 0.07 * s, 0.36 * s), G(0.05, 0.05 * s, 0.07 * s), GOLD)
    for k in range(3): klotz(P(-0.04, 0, -0.16 * s - k * 0.09 * s), G(0.04, (0.5 - k * 0.08) * s, 0.035 * s), GOLD, (0.0 if achse == "x" else 0, 0, 0))

def statue(x, y, blick=-1, kaputt=False):
    """Wächter auf hohem Pfeiler: Sockel, Gewand (kantig), Kopf mit Helm, Schild mit Zeichen der Wacht vor der Brust, Speer"""
    klotz((x, y, FB + 0.55), (0.9, 0.9, 1.1), STEIN2); klotz((x, y, FB + 1.15), (1.05, 1.05, 0.14), STEIN3)
    z0 = FB + 1.22; sp = 1 if y > 0 else -1
    saeule((x, y, z0), (x, y, z0 + 1.25), 0.36, STEIN, 6, 0.2)                                   # Gewand, nach oben schmal
    klotz((x, y, z0 + 1.3), (0.62, 0.34, 0.22), STEIN)                                            # Schultern
    saeule((x, y + sp * 0.3, z0 + 1.3), (x - 0.12, y + sp * 0.32, z0 + 0.9), 0.07, STEIN2, 5)     # Arm zum Speer
    saeule((x - 0.12, y + sp * 0.32, z0 + 0.9), (x - 0.05, y + sp * 0.3, z0 + 1.15), 0.06, STEIN2, 5)
    if not kaputt:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.17, location=(x, y, z0 + 1.58)); neu(bpy.context.object, STEIN)
        saeule((x, y, z0 + 1.6), (x, y, z0 + 1.95), 0.19, STEIN2, 6, 0.03)                         # Spitzhelm
        saeule((x - 0.05, y + sp * 0.3, z0 - 0.05), (x - 0.05, y + sp * 0.3, z0 + 2.3), 0.035, STEIN3, 5)   # Speer außen
        saeule((x - 0.05, y + sp * 0.3, z0 + 2.3), (x - 0.05, y + sp * 0.3, z0 + 2.55), 0.07, STEIN3, 4, 0.0)
    else:
        klotz((x + 0.6, y + 0.4, 0.25), (0.5, 0.4, 0.5), STEIN, (0.4, 0.3, 0.6))                   # abgefallener Kopf/Brocken am Boden
    klotz((x - 0.36, y - sp * 0.05, z0 + 0.8), (0.08, 0.5, 0.66), STEIN2)                         # Schild vor der Brust (Richtung -x)
    wacht_zeichen((x - 0.41, y - sp * 0.05, z0 + 0.8), 0.55)

def moos(x, y, z, gr=0.5):
    klotz((x, y, z), (gr, gr * 0.8, 0.06), MOOS, (w(0.2), w(0.2), random.uniform(0, 3)))

def b_kopf():
    # Plattform mit Mauerwerk, Treppe nach Westen, Fahrbahn-Ansatz nach Osten, zwei Pfeiler mit Statuen am Ostrand
    klotz((0.5, 0, FB / 2 - 0.15), (5.0, 2 * BR + 1.6, FB - 0.3), STEIN3)                       # Unterbau
    for k in range(5): klotz((0.5 + w(0.02), 0, 0.3 + k * 0.6), (5.06, 2 * BR + 1.66, 0.06), DUNKEL)   # Fugenbänder
    klotz((0.5, 0, FB - 0.15), (5.2, 2 * BR + 1.8, 0.3), STEIN2)                                 # Plattform
    n = 10
    for k in range(n):                                                                            # Treppe nach Westen hinab (bis x ≈ -4,6)
        h = FB * (k + 1) / n; klotz((-2.0 - (n - k - 0.5) * 0.3, 0, h / 2), (0.3, 2 * BR, h), STEIN if k % 2 else STEIN2)
    for sy in (-1, 1):                                                                            # Treppenwangen und Geländer der Plattform
        klotz((-3.5, sy * (BR + 0.2), FB / 2), (3.0, 0.4, FB), STEIN3, (0, -0.0, 0))
        klotz((0.5, sy * (BR + 0.8), FB + 0.5), (5.2, 0.24, 1.0), STEIN)
        klotz((0.5, sy * (BR + 0.8), FB + 1.06), (5.4, 0.34, 0.12), STEIN2)
        statue(2.6, sy * (BR + 0.5))
    wacht_zeichen((-2.2, 0, FB + 0.75), 1.2)                                                       # großes Zeichen über dem Aufgang? → auf einer Stele mittig am Treppenkopf
    klotz((-1.9, 0, FB + 0.6), (0.3, 0.9, 1.2), STEIN2)
    for p in ((1.2, 1.3, FB + 0.02), (-0.4, -1.0, FB + 0.02), (2.0, -1.8, FB + 1.13), (-3.0, 1.9, 1.6)): moos(*p, 0.7)

def b_bogen():
    bogenleib(-L / 2, L / 2); halbpfeiler(-L / 2, 1); halbpfeiler(L / 2, -1)
    for p in ((0.8, 1.3, FB + 1.02), (-1.2, -1.4, FB - 0.3)): moos(*p, 0.5)

def b_bruch():
    BIS = 1.9                                                                                     # Fahrbahn bricht bei x ≈ 1,9 ab (gut 4 m nach dem Anschluss)
    bogenleib(-L / 2, L / 2, bis=BIS); halbpfeiler(-L / 2, 1)
    random.seed(5)
    for k in range(6):                                                                            # zackige Bruchkante der Fahrbahn
        y = -BR + (k + 0.5) * 2 * BR / 6
        klotz((BIS + random.uniform(0.0, 0.45), y, FB - 0.15 + w(0.05)), (random.uniform(0.3, 0.7), 2 * BR / 6 + 0.02, 0.3), STEIN2, (0, w(0.25), w(0.2)))
    for k in range(5):                                                                            # herabhängende Steine (an Eisenankern / im Verbund)
        y = random.uniform(-BR + 0.3, BR - 0.3)
        klotz((BIS + random.uniform(0.1, 0.5), y, FB - 0.7 - k * 0.28), (0.45, 0.4, 0.35), STEIN if k % 2 else STEIN3, (w(0.6), w(0.6), w(0.6)))
    for sy in (-1, 1):                                                                            # gebrochener Handlauf, ein Stück hängt herab
        klotz((BIS + 0.45, sy * (BR - 0.12), FB + 0.45), (0.9, 0.24, 0.12), STEIN, (0, 0.9, 0))
    klotz((BIS - 0.2, 0, FB - 1.4), (0.6, 2.4, 0.5), STEIN3, (0.2, 0.15, 0))                       # angebrochener Keilsteinrest

def b_truemmer_a():
    random.seed(7)
    o0 = len(bpy.data.objects)
    halbpfeiler(0, -1, -3.0); halbpfeiler(0, 1, -3.0)                                             # ganzer Pfeiler
    for k in range(5):                                                                            # Bogenansatz nach Westen (Keilsteine)
        am = math.pi * (k + 0.5) / 9; R = 1.45
        klotz((-math.cos(am) * (R + 0.2) - 1.85, 0, (FB - 0.55 - R) + math.sin(am) * (R + 0.2)), (0.55, 2 * BR - 0.1, 0.42), STEIN2 if k % 2 else STEIN, (0, -(am - math.pi / 2), 0))
    klotz((-0.6, 0, FB - 0.15), (1.6, 2 * BR, 0.3), STEIN2, (0, 0.06, 0))                         # Fahrbahnrest
    for k in range(4): klotz((random.uniform(-2, 2), random.uniform(-2, 2), random.uniform(-0.3, 0.2)), (0.7, 0.6, 0.5), STEIN3, (w(0.8), w(0.8), w(1.5)))
    moos(0.2, 0.6, FB + 0.05, 0.8)
    neue = list(bpy.data.objects)[o0:]
    for o in neue:                                                                                # alles zusammen leicht gekippt (abgesackt)
        o.location = Vector((o.location.x, o.location.y, o.location.z)) ; o.rotation_euler.y += 0.0
    return

def b_truemmer_b():
    random.seed(9)
    for k in range(7):                                                                            # gestürzter Bogen, der schräg aus dem Wasser ragt
        am = math.pi * (k + 0.5) / 9; R = 1.6
        x = -math.cos(am) * (R + 0.2); z = math.sin(am) * (R + 0.2) - 1.2
        klotz((x, 0, z), (0.62, 2 * BR - 0.2, 0.42), STEIN if k % 2 else STEIN2, (0.25, -(am - math.pi / 2), 0.15))
    klotz((0.9, 0.3, 0.5), (1.8, 2.2, 0.3), STEIN2, (0.15, -0.5, 0.25))                           # schräge Fahrbahnplatte
    for k in range(3): saeule((1.3 + k * 0.4, 1.4, 0.7 + k * 0.2), (1.3 + k * 0.4, 1.4, 1.4 + k * 0.2), 0.07, STEIN, 5, 0.05)   # Balusterreste
    for k in range(5): klotz((random.uniform(-2.5, 2.5), random.uniform(-2, 2), random.uniform(-0.2, 0.3)), (0.6, 0.5, 0.45), STEIN3, (w(1), w(1), w(2)))
    moos(-0.5, 0, 0.55, 0.7)

def b_kopf_insel():
    klotz((0, 0, 1.2), (4.0, 2 * BR + 1.6, 2.4), STEIN3, (0, 0.03, 0))                           # Plattformrest (etwas abgesackt)
    klotz((0, 0, 2.45), (4.2, 2 * BR + 1.8, 0.25), STEIN2, (0, 0.03, 0))
    statue(-1.6, BR + 0.5)                                                                        # Nordpfeiler mit Statue (steht noch)
    klotz((-1.6, -(BR + 0.5), FB + 0.2), (0.9, 0.9, 0.5), STEIN2, (0.1, 0.08, 0.1))               # Südpfeiler: nur ein Stumpf
    for k in range(4): klotz((-1.0 + random.uniform(-1, 1), -(BR + 1.4) + random.uniform(-0.8, 0.8), 0.25), (0.6, 0.5, 0.5), STEIN, (w(1), w(1), w(2)))
    for k in range(4):                                                                            # Bogenansatz nach Westen
        am = math.pi * (k + 0.5) / 9; R = 1.45
        klotz((-2.0 - math.cos(am) * 0 - (k * 0.35), 0, 2.2 - k * 0.45), (0.42, 2 * BR - 0.1, 0.5), STEIN2 if k % 2 else STEIN, (0, 0.5 + k * 0.25, 0))
    wacht_zeichen((-2.05, 0, 1.4), 1.0)
    for p in ((0.4, 0.5, 2.6), (1.2, -1.2, 2.6), (-0.6, 1.8, 1.8)): moos(*p, 0.8)

def bauen(art, ziel):
    bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(sum(map(ord, art))); farben()
    globals()["b_" + art]()
    objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o = bpy.context.object; o.name = art
    for p in o.data.polygons: p.use_smooth = False
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(ziel), export_format="GLB", use_selection=True)
    o.data.calc_loop_triangles(); return len(o.data.loop_triangles)

os.makedirs(ORDNER, exist_ok=True)
for art in (ALLE if WAS == "alle" else WAS.split(",")):
    print("Objekt:", art, bauen(art, os.path.join(ORDNER, art + ".glb")), "Dreiecke")
