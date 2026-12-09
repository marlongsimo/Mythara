"""Mythara Fabrik – schlankere Haare und Bärte in der Handy-Körperdatei (held4mann.mobil.glb / held4frau.mobil.glb).

  <blender-python> fabrik/haar_flach.py -- <quelle.glb> <ziel.glb> [haar=350] [bart=200] [textur=128] [haende=300 nur_haende]

Quelle unkomprimiert (vorher `gltf-transform copy`). Nur Netze `kopf.haar.*` und `kopf.bart.*`:
Dreiecke per „Decimate (Collapse)“ auf haar/bart, Farbbild auf `textur` Pixel, ORM- und Normal-Bilder entfallen (Metall 0, Rauheit 0,9 fest).
Körper, Skelett, Gewichte, Namen und Extras bleiben.
"""
import os, sys
import bpy

a_ = sys.argv[sys.argv.index("--") + 1:]
quelle, ziel = a_[0], a_[1]
opt = dict(x.split("=", 1) for x in a_ if "=" in x)
HAAR, BART, TEX = int(opt.get("haar", 350)), int(opt.get("bart", 200)), int(opt.get("textur", 128))
HAENDE = int(opt.get("haende", 0))   # >0: auch koerper.haende auf so viele Dreiecke vereinfachen (Fingergewichte bleiben)
NUR_HAENDE = "nur_haende" in a_
def dreiecke(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath(quelle), merge_vertices=True)
vor = nach = 0
for o in [o for o in bpy.data.objects if o.type == "MESH"]:
    n = o.name
    if n == "koerper.haende" and HAENDE:
        B = HAENDE
    elif NUR_HAENDE or not (n.startswith("kopf.haar") or n.startswith("kopf.bart")): continue
    else: B = HAAR if n.startswith("kopf.haar") else BART
    t = dreiecke(o); vor += t
    if t > B:
        bpy.context.view_layer.objects.active = o
        m = o.modifiers.new("vereinfachen", "DECIMATE"); m.ratio = B / t; m.use_collapse_triangulate = True
        bpy.ops.object.modifier_move_to_index(modifier=m.name, index=0); bpy.ops.object.modifier_apply(modifier=m.name)
    nach += dreiecke(o)
    if n == "koerper.haende": continue
    for mat in o.data.materials:
        if not mat or not mat.use_nodes: continue
        nt = mat.node_tree
        for nd in list(nt.nodes):
            if nd.type == "TEX_IMAGE" and nd.image:
                nm = nd.image.name.lower()
                if "orm" in nm or "normal" in nm: nt.nodes.remove(nd)
                else:
                    w, h = nd.image.size
                    if max(w, h) > TEX: f = TEX / max(w, h); nd.image.scale(max(1, round(w * f)), max(1, round(h * f)))
            elif nd.type == "NORMAL_MAP": nt.nodes.remove(nd)
        bsdf = next((nd for nd in nt.nodes if nd.type == "BSDF_PRINCIPLED"), None)
        if bsdf: bsdf.inputs["Metallic"].default_value = 0.0; bsdf.inputs["Roughness"].default_value = 0.9
for im in list(bpy.data.images):
    if not im.users: bpy.data.images.remove(im)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=os.path.abspath(ziel), export_format="GLB", use_selection=True, export_skins=True, export_animations=True,
                          export_extras=True, export_image_format="WEBP", export_image_quality=80)
print(f"HAAR\t{vor}\t{nach}\t{os.path.getsize(ziel)//1024} KB")
