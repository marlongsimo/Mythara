"""Mythara Fabrik – Deko-Modelle der Lichtergrotte (Etappe 2, Auftrag Welt/Leitstelle 7.12.): wenige Dreiecke (höchstens 300), 128-px-Palette (Stein, Moos, Holz, Metall),
Leuchtteile als eigenes Material mit Emission (hell) oder dunkel (aus). 1 Einheit = 1 Feld. Ursprung am Boden in der Mitte, Y oben (glTF), Vorderseite +Z.

  <blender-python> fabrik/grotte_deko.py -- <zielordner> [<bilderordner>]

Schreibt grotten_mund, grotten_bindestein_hell/_dunkel, grotten_laterne_hell/_aus, lichttruhe, felsbogen, leuchtmoos, stalagmit_gross, stalagmit_klein (.glb).
Mit <bilderordner>: je Modell ein stehendes Bild wz_<name>.webp (transparent, Blick leicht von oben) für die Bibliothek (img/welt/stil/).
"""
import bpy, bmesh, math, os, random, sys
from mathutils import Vector

A = sys.argv[sys.argv.index("--") + 1:]; ZIEL = os.path.abspath(A[0]); BILD = os.path.abspath(A[1]) if len(A) > 1 else None
os.makedirs(ZIEL, exist_ok=True); MAXTRIS = 300
FARBEN = {"stein": ["#4b5160", "#585f70", "#3d4350", "#666d7e", "#323846"], "moos": ["#2f6b3e", "#3f8a4c", "#57a85c", "#245532", "#7cc47a"],
          "holz": ["#5a3f25", "#6e4a2a", "#47301a", "#7c5632", "#3d2a18"], "metall": ["#3a3d45", "#4a4e58", "#2c2f36", "#5d626e", "#23252b"]}
REGION = {"stein": (0.0, 0.5, 0.5, 1.0), "moos": (0.5, 0.5, 1.0, 1.0), "holz": (0.0, 0.0, 0.5, 0.5), "metall": (0.5, 0.0, 1.0, 0.5)}
def hexrgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))

def paletten():
    rnd = random.Random("grotte"); n = 128; px = [0.0] * (n * n * 4)
    for y in range(n):
        for x in range(n):
            reg = "stein" if (y >= 64 and x < 64) else "moos" if y >= 64 else "holz" if x < 64 else "metall"; F = FARBEN[reg]
            c = F[0] if rnd.random() < 0.4 else rnd.choice(F)
            if reg == "holz": c = F[(x // 3 + (y // 7) % 3) % 5]
            px[(y * n + x) * 4:(y * n + x) * 4 + 4] = (*hexrgb(c), 1)
    bild = bpy.data.images.new("pal_grotte", n, n, alpha=False); bild.pixels = px; bild.pack(); bild.file_format = "PNG"
    m = bpy.data.materials.new("grotte_pal"); m.use_nodes = True; nt = m.node_tree; bs = next(nd for nd in nt.nodes if nd.type == "BSDF_PRINCIPLED")
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = bild; t.interpolation = "Closest"; nt.links.new(t.outputs[0], bs.inputs["Base Color"]); bs.inputs["Roughness"].default_value = 1.0; bs.inputs["Metallic"].default_value = 0.0
    return m
def leucht(name, farbe, an):
    m = bpy.data.materials.new(name); m.use_nodes = True; bs = next(nd for nd in m.node_tree.nodes if nd.type == "BSDF_PRINCIPLED")
    bs.inputs["Base Color"].default_value = (*farbe, 1) if an else (0.08, 0.09, 0.12, 1); bs.inputs["Roughness"].default_value = 0.6 if an else 0.3
    bs.inputs["Emission Color"].default_value = (*farbe, 1); bs.inputs["Emission Strength"].default_value = 1.0 if an else 0.0; return m

class B:
    def __init__(s, rnd, pal, glow): s.bm = bmesh.new(); s.uv = s.bm.loops.layers.uv.new("UV"); s.r = rnd; s.pal = pal; s.glow = glow
    def fl(s, vs, reg="stein", licht=False):
        try: f = s.bm.faces.new(vs)
        except ValueError: return None
        f.material_index = (2 if licht == 2 else 1) if licht else 0; u0, v0, u1, v1 = REGION[reg]; w, h = u1 - u0, v1 - v0; cu, cv = s.r.uniform(0.2, 0.8), s.r.uniform(0.2, 0.8)
        c = sum((v.co for v in vs), Vector()) / len(vs); nn = f.normal if f.normal.length > 0 else Vector((0, 0, 1)); ax = nn.cross(Vector((0, 0, 1)) if abs(nn.z) < 0.9 else Vector((1, 0, 0))).normalized(); ay = nn.cross(ax).normalized()
        pts = [((l.vert.co - c).dot(ax), (l.vert.co - c).dot(ay)) for l in f.loops]; ext = max(max(abs(x) for x, _ in pts), max(abs(y) for _, y in pts), 0.01) * 2; k = min(0.5, 0.9 / ext); sl = 0.5 - ext * k / 2
        for l, (x, y) in zip(f.loops, pts): l[s.uv].uv = (u0 + (0.5 + x * k + (cu - 0.5) * 2 * sl) * w, v0 + (0.5 + y * k + (cv - 0.5) * 2 * sl) * h)
        return f
    def v(s, x, y, z): return s.bm.verts.new((x, y, z))
    def ring(s, n, z, r, m=(0, 0), dreh=0.0, jit=0.0, rx=1.0): return [s.v(m[0] + math.cos(dreh + i / n * math.tau) * r * rx * (1 + s.r.uniform(-jit, jit)), m[1] + math.sin(dreh + i / n * math.tau) * r * (1 + s.r.uniform(-jit, jit)), z) for i in range(n)]
    def band(s, a, b, reg="stein", licht=False):
        for i in range(len(a)): j = (i + 1) % len(a); s.fl([a[i], a[j], b[j], b[i]], reg, licht)
    def deckel(s, r, reg="stein", licht=False, oben=True): s.fl(r if oben else r[::-1], reg, licht)
    def box(s, c, g, reg="stein", licht=False, dreh=0.0, boden=False):
        """Quader um Mitte c mit Größe g (x, y, z), um z gedreht"""
        cx, cy, cz = c; hx, hy, hz = g[0] / 2, g[1] / 2, g[2] / 2; ca, sa = math.cos(dreh), math.sin(dreh)
        def p(x, y, z): return s.v(cx + x * ca - y * sa, cy + x * sa + y * ca, cz + z)
        u = [p(-hx, -hy, -hz), p(hx, -hy, -hz), p(hx, hy, -hz), p(-hx, hy, -hz)]; o = [p(-hx, -hy, hz), p(hx, -hy, hz), p(hx, hy, hz), p(-hx, hy, hz)]
        s.band(u, o, reg, licht); s.fl(o, reg, licht)
        if boden: s.fl(u[::-1], reg, licht)
    def spitze(s, ring, z, reg="stein", licht=False, c=(0, 0)):
        t = s.v(c[0], c[1], z)
        for i in range(len(ring)): s.fl([ring[i], ring[(i + 1) % len(ring)], t], reg, licht)
    def fertig(s, name):
        me = bpy.data.meshes.new(name); s.bm.normal_update(); s.bm.to_mesh(me); s.bm.free()
        for p in me.polygons: p.use_smooth = False
        ns = []
        for pg in me.polygons:
            n = Vector(pg.normal)
            if n.z < -0.15: n = Vector((n.x * 0.4, n.y * 0.4, 1.0)).normalized()
            ns += [n] * pg.loop_total
        me.normals_split_custom_set(ns); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(s.pal); o.data.materials.append(s.glow); o.data.materials.append(leucht('moosglut_' + name, (0.35, 0.9, 0.45), True)); return o

LICHT = (0.62, 0.55, 1.0)       # Seelenlicht: kühles Violett-Weiß
def brocken(b, m, r, h, n=7, rx=1.0, reg="stein", spitz=0.55):
    """Felsbrocken: breiter Fuß, schmaler Kopf (Drehkörper mit unruhigem Rand)"""
    a = b.ring(n, 0, r, m, jit=0.12, rx=rx); c = b.ring(n, h * 0.55, r * 0.85, m, dreh=0.4, jit=0.12, rx=rx); d = b.ring(n, h, r * spitz, m, dreh=0.8, jit=0.1, rx=rx)
    b.band(a, c, reg); b.band(c, d, reg); b.deckel(d, reg)
def moos(b, c, g=0.5, licht=2, reg="moos"):   # kleines Moospolster: flaches Sechseck, leuchtend
    r = b.ring(6, c[2], g, (c[0], c[1]), jit=0.15); t = b.v(c[0], c[1], c[2] + 0.07)
    for i in range(6): b.fl([r[i], r[(i + 1) % 6], t], reg, licht)

def mund(b):    # Grotteneingang im Fels: breite Felskuppel, Torrahmen aus Quadern, dunkle Öffnung, Moos
    a = b.ring(9, 0, 2.5, (0, 0.5), jit=0.06); c = b.ring(9, 1.8, 2.2, (0, 0.5), dreh=0.35, jit=0.08); d = b.ring(9, 3.2, 1.5, (0, 0.5), dreh=0.7, jit=0.08); e = b.ring(9, 4.0, 0.7, (0, 0.5), dreh=1.0, jit=0.08)
    b.band(a, c); b.band(c, d); b.band(d, e); b.deckel(e)
    b.box((-1.0, -1.8, 1.25), (0.6, 0.7, 2.5)); b.box((1.0, -1.8, 1.25), (0.6, 0.7, 2.5)); b.box((0, -1.8, 2.65), (2.6, 0.7, 0.6))   # Torpfosten und Sturz
    z = -2.17; ofen = [b.v(-0.7, z, 0), b.v(0.7, z, 0), b.v(0.7, z, 2.0), b.v(0.35, z, 2.35), b.v(-0.35, z, 2.35), b.v(-0.7, z, 2.0)]; b.fl(ofen, "metall", False)   # dunkle Öffnung (Metallfarbe = fast schwarz)
    for p in ((-1.05, -2.2, 0.25), (1.1, -2.2, 0.2), (-0.9, -2.2, 2.1), (0.9, -2.2, 2.3)): moos(b, p, 0.3)
    brocken(b, (-2.3, -1.2), 0.5, 0.8); brocken(b, (2.3, -1.3), 0.45, 0.6)
def bindestein(b, an):   # Stein in der Grotte: sechseckiger Sockel, schräger Kopf, drei Kristalle, Runenfläche
    s = b.ring(6, 0, 0.55, jit=0.04); t = b.ring(6, 0.55, 0.45); k = b.ring(6, 1.0, 0.38, dreh=0.2)
    b.band(s, t); b.band(t, k); b.deckel(k)
    for i, (x, y, h, w) in enumerate(((0.1, 0.05, 0.75, 0.13), (-0.16, 0.1, 0.5, 0.1), (0.12, -0.16, 0.45, 0.09))):
        r = b.ring(4, 1.0, w, (x, y)); b.spitze(r, 1.0 + h, "metall", True, (x, y))
    rune = [b.v(-0.14, -0.455, 0.2), b.v(0.14, -0.455, 0.2), b.v(0.14, -0.44, 0.75), b.v(-0.14, -0.44, 0.75)]; b.fl(rune, "metall", True)
def laterne(b, an):      # Standlaterne: Pfosten, Fuß, Gehäuse mit Leuchtkern
    f = b.ring(6, 0, 0.22); g = b.ring(6, 0.18, 0.1); b.band(f, g); b.deckel(f, oben=False) if False else None
    p0 = b.ring(6, 0.18, 0.07); p1 = b.ring(6, 1.0, 0.06); b.band(p0, p1, "holz")
    b.box((0, 0, 1.2), (0.34, 0.34, 0.34), "metall", False); b.box((0, 0, 1.2), (0.26, 0.36, 0.26), "metall", True); b.box((0, 0, 1.2), (0.36, 0.26, 0.26), "metall", True)
    t = b.ring(4, 1.37, 0.26, dreh=math.pi / 4); b.spitze(t, 1.58, "metall", False)
def truhe(b, an):       # Lichttruhe: Holzkorpus 1,2 × 0,8, runder Deckel, Eisenbänder, Leuchtstein
    b.box((0, 0, 0.3), (1.2, 0.8, 0.6), "holz", boden=True)
    a = b.ring(6, 0.6, 0.4, (0, 0), rx=1.0); lid = [b.v(-0.6, -0.4, 0.6), b.v(0.6, -0.4, 0.6), b.v(0.6, 0.4, 0.6), b.v(-0.6, 0.4, 0.6)]; mid = [b.v(-0.6, -0.4, 0.62), b.v(0.6, -0.4, 0.62), b.v(0.6, -0.2, 0.9), b.v(-0.6, -0.2, 0.9)]
    b.fl([lid[0], lid[1], mid[1], mid[0]], "holz"); top = [b.v(-0.6, -0.2, 0.9), b.v(0.6, -0.2, 0.9), b.v(0.6, 0.2, 0.9), b.v(-0.6, 0.2, 0.9)]; b.fl(top, "holz")
    back = [b.v(-0.6, 0.2, 0.9), b.v(0.6, 0.2, 0.9), b.v(0.6, 0.4, 0.62), b.v(-0.6, 0.4, 0.62)]; b.fl(back, "holz")
    for side in (-1, 1): b.fl([b.v(side * 0.6, -0.4, 0.6), b.v(side * 0.6, -0.2, 0.9), b.v(side * 0.6, 0.2, 0.9), b.v(side * 0.6, 0.4, 0.6)][::side], "holz")
    for x in (-0.38, 0.38): b.box((x, 0, 0.45), (0.12, 0.84, 0.92), "metall")
    b.box((0, -0.42, 0.5), (0.16, 0.06, 0.2), "metall", True)
def felsbogen(b):       # Bogen aus Fels: zwei Pfeiler, Bogen aus sieben Quadern, begehbar (Durchgang 1,6 breit)
    for sx in (-1, 1):
        brocken(b, (sx * 1.1, 0), 0.5, 1.6, n=6, spitz=0.9)
    n = 7
    for i in range(n):
        w = math.pi * (i + 0.5) / n; x = -math.cos(w) * 0.95; z = 1.7 + math.sin(w) * 1.0
        b.box((x, 0, z), (0.5, 0.9, 0.55), "stein", dreh=0.0)
    b.box((0, 0, 2.95), (0.7, 0.9, 0.35)); moos(b, (-1.1, -0.45, 1.5), 0.25); moos(b, (0.9, -0.5, 2.7), 0.22)
def leuchtmoos(b):      # flaches Moospolster 1,6 Felder
    r = b.ring(8, 0.0, 0.8, jit=0.15); t = b.v(0, 0, 0.1)
    for i in range(8): b.fl([r[i], r[(i + 1) % 8], t], "moos", 2)
    for (x, y) in ((0.3, 0.2), (-0.35, -0.1), (0.05, -0.4)):
        q = b.ring(5, 0.05, 0.14, (x, y)); b.spitze(q, 0.32, "moos", 2, (x, y))
def stalagmit(b, groesse):
    h, r = (1.6, 0.34) if groesse == "gross" else (0.7, 0.2); a = b.ring(7, 0, r, jit=0.1); m = b.ring(7, h * 0.5, r * 0.65, dreh=0.4, jit=0.1); b.band(a, m); b.spitze(m, h)

DEFS = [("grotten_mund", lambda b: mund(b), False), ("grotten_bindestein_hell", lambda b: bindestein(b, True), True), ("grotten_bindestein_dunkel", lambda b: bindestein(b, False), False),
        ("grotten_laterne_hell", lambda b: laterne(b, True), True), ("grotten_laterne_aus", lambda b: laterne(b, False), False), ("lichttruhe", lambda b: truhe(b, True), True),
        ("felsbogen", lambda b: felsbogen(b), True), ("leuchtmoos", lambda b: leuchtmoos(b), True), ("stalagmit_gross", lambda b: stalagmit(b, "gross"), False), ("stalagmit_klein", lambda b: stalagmit(b, "klein"), False)]
bpy.ops.wm.read_factory_settings(use_empty=True); pal = paletten(); ergebnis = []; objekte = []
for name, f, an in DEFS:
    b = B(random.Random(name), pal, leucht("licht_" + name, LICHT, an)); f(b); o = b.fertig(name); tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
    assert tris <= MAXTRIS, f"{name}: {tris} Dreiecke"
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.export_scene.gltf(filepath=os.path.join(ZIEL, name + ".glb"), export_format="GLB", use_selection=True, export_image_format="AUTO", export_yup=True, export_apply=True)
    xs = [v.co.x for v in o.data.vertices]; ys = [v.co.y for v in o.data.vertices]; zs = [v.co.z for v in o.data.vertices]
    ergebnis.append((name, tris, "B", round(max(xs) - min(xs), 2), "T", round(max(ys) - min(ys), 2), "H", round(max(zs), 2))); o.hide_render = True; objekte.append(o)
for e in ergebnis: print("grotte:", *e)

if BILD:   # stehende Bilder: transparent, orthografisch von vorn und leicht oben
    os.makedirs(BILD, exist_ok=True); sc = bpy.context.scene
    try: sc.render.engine = "BLENDER_EEVEE_NEXT"
    except TypeError: sc.render.engine = "BLENDER_EEVEE"
    sc.render.film_transparent = True; sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.35, 0.38, 0.46, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 1.2
    ls = bpy.data.lights.new("s", "SUN"); ls.energy = 3.0; lo = bpy.data.objects.new("s", ls); sc.collection.objects.link(lo); lo.rotation_euler = (math.radians(55), 0, math.radians(35))
    cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co
    for o in objekte:
        o.hide_render = False; zs = [v.co.z for v in o.data.vertices]; xs = [v.co.x for v in o.data.vertices]; hh = max(zs); ww = max(xs) - min(xs); gr = max(hh, ww) * 1.15
        cam.ortho_scale = gr; el = math.radians(62); d = 20; co.location = (0, -d * math.sin(el), hh / 2 + d * math.cos(el)); co.rotation_euler = (el, 0, 0)
        px = 256; sc.render.resolution_x = px; sc.render.resolution_y = px; sc.render.filepath = os.path.join(BILD, "wz_" + o.name + ".png"); bpy.ops.render.render(write_still=True); o.hide_render = True
