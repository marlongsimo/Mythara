"""Mythara Fabrik – Deko-Bäume und -Büsche im kantigen Low-Poly-Stil (80–120 Dreiecke): grobe Kuppel-/Kegelkronen mit unruhigem Rand, Wurzelansatz am Stamm,
das Blattwerk steckt in einer gesprenkelten 128-px-Textur (hart gefiltert, wie dort).

  <blender-python> fabrik/baum_deko.py -- <zielordner> [<vorschau.png>]

Schreibt baum-deko-<art>.glb (laub, tanne, birke, tot, moor) und busch-deko-<art>.glb (rund, hoch, heide) in den Zielordner.
Farbvarianten macht weiter die Bibliothek (farbton/saett/hell in modell3d). Ursprung am Boden, Y oben (glTF), Höhe in Metern.
"""
import bpy, bmesh, math, os, random, sys
from mathutils import Vector

A = sys.argv[sys.argv.index("--") + 1:]; ZIEL = os.path.abspath(A[0]); VOR = os.path.abspath(A[1]) if len(A) > 1 else None
os.makedirs(ZIEL, exist_ok=True); MAXTRIS = 120

# Textur-Atlas 128×128 in vier Vierteln: BLATT (oben links), RINDE (oben rechts), HELL (unten links: Birkenrinde), TOT (unten rechts: graues Holz)
FARBEN = {
 "laub":  dict(blatt=["#2f5a1c", "#3e7324", "#4f8a2c", "#26491a", "#68a03a"], rinde=["#5a3a1e", "#6e4826", "#47301a"]),
 "tanne": dict(blatt=["#17462a", "#1f5a2d", "#2c7038", "#12361f", "#3d8546"], rinde=["#4e331c", "#5e3d22", "#3c2815"]),
 "birke": dict(blatt=["#5d9438", "#72ab42", "#86be50", "#4b7f2c", "#a0d062"], rinde=["#5a3a1e", "#6e4826", "#47301a"]),
 "tot":   dict(blatt=["#6e6358", "#5c5247", "#80756a", "#4a4137", "#938878"], rinde=["#6e6358", "#5c5247", "#80756a"]),
 "moor":  dict(blatt=["#455d2a", "#566f33", "#677f3e", "#394d22", "#7c9448"], rinde=["#4a3a2a", "#5a4733", "#32261b"]),
 "akazie": dict(blatt=["#6f9a3a", "#7fae42", "#93be4c", "#5e8830", "#b0cf5e"], rinde=["#5a4030", "#6b4e3a", "#47321f"]),
 "busch": dict(blatt=["#356a1f", "#448029", "#58983a", "#2b5a18", "#6fb046"], rinde=["#5a3f25", "#6e4a2a", "#3d2a18"]),
 "heide": dict(blatt=["#6b7a2f", "#7e8e3a", "#929f4a", "#566424", "#a8b45c"], rinde=["#5a3f25", "#6e4a2a", "#3d2a18"]),
}
REGION = {"blatt": (0.0, 0.5, 0.5, 1.0), "rinde": (0.5, 0.5, 1.0, 1.0), "hell": (0.0, 0.0, 0.5, 0.5), "tot": (0.5, 0.0, 1.0, 0.5)}   # u0, v0, u1, v1 (v von unten)

def hexrgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))

def palette(art):
    rnd = random.Random(art + "tex"); n = 128; px = [0.0] * (n * n * 4); F = FARBEN[art]
    def setp(x, y, c): px[(y * n + x) * 4:(y * n + x) * 4 + 4] = (*hexrgb(c), 1)
    for y in range(n):
        for x in range(n):
            if y >= 64 and x < 64:        # Blatt: Grundton + kleine Flecken, dazwischen helle und dunkle Sprenkel
                c = F["blatt"][0] if rnd.random() < 0.45 else rnd.choice(F["blatt"])
            elif y >= 64:                 # Rinde: senkrechte Streifen
                c = F["rinde"][(x // 3 + (y // 9) % 2) % 3]
            elif x < 64:                  # Birke: weiß mit dunklen Strichen
                c = "#1f1b18" if (rnd.random() < 0.06 and (y // 2) % 2 == 0) else rnd.choice(["#e8e2d2", "#ddd6c4", "#f0ebdc"])
            else:                         # totes Holz
                c = ["#6e6358", "#5c5247", "#80756a", "#4a4137"][(x // 3 + (y // 7) % 3) % 4]
            setp(x, y, c)
    bild = bpy.data.images.new("pal_" + art, n, n, alpha=False); bild.pixels = px; bild.pack(); bild.file_format = "PNG"
    m = bpy.data.materials.new("deko_" + art); m.use_nodes = True; nt = m.node_tree; bs = next(nd for nd in nt.nodes if nd.type == "BSDF_PRINCIPLED")
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = bild; t.interpolation = "Closest"; nt.links.new(t.outputs[0], bs.inputs["Base Color"])
    bs.inputs["Roughness"].default_value = 1.0; bs.inputs["Metallic"].default_value = 0.0; return m

class B:
    def __init__(s, art, rnd): s.bm = bmesh.new(); s.uv = s.bm.loops.layers.uv.new("UV"); s.art = art; s.r = rnd
    def fl(s, vs, reg, flipn=False):
        try: face = s.bm.faces.new(vs)
        except ValueError: return None
        u0, v0, u1, v1 = REGION[reg]; w, h = (u1 - u0), (v1 - v0)
        # Fläche zufällig im Viertel platzieren; die Ecken bleiben nah beisammen (0.28 des Viertels), so bleibt das Blattwerk körnig
        cu, cv = s.r.uniform(0.2, 0.8), s.r.uniform(0.2, 0.8); c = sum((v.co for v in vs), Vector()) / len(vs)
        nn = face.normal if face.normal.length > 0 else Vector((0, 0, 1)); ax = nn.cross(Vector((0, 0, 1)) if abs(nn.z) < 0.9 else Vector((1, 0, 0))).normalized(); ay = nn.cross(ax).normalized()
        pts = [((l.vert.co - c).dot(ax), (l.vert.co - c).dot(ay)) for l in face.loops]
        ext = max(max(abs(x) for x, _ in pts), max(abs(y) for _, y in pts), 0.01) * 2     # Fläche in der Fläche abwickeln, so groß wie es im Viertel Platz hat (höchstens 0,5 je Meter)
        k = min(0.5, 0.9 / ext); sl = 0.5 - ext * k / 2
        for l, (x, y) in zip(face.loops, pts): l[s.uv].uv = (u0 + (0.5 + (cu - 0.5) * 2 * sl * 0 + x * k + (cu - 0.5) * 2 * sl) * w, v0 + (0.5 + y * k + (cv - 0.5) * 2 * sl) * h)
        return face
    def ring(s, n, z, r, mitte=(0, 0), dreh=0.0, jit=0.0):
        return [s.bm.verts.new((mitte[0] + math.cos(dreh + i / n * math.tau) * r * (1 + s.r.uniform(-jit, jit)), mitte[1] + math.sin(dreh + i / n * math.tau) * r * (1 + s.r.uniform(-jit, jit)), z)) for i in range(n)]
    def band(s, a, b, reg):
        n = len(a)
        for i in range(n): j = (i + 1) % n; s.fl([a[i], a[j], b[j], b[i]], reg)
    def stamm(s, z0, z1, r0, r1, n=6, m0=(0, 0), m1=(0, 0), ringe=1, reg="rinde", wurzeln=True):
        """Stamm mit Wurzelansatz: unterer Ring weitet sich, ein paar Wurzelzipfel"""
        fuss = s.ring(n, z0, r0 * 1.0, m0, jit=0.05); ring1 = s.ring(n, z0 + 0.35, r0 * 0.78, m0, jit=0.05); s.band(fuss, ring1, reg); prev = ring1
        for k in range(1, ringe + 1):
            t = k / ringe; cur = s.ring(n, z0 + 0.35 + (z1 - z0 - 0.35) * t, r0 * 0.78 + (r1 - r0 * 0.78) * t, (m0[0] + (m1[0] - m0[0]) * t, m0[1] + (m1[1] - m0[1]) * t), jit=0.05)
            s.band(prev, cur, reg); prev = cur
        if wurzeln:
            for i in range(0, n, 2):
                a = i / n * math.tau + 0.2; p = s.bm.verts.new((m0[0] + math.cos(a) * r0 * 2.3, m0[1] + math.sin(a) * r0 * 2.3, z0 - 0.02))
                s.fl([fuss[i], fuss[(i + 1) % n], p], reg)
        return prev
    def kuppel(s, profil, n, m=(0, 0), reg="blatt", zacken=0.0, spitze=True, boden=True):
        """Krone als Drehkörper: profil = [(z, r), …] von unten nach oben; unruhiger Rand: untere Ringe wechseln Radius/Höhe"""
        ringe = []
        for k, (z, r) in enumerate(profil):
            ring = s.ring(n, z, r, m, dreh=0.3 * k, jit=0.2)
            if k == 0 and zacken:
                for i, v in enumerate(ring):
                    if i % 2: v.co.z -= zacken * 1.5; v.co.x = m[0] + (v.co.x - m[0]) * 0.7; v.co.y = m[1] + (v.co.y - m[1]) * 0.7
            ringe.append(ring)
        for a, b in zip(ringe, ringe[1:]): s.band(a, b, reg)
        if spitze:
            top = s.bm.verts.new((m[0], m[1], profil[-1][0] + 0.45))
            for i in range(n): s.fl([ringe[-1][i], ringe[-1][(i + 1) % n], top], reg)
        if boden: s.fl(ringe[0][::-1], reg)
    def ast(s, a, b, r0, reg="rinde"):
        a, b = Vector(a), Vector(b); d = (b - a).normalized(); h = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
        x = d.cross(h).normalized(); y = d.cross(x).normalized(); ring = [s.bm.verts.new(a + (x * math.cos(t) + y * math.sin(t)) * r0) for t in (0, math.tau / 3, 2 * math.tau / 3)]
        sp = s.bm.verts.new(b)
        for i in range(3): s.fl([ring[i], ring[(i + 1) % 3], sp], reg)
    def fertig(s, name, mat):
        me = bpy.data.meshes.new(name); s.bm.normal_update(); s.bm.to_mesh(me); s.bm.free()
        for p in me.polygons: p.use_smooth = False
        ns = []
        for pg in me.polygons:     # Unterseiten sollen im Spiel nicht schwarz werden
            n = Vector(pg.normal)
            if n.z < -0.15: n = Vector((n.x * 0.4, n.y * 0.4, 1.0)).normalized()
            ns += [n] * pg.loop_total
        me.normals_split_custom_set(ns)
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(mat); return o

def laub(b):      # Eiche: runde, an der Spitze angespitzte Kuppel mit Zipfelrand
    b.stamm(0, 2.0, 0.3, 0.17, n=6); b.kuppel([(1.4, 1.5), (2.2, 1.95), (3.1, 1.6), (3.9, 0.9)], 8, m=(0, 0), zacken=0.45)
def tanne(b):     # Kegelkrone, zwei Stufen
    b.stamm(0, 1.2, 0.26, 0.15, n=6); b.kuppel([(0.9, 1.5), (2.6, 0.95), (3.2, 1.05), (4.7, 0.45)], 7, m=(0, 0), reg="blatt", zacken=0.35)
def birke(b):     # schmale, hohe Kuppel auf hellem Stamm
    b.stamm(0, 2.6, 0.2, 0.12, n=6, reg="hell"); b.kuppel([(2.2, 0.95), (3.4, 1.15), (4.6, 0.8)], 8, m=(0, 0), zacken=0.3)
def tot(b):
    b.stamm(0, 2.6, 0.32, 0.1, n=6, ringe=2, reg="tot")
    for a, c, r in (((0, 0, 1.6), (1.5, 0.3, 3.4), 0.12), ((0, 0, 2.0), (-1.3, -0.6, 3.6), 0.11), ((0, 0, 2.5), (0.3, 1.2, 4.2), 0.09), ((0.05, 0, 1.0), (-0.9, 0.7, 1.9), 0.1), ((0, 0, 2.6), (-0.2, -0.3, 4.4), 0.07), ((0, 0, 2.2), (1.0, -1.0, 3.2), 0.08)): b.ast(a, c, r, "tot")
def moor(b):      # breite, flache Kuppel auf schiefem Stamm
    b.stamm(0, 2.3, 0.32, 0.18, n=6, m1=(0.5, 0.15), ringe=2); b.kuppel([(2.0, 1.9), (2.5, 2.5), (3.1, 1.7)], 8, m=(0.6, 0.15), zacken=0.3)
def busch_rund(b): b.kuppel([(0.1, 1.05), (0.6, 1.1), (1.1, 0.55)], 8, m=(0, 0), zacken=0.15, boden=False)
def busch_hoch(b):
    b.kuppel([(0.1, 0.8), (0.8, 0.85), (1.5, 0.4)], 7, m=(0, 0), zacken=0.15, boden=False); b.kuppel([(0.1, 0.5), (0.5, 0.55), (0.9, 0.25)], 6, m=(0.75, 0.35), spitze=False, boden=False); b.kuppel([(0.1, 0.5), (0.5, 0.55), (0.9, 0.25)], 6, m=(-0.7, -0.3), spitze=False, boden=False)
def heide(b):
    for i in range(7):
        a = i / 7 * math.tau + b.r.uniform(-.3, .3); d = 0.25 + (i % 2) * 0.3
        b.kuppel([(0.0, 0.34)], 5, m=(math.cos(a) * d, math.sin(a) * d), boden=True) if False else None
        m = (math.cos(a) * d, math.sin(a) * d); u = b.ring(5, 0.0, 0.34, m, jit=0.1); sp = b.bm.verts.new((m[0], m[1], 0.9 + b.r.uniform(-.15, .3)))
        for k in range(5): b.fl([u[k], u[(k + 1) % 5], sp], "blatt")

def akazie(b):    # flache Schirmkrone aus überlappenden Scheiben auf schlankem, leicht schiefem Stamm (Glutsande), ~5,8 m hoch
    b.stamm(0, 4.4, 0.24, 0.1, n=5, m1=(0.35, 0.1), ringe=1)
    for (x, y, z, r, n) in ((0.4, 0.1, 4.7, 2.0, 7), (-1.7, 0.6, 4.3, 1.5, 6), (2.0, -0.7, 4.2, 1.6, 6), (0.0, -1.2, 5.0, 1.2, 6)):
        u = b.ring(n, z, r, (x, y), jit=0.12); o = b.ring(n, z + 0.45 + b.r.uniform(0, 0.4), r * 0.72, (x, y), dreh=0.2, jit=0.12)
        b.band(u, o, "blatt"); b.fl(o[::-1] if False else o, "blatt")

DEFS = [("baum-deko-laub", "laub", laub), ("baum-deko-tanne", "tanne", tanne), ("baum-deko-birke", "birke", birke), ("baum-deko-tot", "tot", tot), ("baum-deko-moor", "moor", moor), ("baum-deko-akazie", "akazie", akazie),
        ("busch-deko-rund", "busch", busch_rund), ("busch-deko-hoch", "busch", busch_hoch), ("busch-deko-heide", "heide", heide)]
bpy.ops.wm.read_factory_settings(use_empty=True); ergebnis = []
for name, art, f in DEFS:
    bpy.ops.object.select_all(action="DESELECT")
    b = B(art, random.Random(name)); f(b); o = b.fertig(name, palette(art)); tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
    assert tris <= MAXTRIS, f"{name}: {tris} Dreiecke"
    o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.export_scene.gltf(filepath=os.path.join(ZIEL, name + ".glb"), export_format="GLB", use_selection=True, export_image_format="AUTO", export_yup=True)
    h = max(v.co.z for v in o.data.vertices); w = max(max(abs(v.co.x), abs(v.co.y)) for v in o.data.vertices) * 2
    ergebnis.append((name, tris, round(h, 2), round(w, 2))); o.location = (len(ergebnis) * 4.4 - 20, 0, 0); o.select_set(False)
for e in ergebnis: print("deko:", *e)

if VOR:
    sc = bpy.context.scene; sc.render.engine = "BLENDER_EEVEE"; sc.render.resolution_x = 1600; sc.render.resolution_y = 520
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.62, 0.7, 0.78, 1)
    ls = bpy.data.lights.new("s", "SUN"); ls.energy = 3.5; lo = bpy.data.objects.new("s", ls); sc.collection.objects.link(lo); lo.rotation_euler = (math.radians(50), 0, math.radians(-30))
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -0.01)); bpy.context.object.data.materials.append(bpy.data.materials.new("g")); bpy.context.object.active_material.diffuse_color = (0.33, 0.45, 0.22, 1)
    cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; cam.ortho_scale = 38; co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co
    co.location = (-1, -30, 3.8); co.rotation_euler = (math.radians(86), 0, 0); sc.render.filepath = VOR; bpy.ops.render.render(write_still=True)
