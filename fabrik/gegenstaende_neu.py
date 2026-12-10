"""Stil-Leitfaden: Gegenstände neu bauen, die beim Vereinfachen ihre Form verlieren (doku/stil/gegenstaende_neubau.md).
  <blender-python> gegenstaende_neu.py -- <name> <alt.glb (entpackt)> <ziel.glb>
Kantig, Palettenfarben, flach schattiert, 150–900 Dreiecke. Lage und Größe werden an das alte Modell angepasst
(gleiche Mitte in x/y, gleicher Boden, Größe der längsten Seite). Karten: Farbe des alten Modells wird auf ein einfaches Blatt gebacken."""
import bpy, bmesh, sys, math, random
from mathutils import Vector, Matrix
A = sys.argv[sys.argv.index('--') + 1:]; NAME, ALT, ZIEL = A
rnd = random.Random(NAME)
bpy.ops.wm.read_factory_settings(use_empty=True)
MATS = {}
def mat(h, rau=0.9, leucht=0.0, metall=0.0):
    k = (h, rau, leucht, metall)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new('m_' + h[1:]); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    c = tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)); b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Roughness'].default_value = rau; b.inputs['Metallic'].default_value = metall
    if leucht: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = leucht
    MATS[k] = m; return m
TEILE = []
def fertig(o, farbe, **kw):
    o.data.materials.append(mat(farbe, **kw)); TEILE.append(o); return o
def zyl(farbe, ort, r, h, dreh=(0, 0, 0), ecken=8, r2=None, **kw):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=ecken, radius=r, depth=h, location=ort, rotation=[math.radians(a) for a in dreh])
    else: bpy.ops.mesh.primitive_cone_add(vertices=ecken, radius1=r, radius2=r2, depth=h, location=ort, rotation=[math.radians(a) for a in dreh])
    return fertig(bpy.context.object, farbe, **kw)
def box(farbe, ort, mass, dreh=(0, 0, 0), **kw):
    bpy.ops.mesh.primitive_cube_add(size=1, location=ort, rotation=[math.radians(a) for a in dreh]); o = bpy.context.object; o.scale = mass
    return fertig(o, farbe, **kw)
def kugel(farbe, ort, r, unter=1, skal=(1, 1, 1), **kw):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=unter, radius=r, location=ort); o = bpy.context.object; o.scale = skal
    return fertig(o, farbe, **kw)
def platte(farbe, pts, dicke, z=0.0, **kw):     # Umriss (x, y) als flache Platte
    bm = bmesh.new(); vs = [bm.verts.new((x, y, z)) for x, y in pts]; f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, dicke))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(o); return fertig(o, farbe, **kw)
def rohr(farbe, punkte, r, ecken=5, **kw):      # Röhre entlang Punkten (Würmer, Ketten, Stiele)
    bm = bmesh.new(); ringe = []
    for i, p in enumerate(punkte):
        p = Vector(p); d = (Vector(punkte[min(i + 1, len(punkte) - 1)]) - Vector(punkte[max(i - 1, 0)])).normalized()
        a = d.orthogonal().normalized(); b = d.cross(a)
        ringe.append([bm.verts.new(p + (a * math.cos(2 * math.pi * k / ecken) + b * math.sin(2 * math.pi * k / ecken)) * r) for k in range(ecken)])
    for r1, r2 in zip(ringe, ringe[1:]):
        for k in range(ecken): bm.faces.new((r1[k], r1[(k + 1) % ecken], r2[(k + 1) % ecken], r2[k]))
    bm.faces.new(ringe[0][::-1]); bm.faces.new(ringe[-1])
    me = bpy.data.meshes.new('r'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('r', me); bpy.context.scene.collection.objects.link(o)
    return fertig(o, farbe, **kw)
def blatt(farbe, ort, laenge, breite, richt, kipp=30):   # Rautenblatt
    bm = bmesh.new(); L, B = laenge, breite
    vs = [bm.verts.new(v) for v in ((0, 0, 0), (L * 0.45, B / 2, 0.01), (L, 0, 0), (L * 0.45, -B / 2, 0.01))]; bm.faces.new(vs)
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(o)
    o.location = ort; o.rotation_euler = (0, math.radians(-kipp), math.radians(richt))
    bmd = o.modifiers.new('dick', 'SOLIDIFY'); bmd.thickness = 0.002; return fertig(o, farbe)
# ---------------- Bausteine ----------------
def lederrolle(haupt, dunkel, riemen, schnalle):
    zyl(haupt, (0, 0, 0.1), 0.1, 0.31, dreh=(0, 90, 0), ecken=10)
    zyl(dunkel, (0.156, 0, 0.1), 0.085, 0.004, dreh=(0, 90, 0), ecken=10); zyl(dunkel, (-0.156, 0, 0.1), 0.085, 0.004, dreh=(0, 90, 0), ecken=10)
    rohr(dunkel, [(0.157, 0.06 * math.cos(a) * (1 - a / 14), 0.1 + 0.06 * math.sin(a) * (1 - a / 14)) for a in [i * 0.6 for i in range(20)]], 0.006, 4)
    for x in (-0.09, 0.09):
        zyl(riemen, (x, 0, 0.1), 0.104, 0.03, dreh=(0, 90, 0), ecken=10); box(schnalle, (x, -0.02, 0.205), (0.04, 0.03, 0.012), rau=0.5)
def fell(grund, flecken, kopf, breite):
    pts = []
    for i in range(28):
        a = 2 * math.pi * i / 28; r = 0.34 + 0.05 * math.sin(3 * a)
        if i % 7 in (2, 5): r += 0.12        # Beine
        if i == 0: r += 0.1                   # Kopf
        if i == 14: r += 0.14                 # Schwanz
        r *= 1 + rnd.uniform(-0.04, 0.04); pts.append((r * math.cos(a) * 1.25, r * math.sin(a)))
    o = platte(grund, pts, 0.02)
    if flecken:
        for _ in range(6):
            c = (rnd.uniform(-0.3, 0.3), rnd.uniform(-0.2, 0.2)); rr = rnd.uniform(0.05, 0.11)
            platte(flecken, [(c[0] + rr * math.cos(2 * math.pi * k / 7) * rnd.uniform(0.7, 1.2), c[1] + rr * math.sin(2 * math.pi * k / 7) * rnd.uniform(0.7, 1.2)) for k in range(7)], 0.004, z=0.02)
    platte(kopf, [(0.5 + 0.06 * math.cos(2 * math.pi * k / 6), 0.06 * math.sin(2 * math.pi * k / 6)) for k in range(6)], 0.004, z=0.02)
def fisch(laenge, hoehe, oben, unten, flosse, auge='#1e1a18', z0=None, x0=0.0):
    z0 = hoehe / 2 if z0 is None else z0; bm = bmesh.new(); ringe = []; E = 8; N = 9
    for i in range(N):
        t = i / (N - 1); x = x0 + laenge * (0.5 - t) * 0.82; s = math.sin(math.pi * min(1, t * 1.15)) ** 0.7 * (1 - 0.6 * t)
        ringe.append([bm.verts.new((x, s * hoehe * 0.28 * math.sin(2 * math.pi * k / E), z0 + s * hoehe * 0.5 * math.cos(2 * math.pi * k / E))) for k in range(E)])
    for r1, r2 in zip(ringe, ringe[1:]):
        for k in range(E): bm.faces.new((r1[k], r1[(k + 1) % E], r2[(k + 1) % E], r2[k]))
    me = bpy.data.meshes.new('f'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('f', me); bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat(oben)); o.data.materials.append(mat(unten)); TEILE.append(o)
    for p in o.data.polygons: p.material_index = 0 if p.center.z > z0 - hoehe * 0.05 else 1
    xs = x0 - laenge * 0.41
    platte(flosse, [(xs, 0), (xs - laenge * 0.12, hoehe * 0.38), (xs - laenge * 0.08, 0), (xs - laenge * 0.12, -hoehe * 0.38)], 0.01, z=0).rotation_euler = (math.radians(90), 0, 0)
    TEILE[-1].location = (0, 0.005, z0)
    platte(flosse, [(x0 + laenge * 0.05, 0), (x0 - laenge * 0.12, 0), (x0 - laenge * 0.08, hoehe * 0.3)], 0.008).rotation_euler = (math.radians(90), 0, 0)
    TEILE[-1].location = (0, 0.004, z0 + hoehe * 0.42)
    for sy in (1, -1): kugel(auge, (x0 + laenge * 0.34, sy * hoehe * 0.16, z0 + hoehe * 0.12), hoehe * 0.06, unter=1)
def schale(innen, aussen, r=0.09, h=0.05):
    zyl(aussen, (0, 0, h / 2), r * 0.62, h, ecken=10, r2=r); zyl(innen, (0, 0, h * 0.85), r * 0.9, 0.008, ecken=10)
def erde(r, farbe='#4a3626'):
    zyl(farbe, (0, 0, 0.02), r, 0.04, ecken=9, r2=r * 0.75)
def stiel(farbe, x, y, h, neig=(0, 0), r=0.006):
    rohr(farbe, [(x, y, 0.03), (x + neig[0] * 0.5, y + neig[1] * 0.5, 0.03 + h * 0.5), (x + neig[0], y + neig[1], 0.03 + h)], r, 3)
    return Vector((x + neig[0], y + neig[1], 0.03 + h))
def pflanze(stiele, hoehe, stiel_f, blatt_f, blatt_l, blaetter, bluete=None, streu=0.12, r_erde=0.11, blatt_b=None, neig=0.08, stiel_r=0.005, faecher=1):
    erde(r_erde)
    for i in range(stiele):
        a = 2 * math.pi * i / stiele + rnd.uniform(-0.3, 0.3); rr = streu * (0.3 + 0.7 * ((i * 7) % stiele) / max(1, stiele - 1)) * 0.5
        x, y = rr * math.cos(a), rr * math.sin(a); h = hoehe * rnd.uniform(0.75, 1.0); n = (neig * math.cos(a), neig * math.sin(a))
        e = stiel(stiel_f, x, y, h, n, stiel_r); fuss = Vector((x, y, 0.03))
        for k in range(blaetter):
            f = 0.2 + 0.6 * k / max(1, blaetter); p = fuss.lerp(e, f)
            for fa in range(faecher):
                blatt(blatt_f, p, blatt_l * 1.6 * (1.1 - 0.5 * f), (blatt_b or blatt_l * 0.45) * 1.5, math.degrees(a) + rnd.uniform(-70, 70) + (180 if k % 2 else 0) + (fa - (faecher - 1) / 2) * 35, rnd.uniform(10, 35))
        if bluete: bluete(e)
def kette(farbe, laenge=0.26, breite=0.12):
    pts = [(breite * (1 - t) ** 0.8, 0, laenge * (1 - t) + 0.012) for t in [i / 6 for i in range(7)]]
    rohr(farbe, pts, 0.003, 4); rohr(farbe, [(-x, y, z) for x, y, z in pts], 0.003, 4)
def karte():   # Farbe des alten Modells auf ein einfaches, leicht gewelltes Blatt backen
    vorher = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=ALT); alt = [o for o in bpy.data.objects if o not in vorher and o.type == 'MESH']
    pts = [o.matrix_world @ v.co for o in alt for v in o.data.vertices]; mn = Vector([min(p[i] for p in pts) for i in range(3)]); mx = Vector([max(p[i] for p in pts) for i in range(3)])
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=8, y_subdivisions=6, size=1); o = bpy.context.object; o.scale = (mx.x - mn.x, mx.y - mn.y, 1)
    o.scale = ((mx.x - mn.x) * 0.97, (mx.y - mn.y) * 0.97, 1); o.location = ((mx.x + mn.x) / 2, (mx.y + mn.y) / 2, mx.z); bpy.ops.object.transform_apply(location=True, scale=True)
    for v in o.data.vertices: v.co.z = mn.z + (mx.z - mn.z) * (0.5 + 0.5 * math.sin(v.co.x * 9 + v.co.y * 5))
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(island_margin=0.01); bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new('karte_' + NAME, 512, 512); m = bpy.data.materials.new('karte'); m.use_nodes = True; nt = m.node_tree
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; nt.links.new(t.outputs[0], nt.nodes['Principled BSDF'].inputs['Base Color']); nt.nodes.active = t
    nt.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.9; o.data.materials.append(m)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 4; sc.cycles.device = 'CPU'
    bpy.ops.object.select_all(action='DESELECT')
    for a in alt: a.select_set(True)
    o.select_set(True); bpy.context.view_layer.objects.active = o
    sc.render.bake.use_selected_to_active = True; sc.render.bake.cage_extrusion = 0.02; sc.render.bake.max_ray_distance = 0.05
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, margin=4); img.pack()
    for a in alt: bpy.data.objects.remove(a)
    TEILE.append(o)
# ---------------- Rezepte ----------------
R = {
 'leder_weich': lambda: lederrolle('#b07a44', '#7a5230', '#5a3a22', '#9a9a9a'),
 'leder_rau': lambda: lederrolle('#8a5a32', '#5e3e22', '#3e2a18', '#8a8a8a'),
 'leder_gehaertet': lambda: lederrolle('#4f6b3a', '#384c2a', '#2e2418', '#9a8a60'),
 'leder_moor': lambda: lederrolle('#2f3a52', '#222a3c', '#1e1a18', '#a8c4d0'),
 'leder_ur': lambda: lederrolle('#5a3550', '#3e2438', '#2a1e1a', '#a8c4d0'),
 'leder_splitter': lambda: lederrolle('#7a2a24', '#561c18', '#3a2016', '#c8a040'),
 'garn': lambda: (zyl('#8a5a32', (0, 0, 0.01), 0.1, 0.02, ecken=10), zyl('#8a5a32', (0, 0, 0.19), 0.1, 0.02, ecken=10), zyl('#6b4a32', (0, 0, 0.1), 0.04, 0.17, ecken=8),
                  [zyl(rnd.choice(['#d6ccb2', '#cabf a4'.replace(' ', ''), '#e0d6be']), (0, 0, 0.03 + i * 0.022), 0.085 + rnd.uniform(-0.006, 0.006), 0.02, ecken=10) for i in range(7)],
                  rohr('#d6ccb2', [(0.085, 0, 0.12), (0.1, -0.02, 0.06), (0.12, -0.05, 0.0)], 0.004, 4)),
 'kuhhaut': lambda: fell('#e0d8c8', '#8a3a22', '#c8bea8', 0.91),
 'wolfsfell': lambda: fell('#6e6a62', '#4a4640', '#8a857c', 0.91),
 'fisch_silberbarsch_roh': lambda: fisch(0.51, 0.21, '#9aa4a8', '#e0e2dc', '#6a7a88'),
 'fisch_sturmhecht_roh': lambda: fisch(1.04, 0.21, '#5a6e7a', '#d8dcd6', '#3a4a5a'),
 'fisch_tiefseeaal_roh': lambda: fisch(1.22, 0.11, '#3a3e4a', '#c8ccc8', '#2a2e3a'),
 'wuermer': lambda: (schale('#4a3626', '#8a5a32', r=0.11, h=0.06), [rohr('#c88a7a', [(math.cos(a + t) * (0.02 + 0.05 * t) , math.sin(a + t) * (0.02 + 0.05 * t), 0.058 + 0.012 * math.sin(t * 6)) for t in [k / 6 for k in range(7)]], 0.008, 5) for a in (0, 1.6, 3.2, 4.8)]),
 'eisenhut': lambda: pflanze(6, 0.72, '#3e5a2e', '#3e5a2e', 0.07, 3, lambda e: [kugel('#4a3a7a', e - Vector((0, 0, 0.03 * k)), 0.013, unter=0, skal=(1, 1, 1.4)) for k in range(5)], streu=0.1, neig=0.03),
 'lindenbluete': lambda: pflanze(5, 0.6, '#5a4632', '#5a8a3a', 0.08, 6, lambda e: [kugel('#d8c870', e + Vector((0.02 * math.cos(a), 0.02 * math.sin(a), 0)), 0.012, unter=0) for a in (0, 2, 4)], streu=0.12, neig=0.16),
 'mondsalbei': lambda: pflanze(7, 0.38, '#6a7a60', '#b0b8a8', 0.09, 3, lambda e: [kugel('#a89ac8', e - Vector((0, 0, 0.025 * k)), 0.011, unter=0) for k in range(4)], streu=0.12, neig=0.1),
 'nebelkraut': lambda: pflanze(8, 0.4, '#a8aca0', '#8a9488', 0.05, 1, lambda e: [kugel('#e0e0d8', e + Vector((0.022 * math.cos(a), 0.022 * math.sin(a), 0.005)), 0.009, unter=0) for a in (0, 1.6, 3.2, 4.8)], streu=0.13, neig=0.13, stiel_r=0.004),
 'flachs': lambda: pflanze(14, 0.44, '#7a8a4a', '#7a8a4a', 0.03, 1, lambda e: kugel('#b8a46a', e, 0.012, unter=0), streu=0.12, neig=0.04, stiel_r=0.004),
 'hanf': lambda: pflanze(3, 0.8, '#5a6e3a', '#4f7a32', 0.1, 5, lambda e: kugel('#8a9a5a', e, 0.025, unter=0, skal=(1, 1, 1.6)), streu=0.06, neig=0.04, blatt_b=0.025, stiel_r=0.008, faecher=5),
 'amulett_sterneisen': lambda: (kette('#3a3a3e'), [box('#6c7078', (0, 0, -0.01), (0.012, 0.006, 0.05), dreh=(0, a, 0), rau=0.5, metall=0.4) for a in (0, 45, 90, 135)], kugel('#d8e0f0', (0, -0.006, -0.01), 0.007, unter=1, leucht=0.6)),
 'amulett_schwarzeisen': lambda: (kette('#2a2a2e'), zyl('#2a2a2e', (0, 0, -0.01), 0.022, 0.008, dreh=(90, 0, 0), ecken=6, rau=0.5, metall=0.4), kugel('#8c2f24', (0, -0.006, -0.01), 0.008, unter=1)),
 'apfelkorb': lambda: (zyl('#9a6a3a', (0, 0, 0.06), 0.13, 0.12, ecken=12, r2=0.16), zyl('#7a5230', (0, 0, 0.122), 0.163, 0.012, ecken=12),
                       rohr('#7a5230', [(0.15 * math.cos(math.pi * t), 0, 0.12 + 0.17 * math.sin(math.pi * t)) for t in [k / 8 for k in range(9)]], 0.01, 4),
                       [kugel(c, (x, y, 0.13), 0.045, unter=1) for c, x, y in (('#a8322a', 0.05, 0.03), ('#b8402e', -0.05, 0.02), ('#c8a43a', 0, -0.06), ('#a8322a', -0.02, 0.07), ('#9a2e26', 0.07, -0.05))]),
 'scherenragout': lambda: (schale('#8a3a22', '#7a5230', r=0.09, h=0.05), [box(c, (x, y, 0.05), (0.025, 0.025, 0.02), dreh=(0, 0, rnd.uniform(0, 90))) for c, x, y in (('#5a3a22', 0.03, 0.02), ('#6a4428', -0.03, -0.01), ('#c8a43a', 0, -0.04), ('#d8c8a0', -0.02, 0.04))],
                           [zyl('#c8402a', (x, y, 0.06), 0.012, 0.05, dreh=(0, 70, a), ecken=5, r2=0.002) for x, y, a in ((0.04, -0.03, 30), (-0.04, 0.03, 200), (0.01, 0.05, 110))]),
 'trophaee_hecht': lambda: (box('#6b4a32', (0, 0.0, 0.275), (1.78, 0.04, 0.55)), box('#4a3020', (0, -0.022, 0.275), (1.70, 0.01, 0.47)), box('#b08a3e', (0.1, -0.03, 0.08), (0.3, 0.01, 0.06), rau=0.5, metall=0.4),
                            fisch_wand()),
 'karte': karte,
}
def fisch_wand():   # Hecht an der Wand: Seitenansicht vor dem Brett
    n0 = len(TEILE); fisch(1.5, 0.26, '#4a5e32', '#a8a880', '#3e4a2a', z0=0.3)
    for o in TEILE[n0:]: o.location.y -= 0.08
for k in ('kartenstueck_1', 'kartenstueck_2', 'kartenstueck_3', 'kartenstueck_4', 'kartenstueck_5', 'reisekarte'): R[k] = karte
R[NAME]()
# ---------------- zusammenfügen, an das alte Modell anpassen, exportieren ----------------
for o in TEILE:
    bpy.context.view_layer.objects.active = o; o.select_set(True)
bpy.ops.object.select_all(action='DESELECT')
for o in TEILE: o.select_set(True)
bpy.context.view_layer.objects.active = TEILE[0]; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
if len(TEILE) > 1: bpy.ops.object.join()
o = bpy.context.view_layer.objects.active; o.name = NAME
for p in o.data.polygons: p.use_smooth = False
if NAME not in ('kartenstueck_1', 'kartenstueck_2', 'kartenstueck_3', 'kartenstueck_4', 'kartenstueck_5', 'reisekarte'):
    vorher = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=ALT); alt = [x for x in bpy.data.objects if x not in vorher and x.type == 'MESH']
    ap = [x.matrix_world @ v.co for x in alt for v in x.data.vertices]; np_ = [v.co for v in o.data.vertices]
    def bb(ps): return Vector([min(p[i] for p in ps) for i in range(3)]), Vector([max(p[i] for p in ps) for i in range(3)])
    amn, amx = bb(ap); nmn, nmx = bb(np_); s = max(amx - amn) / max(nmx - nmn)
    o.data.transform(Matrix.Scale(s, 4)); nmn, nmx = bb([v.co for v in o.data.vertices])
    o.data.transform(Matrix.Translation(((amn.x + amx.x - nmn.x - nmx.x) / 2, (amn.y + amx.y - nmn.y - nmx.y) / 2, amn.z - nmn.z)))
    for x in list(bpy.data.objects):
        if x != o: bpy.data.objects.remove(x)
bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
bpy.ops.export_scene.gltf(filepath=ZIEL, export_format='GLB', use_selection=True, export_image_format='WEBP')
print('gebaut', NAME, sum(len(p.vertices) - 2 for p in o.data.polygons), 'Dreiecke')
