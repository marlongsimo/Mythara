"""Mythara Fabrik – Rüstungsteil matter machen (weniger Glanz, weniger Metall-Spiegelung).

  <blender-python> fabrik/matt.py -- <teil.glb> <ziel.glb> [rau=0.6] [metall=0.6]

rau:    Mindest-Rauheit; Rauheit r wird zu rau + (1 − rau) · r angehoben (0 = unverändert, 1 = ganz matt).
metall: Metallanteil wird mit diesem Faktor multipliziert (1 = unverändert).
Mit ORM-Textur (glTF occlusion/roughness/metallic, Kanäle R/G/B) werden deren Pixel geändert, sonst die Werte im Material.
"""
import os, sys
import bpy
import numpy as np

a = sys.argv[sys.argv.index("--") + 1:]; Q, Z = a[0], a[1]; opt = dict(x.split("=", 1) for x in a[2:] if "=" in x)
RAU, MET = float(opt.get("rau", 0.6)), float(opt.get("metall", 0.6))
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.abspath(Q))
fertig = set()
for m in bpy.data.materials:
    if not m.node_tree: continue
    bs = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if not bs: continue
    orm = None
    for sock in ("Roughness", "Metallic"):
        if bs.inputs[sock].is_linked:
            n = bs.inputs[sock].links[0].from_node
            while n and n.type != "TEX_IMAGE" and n.inputs and any(i.is_linked for i in n.inputs):
                n = next(i for i in n.inputs if i.is_linked).links[0].from_node
            if n and n.type == "TEX_IMAGE": orm = n.image
    if orm is not None and orm.name not in fertig:
        px = np.array(orm.pixels[:], np.float32).reshape(-1, 4)
        px[:, 1] = RAU + (1 - RAU) * px[:, 1]; px[:, 2] *= MET
        orm.pixels[:] = px.ravel(); orm.pack(); fertig.add(orm.name)
    if not bs.inputs["Roughness"].is_linked: bs.inputs["Roughness"].default_value = RAU + (1 - RAU) * bs.inputs["Roughness"].default_value
    if not bs.inputs["Metallic"].is_linked: bs.inputs["Metallic"].default_value *= MET
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=os.path.abspath(Z), export_format="GLB", use_selection=True, export_skins=True, export_animations=False, export_image_format="WEBP")
print(f"matt: {len(fertig)} ORM-Texturen, rau {RAU}, metall {MET} → {Z}")
