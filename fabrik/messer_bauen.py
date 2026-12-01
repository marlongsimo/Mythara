"""Mythara Fabrik – Schnitzmesser (#221) prozedural in Blender: Holzgriff mit Maserung, Messingzwinge, einfache Stahlklinge.

  <blender-python> fabrik/messer_bauen.py -- <boden.glb> <hand.glb>

boden.glb  wie die übrigen Utensilien (img/objekte3d/skilling/utensilien): Griffende im Ursprung, Spitze oben (+Y im glTF), 0,22 m lang
hand.glb   Quelle für fabrik/v4_waffen_neu.py (Einzelstück, Befestigung „hand“): Griffmitte im Ursprung, Klinge oben, Schneide nach +X
Ohne kostenpflichtige Modell-Dienste; Texturen (Holzmaserung, Klingenschliff) werden hier aus Zahlen erzeugt.
"""
import math, os, sys
import bpy
import bmesh
import numpy as np
from mathutils import Vector

a = sys.argv[sys.argv.index("--") + 1:]; BODEN, HAND = a[0], a[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
GRIFF_L, GRIFF_R, ZWINGE_L, KLINGE_L, KLINGE_B, KLINGE_D = 0.1, 0.014, 0.012, 0.085, 0.032, 0.0035


def bild(name, rgb):
    h, w = rgb.shape[:2]; im = bpy.data.images.new(name, w, h); px = np.concatenate([rgb, np.ones((h, w, 1))], axis=2)[::-1].astype(np.float32)
    im.pixels.foreach_set(px.ravel()); im.pack(); return im


def material(name, farbe=None, tex=None, metall=0.0, rau=0.6):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Metallic"].default_value = metall; b.inputs["Roughness"].default_value = rau
    if tex is not None:
        t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = tex; m.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"])
    else: b.inputs["Base Color"].default_value = (*farbe, 1)
    return m


rng = np.random.default_rng(221)
# Holz: Längsmaserung (u = um den Griff, v = entlang), warmes Nussbaumbraun
u = np.linspace(0, 1, 128)[None, :]; v = np.linspace(0, 1, 256)[:, None]
welle = np.sin(u * 2 * np.pi * 9 + np.sin(v * 7) * 1.5 + rng.normal(0, 0.15, (256, 128)).cumsum(0) * 0.02)
holz = np.stack([0.36 + 0.07 * welle, 0.21 + 0.05 * welle, 0.11 + 0.03 * welle], -1).clip(0, 1)
holz *= (0.9 + 0.1 * rng.random((256, 128, 1)))
# Klinge: grauer Stahl, zum Schliff (Schneide, u→1) heller, feine Längsschleifspuren
ub = np.linspace(0, 1, 128)[None, :]; vb = np.linspace(0, 1, 64)[:, None]
stahl = (np.ones((64, 128, 3)) * 0.58 + ((ub > 0.62) * 0.18 * ((ub - 0.62) / 0.38))[..., None] + rng.normal(0, 0.015, (64, 128))[..., None]).clip(0, 1)
M_HOLZ = material("Messer_Holz", tex=bild("messer_holz", holz), rau=0.7)
M_STAHL = material("Messer_Stahl", tex=bild("messer_stahl", stahl), metall=0.55, rau=0.38)   # nicht voll metallisch: wirkt ohne Umgebung sonst schwarz
M_MESSING = material("Messer_Messing", farbe=(0.62, 0.44, 0.18), metall=0.9, rau=0.35)

teile = []


def griff():
    bm = bmesh.new(); n, ringe = 12, 9
    for i in range(ringe):
        z = GRIFF_L * i / (ringe - 1); f = 1.0 - 0.12 * math.sin(math.pi * i / (ringe - 1)) ** 2 + (0.08 if i == 0 else 0)   # leicht tailliert, Knauf etwas dicker
        for k in range(n):
            w = 2 * math.pi * k / n; bm.verts.new((math.cos(w) * GRIFF_R * 1.15 * f, math.sin(w) * GRIFF_R * 0.85 * f, z))
    bm.verts.ensure_lookup_table(); uv = bm.loops.layers.uv.new()
    for i in range(ringe - 1):
        for k in range(n):
            a_, b_ = i * n + k, i * n + (k + 1) % n; f = bm.faces.new([bm.verts[a_], bm.verts[b_], bm.verts[b_ + n], bm.verts[a_ + n]])
            for l, (uu, vv) in zip(f.loops, ((k / n, i / (ringe - 1)), ((k + 1) / n, i / (ringe - 1)), ((k + 1) / n, (i + 1) / (ringe - 1)), (k / n, (i + 1) / (ringe - 1)))): l[uv].uv = (uu, vv)
    unten = bm.faces.new([bm.verts[k] for k in reversed(range(n))])
    for l in unten.loops: l[uv].uv = (0.5, 0.0)
    me = bpy.data.meshes.new("griff"); bm.to_mesh(me); o = bpy.data.objects.new("griff", me); bpy.context.collection.objects.link(o); o.data.materials.append(M_HOLZ); return o


def zwinge():
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=GRIFF_R * 1.08, depth=ZWINGE_L, location=(0, 0, GRIFF_L + ZWINGE_L / 2)); o = bpy.context.object
    o.scale = (1.12, 0.86, 1); o.data.materials.append(M_MESSING); return o


def klinge():
    # Umriss in der XZ-Ebene: Rücken (−X) gerade, Schneide (+X) läuft im Bogen zur Spitze; leicht zur Schneide hin dünner
    z0 = GRIFF_L + ZWINGE_L; punkte = []
    for i in range(13):
        t = i / 12; z = z0 + KLINGE_L * t; ruecken = -KLINGE_B * 0.38 + KLINGE_B * 0.25 * max(0, t - 0.82) / 0.18 * 1.0
        schneide = KLINGE_B * 0.62 * (1 - t ** 2.2) * (0.92 + 0.08 * (1 - t)); punkte.append((ruecken, z, schneide))
    bm = bmesh.new(); uv = bm.loops.layers.uv.new(); vs_vorn, vs_hinten = [], []
    for seite, liste in ((1, vs_vorn), (-1, vs_hinten)):
        for ruecken, z, schneide in punkte:
            liste.append((bm.verts.new((ruecken, seite * KLINGE_D / 2, z)), bm.verts.new((max(ruecken + 0.0005, schneide), seite * KLINGE_D * 0.12, z))))
    spitze = bm.verts.new((punkte[-1][0] + 0.001, 0, punkte[-1][1] + 0.004))
    def flaeche(vs, uvs):
        f = bm.faces.new(vs)
        for l, q in zip(f.loops, uvs): l[uv].uv = q
    for liste, umkehr in ((vs_vorn, False), (vs_hinten, True)):
        for i in range(len(punkte) - 1):
            (r0, s0), (r1, s1) = liste[i], liste[i + 1]; t0, t1 = i / 12, (i + 1) / 12
            q = [r0, s0, s1, r1]; uq = [(0, t0), (1, t0), (1, t1), (0, t1)]
            if umkehr: q, uq = q[::-1], uq[::-1]
            flaeche(q, uq)
        (r1, s1) = liste[-1]; q = [r1, s1, spitze]; uq = [(0, 1), (1, 1), (0.5, 1)]
        flaeche(q[::-1] if umkehr else q, uq[::-1] if umkehr else uq)
    for i in range(len(punkte) - 1):   # Rücken und Schneide schließen
        flaeche([vs_hinten[i][0], vs_vorn[i][0], vs_vorn[i + 1][0], vs_hinten[i + 1][0]], [(0, 0)] * 4)
        flaeche([vs_vorn[i][1], vs_hinten[i][1], vs_hinten[i + 1][1], vs_vorn[i + 1][1]], [(1, 0)] * 4)
    flaeche([vs_vorn[0][0], vs_hinten[0][0], vs_hinten[0][1], vs_vorn[0][1]], [(0, 0)] * 4)
    flaeche([vs_hinten[-1][0], vs_vorn[-1][0], spitze], [(0, 1)] * 3); flaeche([vs_vorn[-1][1], vs_hinten[-1][1], spitze], [(1, 1)] * 3)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    me = bpy.data.meshes.new("klinge"); bm.to_mesh(me); o = bpy.data.objects.new("klinge", me); bpy.context.collection.objects.link(o); o.data.materials.append(M_STAHL); return o


teile = [griff(), zwinge(), klinge()]
bpy.ops.object.select_all(action="DESELECT")
for o in teile: o.select_set(True)
bpy.context.view_layer.objects.active = teile[0]; bpy.ops.object.join(); messer = bpy.context.object; messer.name = "messer"
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for p in messer.data.polygons: p.use_smooth = False
L = max(v.co.z for v in messer.data.vertices); print("messer_bauen: Länge %.3f m, %d Flächen" % (L, len(messer.data.polygons)))


def ausgeben(pfad, versatz_z):
    for v in messer.data.vertices: v.co.z -= versatz_z
    bpy.ops.object.select_all(action="DESELECT"); messer.select_set(True); os.makedirs(os.path.dirname(os.path.abspath(pfad)), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(pfad), export_format="GLB", use_selection=True, export_image_format="WEBP", export_yup=True)
    for v in messer.data.vertices: v.co.z += versatz_z


ausgeben(BODEN, 0.0)                 # Griffende im Ursprung
ausgeben(HAND, GRIFF_L * 0.5)        # Griffmitte in der Faust
print("messer_bauen:", BODEN, HAND)
