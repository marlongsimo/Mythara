"""Mythara Fabrik – mehrere Materialien eines Teils zu einem zusammenfassen (Texturatlas), damit das Teil ein einziges Netz ist.

  <blender-python> fabrik/material_vereinen.py -- <teil.glb> <ziel.glb> [groesse=2048]

Hintergrund: das Spiel (welt3d/held3d.ts teilLaden) übernimmt von einem ausgelagerten Teil nur das erste Netz; ein Teil mit mehreren
Materialien besteht in three.js aus mehreren Netzen. Jede Textur kommt in eine Zelle eines Rasters (√n × √n), die UVs der Flächen dieses
Materials werden in die Zelle verkleinert. Skelett, Gewichte und Namen bleiben.
"""
import math, os, sys
import bpy
import numpy as np

a = sys.argv[sys.argv.index("--") + 1:]; Q, Z = a[0], a[1]; opt = dict(x.split("=", 1) for x in a[2:] if "=" in x); G = int(opt.get("groesse", 2048))
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=Q)
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE"); t = max((o for o in bpy.data.objects if o.type == "MESH"), key=lambda o: len(o.data.vertices))
mats = list(t.data.materials); n = len(mats)
if n < 2: print("material_vereinen: nur ein Material –", Q); sys.exit(0)
k = math.ceil(math.sqrt(n)); zelle = G // k; atlas = np.zeros((G, G, 4), np.float32); atlas[..., 3] = 1
def bild(m):
    return next((x.image for x in m.node_tree.nodes if x.type == "TEX_IMAGE" and x.image), None) if m and m.use_nodes else None
for i, m in enumerate(mats):
    im = bild(m); cx, cy = i % k, i // k
    if im is None:                                                                                   # Material ohne Textur: Zelle in seiner Grundfarbe (linear → sRGB)
        b = next((x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED"), None) if m and m.use_nodes else None
        c = np.array(b.inputs["Base Color"].default_value[:3] if b else (0.8, 0.8, 0.8), np.float32) ** (1 / 2.2)
        atlas[cy * zelle:(cy + 1) * zelle, cx * zelle:(cx + 1) * zelle, :3] = c; continue
    im2 = im.copy(); im2.scale(zelle, zelle); px = np.array(im2.pixels[:], np.float32).reshape(zelle, zelle, 4)
    atlas[cy * zelle:(cy + 1) * zelle, cx * zelle:(cx + 1) * zelle] = px                                  # Blender-Bilder: Zeile 0 unten, wie die UVs
uv = t.data.uv_layers.active.data
for p in t.data.polygons:
    cx, cy = p.material_index % k, p.material_index // k
    for l in p.loop_indices:
        u, v = uv[l].uv; u = min(max(u % 1.0 if u != 1.0 else 1.0, 0.002), 0.998); v = min(max(v % 1.0 if v != 1.0 else 1.0, 0.002), 0.998)
        uv[l].uv = ((cx + u) * zelle / G, (cy + v) * zelle / G)
    p.material_index = 0
neu = bpy.data.images.new("atlas", G, G); neu.pixels[:] = atlas.ravel(); neu.pack()
m0 = mats[0]; tex = next((x for x in m0.node_tree.nodes if x.type == "TEX_IMAGE"), None)
if tex is None:
    tex = m0.node_tree.nodes.new("ShaderNodeTexImage"); b0 = next(x for x in m0.node_tree.nodes if x.type == "BSDF_PRINCIPLED")
    for l in list(b0.inputs["Base Color"].links): m0.node_tree.links.remove(l)
    m0.node_tree.links.new(tex.outputs["Color"], b0.inputs["Base Color"])
tex.image = neu
while len(t.data.materials) > 1: t.data.materials.pop()
bpy.ops.object.select_all(action="DESELECT"); arm.select_set(True); t.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(Z), export_format="GLB", use_selection=True, export_animations=False, export_skins=True, export_yup=True, export_image_format="WEBP")
print(f"material_vereinen: {n} Materialien → 1 (Raster {k}×{k}, {G} px) · {Z}")
