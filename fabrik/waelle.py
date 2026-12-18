"""Mythara Fabrik – fehlende Bauteile für die Wälle um Ortschaften (Plan Welt: doku/welt/waelle/plan.md, Abschnitt 4; Nutzer 09.12.).
Im Stil des Hofmauer-Baukastens (img/objekte3d/hofmauer), aber höher: Wall 3,3 m mit Abdeckung (Nutzer: mindestens 1,5 × Spielergröße), Dicke 0,5 m, Steintextur „stein“ (128 px = 2 m, UV nach Weltmaß)
und Farbtafel „farben“ (8 Spalten: holz, holz_dunkel, metall, kappe, akzent, dach, schatten, kante). Umfärben: nur die zwei Bilder tauschen.

  <blender-python> fabrik/waelle.py -- <texturordner> <zielordner> [variante …]

<texturordner> enthält stein_<v>.png und farben_<v>.png je Variante (aus den Hofmauer-Varianten; „teile“ = grau).
Steinteile werden je Variante gebaut (<zielordner>/<variante>/<teil>.glb), Holzteile einmal (<zielordner>/<teil>.glb).
Raster wie Hofmauer: 1 = 1 m, Kachel 2 m, Mauer läuft durch die Kachelmitte (x-Richtung), außen = -y, Ursprung Mitte Boden.
  mauer_gerade       Wallmauer 2 m (x = -1 … 1), 3,3 m hoch, Stirnseiten geschlossen
  mauer_lang         Wallmauer 4 m (Ursprung auf der Kachelgrenze)
  mauer_ecke         Ecke, Schenkel nach +x und +y (bis zur Kachelkante)
  torhaus            Torhaus aus Stein, 10 m (5 Kacheln, x = -5 … 5): zwei Tortürme 2 × 2 m mit Zeltdach, offener Durchgang 6 m, Brücke darüber
  torbogen           gemauerter Torbogen, 6 m (3 Kacheln): Pfeiler, Rundbogen, Durchgang 4 m (Nebentor; in Sandstein/Lehm der Sandstein-Torbogen)
  durchlass_stein    Mauerstück 2 m mit Wasserdurchlass unten (1,2 × 0,9 m) und Eisengitter
  planken_gerade     Planken-Wall 2 m (Treibholz, Rotbucht), 3,3 m hoch
  planken_ecke       Ecke, Schenkel nach +x und +y (je 1 m bis zur Kachelkante)
  planken_tor        offenes Hafentor 6 m (3 Kacheln): zwei Pfähle, Querbalken, Streben, Netzboje
  durchlass_palisade Palisade 2 m mit Wasserdurchlass (Stämme hängen am Querbalken, Gitter aus Stangen), Stil der Splitterstadt-Palisade
"""
import bpy, sys, os, math, random
from mathutils import Vector

a = sys.argv[sys.argv.index("--") + 1:]; TEX, ZIEL = a[0], a[1]; VAR = a[2:] or ["teile", "sandstein", "dunkelstein", "lehm", "moosig"]
STEIN_TEILE = ["mauer_gerade", "mauer_lang", "mauer_ecke", "torhaus", "torbogen", "durchlass_stein"]
WH = 3.3; MK = WH - 0.22                                                                          # Wallhöhe mit Abdeckung (Nutzer 09.12.: mind. 1,5 × Spielergröße 2,0 m), Mauerkrone; HOLZ_TEILE = ["planken_gerade", "planken_ecke", "planken_tor", "durchlass_palisade"]
HOLZ_TEILE = ["planken_gerade", "planken_ecke", "planken_tor", "durchlass_palisade"]
SPALTE = {"holz": 0, "holz_dunkel": 1, "metall": 2, "kappe": 3, "akzent": 4, "dach": 5, "schatten": 6, "kante": 7}

def bildmat(name, pfad):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(pfad); t.interpolation = "Closest"; nt.links.new(t.outputs[0], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.95; return m
def einfach(name, rgb):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*[(c / 255) ** 2.2 for c in rgb], 1)
    m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.9; return m
def fmat(spalte): return bpy.data.materials.get("f_" + spalte) or bpy.data.materials.new("f_" + spalte)   # Platzhalter, wird zur Farbzelle

def box(c, s, m, rot=(0, 0, 0), boden=False):
    bpy.ops.mesh.primitive_cube_add(size=1, location=c, rotation=rot); o = bpy.context.object; o.scale = s; o.data.materials.append(m)
    if not boden:                                                                                   # Unterseite weglassen (steht auf dem Boden) – spart 2 Dreiecke
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="DESELECT"); bpy.ops.object.mode_set(mode="OBJECT")
        o.data.update(); mw = o.matrix_world
        for p in o.data.polygons: p.select = (mw.to_3x3() @ p.normal).z < -0.99 and (mw @ p.center).z < 0.05
        bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.delete(type="FACE"); bpy.ops.object.mode_set(mode="OBJECT")
    return o
def netz(vs, fs, m):
    me = bpy.data.meshes.new("n"); me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new("n", me); bpy.context.collection.objects.link(o); o.data.materials.append(m); return o
def kappe(x0, x1, y, z, b=0.64, h=0.22, m=None):
    """Mauerabdeckung mit kleinem Satteldach wie beim Hofmauer-Baukasten (entlang x)"""
    m = m or fmat("kappe"); hb = b / 2
    vs = [(x0, y - hb, z), (x1, y - hb, z), (x1, y + hb, z), (x0, y + hb, z), (x0, y - hb, z + 0.08), (x1, y - hb, z + 0.08), (x1, y + hb, z + 0.08), (x0, y + hb, z + 0.08), (x0, y, z + h), (x1, y, z + h)]
    fs = [(0, 1, 5, 4), (2, 3, 7, 6), (4, 5, 9, 8), (6, 7, 8, 9), (0, 4, 8, 7, 3), (1, 2, 6, 9, 5), (0, 3, 2, 1)]
    return netz(vs, fs, m)
def zeltdach(c, b, h, m=None):
    x, y, z = c; hb = b / 2; vs = [(x - hb, y - hb, z), (x + hb, y - hb, z), (x + hb, y + hb, z), (x - hb, y + hb, z), (x, y, z + h)]
    return netz(vs, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (3, 2, 1, 0)], m or fmat("dach"))
def prisma(p0, p1, r, m, n=4, spitz=0.0):
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r, depth=d.length, location=(p0 + p1) / 2, end_fill_type="NOTHING" if spitz else "NGON")
    o = bpy.context.object; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized()); o.data.materials.append(m)
    if spitz:
        bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=0, depth=spitz, location=p1 + d.normalized() * spitz / 2, end_fill_type="NOTHING")
        k = bpy.context.object; k.rotation_mode = "QUATERNION"; k.rotation_quaternion = o.rotation_quaternion; k.data.materials.append(m)
    return o

# ---------------------------------------------------------------- Steinteile (Material „stein“)
def b_mauer_gerade(ST): box((0, 0, MK / 2), (2.0, 0.5, MK), ST); kappe(-1.0, 1.0, 0, MK)
def b_mauer_lang(ST): box((0, 0, MK / 2), (4.0, 0.5, MK), ST); kappe(-2.0, 2.0, 0, MK)
def b_mauer_ecke(ST):
    box((0.375, 0, MK / 2), (1.25, 0.5, MK), ST); box((0, 0.625, MK / 2), (0.5, 0.75, MK), ST)
    kappe(-0.32, 1.0, 0, MK); k = kappe(-0.32, 1.0, 0, MK); k.rotation_euler.z = math.pi / 2
def b_torhaus(ST):
    for sx in (-1, 1):                                                                              # Tortürme 2 × 2 m, 4,6 m hoch, Zeltdach
        box((sx * 4, 0, 3.0), (2.0, 2.0, 6.0), ST)
        kappe(sx * 4 - 1.1, sx * 4 + 1.1, 0, 6.0, 2.2, 0.12)                                          # Gesims
        zeltdach((sx * 4, 0, 6.12), 2.3, 1.6)
        for z in (3.0, 4.8): box((sx * 4, -1.01, z), (0.16, 0.04, 0.6), fmat("schatten"), boden=True)   # Schießscharten außen
    box((0, 0, 5.0), (6.0, 1.2, 1.2), ST, boden=True)                                               # Brücke über dem Durchgang (Durchfahrt 4,4 m hoch)
    kappe(-3.0, 3.0, 0, 5.6, 1.3, 0.25)
    box((0, -0.62, 4.45), (6.0, 0.06, 0.12), fmat("kante"), boden=True)                              # Sturzkante außen

def b_torbogen(ST):
    """Torbogen als ein Netz: Stirnflächen mit Rundbogen-Öffnung, Laibung, Pfeiler; Durchgang 4 m (x = -2 … 2), Kämpfer 3,0 m, Scheitel 5,0 m"""
    R = 2.0; zk = 3.0; T = 0.3; top = 5.7; N = 10
    pts = [(-3.0, 0.0), (-2.0, 0.0), (-2.0, zk)] + [(-R * math.cos(math.pi * i / N), zk + R * math.sin(math.pi * i / N)) for i in range(1, N)] + [(2.0, zk), (2.0, 0.0), (3.0, 0.0)]
    vs, fs = [], []
    for (px, pz) in pts: vs += [(px, -T, pz), (px, -T, top), (px, T, pz), (px, T, top)]
    for i in range(len(pts) - 1):
        a0 = 4 * i; a1 = 4 * (i + 1); fs += [(a0, a1, a1 + 1, a0 + 1), (a0 + 2, a0 + 3, a1 + 3, a1 + 2), (a0, a0 + 2, a1 + 2, a1)]
    e = 4 * (len(pts) - 1); fs += [(0, 1, 3, 2), (e, e + 2, e + 3, e + 1), (1, 3, e + 3, e + 1)]       # Stirnseiten, Oberseite
    netz(vs, fs, ST)
    kappe(-3.1, 3.1, 0, top, 0.8, 0.3)
    for i in range(N):                                                                               # Bogenring aus Keilsteinen (Farbe „kante“), vorn
        am = math.pi * (i + 0.5) / N
        box((-math.cos(am) * (R + 0.15), -T - 0.02, zk + math.sin(am) * (R + 0.15)), (0.62, 0.05, 0.28), fmat("kante" if i % 2 else "kappe"), (0, am - math.pi / 2, 0), boden=True)

def b_durchlass_stein(ST):
    """2 m Mauer (x = -1 … 1, 3,3 m hoch inkl. Kappe), unten Öffnung 1,2 × 0,9 m (ab 0,4 m unter Boden für das Bachbett), Eisengitter"""
    T = 0.25; H = MK; ox = 0.6; oz = 0.9; u = -0.4
    pts = [(-1.0, u), (-ox, u), (-ox, oz), (ox, oz), (ox, u), (1.0, u)]
    vs, fs = [], []
    for (px, pz) in pts: vs += [(px, -T, pz), (px, -T, H), (px, T, pz), (px, T, H)]
    for i in range(len(pts) - 1):
        a0 = 4 * i; a1 = 4 * (i + 1); fs += [(a0, a1, a1 + 1, a0 + 1), (a0 + 2, a0 + 3, a1 + 3, a1 + 2), (a0, a0 + 2, a1 + 2, a1)]
    e = 4 * (len(pts) - 1); fs += [(0, 1, 3, 2), (e, e + 2, e + 3, e + 1), (1, 3, e + 3, e + 1)]
    netz(vs, fs, ST); kappe(-1.0, 1.0, 0, H)
    for x in (-0.36, 0.0, 0.36): prisma((x, -0.05, u), (x, -0.05, oz), 0.03, fmat("metall"))          # Gitterstäbe
    prisma((-ox, -0.05, 0.45), (ox, -0.05, 0.45), 0.03, fmat("metall"))

# ---------------------------------------------------------------- Holzteile (Farbtafel; Treibholz: holz, holz_dunkel, kante im Wechsel)
TREIB = ["holz", "holz_dunkel", "kante", "holz", "holz_dunkel", "holz"]
def planke(x, y, b, h, i, dreh=0.0):
    i = random.randrange(len(TREIB)) if i >= 0 else 0
    box((x, y, h / 2), (b * 0.96, 0.1, h), fmat(TREIB[i % len(TREIB)]), (random.uniform(-0.03, 0.03), 0, dreh))
def b_planken_gerade(_):
    random.seed(3)
    for i in range(4): planke(-0.75 + i * 0.5, 0, 0.5, WH + random.uniform(-0.15, 0.1), i)
    box((0, 0.1, 2.5), (2.0, 0.08, 0.16), fmat("holz_dunkel"), boden=True)                          # Riegel innen
def b_planken_ecke(_):
    random.seed(4)
    for i in range(2): planke(0.25 + i * 0.5, 0, 0.5, WH + random.uniform(-0.15, 0.1), i)
    for i in range(2): planke(0, 0.25 + i * 0.5, 0.5, WH + random.uniform(-0.15, 0.1), i + 2, math.pi / 2)
    box((0, 0, (WH + 0.2) / 2), (0.24, 0.24, WH + 0.2), fmat("holz_dunkel"))                                         # Eckpfahl
def b_planken_tor(_):
    for sx in (-1, 1):
        prisma((sx * 3, 0, 0), (sx * 3, 0, 4.7), 0.18, fmat("holz_dunkel"), 6)                       # Torpfähle
        prisma((sx * 3, 0, 3.6), (sx * 2.2, 0, 4.45), 0.07, fmat("holz"), 4)                          # Streben
    box((0, 0, 4.55), (6.6, 0.26, 0.26), fmat("holz"), boden=True)                                   # Querbalken (Durchfahrt 4,4 m)
    prisma((0.8, -0.05, 4.43), (0.8, -0.05, 3.95), 0.012, fmat("kante"), 3)                         # Netzboje am Seil
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.18, location=(0.8, -0.05, 3.8)); bpy.context.object.data.materials.append(fmat("akzent"))
def b_durchlass_palisade(_):
    RINDE = einfach("rinde", (74, 54, 38)); HZ = einfach("holz_dunkel_pal", (86, 60, 40)); HELL = einfach("holz_hell_pal", (150, 112, 72)); EIS = einfach("eisen_pal", (92, 88, 96))
    random.seed(6); oz = 0.9
    for i in range(4):                                                                               # Stämme hängen über der Öffnung am Querbalken (Spitzen oben wie die Palisade)
        x = -0.75 + i * 0.5; h = 3.2 + random.uniform(-0.2, 0.15)
        prisma((x, 0, oz), (x, 0, h), 0.17, HZ if i % 2 else RINDE, 4, spitz=0.4)
    box((0, 0.2, oz + 0.05), (2.0, 0.16, 0.2), HELL, boden=True)                                     # Querbalken über dem Wasser
    for x in (-1.0, 1.0): prisma((x, 0.18, -0.4), (x, 0.18, oz + 0.15), 0.09, RINDE, 4)              # Pfosten links und rechts
    for x in (-0.5, 0.0, 0.5): prisma((x, -0.02, -0.4), (x, -0.02, oz), 0.03, EIS, 3)               # Gitter aus Stangen

def uvs_und_mats(o, ST, FA):
    """Stein: UV nach Weltmaß (u = Wandrichtung / 2, v = z / 2); Farbtafel-Platzhalter: UV auf die Farbzelle, Material „farben“"""
    me = o.data; uv = me.uv_layers.new(name="UV") if not me.uv_layers else me.uv_layers[0]
    mats = list(me.materials); ziel = {}
    for p in me.polygons:
        m = mats[p.material_index]
        if m and m.name.startswith("f_"):
            c = SPALTE[m.name[2:]]; u_, v_ = (c + 0.5) / 8, 0.5
            for li in p.loop_indices: uv.data[li].uv = (u_, v_)
            ziel[p.index] = "farben"
        elif m == ST:
            n = p.normal
            for li in p.loop_indices:
                co = me.vertices[me.loops[li].vertex_index].co
                if abs(n.z) > 0.7: uv.data[li].uv = (co.x / 2, co.y / 2)
                elif abs(n.x) > abs(n.y): uv.data[li].uv = (co.y / 2, co.z / 2)
                else: uv.data[li].uv = (co.x / 2, co.z / 2)
            ziel[p.index] = "stein"
        else: ziel[p.index] = None
    # Materialliste neu: stein, farben, dann übrige (Palisade); ungenutzte fallen weg
    andere = []
    for p in me.polygons:
        if ziel[p.index] is None and mats[p.material_index] not in andere: andere.append(mats[p.material_index])
    alt = [mats[p.material_index] for p in me.polygons]; me.materials.clear()
    for m in [ST, FA] + andere: me.materials.append(m)
    for p, m in zip(me.polygons, alt):
        z = ziel[p.index]; p.material_index = 0 if z == "stein" else 1 if z == "farben" else 2 + andere.index(m)
    for p in me.polygons: p.use_smooth = False

def bauen(teil, variante, ziel):
    bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(sum(map(ord, teil)))
    ST = bildmat("stein", os.path.join(TEX, "stein_%s.png" % variante)); FA = bildmat("farben", os.path.join(TEX, "farben_%s.png" % variante))
    globals()["b_" + teil](ST)
    objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o = bpy.context.object; o.name = teil
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT")   # Flächen nach außen (im Spiel einseitig)
    uvs_und_mats(o, ST, FA)
    for img in bpy.data.images: img.name = img.name.replace(".png", "")
    os.makedirs(os.path.dirname(ziel), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(ziel), export_format="GLB", use_selection=True, export_image_format="AUTO")
    o.data.calc_loop_triangles(); return len(o.data.loop_triangles)

for v in VAR:
    for t in STEIN_TEILE: print("Objekt:", v, t, bauen(t, v, os.path.join(ZIEL, "grau" if v == "teile" else v, t + ".glb")), "Dreiecke")
for t in HOLZ_TEILE: print("Objekt:", t, bauen(t, "teile", os.path.join(ZIEL, t + ".glb")), "Dreiecke")
