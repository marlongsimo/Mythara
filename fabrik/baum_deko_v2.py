"""Mythara Fabrik – Deko-Bäume und -Büsche v2 (für die Godot-Welt und den Browser): runde, weich beleuchtete Kronen aus mehreren Blättergruppen statt dunkler
Kuppeln, Farbverlauf von dunkel unten nach hell oben (mit Verlauf-Bild statt Sprenkeln), Kegelstufen mit Zackensaum bei den Tannen, lesbare Stämme mit Wurzelfuß.
Gleiche Namen, Maße (Höhe und Breite wie v1) und Ursprung am Boden wie fabrik/baum_deko.py, damit die Weltbibliothek (objekte.json, Farbton/Sättigung/Helligkeit) unverändert bleibt.

  <blender-python> fabrik/baum_deko_v2.py -- <zielordner>

Schreibt baum-deko-{laub,tanne,birke,tot,moor,akazie}.glb und busch-deko-{rund,hoch,heide}.glb (Bäume ≤ 380, Büsche ≤ 190 Dreiecke; v1: ≤ 120).
Weiche Beleuchtung: Normalen zeigen von der Kronenmitte nach außen (gemischt mit der Gruppe), Unterseiten werden aufgehellt. Verlauf-Bild 128 px, linear gefiltert."""
import bpy, bmesh, math, os, random, sys
from mathutils import Vector

A = sys.argv[sys.argv.index("--") + 1:]; ZIEL = os.path.abspath(A[0]); os.makedirs(ZIEL, exist_ok=True)
MAX = {"baum": 380, "busch": 190}

def hexrgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))

# Verlauf je Art von dunkel (unten) nach hell (oben); Rinde je Art
FARBEN = {
 "laub":   dict(blatt=["#2a5e1c", "#3d7b25", "#559a30", "#72b440", "#8fca52"], rinde=["#6a4626", "#80562e", "#573a20"]),
 "tanne":  dict(blatt=["#14452a", "#1d5f35", "#2f8044", "#4da05a", "#73bd76"], rinde=["#5e3e22", "#724a2a", "#4a3019"]),
 "birke":  dict(blatt=["#4f8d33", "#66a53e", "#7fba4a", "#98cc58", "#b0de70"], rinde=["#6a4626", "#80562e", "#573a20"]),
 "tot":    dict(blatt=["#4d443b", "#6a6054", "#857a6c", "#a0958a", "#b8ada0"], rinde=["#6e6358", "#857a6c", "#574e44"]),
 "moor":   dict(blatt=["#34502a", "#476a34", "#5f8640", "#7fa352", "#9ec068"], rinde=["#4e3e2c", "#625038", "#3a2d1f"]),
 "akazie": dict(blatt=["#667f2f", "#7c9c36", "#92b23f", "#a8c64e", "#bdd864"], rinde=["#6a4e38", "#7e5e46", "#54392a"]),
 "busch":  dict(blatt=["#2f6a22", "#418527", "#57a035", "#72b947", "#8dd05e"], rinde=["#6a4626", "#80562e", "#573a20"]),
 "heide":  dict(blatt=["#5a6a2a", "#74852f", "#929f40", "#b0ba58", "#cdd47a"], rinde=["#6a4626", "#80562e", "#573a20"]),
}
REGION = {"blatt": (0.0, 0.5, 0.5, 1.0), "rinde": (0.5, 0.5, 1.0, 1.0), "hell": (0.0, 0.0, 0.5, 0.5), "tot": (0.5, 0.0, 1.0, 0.5)}   # u0, v0, u1, v1 (v von unten)

def mischen(liste, t):
    t = max(0.0, min(1.0, t)) * (len(liste) - 1); i = min(len(liste) - 2, int(t)); f = t - i; a, b = hexrgb(liste[i]), hexrgb(liste[i + 1]); return tuple(a[k] + (b[k] - a[k]) * f for k in range(3))

def material(art):
    rnd = random.Random(art + "v2"); n = 128; px = [0.0] * (n * n * 4); F = FARBEN[art]
    def setp(x, y, c, h=1.0): px[(y * n + x) * 4:(y * n + x) * 4 + 4] = (min(1, c[0] * h), min(1, c[1] * h), min(1, c[2] * h), 1)
    spalte = [1.0 + rnd.uniform(-0.07, 0.07) for _ in range(64)]                       # jede Spalte leicht heller/dunkler: Flächen einer Krone unterscheiden sich fein
    for y in range(n):
        for x in range(n):
            if y >= 64 and x < 64: setp(x, y, mischen(F["blatt"], (y - 64) / 63.0), spalte[x])               # Blatt: Verlauf von unten (dunkel) nach oben (hell)
            elif y >= 64:                                                                                    # Rinde: weiche senkrechte Streifen
                s_ = (x - 64) // 6; setp(x, y, hexrgb(F["rinde"][s_ % 3]), 1.0 + 0.06 * math.sin((y - 64) * 0.35 + s_))
            elif x < 64:                                                                                     # Birke: weiß mit dunklen Strichen
                setp(x, y, hexrgb("#1f1b18") if (y % 9 == 2 and (x // 5) % 3 != 0 and rnd.random() < 0.55) else hexrgb(["#ece6d6", "#e2dbc8", "#f2eee0"][(x // 6) % 3]))
            else: setp(x, y, hexrgb(["#6e6358", "#857a6c", "#574e44", "#9a8f82"][((x - 64) // 5) % 4]), 1.0 + 0.05 * math.sin(y * 0.5))   # totes Holz
    bild = bpy.data.images.new("v2_" + art, n, n, alpha=False); bild.pixels = px; bild.pack(); bild.file_format = "PNG"
    m = bpy.data.materials.new("deko_" + art); m.use_nodes = True; nt = m.node_tree; bs = next(nd for nd in nt.nodes if nd.type == "BSDF_PRINCIPLED")
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = bild; t.interpolation = "Linear"; nt.links.new(t.outputs[0], bs.inputs["Base Color"])
    bs.inputs["Roughness"].default_value = 1.0; bs.inputs["Metallic"].default_value = 0.0; return m

class Bau:
    def __init__(s, art, rnd): s.bm = bmesh.new(); s.uv = s.bm.loops.layers.uv.new("UV"); s.art = art; s.r = rnd; s.nrm = {}; s.ton = {}; s.fnr = 0; s.kron = None
    def vert(s, co, n=None, ton=0.5):
        v = s.bm.verts.new(co); s.nrm[v] = (Vector(n).normalized() if n is not None else Vector((0, 0, 1))); s.ton[v] = ton; return v
    def flaeche(s, vs, reg):
        try: f = s.bm.faces.new(vs)
        except ValueError: return None
        s.fnr += 1; u0, v0, u1, v1 = REGION[reg]; w, h = u1 - u0, v1 - v0
        if reg == "blatt": uf = u0 + w * (0.08 + 0.84 * ((s.fnr * 0.618034) % 1.0))               # eine Spalte je Fläche, Höhenton je Eckpunkt
        else: uf = u0 + w * (0.05 + 0.9 * ((s.fnr * 0.382) % 1.0))
        for l in f.loops:
            t = s.ton[l.vert]; l[s.uv].uv = (uf, v0 + h * (0.03 + 0.94 * t)) if reg == "blatt" else (uf, v0 + h * (0.04 + 0.92 * ((l.vert.co.z * 0.37) % 1.0)))
        return f
    def blatt_ton(s, p, n):
        """Höhenton einer Kronenstelle: unten dunkel, oben hell; nach oben zeigende Normalen etwas heller"""
        z0, z1 = s.kron["z"]; t = (p.z - z0) / max(1e-6, z1 - z0); return max(0.0, min(1.0, 0.06 + 0.64 * t + 0.18 * (n.z * 0.5 + 0.5)))
    def blob(s, c, rx, ry, rz, seg=7, ring=4, jit=0.14, reg="blatt", unten=True):
        """Blättergruppe: gestauchte Kugel mit unruhiger Oberfläche, Normalen halb zur Gruppe, halb zur Kronenmitte (weiche Beleuchtung)"""
        c = Vector(c); K = s.kron; Kc = Vector(K["c"]); Kr = K["r"]; ringe = []; offs = s.r.uniform(0, math.tau)
        def mk(p, lokal):
            nk = Vector(((p.x - Kc.x) / Kr[0], (p.y - Kc.y) / Kr[1], (p.z - Kc.z) / Kr[2])).normalized(); nl = lokal.normalized(); n = (nl * 0.45 + nk * 0.55).normalized()
            if n.z < 0: n.z *= 0.45; n = n.normalized()
            return s.vert(p, n, s.blatt_ton(p, n))
        bot = mk(c + Vector((0, 0, -rz * 0.92)), Vector((0, 0, -1)))
        for k in range(1, ring):
            phi = math.pi * k / ring; rr = math.sin(phi); z = -math.cos(phi); row = []
            for i in range(seg):
                a = offs + i / seg * math.tau + k * 0.5; j = 1 + s.r.uniform(-jit, jit); p = c + Vector((math.cos(a) * rx * rr * j, math.sin(a) * ry * rr * j, z * rz * (1 + s.r.uniform(-jit * 0.5, jit * 0.5))))
                row.append(mk(p, Vector((math.cos(a) * rr / rx, math.sin(a) * rr / ry, z / rz))))
            ringe.append(row)
        top = mk(c + Vector((0, 0, rz)), Vector((0, 0, 1)))
        if unten:
            for i in range(seg): s.flaeche([bot, ringe[0][(i + 1) % seg], ringe[0][i]], reg)
        for a, b in zip(ringe, ringe[1:]):
            for i in range(seg): j = (i + 1) % seg; s.flaeche([a[i], a[j], b[j]], reg); s.flaeche([a[i], b[j], b[i]], reg)
        for i in range(seg): s.flaeche([ringe[-1][i], ringe[-1][(i + 1) % seg], top], reg)
    def rohr(s, pts, radien, n=6, reg="rinde", fuss=0.0, kappe=False):
        """Röhre (Stamm, Ast) entlang der Punkte pts mit Radien; fuss > 0 weitet den untersten Ring (Wurzelfuß)"""
        ringe = []
        for k, (p, r) in enumerate(zip(pts, radien)):
            p = Vector(p); d = (Vector(pts[min(k + 1, len(pts) - 1)]) - Vector(pts[max(k - 1, 0)])).normalized(); h = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
            x = d.cross(h).normalized(); y = d.cross(x).normalized(); rr = r * (1 + fuss) if k == 0 else r; row = []
            for i in range(n):
                a = i / n * math.tau + k * 0.3; dirv = x * math.cos(a) + y * math.sin(a); row.append(s.vert(p + dirv * rr * (1 + s.r.uniform(-0.06, 0.06)), dirv + Vector((0, 0, 0.25)), min(1.0, 0.1 + 0.15 * k)))
            ringe.append(row)
        for a, b in zip(ringe, ringe[1:]):
            for i in range(n): j = (i + 1) % n; s.flaeche([a[i], a[j], b[j]], reg); s.flaeche([a[i], b[j], b[i]], reg)
        if kappe:
            sp = s.vert(Vector(pts[-1]) + (Vector(pts[-1]) - Vector(pts[-2])).normalized() * radien[-1] * 0.6, (Vector(pts[-1]) - Vector(pts[-2])), 0.5)
            for i in range(n): s.flaeche([ringe[-1][i], ringe[-1][(i + 1) % n], sp], reg)
        return ringe
    def stufe(s, z0, z1, r, n=12, haengen=0.22, reg="blatt"):
        """Tannenstufe: Kegel mit Zackensaum (jede zweite Spitze länger und tiefer), Unterseite geschlossen"""
        ring = []
        for i in range(n):
            a = i / n * math.tau + s.r.uniform(-0.05, 0.05); lang = i % 2 == 0; rr = r * (1.0 if lang else 0.74) * (1 + s.r.uniform(-0.06, 0.06)); z = z0 - (haengen if lang else 0.0)
            n_ = (Vector((math.cos(a), math.sin(a), 0)) * 0.8 + Vector((0, 0, 0.55))).normalized(); p = Vector((math.cos(a) * rr, math.sin(a) * rr, z)); ring.append(s.vert(p, n_, s.blatt_ton(p, n_) * 0.85))
        ap = s.vert((0, 0, z1), (0, 0, 1), min(1.0, s.blatt_ton(Vector((0, 0, z1)), Vector((0, 0, 1))) + 0.1)); cb = s.vert((0, 0, z0 + 0.1), (0, 0, 0.4), s.blatt_ton(Vector((0, 0, z0)), Vector((0, 0, 0.4))) * 0.6)
        for i in range(n): j = (i + 1) % n; s.flaeche([ring[i], ring[j], ap], reg); s.flaeche([ring[j], ring[i], cb], reg)
    def fertig(s, name, mat):
        s.bm.verts.index_update(); me = bpy.data.meshes.new(name); nrm = [None] * len(s.bm.verts)
        for v in s.bm.verts: nrm[v.index] = s.nrm[v] if v in s.nrm else Vector((0, 0, 1))
        verkehrt = sum(1 for f in s.bm.faces if sum((nrm[v.index] for v in f.verts), Vector()).dot(f.normal) < -0.05); s.bm.to_mesh(me); s.bm.free(); me.normals_split_custom_set_from_vertices([tuple(n) for n in nrm])
        print("  Flächen mit Gegenrichtung:", verkehrt, "von", len(me.polygons))
        for p in me.polygons: p.use_smooth = True
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(mat); return o

def kron(b, c, r, z):
    b.kron = {"c": c, "r": r, "z": z}

# ---------------------------------------------------------------- Arten ----------------------------------------------------------------------------------------------
def laub(b):      # Eiche: breite runde Krone aus sechs Blättergruppen auf kräftigem Stamm
    kron(b, (0, 0, 3.1), (2.1, 2.0, 1.4), (1.6, 4.4))
    b.rohr([(0, 0, 0), (0.03, 0.0, 0.4), (0.12, 0.05, 1.3), (0.05, 0.1, 2.3)], [0.34, 0.27, 0.22, 0.18], 6, fuss=0.55)
    for c, r in (((0.0, 0.0, 3.05), (1.6, 1.55, 1.2)), ((1.25, 0.35, 2.7), (1.05, 1.0, 0.95)), ((-1.15, 0.5, 2.75), (1.0, 1.0, 0.95)), ((-0.35, -1.15, 2.7), (1.0, 0.95, 0.9)), ((0.55, 1.0, 3.4), (0.95, 0.9, 0.9)), ((-0.1, -0.1, 3.6), (0.95, 0.9, 0.8))):
        b.blob(c, *r, seg=7, ring=4)
def tanne(b):     # Fichte: fünf Kegelstufen mit Zackensaum auf dünnem Stamm
    kron(b, (0, 0, 3.0), (1.9, 1.9, 2.4), (0.9, 5.15))
    b.rohr([(0, 0, 0), (0, 0, 0.35), (0, 0, 1.1), (0, 0, 1.6)], [0.27, 0.19, 0.16, 0.13], 6, fuss=0.5)
    for z0, z1, r in ((0.85, 2.3, 1.75), (1.65, 3.0, 1.5), (2.45, 3.7, 1.2), (3.2, 4.4, 0.9), (3.9, 5.15, 0.6)): b.stufe(z0, z1, r, 12)
def birke(b):     # Birke: schlanker weißer Stamm, luftige hellgrüne Krone aus fünf kleinen Gruppen
    kron(b, (0, 0, 4.0), (1.4, 1.4, 1.3), (2.9, 5.05))
    b.rohr([(0, 0, 0), (0.0, 0.0, 0.4), (0.08, 0.04, 1.8), (0.0, 0.1, 3.2), (-0.05, 0.1, 3.9)], [0.24, 0.17, 0.14, 0.11, 0.08], 6, reg="hell", fuss=0.5)
    for c, r in (((0.0, 0.05, 3.95), (0.95, 0.9, 1.0)), ((0.6, 0.2, 3.25), (0.75, 0.7, 0.65)), ((-0.55, -0.3, 3.4), (0.8, 0.75, 0.7)), ((0.1, 0.65, 4.5), (0.7, 0.65, 0.65)), ((-0.25, -0.5, 4.5), (0.65, 0.6, 0.6))):
        b.blob(c, *r, seg=7, ring=4, jit=0.16)
def tot(b):       # toter Baum: grauer Stamm mit kahlen Ästen
    kron(b, (0, 0, 3.0), (1.6, 1.6, 1.6), (1.0, 4.4))
    b.rohr([(0, 0, 0), (0.0, 0.0, 0.45), (0.05, 0.0, 1.5), (0.0, 0.1, 2.5), (-0.05, 0.1, 3.0)], [0.4, 0.3, 0.22, 0.15, 0.1], 6, reg="tot", fuss=0.6, kappe=True)
    for a, c, r in (((0, 0, 1.6), (1.5, 0.3, 3.4), 0.12), ((0, 0, 2.0), (-1.3, -0.6, 3.6), 0.11), ((0, 0, 2.5), (0.3, 1.2, 4.2), 0.09), ((0.05, 0, 1.0), (-0.9, 0.7, 1.9), 0.1), ((0, 0, 2.6), (-0.2, -0.3, 4.4), 0.07)):
        m = (Vector(a) + Vector(c)) * 0.5 + Vector((0.0, 0.0, 0.15)); b.rohr([a, m, c], [r, r * 0.7, r * 0.3], 4, reg="tot", kappe=True)
def moor(b):      # Moorbaum: schiefer knorriger Stamm, breite flache dunkle Krone
    kron(b, (0.6, 0.15, 2.8), (3.0, 2.4, 0.9), (2.2, 3.6))
    b.rohr([(0, 0, 0), (0.1, 0.0, 0.5), (0.35, 0.1, 1.4), (0.55, 0.15, 2.4)], [0.38, 0.3, 0.24, 0.2], 6, fuss=0.6)
    for c, r in (((0.6, 0.15, 2.95), (2.3, 2.1, 0.75)), ((-1.6, -0.2, 2.75), (1.5, 1.4, 0.6)), ((2.35, 0.6, 2.7), (1.35, 1.3, 0.6)), ((0.3, 1.5, 2.85), (1.3, 1.2, 0.6))):
        b.blob(c, *r, seg=8, ring=3, jit=0.13)
def akazie(b):    # Akazie: flache Schirmkrone aus vier Scheiben auf schlankem schiefem Stamm
    kron(b, (0.2, 0, 4.9), (3.6, 2.8, 0.7), (4.3, 5.7))
    b.rohr([(0, 0, 0), (0.1, 0.0, 0.5), (0.25, 0.08, 2.2), (0.4, 0.1, 4.0)], [0.26, 0.19, 0.14, 0.11], 5, fuss=0.5)
    for a, c, r in (((0.3, 0.1, 3.4), (-1.5, 0.5, 4.3), 0.07), ((0.3, 0.1, 3.4), (1.8, -0.6, 4.2), 0.07)): b.rohr([a, c], [r * 1.5, r], 4, kappe=True)
    for c, r in (((0.4, 0.1, 4.95), (2.2, 2.1, 0.55)), ((-1.65, 0.55, 4.5), (1.5, 1.45, 0.5)), ((2.0, -0.7, 4.45), (1.6, 1.5, 0.5)), ((0.0, -1.2, 5.15), (1.3, 1.25, 0.5))):
        b.blob(c, *r, seg=8, ring=3, jit=0.12)
def busch_rund(b):
    kron(b, (0, 0, 0.75), (1.4, 1.3, 0.85), (0.0, 1.55))
    for c, r in (((0.0, 0.0, 0.75), (1.0, 1.0, 0.8)), ((0.75, 0.3, 0.55), (0.8, 0.8, 0.55)), ((-0.65, -0.4, 0.55), (0.85, 0.8, 0.55))): b.blob(c, *r, seg=7, ring=4, unten=False)
def busch_hoch(b):
    kron(b, (0, 0, 0.9), (1.35, 1.3, 1.0), (0.0, 1.95))
    for c, r in (((0.0, 0.0, 0.95), (0.9, 0.9, 1.0)), ((0.75, 0.3, 0.6), (0.7, 0.7, 0.6)), ((-0.7, -0.3, 0.6), (0.7, 0.7, 0.6)), ((0.1, -0.75, 0.55), (0.65, 0.65, 0.55))): b.blob(c, *r, seg=6, ring=4, unten=False)
def heide(b):
    kron(b, (0, 0, 0.5), (0.9, 0.9, 0.7), (0.0, 1.16))
    for i in range(7):
        a = i / 7 * math.tau + b.r.uniform(-.3, .3); d = 0.1 + (i % 2) * 0.4; b.blob((math.cos(a) * d, math.sin(a) * d, 0.45 + 0.1 * (i % 3)), 0.38, 0.38, 0.55 + 0.1 * (i % 3), seg=5, ring=3, jit=0.2, unten=False)

DEFS = [("baum-deko-laub", "laub", laub, "baum"), ("baum-deko-tanne", "tanne", tanne, "baum"), ("baum-deko-birke", "birke", birke, "baum"), ("baum-deko-tot", "tot", tot, "baum"),
        ("baum-deko-moor", "moor", moor, "baum"), ("baum-deko-akazie", "akazie", akazie, "baum"), ("busch-deko-rund", "busch", busch_rund, "busch"), ("busch-deko-hoch", "busch", busch_hoch, "busch"), ("busch-deko-heide", "heide", heide, "busch")]
bpy.ops.wm.read_factory_settings(use_empty=True)
for name, art, f, klasse in DEFS:
    bpy.ops.object.select_all(action="DESELECT")
    b = Bau(art, random.Random(name)); f(b); o = b.fertig(name, material(art)); tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
    assert tris <= MAX[klasse], f"{name}: {tris} Dreiecke"
    o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.export_scene.gltf(filepath=os.path.join(ZIEL, name + ".glb"), export_format="GLB", use_selection=True, export_image_format="AUTO", export_yup=True)
    h = max(v.co.z for v in o.data.vertices); w = max(max(abs(v.co.x), abs(v.co.y)) for v in o.data.vertices) * 2
    print("deko:", name, tris, round(h, 2), round(w, 2)); bpy.data.objects.remove(o)
