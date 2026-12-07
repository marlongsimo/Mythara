"""Mythara Fabrik – Handy-Fassung (.mobil.glb) für Bögen/Armbrüste mit Formschlüssel „Draw“ (Spannen).

  <blender-python> fabrik/bogen_mobil.py -- <ziel-ordner> <quelle.glb> [<quelle.glb> …] [budget=600]

fabrik/mobil_figuren.py bricht bei Netzen mit Formschlüsseln ab („Modifier cannot be applied to a mesh with shape keys“),
deshalb blieben diese Waffen in der Handy-Fassung unverändert (bis 11.000 Dreiecke).
Hier: Verschiebung des Formschlüssels je Punkt merken → Formschlüssel entfernen → Netz mit „Decimate (Collapse)“ vereinfachen →
Formschlüssel neu anlegen, die Verschiebung kommt vom nächsten Punkt des Originals (Schwerpunktkoordinaten auf der nächsten Fläche).
Punkte, die sich beim Spannen stark bewegen (Sehne, Nocke), bleiben unverändert – dünne Teile verschwinden beim Vereinfachen; der Rest wird auf das Budget gebracht (mindestens 350).
Quellen müssen unkomprimiert sein (Blender liest kein Meshopt): vorher `gltf-transform copy`.
"""
import os, sys
import bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector

a_ = sys.argv[sys.argv.index("--") + 1:]
ziel_ordner = a_[0]
dateien = [x for x in a_[1:] if x.endswith(".glb")]
opt = dict(x.split("=", 1) for x in a_ if "=" in x)
BUDGET, TEX = int(opt.get("budget", 600)), 512

def dreiecke(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)

for q in dateien:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(q), merge_vertices=True)
    netze = [o for o in bpy.data.objects if o.type == "MESH"]
    gesamt = sum(dreiecke(o) for o in netze)
    vor = gesamt
    for o in netze:
        t = dreiecke(o)
        if t <= BUDGET: continue
        # Geschützte Punkte: was sich beim Spannen stark bewegt (Sehne, Nocke) ist dünn und überlebt das Vereinfachen nicht → bleibt unberührt
        sk0 = o.data.shape_keys
        geschuetzt = set()
        if sk0 and len(sk0.key_blocks) > 1:
            b0 = sk0.key_blocks[0]
            dl = [max((kb.data[i].co - b0.data[i].co).length for kb in sk0.key_blocks[1:]) for i in range(len(o.data.vertices))]
            grenze = 0.3 * max(dl)
            geschuetzt = {i for i, x in enumerate(dl) if x >= grenze}
        klein = sum(len(p.vertices) - 2 for p in o.data.polygons if all(v in geschuetzt for v in p.vertices)) if geschuetzt else 0
        B = max(350, BUDGET - klein)   # der Rest behält mindestens 350
        r = min(1.0, (B + klein) / t)
        sk = o.data.shape_keys
        schluessel = []   # (name, verschiebungen je Punkt)
        if sk:
            basis = sk.key_blocks[0]
            for kb in sk.key_blocks[1:]:
                schluessel.append((kb.name, [kb.data[i].co - basis.data[i].co for i in range(len(o.data.vertices))], kb.value))
        orig = [v.co.copy() for v in o.data.vertices]
        bm_polys = [tuple(p.vertices) for p in o.data.polygons]
        # Dreiecks-BVH des Originals je Material-Fach (Nachbar-Suche für die Verschiebung; Sehne und Bogen dürfen sich nicht mischen)
        tri_je = {}
        for p in o.data.polygons:
            vs = list(p.vertices)
            for k in range(1, len(vs) - 1): tri_je.setdefault(p.material_index, []).append((vs[0], vs[k], vs[k + 1]))
        bvhs = {mi: BVHTree.FromPolygons(orig, tl) for mi, tl in tri_je.items()}
        if sk: o.shape_key_clear()
        bpy.context.view_layer.objects.active = o
        m = o.modifiers.new("vereinfachen", "DECIMATE"); m.ratio = r; m.use_collapse_triangulate = True
        if geschuetzt:
            vg = o.vertex_groups.new(name="gross")
            vg.add([i for i in range(len(o.data.vertices)) if i not in geschuetzt], 1.0, "REPLACE")
            m.vertex_group = "gross"
        bpy.ops.object.modifier_apply(modifier=m.name)
        if schluessel:
            o.shape_key_add(name="Basis")
            for name, d, wert in schluessel:
                kb = o.shape_key_add(name=name); kb.value = wert
                fach = {}
                for p in o.data.polygons:
                    for vi in p.vertices: fach.setdefault(vi, p.material_index)
                for v in o.data.vertices:
                    mi = fach.get(v.index, 0)
                    pos, nor, fi, dist = bvhs[mi].find_nearest(v.co)
                    a, b, c = tri_je[mi][fi]
                    pa, pb, pc = orig[a], orig[b], orig[c]
                    v0, v1, v2 = pb - pa, pc - pa, pos - pa
                    d00, d01, d11 = v0.dot(v0), v0.dot(v1), v1.dot(v1); d20, d21 = v2.dot(v0), v2.dot(v1)
                    den = d00 * d11 - d01 * d01
                    if abs(den) < 1e-12: wb = wc = 0.0
                    else: wb = (d11 * d20 - d01 * d21) / den; wc = (d00 * d21 - d01 * d20) / den
                    kb.data[v.index].co = v.co + d[a] * (1.0 - wb - wc) + d[b] * wb + d[c] * wc
    for im in bpy.data.images:
        w, h = im.size
        if w > TEX or h > TEX: f = TEX / max(w, h); im.scale(max(1, round(w * f)), max(1, round(h * f)))
    nach = sum(dreiecke(o) for o in netze)
    ziel = os.path.join(ziel_ordner, os.path.basename(q)[:-4] + ".mobil.glb")
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=ziel, export_format="GLB", use_selection=True, export_morph=True,
                              export_extras=True, export_image_format="WEBP", export_image_quality=80)
    print(f"MOBIL\t{os.path.basename(q)}\t{vor}\t{nach}\t{os.path.getsize(ziel)}")
