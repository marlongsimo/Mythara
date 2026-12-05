"""Mythara Fabrik – die sechs Holzfällerei-Bäume (Eiche, Tanne, Eibe, Moorweide, Kernbaum, Weltenbaum-Setzling) samt Stümpfen.
Vorgaben: höchstens 400 Dreiecke, 5,5 m hoch (Modelle werden zuerst in Kleinmaß gebaut und dann auf 5,5 m skaliert), Stamm höchstens 1 m breit (ein Tile), Krone darf bis 2 m über die Nachbarfelder ragen wie bei OSRS (wird am Ende eingepasst), kantig, Textur trägt die Arbeit.
Blaue Adern in Rinde und Laub: der Shader in client/welt3d/sammeln3d.ts lässt alles Blaue (Farbton ~210°) pulsieren und beim Kernschlag aufglühen.
  <blender-python> fabrik/baum_holz.py -- <ziel_ordner> [vorschau_ordner]
Schreibt holz-<art>-neu.glb und holz-<art>-neu-stumpf.glb (Texturen eingebettet)."""
import bpy, bmesh, sys, os, math, random
from mathutils import Vector
A = sys.argv[sys.argv.index("--") + 1:]; ZIEL = os.path.abspath(A[0]); VOR = os.path.abspath(A[1]) if len(A) > 1 else None
os.makedirs(ZIEL, exist_ok=True)
HOEHE, BREITE, STAMMBREITE, MAXTRIS = 2.5, 2.0, 1.0, 400
ADER = [("#0b3f8c", 1.0), ("#1a7fe6", 0.65), ("#55b4ff", 0.3)]   # Saum, Mitte, heller Kern (Farbton ~208°, kräftig gesättigt: so lässt der Shader jede Stufe unterschiedlich stark leuchten = weicher Glutrand)
ZIELHOEHE = 5.5                  # fertige Höhe der Bäume in Metern (Stümpfe bekommen denselben Faktor)
FAKT = {}
DICKE = {"eiche": 1.55, "tanne": 1.5, "eibe": 1.5, "moorweide": 1.5, "kernbaum": 1.25, "weltenbaum": 1.7}   # Stammdicke über dem Fuß (Faktor)

# Farben je Art: Laub (Grund, Farben, Blattbreite), Rinde (Grund, Striche), Schnittfläche (hell, Ringe)
ARTEN = {
    "eiche":      dict(laub=("#34571a", ["#5d8a2a", "#6f9e32", "#4a7a24", "#86b040", "#2b4a16"], 0.30), rinde=("#7a5b38", ["#5f4528", "#6b4e2e", "#8a6a43", "#523a21"]), schnitt=("#b98d55", "#8a5f33")),
    "tanne":      dict(laub=("#17301f", ["#1f3d2a", "#274a33", "#2f5a3c", "#14281a", "#35603f"], 0.12), rinde=("#5a4030", ["#46301f", "#523826", "#6a4c38", "#3c281a"]), schnitt=("#c9a06a", "#8f6a3c")),
    "eibe":       dict(laub=("#16281a", ["#1f3622", "#27442a", "#315533", "#12220f", "#3a5a38"], 0.30), rinde=("#6b3a2a", ["#552c20", "#7a4634", "#8c5440", "#47241a"]), schnitt=("#c26b4a", "#7a3a22")),
    "moorweide":  dict(laub=("#5d6b3a", ["#7a8a4c", "#6a7b40", "#8d9a5a", "#53603a", "#a2ad70"], 0.14), rinde=("#6a655a", ["#555046", "#7a7468", "#8c8678", "#47433a"]), schnitt=("#d4c9a8", "#8c8466")),
    "kernbaum":   dict(laub=("#5a3a14", ["#8a5a1c", "#a46a20", "#c0842a", "#6e4a18", "#d29a3a"], 0.32), rinde=("#4a3320", ["#382514", "#5a4028", "#6a4c30", "#2c1c10"]), schnitt=("#e0a24a", "#9a5a1c")),
    "weltenbaum": dict(laub=("#2f6a5c", ["#3d8a74", "#56b095", "#7fd0b0", "#2a5a4c", "#9be0c4"], 0.30), rinde=("#b8b2a2", ["#9c9686", "#c8c2b2", "#d8d2c2", "#8a8474"]), schnitt=("#efe6c8", "#b0a070")),
}

ERLOSCHEN = [("#242a33", 1.0), ("#39414d", 0.65), ("#4a5361", 0.3)]   # Stumpf: gleiche Adern, aber grau-blau und schwach gesättigt – der Shader lässt sie NICHT leuchten (Sättigung unter 0,45)

def ader(d, pts, breite, stufen=None):
    for farbe, f in (stufen or ADER): d.line(pts, fill=farbe, width=max(1, round(breite * f)), joint="curve")

def texturen(art, ordner):
    from PIL import Image, ImageDraw
    p = ARTEN[art]; rnd = random.Random(5); N = 256
    grund, farben, breite = p["laub"]
    blatt = Image.new("RGB", (N, N), grund); d = ImageDraw.Draw(blatt)
    for größe, anzahl in ((18, 260), (9, 700)):
        for _ in range(anzahl):
            x, y = rnd.uniform(0, N), rnd.uniform(0, N); l = rnd.uniform(0.7, 1.3) * größe; w = l * rnd.uniform(breite * 0.8, breite * 1.2); a = rnd.uniform(0, math.pi)
            pts = [(l * math.cos(t) * math.cos(a) - w * math.sin(t) * math.sin(a), l * math.cos(t) * math.sin(a) + w * math.sin(t) * math.cos(a)) for t in [i * math.pi / 5 for i in range(10)]]
            c = rnd.choice(farben)
            for ox in (-N, 0, N):
                for oy in (-N, 0, N): d.polygon([(x + px + ox, y + py + oy) for px, py in pts], fill=c)
    blatt.save(os.path.join(ordner, f"blatt_{art}.png"))
    rg, striche = p["rinde"]; rinde = Image.new("RGB", (128, 128), rg); d = ImageDraw.Draw(rinde)
    for _ in range(70):
        x = rnd.uniform(0, 128); h = rnd.uniform(30, 90); y = rnd.uniform(0, 128); c = rnd.choice(striche)
        for oy in (-128, 0, 128): d.line([(x, y + oy), (x + rnd.uniform(-3, 3), y + h + oy)], fill=c, width=rnd.choice([2, 3, 4]))
    for x0 in (10, 36, 64, 92, 118):                                       # blaue Adern an der Rinde
        pts = []; x = x0
        for y in range(-4, 134, 6): x += rnd.uniform(-3, 3); pts.append((x, y))
        ader(d, pts, 8)
    rinde.save(os.path.join(ordner, f"rinde_{art}.png"))
    rt = Image.new("RGB", (128, 128), rg); dt = ImageDraw.Draw(rt); rnd2 = random.Random(9)
    for _ in range(70):
        x = rnd2.uniform(0, 128); h = rnd2.uniform(30, 90); y = rnd2.uniform(0, 128); c = rnd2.choice(striche)
        for oy in (-128, 0, 128): dt.line([(x, y + oy), (x + rnd2.uniform(-3, 3), y + h + oy)], fill=c, width=rnd2.choice([2, 3, 4]))
    for x0 in (8, 26, 44, 62, 80, 98, 116):                                # erloschene Adern am Stumpf: mehr und breiter, damit man sie auch am kleinen Stumpf sieht
        pts = []; x = x0
        for y in range(-4, 134, 6): x += rnd2.uniform(-3, 3); pts.append((x, y))
        ader(dt, pts, 11, ERLOSCHEN)
    rt.save(os.path.join(ordner, f"rinde_{art}_stumpf.png"))
    hell, ring = p["schnitt"]; sch = Image.new("RGB", (64, 64), hell); dd = ImageDraw.Draw(sch)
    for r in (28, 21, 14, 7): dd.ellipse([32 - r, 32 - r, 32 + r, 32 + r], outline=ring, width=2)
    sch.save(os.path.join(ordner, f"schnitt_{art}.png"))

def material(name, bild):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(bild); t.image.pack()
    m.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = 0.95; b.inputs["Metallic"].default_value = 0; return m

def gitter(bm, ringe, drehung=0.2, mitte=(0, 0)):
    liste = []
    for z, rad in ringe:
        n = len(rad); liste.append([bm.verts.new((mitte[0] + math.cos(2 * math.pi * i / n + drehung) * r, mitte[1] + math.sin(2 * math.pi * i / n + drehung) * r, z)) for i, r in enumerate(rad)])
    for a, b in zip(liste, liste[1:]):
        n = len(a)
        for i in range(n):
            j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j])); bm.faces.new((a[i], b[j], b[i]))
    return liste

def objekt(name, bm, mat):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = False
    # Unterseiten würden im Spiel (Licht von oben) schwarz: ihre Normalen zeigen leicht nach oben, bleiben aber kantig
    ns = []
    for pg in me.polygons:
        n = Vector(pg.normal)
        if n.z < -0.15: n = Vector((n.x * 0.4, n.y * 0.4, 1.0)).normalized()
        ns += [n] * pg.loop_total
    me.normals_split_custom_set(ns)
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(mat); return o

def uv_wuerfel(o, groesse):
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.cube_project(cube_size=groesse); bpy.ops.object.mode_set(mode="OBJECT")

def stern(rnd, n, lang, kurz):
    return [rnd.uniform(*lang) if i % 2 == 0 else rnd.uniform(*kurz) for i in range(n)]

def krone(bm, rnd, ringe, n, wack, mitte=(0, 0), oben=None, unten=None, dreh=0.35, ruettel=0.06):
    ver = gitter(bm, [(z, [r * (1 + rnd.uniform(-wack, wack)) for _ in range(n)]) for z, r in ringe], dreh, mitte)
    for ring in ver:
        for v in ring: v.co.z += rnd.uniform(-ruettel, ruettel)
    if oben is not None:
        t = bm.verts.new((mitte[0], mitte[1], oben))
        for i in range(n): bm.faces.new((ver[-1][i], ver[-1][(i + 1) % n], t))
    if unten is not None:
        t = bm.verts.new((mitte[0], mitte[1], unten))
        for i in range(n): bm.faces.new((ver[0][(i + 1) % n], ver[0][i], t))
    return ver

def ast(mat, name, a, b, r0, r1):
    bm = bmesh.new(); ring = lambda p, r: [bm.verts.new((p[0] + math.cos(i * math.pi / 2) * r, p[1] + math.sin(i * math.pi / 2) * r, p[2])) for i in range(4)]
    u, o = ring(a, r0), ring(b, r1)
    for i in range(4): j = (i + 1) % 4; bm.faces.new((u[i], u[j], o[j])); bm.faces.new((u[i], o[j], o[i]))
    ob = objekt(name, bm, mat); uv_wuerfel(ob, 1.0)

def kegel(bm, n, z0, z1, r, mitte=(0, 0), rnd=None):
    ring = [bm.verts.new((mitte[0] + math.cos(2 * math.pi * i / n + 0.2) * r * (1 + (rnd.uniform(-0.15, 0.15) if rnd else 0)), mitte[1] + math.sin(2 * math.pi * i / n + 0.2) * r * (1 + (rnd.uniform(-0.15, 0.15) if rnd else 0)), z0)) for i in range(n)]
    spitze = bm.verts.new((mitte[0], mitte[1], z1)); fuss = bm.verts.new((mitte[0], mitte[1], z0 + 0.04))
    for i in range(n): j = (i + 1) % n; bm.faces.new((ring[i], ring[j], spitze)); bm.faces.new((ring[j], ring[i], fuss))

def verdrehen(ver, grad, mx=0.0, my=0.0):
    """Stamm verdrehen: jeder Ring etwas weiter um die Mittelachse (wie bei den alten Bäumen)"""
    for i, ring in enumerate(ver):
        a = grad * i; c, sn = math.cos(a), math.sin(a)
        for v in ring:
            x, y = v.co.x - mx, v.co.y - my; v.co.x = mx + x * c - y * sn; v.co.y = my + x * sn + y * c

def verlauf(o, unten=0.42):
    """Vertexfarbe als Schatten: Kronenunterseite dunkel, Oberseite hell (kostet keine Dreiecke)"""
    me = o.data; zs = [v.co.z for v in me.vertices]; z0, z1 = min(zs), max(zs)
    ca = me.color_attributes.new("Verlauf", "FLOAT_COLOR", "CORNER")
    for i, lp in enumerate(me.loops):
        t = (me.vertices[lp.vertex_index].co.z - z0) / (z1 - z0 + 1e-6); g = unten + (1.0 - unten) * t ** 0.7
        ca.data[i].color = (g, g, g, 1.0)
    me.color_attributes.active_color = ca

def schirm(bm, rnd, cx, cy, zu, zo, r, n, vier=True):
    """flache, breite Krone (Schirm): Unterseite fast eben, oben gewölbt; 4 Ringe = 8n Dreiecke, 3 Ringe = 6n"""
    h = zo - zu
    ringe = [(zu, .6 * r), (zu + .3 * h, r), (zu + .75 * h, .8 * r), (zo, .4 * r)] if vier else [(zu, .6 * r), (zu + .45 * h, r), (zo, .45 * r)]
    krone(bm, rnd, ringe, n, .12, (cx, cy), oben=zo + .08 * h, unten=zu - .05 * h, ruettel=.04)

def bauen(art):
    rnd = random.Random(sum(map(ord, art))); T = os.path.join(ZIEL, "_texturen")
    ml, mr = material("laub", os.path.join(T, f"blatt_{art}.png")), material("rinde", os.path.join(T, f"rinde_{art}.png"))
    def teil(name, bm, mat, uv):
        o = objekt(name, bm, mat); uv_wuerfel(o, uv)
        if name == "stamm":                                         # Stamm kräftiger (arbeit-ui #213: Holzfäller braucht ≥ 0,25 m Stammradius auf 1 m Höhe); der Fuß bleibt
            for vt in o.data.vertices:
                if vt.co.z > 0.1: vt.co.x *= DICKE[art]; vt.co.y *= DICKE[art]
        if mat is ml: verlauf(o)
    def kr(name, cx, cy, zu, zo, r, n, vier=True): bm = bmesh.new(); schirm(bm, rnd, cx, cy, zu, zo, r, n, vier); teil(name, bm, ml, 1.3)
    def wurzeln(r, h, k=3):
        for i in range(k):
            w = i * 2 * math.pi / k + rnd.uniform(0, 1); ast(mr, f"wurzel{i}", (math.cos(w) * r * .4, math.sin(w) * r * .4, h), (math.cos(w) * r * 1.5, math.sin(w) * r * 1.5, 0.0), r * .35, r * .1)
    def laubbaum(rg, ringe, drehung, wurzel, aeste, haupt, klumpen, kopf, ver=None):
        """Laubbaum: Stamm (8 Ecken, verdreht, Wurzelanlauf) + Wurzelrippen + Äste + Hauptkrone + Klumpen"""
        bm = bmesh.new(); v = gitter(bm, [(0, stern(rnd, 8, *rg))] + [(z, [r] * 8) for z, r in ringe]); verdrehen(v, drehung)
        if ver: ver(v)
        teil("stamm", bm, mr, 1.0); wurzeln(*wurzel)
        for k, (a, b, r0, r1) in enumerate(aeste): ast(mr, f"ast{k}", a, b, r0, r1)
        kr("krone", *haupt)
        for k, c in enumerate(klumpen + [kopf]): kr(f"krone{k + 2}", *c)
    if art == "eiche":
        laubbaum(((.26, .34), (.14, .18)), [(.2, .16), (.5, .14), (.8, .125), (1.05, .11)], .3, (.28, .25, 3),
                 [((0, 0, .7), (.6, .15, 1.3), .07, .035), ((0, 0, .8), (-.55, -.25, 1.35), .07, .035), ((0, 0, .9), (.05, .6, 1.4), .06, .03)],
                 (0, 0, 1.05, 1.95, 1.0, 10, True),
                 [(.85, .3, 1.3, 2.0, .55, 6, False), (-.8, -.3, 1.25, 1.9, .55, 6, False), (0, -.85, 1.4, 2.05, .5, 6, False), (-.2, .7, 1.5, 2.15, .5, 6, False)], (.1, .05, 1.8, 2.3, .45, 5, False))
    elif art == "tanne":
        bm = bmesh.new(); v = gitter(bm, [(0, stern(rnd, 6, (.16, .2), (.09, .11))), (.25, [.09] * 6), (.5, [.08] * 6)]); verdrehen(v, .3); teil("stamm", bm, mr, 1.0)
        wurzeln(.16, .3, 3)
        bm = bmesh.new()
        for k in range(11): kegel(bm, 10, .3 + .22 * k, .3 + .22 * k + .55, .95 - .08 * k + rnd.uniform(-.06, .06), (rnd.uniform(-.05, .05), rnd.uniform(-.05, .05)), rnd=rnd)
        teil("krone", bm, ml, 1.3)
    elif art == "eibe":
        def schief(v):
            for i, x in enumerate(v[1:]):
                for y in x: y.co.x -= 0.04 * (i + 1)
        laubbaum(((.32, .4), (.18, .22)), [(.2, .2), (.5, .19), (.75, .17), (.95, .16)], .35, (.34, .25, 3),
                 [((-.08, 0, .65), (.6, -.1, 1.15), .08, .04), ((-.1, 0, .75), (-.6, .2, 1.2), .07, .035), ((-.1, 0, .85), (0, -.6, 1.3), .06, .03)],
                 (-.05, 0, .95, 1.8, 1.0, 10, True),
                 [(.8, -.3, 1.15, 1.85, .55, 6, False), (-.8, .35, 1.1, 1.8, .55, 6, False), (0, .85, 1.25, 1.9, .5, 6, False), (.1, -.8, 1.2, 1.85, .5, 6, False)], (-.1, 0, 1.6, 2.1, .45, 5, False), schief)
    elif art == "moorweide":
        bm = bmesh.new(); v = gitter(bm, [(0, stern(rnd, 8, (.2, .27), (.11, .14))), (.25, [.11] * 8), (.8, [.095] * 8), (1.3, [.085] * 8), (1.75, [.07] * 8)])
        for i, x in enumerate(v):
            for y in x: y.co.x += 0.05 * i
        verdrehen(v, .25); teil("stamm", bm, mr, 1.0); wurzeln(.25, .3, 3)
        ast(mr, "ast0", (.15, 0, 1.2), (.65, .1, 1.85), .05, .025); ast(mr, "ast1", (.15, 0, 1.3), (-.4, -.25, 1.9), .05, .025); ast(mr, "ast2", (.2, 0, 1.4), (.1, .55, 1.95), .045, .02)
        n = 12; bm = bmesh.new(); ver = krone(bm, rnd, [(1.85, .55), (2.05, .95), (2.25, .8), (2.35, .4)], n, .08, (.2, 0), oben=2.45, ruettel=.03)
        for lage, tief in ((0, (1.0, 1.45)), (1, (.5, 1.1)), (2, (.85, 1.4))):    # hängende Zweige: schmale Spitzen in drei Reihen
            ring = ver[lage]
            for i in range(n):
                a, b = ring[i], ring[(i + 1) % n]; mv = bm.verts.new((a.co + (b.co - a.co) * .45)); sp = bm.verts.new(((a.co.x + mv.co.x) * .52, (a.co.y + mv.co.y) * .52, rnd.uniform(*tief))); bm.faces.new((a, sp, mv))
        teil("krone", bm, ml, 1.3)
        kr("krone2", -.5, -.3, 1.9, 2.4, .5, 6, False); kr("krone3", .6, .3, 1.95, 2.45, .45, 6, False)
    elif art == "kernbaum":
        laubbaum(((.45, .52), (.26, .3)), [(.3, .3), (1.0, .26), (1.45, .22)], .15, (.5, .35, 4),
                 [((0, 0, 1.2), (.55, .1, 1.75), .1, .04), ((0, 0, 1.3), (-.5, -.25, 1.8), .1, .04), ((0, 0, 1.35), (0, .55, 1.85), .08, .035)],
                 (0, 0, 1.4, 2.2, 1.0, 10, True),
                 [(.85, .3, 1.6, 2.25, .55, 6, False), (-.8, -.35, 1.55, 2.2, .55, 6, False), (0, .85, 1.7, 2.3, .5, 6, False), (.1, -.8, 1.65, 2.25, .5, 6, False)], (0, 0, 2.0, 2.5, .45, 5, False))
    else:  # weltenbaum
        laubbaum(((.18, .24), (.1, .12)), [(.3, .1), (1.0, .085), (1.4, .075), (1.7, .065)], .4, (.18, .3, 3),
                 [((0, 0, 1.1), (.5, .15, 1.7), .05, .025), ((0, 0, 1.3), (-.45, -.2, 1.85), .05, .025), ((0, 0, 1.45), (.0, .5, 1.95), .045, .02)],
                 (0, 0, 1.65, 2.3, .9, 10, True),
                 [(.8, .3, 1.5, 2.05, .5, 6, False), (-.75, -.35, 1.55, 2.05, .5, 6, False), (0, -.8, 1.7, 2.2, .45, 6, False), (.1, .75, 1.65, 2.15, .45, 6, False)], (0, 0, 2.1, 2.5, .4, 5, False))

def stumpf(art):
    rnd = random.Random(sum(map(ord, art)) + 1); T = os.path.join(ZIEL, "_texturen")
    mr, mh = material("rinde", os.path.join(T, f"rinde_{art}_stumpf.png")), material("holz", os.path.join(T, f"schnitt_{art}.png"))
    r = {"eiche": .33, "tanne": .17, "eibe": .36, "moorweide": .25, "kernbaum": .46, "weltenbaum": .2}[art]
    n = 10; bm = bmesh.new(); v = gitter(bm, [(0, stern(rnd, n, (r * 1.3, r * 1.5), (r * .75, r * .85))), (.12, [r * .88] * n), (.24, [r * .8] * n), (.34, [r * .74] * n)])
    mitte = bm.verts.new((0, 0, .36))
    for i in range(n): bm.faces.new((v[-1][i], v[-1][(i + 1) % n], mitte)).material_index = 1
    me = bpy.data.meshes.new("stumpf"); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = False
    o = bpy.data.objects.new("stumpf", me); bpy.context.collection.objects.link(o); me.materials.append(mr); me.materials.append(mh); uv_wuerfel(o, 0.6)

def einpassen(hoehe):
    objs = [o for o in bpy.data.objects if o.type == "MESH"]
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    zmin, zmax = min(p.z for p in pts), max(p.z for p in pts)
    cx, cy = (min(p.x for p in pts) + max(p.x for p in pts)) / 2, (min(p.y for p in pts) + max(p.y for p in pts)) / 2
    br = max(max(p.x for p in pts) - min(p.x for p in pts), max(p.y for p in pts) - min(p.y for p in pts))
    sxy = min(1.0, (BREITE if hoehe == HOEHE else STAMMBREITE) / br)
    for o in objs:
        for v in o.data.vertices: v.co = Vector(((v.co.x + o.location.x - cx) * sxy, (v.co.y + o.location.y - cy) * sxy, (v.co.z - zmin)))
        o.location = (0, 0, 0)
    return objs

def ausgeben(art, ist_stumpf):
    objs = einpassen(0 if ist_stumpf else HOEHE)
    if not ist_stumpf:                                              # Baum auf 5,5 m Höhe; der Stumpf bekommt denselben Faktor
        zmax = max((o.matrix_world @ Vector(c)).z for o in objs for c in o.bound_box); FAKT[art] = ZIELHOEHE / zmax
    for o in objs:
        for v in o.data.vertices: v.co *= FAKT[art]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True); bpy.context.view_layer.objects.active = o
    tris = sum(len(q.vertices) - 2 for o in objs for q in o.data.polygons); assert tris <= MAXTRIS, (art, tris)
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    name = f"holz-{art}-neu" + ("-stumpf" if ist_stumpf else "")
    bpy.ops.export_scene.gltf(filepath=os.path.join(ZIEL, name + ".glb"), export_format="GLB", use_selection=True, export_yup=True, export_apply=True, export_vertex_color="ACTIVE")
    st = [o for o in objs if o.name.startswith("stamm")]
    if st and not ist_stumpf:
        sp = [o.matrix_world @ Vector(c) for o in st for c in o.bound_box]; assert max(p.x for p in sp) - min(p.x for p in sp) <= STAMMBREITE * FAKT[art], (art, "Stamm")
    print("GEBAUT", name, "Dreiecke", tris, "Höhe %.2f" % max(p.z for p in pts), "Breite %.2f x %.2f" % (max(p.x for p in pts) - min(p.x for p in pts), max(p.y for p in pts) - min(p.y for p in pts)))
    if VOR:
        os.makedirs(VOR, exist_ok=True); sc = bpy.context.scene; sc.render.engine = "BLENDER_EEVEE"; sc.view_settings.view_transform = "Standard"
        sc.render.resolution_x = 300; sc.render.resolution_y = 380
        w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.70, 0.78, 0.86, 1)
        l = bpy.data.lights.new("s", "SUN"); l.energy = 3.0; lo = bpy.data.objects.new("s", l); bpy.context.collection.objects.link(lo); lo.rotation_euler = (0.9, 0.2, 0.6)
        gm = bpy.data.materials.new("gras"); gm.use_nodes = True; gm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.18, 0.40, 0.10, 1)
        bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=9); objekt("boden", bm, gm)
        fm = bpy.data.materials.new("feld"); fm.use_nodes = True; fm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.55, 0.62, 0.30, 1)
        bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
        for v in bm.verts: v.co.z = 0.01
        objekt("feld", bm, fm)                                       # 1 m x 1 m Bezugsfläche
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts: v.co = Vector((v.co.x * 0.4, v.co.y * 0.25, v.co.z * 1.8 + 0.9)) + Vector((3.2, -0.6, 0))
        objekt("mensch", bm, gm)
        c = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(co); sc.camera = co
        co.location = (7.8, -12.0, 6.0) if not ist_stumpf else (3.4, -4.6, 1.8)
        co.rotation_euler = (Vector((0.5, 0, 3.0 if not ist_stumpf else 0.3)) - co.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = os.path.join(VOR, name + ".png"); bpy.ops.render.render(write_still=True)

T = os.path.join(ZIEL, "_texturen"); os.makedirs(T, exist_ok=True)
for art in ARTEN:
    texturen(art, T)
    bpy.ops.wm.read_factory_settings(use_empty=True); bauen(art); ausgeben(art, False)
    bpy.ops.wm.read_factory_settings(use_empty=True); stumpf(art); ausgeben(art, True)
