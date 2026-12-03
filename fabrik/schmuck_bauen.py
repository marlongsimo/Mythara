"""Mythara Fabrik – Schmuck für die Rucksackbilder (Etappe 1): Amulette und Ringe prozedural in Blender (ohne kostenpflichtige Dienste).

  <blender-python> fabrik/schmuck_bauen.py -- <ziel-ordner> [nur=<id>[,<id>…]] [getragen=1]

Schreibt je Stück <ziel-ordner>/<id>.glb. Die Rucksackbilder macht danach fabrik/symbol.py (wie bei allen Rucksackbildern):
  <blender-python> fabrik/symbol.py -- <id>.glb img/objekte3d/schmuck/symbole/<id>.webp kipp=… dreh=…   (Winkel je Stück: WINKEL unten)

Stücke (Wunsch des Nutzers über die Leitstelle, 02.12.):
  amulett_<metall>               Kupfer, Schwarzeisen, Sterneisen, Splittereisen – je mit gefasstem, grün leuchtendem Splitter; die Fassung wird mit dem Metall prächtiger
  ring_kupfer                    schlichter Kupferring mit grünem Splitter
  ring_<metall>_<art>            Schwarzeisen, Sterneisen, Splittereisen × staerke (rot) / fern (grün) / magie (blau) – die Farbe des Splitters zeigt die Art
  amulett_wacht                  „Amulett der Wacht“: Medaillon mit Wappen, Turm über drei Wellen
  federamulett                   mythisch: dunkles Amulett mit schwarzen Rabenfedern und violettem Splitter (ersetzt das alte Bild)
  soeldnerring                   mythisch: schwerer Siegelring aus dunklem Gold, gekreuzte Klingen, roter Stein (ersetzt das alte Bild)
  ring_soeldner                  Söldnerring (Etappe 1, Drop von Tjark): dunkles Eisen, gekreuzte Klingen auf rotem Grund, glimmender Kratzer quer durchs Siegel

getragen=1 (Amulette am Helden, Wunsch des Nutzers 02.12.) → img/objekte3d/schmuck/getragen/<id>.glb aus den Vorlagen des Nutzers
(fabrik/assets/schmuck/<id>.glb, VORLAGEN: elf Amulette, gerigged mit Root/Chain/Pendant – Ruhehaltung, ohne Skelett). Die Kette läuft vom
Anhänger bis über den Hals hinauf (wenn kürzer, gestreckt auf KETTE_BIS); das Spiel legt sie auf die oberste Schicht des Oberkörpers und schneidet sie am Hals ab (Vorlage:
schau/quelle/amulett_anlegen.ts). Festlegung je Datei:
  · Maße in Metern (Heldengröße), y oben, +z vorn (glTF)
  · Nullpunkt = Mitte der Rückseite des Anhängers – kommt auf die Brust (UpperChest + 0,1 m), Rückseite an die Oberfläche
  · Szene-extras „schnurAb“ (m): oberhalb dieser Höhe ist alles Schnur/Kette (wird aufgelegt), darunter Anhänger (bleibt starr)
  · je Werkstoff ein Netz (wenige Zeichenaufrufe)
"""
import math, os, sys
import bpy
import bmesh
import numpy as np
from mathutils import Vector, Matrix

a = sys.argv[sys.argv.index("--") + 1:]; ZIEL = a[0]; opt = dict(x.split("=", 1) for x in a[1:] if "=" in x)
NUR = set(opt["nur"].split(",")) if "nur" in opt else None
GETRAGEN = opt.get("getragen") == "1"
K_GETRAGEN = 0.1                                                                                          # Bild-Einheiten → Meter am Helden (Anhänger ~10–14 cm; Nutzer 02.12.: 20 cm „viel zu groß“)
KETTE_BIS = 0.47                                                                                           # Kette reicht so hoch über den Anhänger (m), sicher über den Hals
VORLAGE_GROESSE = 1.5                                                                                       # Vorlagen des Nutzers × 1,5 (Nutzer 02.12.: in Originalgröße zu klein; Kette oben ±13 cm)
rng = np.random.default_rng(1202)

# Metalle: Grundfarbe, Glanz (wie die Barren: Kupfer rötlich, Schwarzeisen fast schwarz mit Stahlglanz, Sterneisen kühles Silberblau, Splittereisen blau durchscheinend)
METALL = {"kupfer": ((0.80, 0.40, 0.22), 0.7, 0.32), "schwarzeisen": ((0.22, 0.23, 0.28), 0.6, 0.32), "sterneisen": ((0.74, 0.82, 0.95), 0.55, 0.22),
          "splittereisen": ((0.35, 0.62, 1.0), 0.5, 0.2), "gold": ((0.90, 0.68, 0.25), 0.7, 0.28), "dunkelgold": ((0.55, 0.38, 0.14), 0.7, 0.3), "silber": ((0.86, 0.87, 0.92), 0.6, 0.25)}
SPLITTER = {"gruen": (0.10, 0.95, 0.30), "rot": (1.0, 0.08, 0.05), "blau": (0.10, 0.40, 1.0), "violett": (0.60, 0.15, 1.0)}
ART_FARBE = {"staerke": "rot", "fern": "gruen", "magie": "blau"}


def bild(name, rgb):
    h, w = rgb.shape[:2]; im = bpy.data.images.new(name, w, h); im.pixels.foreach_set(np.concatenate([rgb, np.ones((h, w, 1))], 2)[::-1].astype(np.float32).ravel()); im.pack(); return im


def metall(name):
    """Metall mit leichter Hämmerung (Textur aus Rauschen), damit es nicht wie Plastik wirkt"""
    farbe, met, rau = METALL[name]; n = rng.normal(0, 1, (64, 64)); n = (n + np.roll(n, 1, 0) + np.roll(n, 1, 1) + np.roll(n, -1, 0)) / 4
    tex = np.clip(np.array(farbe)[None, None, :] * (1 + 0.12 * n[..., None]), 0, 1)
    if name == "splittereisen": tex = np.clip(tex + (np.abs(np.sin(np.mgrid[0:64, 0:64][1] / 3.0 + n * 2)) < 0.12)[..., None] * 0.35, 0, 1)   # helle Adern wie im Barren
    m = bpy.data.materials.new("Metall_" + name); m.use_nodes = True; bs = m.node_tree.nodes["Principled BSDF"]
    t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = bild("metall_" + name, tex); m.node_tree.links.new(t.outputs["Color"], bs.inputs["Base Color"])
    bs.inputs["Metallic"].default_value = met; bs.inputs["Roughness"].default_value = rau
    if name == "splittereisen": bs.inputs["Emission Color"].default_value = (0.2, 0.45, 1.0, 1); bs.inputs["Emission Strength"].default_value = 0.25
    return m


def stein(farbe, glut=0.7):
    """Leuchtender Splitter: farbig, glänzend, mit eigenem Licht (glTF emissive)"""
    m = bpy.data.materials.new("Splitter_" + farbe); m.use_nodes = True; bs = m.node_tree.nodes["Principled BSDF"]; c = SPLITTER.get(farbe, farbe)
    bs.inputs["Base Color"].default_value = (*[v * 0.55 for v in c], 1); bs.inputs["Roughness"].default_value = 0.08; bs.inputs["Emission Color"].default_value = (*c, 1); bs.inputs["Emission Strength"].default_value = glut
    return m


def einfach(name, farbe, met=0.0, rau=0.7):
    m = bpy.data.materials.new(name); m.use_nodes = True; bs = m.node_tree.nodes["Principled BSDF"]; bs.inputs["Base Color"].default_value = (*farbe, 1); bs.inputs["Metallic"].default_value = met; bs.inputs["Roughness"].default_value = rau; return m


teile = []
def neu(obj, mat):
    obj.data.materials.clear(); obj.data.materials.append(mat); teile.append(obj); return obj


def ring_t(r, dicke, mat, lage=(0, 0, 0), dreh=(0, 0, 0), flach=1.0, n=48, m=12):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=dicke, major_segments=n, minor_segments=m, location=lage, rotation=dreh); o = bpy.context.object
    if flach != 1.0: o.scale = (1, 1, flach)
    return neu(o, mat)


def kristall(hoehe, breite, mat, lage=(0, 0, 0), dreh=(0, 0, 0), seiten=6):
    """geschliffener Splitter: Doppelspitze mit Facetten, leicht unregelmäßig"""
    bm = bmesh.new(); oben = bm.verts.new((0, 0, hoehe * 0.6)); unten = bm.verts.new((0, 0, -hoehe * 0.4)); mitte = []
    for k in range(seiten):
        w = 2 * math.pi * k / seiten; r = breite * (0.85 + 0.3 * rng.random()); mitte.append(bm.verts.new((math.cos(w) * r, math.sin(w) * r, hoehe * 0.05 * (k % 2))))
    for k in range(seiten):
        a_, b_ = mitte[k], mitte[(k + 1) % seiten]; bm.faces.new([a_, b_, oben]); bm.faces.new([b_, a_, unten])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); me = bpy.data.meshes.new("kristall"); bm.to_mesh(me); o = bpy.data.objects.new("kristall", me); bpy.context.collection.objects.link(o)
    o.location = lage; o.rotation_euler = dreh; return neu(o, mat)


def zylinder(r, tiefe, mat, lage=(0, 0, 0), dreh=(0, 0, 0), n=24, skala=(1, 1, 1)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=tiefe, location=lage, rotation=dreh); o = bpy.context.object; o.scale = skala; return neu(o, mat)


def quader(gr, mat, lage=(0, 0, 0), dreh=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=lage, rotation=dreh); o = bpy.context.object; o.scale = gr; return neu(o, mat)


def schnur_pfad(oese, n=24):
    """Getragen: Weg der Schnur je Seite vom Öhr hinauf bis über den Hals (Bild-Einheiten): erst steil, dann zur Seite um den Hals (Breite wie die Vorlage)"""
    k = K_GETRAGEN
    return [[(seite * (0.006 + 0.125 * t ** 0.7) / k, 0.0, oese + 0.42 * t / k) for t in np.linspace(0, 1, n)] for seite in (-1, 1)]   # in Metern: 42 cm hoch, oben ±13 cm


def kette(mat, laenge=1.8, glied=0.07, spreiz=0.5, oben=1.6, oese=0.61):
    """Gliederkette in V-Form vom Anhänger nach oben (wie das alte Federamulett, aber aus Gliedern); getragen: lange Kette entlang schnur_pfad"""
    if GETRAGEN:
        for pts in schnur_pfad(oese, 60):
            for i, (p, q) in enumerate(zip(pts, pts[1:])):
                mid = [(p[j] + q[j]) / 2 for j in range(3)]; w = math.atan2(q[2] - p[2], q[0] - p[0])
                ring_t(glied * 0.75, glied * 0.22, mat, mid, (0 if i % 2 else math.pi / 2, math.pi / 2 - w, 0), n=8, m=4)
        return
    for seite in (-1, 1):
        n = int(laenge / (glied * 1.5))
        for i in range(n):
            t = (i + 0.5) / n; x = seite * spreiz * t * 1.6; z = 0.55 + t * (oben - 0.55); w = math.atan2(oben - 0.55, seite * spreiz * 1.6)
            ring_t(glied, glied * 0.28, mat, (x, 0, z), (0 if i % 2 else math.pi / 2, math.pi / 2 - w, 0), n=12, m=6)


def anhaenger(metall_name, farbe, stufe):
    """Anhänger mit gefasstem Splitter; stufe 0–3: Kupfer schlicht rund, Schwarzeisen mit Dornen, Sterneisen als Stern, Splittereisen aus Splittern"""
    M = metall(metall_name); S = stein(farbe)
    ring_t(0.42, 0.075, M, (0, 0, 0), (math.pi / 2, 0, 0), flach=1.0)                                    # Fassungsring (stehend, zur Kamera)
    zylinder(0.36, 0.06, M, (0, 0.05, 0), (math.pi / 2, 0, 0), n=32)                                       # Rückplatte
    kristall(0.66, 0.24, S, (0, -0.1, 0), (0, 0, 0), seiten=6)                                             # Splitter, Spitze nach oben
    for k in range(4):                                                                                      # vier Krappen halten ihn
        w = math.pi / 4 + k * math.pi / 2; quader((0.05, 0.05, 0.14), M, (math.cos(w) * 0.2, -0.1, math.sin(w) * 0.26), (0, -w, 0))
    ring_t(0.09, 0.03, M, (0, 0, 0.52), (0, math.pi / 2, 0), n=16, m=6)                                    # Öse
    if stufe >= 1:                                                                                          # Dornen am Rand
        for k in range(8):
            w = k * math.pi / 4; o = kristall(0.22 if stufe < 3 else 0.32, 0.05, M if stufe < 3 else S, (math.cos(w) * 0.5, 0, math.sin(w) * 0.5), (0, math.pi / 2 - w, 0), seiten=4)
    if stufe == 2:                                                                                          # Sterneisen: zweiter, feiner Ring
        ring_t(0.56, 0.025, M, (0, 0, 0), (math.pi / 2, 0, 0))
    if stufe == 3:                                                                                          # Splittereisen: Splitter-Kranz in Blau
        B = stein("blau", 1.2)
        for k in range(5):
            w = math.pi / 2 + (k - 2) * 0.45; kristall(0.3, 0.06, B, (math.cos(w) * 0.62, 0.02, -math.sin(w) * 0.62 - 0.05), (0, math.pi / 2 + w, 0), seiten=5)
    return M


def ring_stueck(metall_name, farbe, stufe):
    M = metall(metall_name); S = stein(farbe)
    ring_t(0.62, 0.12, M, (0, 0, 0), (0, 0, 0), flach=0.8, n=64, m=16)                                    # Ringschiene (liegend)
    zylinder(0.3, 0.18, M, (0, -0.66, 0.14), (math.pi / 2 + 0.35, 0, 0), n=8 if stufe else 24)             # Fassung, vorn
    kristall(0.55, 0.2, S, (0, -0.78, 0.22), (math.pi / 2 + 0.35, 0, 0), seiten=6)                          # Splitter in der Fassung, zeigt zur Kamera
    if stufe >= 1:
        for s in (-1, 1): kristall(0.3, 0.07, M, (s * 0.36, -0.56, 0.16), (0.3, s * 1.0, 0), seiten=4)        # Schulterdornen
    if stufe >= 2: ring_t(0.62, 0.03, metall("gold" if stufe == 2 else "silber"), (0, 0, 0.09))            # Zierlinie
    if stufe == 3:
        B = stein("blau", 1.0)
        for k in range(10): w = k * 2 * math.pi / 10; kristall(0.08, 0.025, B, (math.cos(w) * 0.62, math.sin(w) * 0.62, 0.11), seiten=4)


def wacht():
    """Amulett der Wacht: Medaillon, Wappen Turm über drei Wellen (erhaben), Rand mit Kerben"""
    M = metall("silber"); D = einfach("Wacht_Grund", (0.10, 0.22, 0.5), 0.2, 0.45); W = einfach("Wacht_Gold", (0.95, 0.72, 0.3), 0.45, 0.35)
    zylinder(0.62, 0.1, M, (0, 0, 0), (math.pi / 2, 0, 0), n=48)                                           # Medaillon
    zylinder(0.54, 0.02, D, (0, -0.055, 0), (math.pi / 2, 0, 0), n=48)                                     # blauer Grund
    ring_t(0.62, 0.05, W, (0, 0, 0), (math.pi / 2, 0, 0))
    quader((0.2, 0.07, 0.42), W, (0, -0.09, 0.1))                                                          # Turm
    for k in range(3): quader((0.06, 0.06, 0.07), W, (-0.07 + k * 0.07, -0.08, 0.33))                     # Zinnen
    quader((0.05, 0.02, 0.09), D, (0, -0.12, 0.02))                                                        # Tor
    for k in range(3):                                                                                      # drei Wellen unter dem Turm
        z = -0.18 - k * 0.1; pts = [(x, -0.08, z + 0.025 * math.sin(x * 14)) for x in np.linspace(-0.36 + k * 0.05, 0.36 - k * 0.05, 18)]
        for p, q in zip(pts, pts[1:]):
            mid = ((p[0] + q[0]) / 2, p[1], (p[2] + q[2]) / 2); l = math.dist(p, q); w = math.atan2(q[2] - p[2], q[0] - p[0])
            zylinder(0.03, l * 1.15, W, mid, (0, math.pi / 2 - w, 0), n=8)
    ring_t(0.09, 0.03, W, (0, 0, 0.7), (0, math.pi / 2, 0), n=16, m=6); kette(M, oese=0.79)


def feder(mat, lage, dreh, laenge=0.9):
    """Rabenfeder: flache Fahne mit Kiel, leicht gebogen"""
    bm = bmesh.new(); n = 10; links, rechts = [], []
    for i in range(n + 1):
        t = i / n; z = -t * laenge; b = 0.13 * math.sin(math.pi * min(1, t * 1.15)) * (1 - 0.3 * t); x0 = 0.05 * t * t
        links.append(bm.verts.new((x0 - b, 0.02 * t, z))); rechts.append(bm.verts.new((x0 + b * 0.8, 0.02 * t, z)))
    for i in range(n): bm.faces.new([links[i], rechts[i], rechts[i + 1], links[i + 1]])
    me = bpy.data.meshes.new("feder"); bm.to_mesh(me); o = bpy.data.objects.new("feder", me); bpy.context.collection.objects.link(o); o.location = lage; o.rotation_euler = dreh
    m = o.modifiers.new("dicke", "SOLIDIFY"); m.thickness = 0.015; return neu(o, mat)


def federamulett():
    anhaenger("schwarzeisen", "violett", 1)
    F = einfach("Rabenfeder", (0.10, 0.10, 0.17), 0.45, 0.22); K = einfach("Federkiel", (0.55, 0.55, 0.6), 0.2, 0.4)
    for k, w in enumerate((-0.85, -0.42, 0, 0.42, 0.85)):                                                   # Fächer aus fünf Federn, jede mit hellem Kiel
        lang = 1.3 - 0.18 * abs(k - 2); lage = (math.sin(w) * 0.3, 0.06 + 0.03 * abs(k - 2), -0.38 - math.cos(w) * 0.05)
        o = feder(F, lage, (0, w, 0), lang); o.scale = (2.2, 1, 1)
        zylinder(0.012, lang * 0.95, K, (lage[0] - math.sin(w) * lang * 0.47, lage[1] - 0.02, lage[2] - math.cos(w) * lang * 0.47), (0, w, 0), n=6)
    kette(metall("schwarzeisen"))


def soeldnerring():
    M = metall("dunkelgold"); R = stein("rot", 1.0)
    ring_t(0.62, 0.16, M, (0, 0, 0), flach=0.85, n=64, m=16)
    zylinder(0.38, 0.16, M, (0, -0.7, 0.15), (math.pi / 2 + 0.25, 0, 0), n=8)                              # Siegelplatte, achteckig
    zylinder(0.34, 0.05, einfach("Siegel_Grund", (0.12, 0.03, 0.03), 0.3, 0.5), (0, -0.79, 0.17), (math.pi / 2 + 0.25, 0, 0), n=8)
    for s in (-1, 1): quader((0.06, 0.03, 0.5), metall("gold"), (0, -0.83, 0.18), (math.pi / 2 + 0.25, s * 0.75, 0))   # gekreuzte Klingen
    kristall(0.3, 0.12, R, (0, -0.87, 0.2), (math.pi / 2 + 0.25, 0, 0))
    for s in (-1, 1): kristall(0.16, 0.06, R, (s * 0.46, -0.5, 0.12), (math.pi / 2, 0, 0), seiten=5)


def ring_soeldner():
    """Söldnerring (mythisch, Drop von Tjark; Leitstelle 03.12.): schwerer Siegelring aus dunklem Eisen, im Siegel zwei gekreuzte Klingen aus hellem Stahl
    auf dunkelrotem Grund, ein Kratzer quer durchs Siegel, der schwach rot glimmt (der gebrochene Eid des Söldners); Nieten auf dem Band."""
    M = metall("schwarzeisen"); S = metall("silber"); D = metall("dunkelgold"); G = einfach("Siegel_Grund", (0.16, 0.03, 0.03), 0.2, 0.55)
    K = bpy.data.materials.new("Kratzer"); K.use_nodes = True; bs = K.node_tree.nodes["Principled BSDF"]
    bs.inputs["Base Color"].default_value = (0.05, 0.01, 0.01, 1); bs.inputs["Emission Color"].default_value = (1.0, 0.12, 0.05, 1); bs.inputs["Emission Strength"].default_value = 0.9
    ring_t(0.62, 0.17, M, (0, 0, 0), flach=0.85, n=64, m=16)                                               # Band in der xy-Ebene
    for k in range(9):                                                                                      # Nieten außen auf dem Band (gegenüber dem Siegel)
        w = math.pi * (0.25 + 0.5 * k / 8); bpy.ops.mesh.primitive_uv_sphere_add(radius=0.045, segments=8, ring_count=5, location=(math.cos(w) * 0.78, math.sin(w) * 0.78, 0)); neu(bpy.context.object, S)
    plan = bpy.data.objects.new("siegel", None); bpy.context.collection.objects.link(plan); plan.location = (0, -0.7, 0.15); plan.rotation_euler = (math.pi / 2 + 0.25, 0, 0)
    stuecke = []
    def an(o): o.parent = plan; stuecke.append(o); return o
    an(zylinder(0.42, 0.17, M, (0, 0, 0), (0, 0, 0), n=8)); an(zylinder(0.35, 0.04, G, (0, 0, 0.075), (0, 0, 0), n=8))   # Platte (Achse = lokales z = Siegelseite) und roter Grund
    for sgn in (-1, 1):                                                                                    # zwei gekreuzte Klingen: Klinge, Parierstange, Griff, Knauf
        w = sgn * 0.7; c, sn = math.cos(w), math.sin(w)
        def lage(t, h=0.11): return (sn * t, c * t, h)
        an(quader((0.055, 0.46, 0.03), S, lage(0.05), (0, 0, -w)))
        an(quader((0.17, 0.035, 0.035), S, lage(-0.19), (0, 0, -w)))
        an(quader((0.035, 0.1, 0.035), D, lage(-0.25), (0, 0, -w)))
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.03, segments=8, ring_count=5, location=lage(-0.31)); an(neu(bpy.context.object, D))
    an(quader((0.72, 0.03, 0.03), K, (0.0, 0.03, 0.135), (0, 0, 0.42)))                                    # der Kratzer quer durchs Siegel (über den Klingen)
    bpy.context.view_layer.update()
    for o in stuecke: mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    bpy.data.objects.remove(plan, do_unlink=True)


def trollzahn():
    """Trollzahn-Amulett (T70): großer gelblicher Zahn, gebogen, mit eingeritzten Runen, an grober Lederschnur mit Wicklung"""
    h, r, n_r, n_s = 1.3, 0.22, 14, 16
    tex = np.zeros((128, 128, 3)); v, u = np.mgrid[0:128, 0:128] / 127.0
    tex[:] = np.stack([0.86 - 0.18 * v, 0.76 - 0.2 * v, 0.48 - 0.16 * v], -1) * (0.92 + 0.08 * rng.random((128, 128, 1)))   # Zahnschmelz: oben hell, zur Wurzel gelbbraun
    for z in (0.3, 0.45, 0.6, 0.75):                                                                         # Runen: Kerben quer und schräg, dunkel
        tex[np.abs(v - z) < 0.012] *= 0.35; tex[(np.abs(v - z - (u - 0.5) * 0.12) < 0.01) & (np.abs(u - 0.5) < 0.18)] *= 0.35
    tex[(np.abs(u - 0.5) < 0.012) & (v > 0.28) & (v < 0.8)] *= 0.4
    Z = bpy.data.materials.new("Trollzahn"); Z.use_nodes = True; bs = Z.node_tree.nodes["Principled BSDF"]; t = Z.node_tree.nodes.new("ShaderNodeTexImage"); t.image = bild("trollzahn", tex)
    Z.node_tree.links.new(t.outputs["Color"], bs.inputs["Base Color"]); bs.inputs["Roughness"].default_value = 0.45
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new(); ringe = []
    for i in range(n_s + 1):                                                                                 # Zahn: Spitze unten, nach rechts gebogen, oben die Wurzel
        t_ = i / n_s; z = -h * t_; b = 0.28 * t_ ** 2; rr = r * (1 - t_ ** 1.6) + 0.004; ring = []
        for k in range(n_r): w = 2 * math.pi * k / n_r; ring.append(bm.verts.new((b + math.cos(w) * rr, math.sin(w) * rr * 0.8, z)))
        ringe.append(ring)
    for i in range(n_s):
        for k in range(n_r):
            f = bm.faces.new([ringe[i][k], ringe[i][(k + 1) % n_r], ringe[i + 1][(k + 1) % n_r], ringe[i + 1][k]])
            for l, (uu, vv) in zip(f.loops, ((k / n_r, i / n_s), ((k + 1) / n_r, i / n_s), ((k + 1) / n_r, (i + 1) / n_s), (k / n_r, (i + 1) / n_s))): l[uvl].uv = (uu, 1 - vv)
    bm.faces.new(list(reversed(ringe[0]))); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new("zahn"); bm.to_mesh(me); o = bpy.data.objects.new("zahn", me); bpy.context.collection.objects.link(o); o.location = (0, 0, -0.1); neu(o, Z)
    for p in o.data.polygons: p.use_smooth = True
    L = einfach("Lederschnur", (0.30, 0.18, 0.09), 0.0, 0.85)
    for k in range(4): ring_t(r * 1.08, 0.035, L, (0, 0, -0.08 - k * 0.07), (0, 0, 0), n=24, m=6)            # Wicklung um die Wurzel
    ring_t(0.1, 0.035, L, (0, 0, 0.12), (0, math.pi / 2, 0), n=16, m=6)                                      # Schlaufe
    for seite, getr in zip((-1, 1), schnur_pfad(0.2, 30)):                                                    # grobe Schnur in V-Form, leicht durchhängend, mit Knoten
        pts = getr if GETRAGEN else [(seite * (0.05 + 0.55 * t_), 0, 0.15 + 1.25 * t_ - 0.12 * math.sin(math.pi * t_)) for t_ in np.linspace(0, 1, 14)]
        for p_, q in zip(pts, pts[1:]):
            mid = [(p_[j] + q[j]) / 2 for j in range(3)]; l = math.dist(p_, q); w = math.atan2(q[2] - p_[2], q[0] - p_[0]); zylinder(0.03, l * 1.08, L, mid, (0, math.pi / 2 - w, 0), n=8)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.06, segments=10, ring_count=6, location=pts[2]); neu(bpy.context.object, L)


STUECKE = {}
for i, mt in enumerate(["kupfer", "schwarzeisen", "sterneisen", "splittereisen"]):
    STUECKE["amulett_" + mt] = (lambda mt=mt, i=i: (anhaenger(mt, "gruen", i), kette(metall(mt))))
STUECKE["ring_kupfer"] = lambda: ring_stueck("kupfer", "gruen", 0)
for i, mt in enumerate(["schwarzeisen", "sterneisen", "splittereisen"], 1):
    for art, f in ART_FARBE.items(): STUECKE[f"ring_{mt}_{art}"] = (lambda mt=mt, f=f, i=i: ring_stueck(mt, f, i))
STUECKE["amulett_wacht"] = wacht; STUECKE["trollzahn_amulett"] = trollzahn; STUECKE["federamulett"] = federamulett; STUECKE["soeldnerring"] = soeldnerring; STUECKE["ring_soeldner"] = ring_soeldner

VORLAGEN = ["amulett_kupfer", "amulett_schwarzeisen", "amulett_sterneisen", "amulett_splittereisen", "amulett_wacht", "federamulett", "trollzahn_amulett",
            "amulett_berserker", "amulett_bernstein", "rabenanhaenger", "hafenanhaenger"]   # Vorlagen des Nutzers (02.12., gerigged: Root, Chain_01/02, Pendant …)
GETRAGEN_LAGE = {}


def vorlage(name):
    """Amulett des Nutzers (fabrik/assets/schmuck/<name>.glb) einlesen: Netz in Ruhehaltung, ohne Skelett und Hilfskugel; Bild-Einheiten wie die übrigen
    (÷ K_GETRAGEN, Größe VORLAGE_GROESSE). Brustpunkt = Mitte zwischen dem Anfang des Knochens Pendant (dort endet die Kette) und der Unterkante."""
    bpy.ops.import_scene.gltf(filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "schmuck", name + ".glb"))
    arm = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE"); arm.data.pose_position = "REST"; bpy.context.view_layer.update()
    pb = arm.data.bones["Pendant"]; kopf = (arm.matrix_world @ pb.head_local).z
    f = VORLAGE_GROESSE / K_GETRAGEN
    for o in list(bpy.context.scene.objects):
        if o.type != "MESH" or not o.name.startswith("Amulet_"): continue
        bpy.context.view_layer.objects.active = o
        for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = Matrix.Scale(f, 4) @ mw; teile.append(o)
    for o in list(bpy.context.scene.objects):
        if o not in teile: bpy.data.objects.remove(o, do_unlink=True)
    unten = min((o.matrix_world @ v.co).z for o in teile for v in o.data.vertices)          # Unterkante (Bild-Einheiten); der Knochen reicht oft tiefer
    GETRAGEN_LAGE[name] = ((kopf * f + unten) / 2, kopf * f)                                  # Brustpunkt: Mitte zwischen Kettenende und Unterkante


if GETRAGEN: STUECKE = {n: (lambda n=n: vorlage(n)) for n in VORLAGEN}


def getragen_fertig(name):
    """Auf Meter skalieren, Nullpunkt auf die Rückseite des Anhängers, je Werkstoff ein Netz, extras.schnurAb"""
    mitte, oese = GETRAGEN_LAGE[name]
    for o in teile: o.select_set(True)
    bpy.context.view_layer.objects.active = teile[0]; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for o in teile:
        for m in o.modifiers: bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=m.name)
    hinten = max((o.matrix_world @ v.co).y for o in teile for v in o.data.vertices if (o.matrix_world @ v.co).z < oese)   # Rückseite des Anhängers (Blender +y = hinten)
    for o in teile:
        o.data.transform(Matrix.Scale(K_GETRAGEN, 4) @ Matrix.Translation((0, -hinten, -mitte))); o.data.update()
    ab = (oese - mitte) * K_GETRAGEN; oben = max(v.co.z for o in teile for v in o.data.vertices)
    if oben < KETTE_BIS:                                                                    # zu kurze Kette (Berserker nach dem Verkleinern): nur den Kettenteil strecken
        f = (KETTE_BIS - ab) / (oben - ab)
        for o in teile:
            for v in o.data.vertices:
                if v.co.z > ab: v.co.z = ab + (v.co.z - ab) * f
            o.data.update()
    nach = {}
    for o in teile: nach.setdefault(o.data.materials[0].name.split(".")[0] if o.data.materials else "", []).append(o)   # „Metall_kupfer.001“ (Kette) zum Anhänger
    teile[:] = []
    for liste in nach.values():
        bpy.ops.object.select_all(action="DESELECT")
        for o in liste: o.select_set(True)
        bpy.context.view_layer.objects.active = liste[0]
        for o in liste: o.data.materials[0] = liste[0].data.materials[0]
        if len(liste) > 1: bpy.ops.object.join()
        teile.append(liste[0])
    bpy.context.scene["schnurAb"] = round((oese - mitte) * K_GETRAGEN, 4)


os.makedirs(ZIEL, exist_ok=True)
for name, bau in STUECKE.items():
    if NUR and name not in NUR: continue
    bpy.ops.wm.read_factory_settings(use_empty=True); teile.clear(); bau()
    if GETRAGEN: getragen_fertig(name)
    for o in teile:
        if not GETRAGEN:
            for p in o.data.polygons: p.use_smooth = o.name.startswith(("Torus", "Cylinder")) and not o.data.materials[0].name.startswith("Splitter")
    bpy.ops.object.select_all(action="DESELECT")
    for o in teile: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(os.path.abspath(ZIEL), name + ".glb"), export_format="GLB", use_selection=True, export_image_format="WEBP", export_apply=True, export_yup=True, export_extras=GETRAGEN)
    print("schmuck_bauen:", name, len(teile), "Teile")
