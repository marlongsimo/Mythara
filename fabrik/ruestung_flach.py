"""Mythara Fabrik – flachere Handy-Fassung für Rüstungs- und Helmteile (.mobil.glb): weniger Dreiecke, flache Farben.

  <blender-python> fabrik/ruestung_flach.py -- <ziel-ordner> <quelle.glb> [<quelle.glb> …] [ziel=450] [stufen=24] [modus=palette|textur] [textur=512]

Quellen: unkomprimierte glb (vorher `gltf-transform copy`; Blender liest kein Meshopt).
Die Farbbilder dieser Teile sind Atlanten aus winzigen Inseln – einfach verkleinern zerstört sie. Deshalb:
 1. je Dreieck die mittlere Farbe (und Leuchtfarbe) aus den Bildern lesen → als Eckfarbe merken
 2. Netz mit „Decimate (Collapse)“ auf `ziel` Dreiecke
 3. je Dreieck die Farbe aus den Ecken mitteln, je Kanal auf `stufen` Stufen runden
 4. gleiche Farben teilen sich ein Kästchen einer Palette (ein Pixel je Farbe, Filter „Closest“); alle Ecken des Dreiecks zeigen auf die Kastenmitte
 → Farbbild und Leuchtbild sind winzig, ORM- und Normal-Bild fallen weg (Metall 0,1, Rauheit 0,8). Skelett, Gewichte, Namen, Extras bleiben.
"""
import os, sys
import bpy
import numpy as np

a_ = sys.argv[sys.argv.index("--") + 1:]
ziel_ordner = a_[0]
dateien = [x for x in a_[1:] if x.endswith(".glb")]
opt = dict(x.split("=", 1) for x in a_ if "=" in x)
ZIEL, STUFEN = int(opt.get("ziel", 450)), int(opt.get("stufen", 24))
MODUS = opt.get("modus", "palette")   # "palette": eine Farbe je Dreieck (fleckig, siehe oben) · "textur": Farbbild behalten (verkleinert auf textur Pixel), ORM/Normal weg
TEX = int(opt.get("textur", 512))
PAL = 32   # Palette PAL×PAL Pixel

def dreiecke(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
def roh(im):
    """Pixel als sRGB-Zahlen 0..1 (so wie in der Datei), Zeile 0 = unten. Blender hält sRGB-Bilder linear im Speicher → zurückrechnen."""
    a = np.array(im.pixels[:], dtype=np.float32).reshape(im.size[1], im.size[0], 4)
    if im.colorspace_settings.name == "sRGB":
        l = np.clip(a[..., :3], 0, 1); a[..., :3] = np.where(l <= 0.0031308, l * 12.92, 1.055 * np.power(l, 1 / 2.4) - 0.055)
    return a
def srgb_zu_linear(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

# Schwerpunkt-Gitter für die Abtastung im Dreieck
GITTER = [(a / 6, b / 6) for a in range(1, 6) for b in range(1, 6) if a + b <= 5]

def flaechenfarbe(img, uv, tri):
    h, w = img.shape[:2]
    pts = [uv[i] for i in tri]
    cols = []
    for a, b in GITTER:
        u = pts[0][0] * (1 - a / 1 * 1 + 0) if False else None
    out = []
    for a, b in GITTER:
        c0 = 1 - a / 6 - b / 6
        u = pts[0][0] * c0 + pts[1][0] * a / 6 + pts[2][0] * b / 6
        v = pts[0][1] * c0 + pts[1][1] * a / 6 + pts[2][1] * b / 6
        out.append(img[min(h - 1, max(0, int(v * h))), min(w - 1, max(0, int(u * w)))])
    return np.mean(out, axis=0)

for q in dateien:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(q), merge_vertices=True)
    netze = [o for o in bpy.data.objects if o.type == "MESH"]
    vor = sum(dreiecke(o) for o in netze)
    for o in netze:
        mesh = o.data
        mat = mesh.materials[0] if mesh.materials else None
        basis_img = emi_img = None
        if mat and mat.use_nodes:
            for n in mat.node_tree.nodes:
                if n.type == "TEX_IMAGE" and n.image:
                    nm = n.image.name.lower()
                    if "basecolor" in nm or "base_color" in nm or "albedo" in nm or (basis_img is None and "orm" not in nm and "normal" not in nm and "glut" not in nm and "emiss" not in nm): basis_img = n.image
                    if "glut" in nm or "emiss" in nm: emi_img = n.image
        if basis_img is None: continue
        if MODUS == "textur":
            t = dreiecke(o)
            if t > ZIEL:
                bpy.context.view_layer.objects.active = o
                m = o.modifiers.new("vereinfachen", "DECIMATE"); m.ratio = ZIEL / t; m.use_collapse_triangulate = True
                bpy.ops.object.modifier_move_to_index(modifier=m.name, index=0); bpy.ops.object.modifier_apply(modifier=m.name)
            nt = mat.node_tree
            for n in list(nt.nodes):
                if n.type == "TEX_IMAGE" and n.image:
                    if n.image is basis_img or n.image is emi_img:
                        w, h = n.image.size
                        if max(w, h) > TEX: f = TEX / max(w, h); n.image.scale(max(1, round(w * f)), max(1, round(h * f)))
                    else: nt.nodes.remove(n)
                elif n.type == "NORMAL_MAP": nt.nodes.remove(n)
            bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if bsdf: bsdf.inputs["Metallic"].default_value = 0.1; bsdf.inputs["Roughness"].default_value = 0.8
            kaesten = {}
            continue
        bimg = roh(basis_img); eimg = roh(emi_img) if emi_img else None
        uvl = mesh.uv_layers.active.data
        # 1. Dreiecksfarben als Eckfarben merken
        ca = mesh.color_attributes.new("fb", "FLOAT_COLOR", "CORNER"); ce = mesh.color_attributes.new("fe", "FLOAT_COLOR", "CORNER")
        for p in mesh.polygons:
            li = list(p.loop_indices); uv = [(uvl[i].uv.x, uvl[i].uv.y) for i in li]
            for k in range(1, len(li) - 1):
                pass
            cb = flaechenfarbe(bimg, uv, (0, 1, 2)); cem = flaechenfarbe(eimg, uv, (0, 1, 2)) if eimg is not None else np.zeros(4)
            for i in li: ca.data[i].color = tuple(cb); ce.data[i].color = tuple(cem)
        # 2. vereinfachen
        t = dreiecke(o)
        if t > ZIEL:
            bpy.context.view_layer.objects.active = o
            m = o.modifiers.new("vereinfachen", "DECIMATE"); m.ratio = ZIEL / t; m.use_collapse_triangulate = True
            bpy.ops.object.modifier_move_to_index(modifier=m.name, index=0); bpy.ops.object.modifier_apply(modifier=m.name)
        mesh = o.data; ca = mesh.color_attributes["fb"]; ce = mesh.color_attributes["fe"]
        # 3./4. Palette
        kaesten = {}; farben_b = []; farben_e = []
        uvl = mesh.uv_layers.active.data
        for p in mesh.polygons:
            li = list(p.loop_indices)
            cb = np.mean([np.array(ca.data[i].color) for i in li], axis=0)[:3]; cem = np.mean([np.array(ce.data[i].color) for i in li], axis=0)[:3]
            qb = tuple(np.round(cb * (STUFEN - 1)) / (STUFEN - 1)); qe = tuple(np.round(cem * (STUFEN - 1)) / (STUFEN - 1))
            key = (qb, qe)
            if key not in kaesten:
                if len(kaesten) >= PAL * PAL: key = min(kaesten, key=lambda k: sum((np.array(k[0]) - np.array(qb)) ** 2))
                else: kaesten[key] = len(kaesten); farben_b.append(qb); farben_e.append(qe)
            idx = kaesten[key]; u = ((idx % PAL) + 0.5) / PAL; v = ((idx // PAL) + 0.5) / PAL
            for i in li: uvl[i].uv = (u, v)
        def palette(name, farben):
            im = bpy.data.images.new(name, PAL, PAL, alpha=False)
            px = np.zeros((PAL * PAL, 4), dtype=np.float32); px[:, 3] = 1
            for i, c in enumerate(farben): px[i, :3] = srgb_zu_linear(np.array(c))
            im.pixels[:] = px.ravel(); im.pack(); return im
        pb = palette(basis_img.name + "_flach", farben_b); pe = palette((emi_img.name if emi_img else "Glut") + "_flach", farben_e) if emi_img else None
        mesh.color_attributes.remove(mesh.color_attributes["fb"]); mesh.color_attributes.remove(mesh.color_attributes["fe"])
        nt = mat.node_tree
        for n in list(nt.nodes):
            if n.type == "TEX_IMAGE" and n.image:
                nm = n.image.name.lower()
                if n.image is basis_img: n.image = pb; n.interpolation = "Closest"
                elif emi_img is not None and n.image is emi_img: n.image = pe; n.interpolation = "Closest"
                else: nt.nodes.remove(n)
        for n in list(nt.nodes):
            if n.type == "NORMAL_MAP": nt.nodes.remove(n)
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bsdf: bsdf.inputs["Metallic"].default_value = 0.1; bsdf.inputs["Roughness"].default_value = 0.8
    for im in list(bpy.data.images):
        if not im.users: bpy.data.images.remove(im)
    nach = sum(dreiecke(o) for o in netze)
    ziel = os.path.join(ziel_ordner, os.path.basename(q)[:-4] + ".mobil.glb")
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=ziel, export_format="GLB", use_selection=True, export_skins=True, export_animations=True,
                              export_extras=True, export_image_format="WEBP", export_image_quality=90)
    print(f"FLACH\t{os.path.basename(q)}\t{vor}\t{nach}\t{len(kaesten)} Farben\t{os.path.getsize(ziel)//1024} KB")
