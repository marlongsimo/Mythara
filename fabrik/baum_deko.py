"""Mythara Fabrik – Deko-Bäume und -Büsche als einfache Modelle (80–120 Dreiecke), flach schattiert, eine Palette-Textur je Modell.

  <blender-python> fabrik/baum_deko.py -- <zielordner> [<vorschau.png>]

Schreibt baum-deko-<art>.glb (laub, tanne, birke, tot, moor) und busch-deko-<art>.glb (rund, hoch, heide) in den Zielordner.
Farbvarianten macht weiter die Bibliothek (farbton/saett/hell in modell3d). Ursprung am Boden, Y oben (glTF), Höhe in Metern.
"""
import bpy, bmesh, math, os, random, sys
from mathutils import Vector

A = sys.argv[sys.argv.index("--") + 1:]; ZIEL = os.path.abspath(A[0]); VOR = os.path.abspath(A[1]) if len(A) > 1 else None
os.makedirs(ZIEL, exist_ok=True); MAXTRIS = 120

# Palette: 4×4 Felder zu je 16 px; Feld i → Mitte ((i%4+.5)/4, 1-(i//4+.5)/4)
PAL = {
 "laub":  ["#6b4a2b", "#4e341d", "#3f7a24", "#5ea02f", "#2f5c1b", "#86bd3f"],
 "tanne": ["#5b3d22", "#43291a", "#1f5a2d", "#2c7a3b", "#17462a", "#4a9a52"],
 "birke": ["#e8e2d2", "#2a2622", "#7fb347", "#a2cf5a", "#5d9438", "#c6e27a"],
 "tot":   ["#6e6358", "#4a4137", "#8a7f72", "#3a322b", "#59503f", "#a59a8a"],
 "moor":  ["#4a3a2a", "#32261b", "#5f7a3a", "#7f9a4a", "#455d2a", "#9fb35a"],
 "busch": ["#5a3f25", "#3d2a18", "#4a8a2c", "#68ac3a", "#356a1f", "#8ccd4e"],
 "heide": ["#5a3f25", "#3d2a18", "#7a8a3a", "#9aa84a", "#5d6c2a", "#b8c466"],
}
STAMM, STAMM_D, LAUB, LAUB_H, LAUB_D, LAUB_HH = 0, 1, 2, 3, 4, 5

def hexrgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))

def palette(art):
    bild = bpy.data.images.new("pal_" + art, 64, 64, alpha=False); px = [0.0] * (64 * 64 * 4)
    for y in range(64):
        for x in range(64):
            i = (3 - y // 16) * 4 + x // 16; c = hexrgb(PAL[art][i]) if i < len(PAL[art]) else (1, 0, 1)   # unten links = Feld 0 (Blender: y von unten)
            px[(y * 64 + x) * 4:(y * 64 + x) * 4 + 4] = (*c, 1)
    bild.pixels = px; bild.pack(); bild.file_format = "PNG"
    m = bpy.data.materials.new("deko_" + art); m.use_nodes = True; nt = m.node_tree; bs = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = bild; t.interpolation = "Closest"; nt.links.new(t.outputs[0], bs.inputs["Base Color"])
    bs.inputs["Roughness"].default_value = 1.0; bs.inputs["Metallic"].default_value = 0.0; return m

def feld(f):
    return ((f % 4 + 0.5) / 4, 1 - (f // 4 + 0.5) / 4)

class B:
    """kleiner Baukasten: Flächen mit Palettenfeld, kantig schattiert"""
    def __init__(s, art): s.bm = bmesh.new(); s.uv = s.bm.loops.layers.uv.new("UV"); s.art = art
    def fl(s, vs, f):
        try: face = s.bm.faces.new(vs)
        except ValueError: return None
        u, v = feld(f)
        for l in face.loops: l[s.uv].uv = (u, v)
        return face
    def ring(s, n, z, r, mitte=(0, 0), dreh=0.0, rnd=None, jit=0.0):
        out = []
        for i in range(n):
            a = dreh + i / n * math.tau; rr = r * (1 + (rnd.uniform(-jit, jit) if rnd else 0))
            out.append(s.bm.verts.new((mitte[0] + math.cos(a) * rr, mitte[1] + math.sin(a) * rr, z)))
        return out
    def band(s, a, b, f, f2=None):
        n = len(a)
        for i in range(n):
            j = (i + 1) % n; s.fl([a[i], a[j], b[j], b[i]], f if (f2 is None or i % 2 == 0) else f2)
    def deckel(s, r, f, unten=False):
        vs = list(r)[::-1] if not unten else list(r)
        s.fl(vs, f)
    def stamm(s, z0, z1, r0, r1, n=6, f=STAMM, f2=STAMM_D, mitte0=(0, 0), mitte1=(0, 0), ringe=1, rnd=None):
        prev = s.ring(n, z0, r0, mitte0, rnd=rnd, jit=0.08 if rnd else 0)
        for k in range(1, ringe + 1):
            t = k / ringe; cur = s.ring(n, z0 + (z1 - z0) * t, r0 + (r1 - r0) * t, (mitte0[0] + (mitte1[0] - mitte0[0]) * t, mitte0[1] + (mitte1[1] - mitte0[1]) * t), rnd=rnd, jit=0.08 if rnd else 0)
            s.band(prev, cur, f, f2); prev = cur
        return prev
    def kugel(s, mitte, rx, ry, rz, rnd, teil=1, jit=0.16, hell=LAUB_H, mittel=LAUB, dunkel=LAUB_D):
        bm2 = bmesh.new(); bmesh.ops.create_icosphere(bm2, subdivisions=teil, radius=1.0)
        vs = {}
        for v in bm2.verts:
            k = 1 + rnd.uniform(-jit, jit); vs[v.index] = s.bm.verts.new((mitte[0] + v.co.x * rx * k, mitte[1] + v.co.y * ry * k, mitte[2] + v.co.z * rz * k))
        for f in bm2.faces:
            n = f.normal; c = hell if n.z > 0.45 else (dunkel if n.z < -0.2 else (mittel if (n.x + n.y) < 0.7 else hell))
            s.fl([vs[v.index] for v in f.verts], c)
        bm2.free()
    def kegel(s, z0, z1, r, n, rnd, mitte=(0, 0), f=LAUB, fh=LAUB_H, fd=LAUB_D, spitze_h=None):
        u = s.ring(n, z0, r, mitte, rnd=rnd, jit=0.1, dreh=rnd.uniform(0, 1)); sp = s.bm.verts.new((mitte[0], mitte[1], z1))
        for i in range(n): s.fl([u[i], u[(i + 1) % n], sp], fh if i % 3 == 0 else f)
        s.fl(u[::-1][:], fd)   # Unterseite (n-Eck)
    def ast(s, a, b, r0, f=STAMM, f2=STAMM_D):
        """Dreikant-Ast von a nach b (Spitze am Ende)"""
        a, b = Vector(a), Vector(b); d = (b - a).normalized(); h = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
        x = d.cross(h).normalized(); y = d.cross(x).normalized(); ring = [s.bm.verts.new(a + (x * math.cos(t) + y * math.sin(t)) * r0) for t in (0, math.tau / 3, 2 * math.tau / 3)]
        sp = s.bm.verts.new(b)
        for i in range(3): s.fl([ring[i], ring[(i + 1) % 3], sp], f if i else f2)
    def fertig(s, name, mat):
        me = bpy.data.meshes.new(name); s.bm.normal_update(); s.bm.to_mesh(me); s.bm.free()
        for p in me.polygons: p.use_smooth = False
        # Unterseiten sollen im Spiel nicht schwarz werden: Normalen leicht nach oben, Kanten bleiben
        ns = []
        for pg in me.polygons:
            n = Vector(pg.normal)
            if n.z < -0.15: n = Vector((n.x * 0.4, n.y * 0.4, 1.0)).normalized()
            ns += [n] * pg.loop_total
        me.normals_split_custom_set(ns)
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(mat); return o

def modell(art, bau):
    rnd = random.Random(art + "1"); b = B(art); bau(b, rnd); return b

def laub(b, r):
    t = b.stamm(0, 1.9, 0.26, 0.15, n=6, rnd=r)
    b.kugel((0, 0, 3.1), 1.65, 1.65, 1.35, r, teil=2)
def tanne(b, r):
    b.stamm(0, 1.0, 0.2, 0.14, n=5, rnd=r)
    for z0, z1, rr in ((0.7, 2.5, 1.55), (1.9, 3.7, 1.2), (3.1, 4.8, 0.85), (4.2, 6.0, 0.5)): b.kegel(z0, z1, rr, 7, r, f=2, fh=3, fd=4)
def birke(b, r):
    b.stamm(0, 2.6, 0.2, 0.12, n=6, f=0, f2=1, rnd=r)
    b.kugel((0, 0, 3.9), 1.0, 1.0, 1.9, r, teil=2, jit=0.12)
def tot(b, r):
    b.stamm(0, 2.6, 0.3, 0.1, n=6, rnd=r, ringe=2)
    b.ast((0, 0, 1.6), (1.5, 0.3, 3.4), 0.12); b.ast((0, 0, 2.0), (-1.3, -0.6, 3.6), 0.11); b.ast((0, 0, 2.5), (0.3, 1.2, 4.2), 0.09)
    b.ast((0.05, 0, 1.0), (-0.9, 0.7, 1.9), 0.1); b.ast((0, 0, 2.6), (-0.2, -0.3, 4.4), 0.07); b.ast((0, 0, 2.2), (1.0, -1.0, 3.2), 0.08)
def moor(b, r):
    b.stamm(0, 2.4, 0.3, 0.17, n=6, mitte0=(0, 0), mitte1=(0.55, 0.15), ringe=2, rnd=r)
    b.kugel((0.7, 0.15, 3.0), 2.1, 1.9, 0.75, r, teil=2, jit=0.14)
def busch_rund(b, r): b.kugel((0, 0, 0.55), 1.05, 1.05, 0.75, r, teil=2, jit=0.14)
def busch_hoch(b, r):
    for (x, y, z, rr) in ((0, 0, 0.8, 0.8), (0.55, 0.3, 0.45, 0.55), (-0.5, -0.2, 0.5, 0.55)): b.kugel((x, y, z), rr, rr, rr * 1.3, r, teil=2 if rr > 0.7 else 1, jit=0.15)
def heide(b, r):
    for i in range(7):
        a = i / 7 * math.tau + r.uniform(-.3, .3); d = 0.25 + (i % 2) * 0.3
        b.kegel(0.0, 0.9 + r.uniform(-.15, .3), 0.34, 5, r, mitte=(math.cos(a) * d, math.sin(a) * d), f=2, fh=3, fd=4)

DEFS = [("baum-deko-laub", "laub", laub), ("baum-deko-tanne", "tanne", tanne), ("baum-deko-birke", "birke", birke), ("baum-deko-tot", "tot", tot), ("baum-deko-moor", "moor", moor),
        ("busch-deko-rund", "busch", busch_rund), ("busch-deko-hoch", "busch", busch_hoch), ("busch-deko-heide", "heide", heide)]
bpy.ops.wm.read_factory_settings(use_empty=True); ergebnis = []
for name, art, f in DEFS:
    bpy.ops.object.select_all(action="DESELECT")
    b = modell(art, f); o = b.fertig(name, palette(art)); tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
    assert tris <= MAXTRIS, f"{name}: {tris} Dreiecke"
    o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.export_scene.gltf(filepath=os.path.join(ZIEL, name + ".glb"), export_format="GLB", use_selection=True, export_image_format="AUTO", export_yup=True)
    h = max(v.co.z for v in o.data.vertices); w = max(max(abs(v.co.x), abs(v.co.y)) for v in o.data.vertices) * 2
    ergebnis.append((name, tris, round(h, 2), round(w, 2))); o.hide_render = False
    o.location = (len(ergebnis) * 4.2 - 20, 0, 0)  # für die Vorschau nebeneinander
    for p in o.data.polygons: pass
    o.select_set(False)
for e in ergebnis: print("deko:", *e)

if VOR:
    sc = bpy.context.scene; sc.render.engine = "BLENDER_EEVEE"; sc.render.resolution_x = 1600; sc.render.resolution_y = 520
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.62, 0.7, 0.78, 1)
    ls = bpy.data.lights.new("s", "SUN"); ls.energy = 3.5; lo = bpy.data.objects.new("s", ls); sc.collection.objects.link(lo); lo.rotation_euler = (math.radians(50), 0, math.radians(-30))
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 0, -0.01)); bpy.context.object.data.materials.append(bpy.data.materials.new("g")); bpy.context.object.active_material.diffuse_color = (0.33, 0.45, 0.22, 1)
    cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; cam.ortho_scale = 38; co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co
    co.location = (-1, -30, 3.8); co.rotation_euler = (math.radians(86), 0, 0); sc.render.filepath = VOR; bpy.ops.render.render(write_still=True)
