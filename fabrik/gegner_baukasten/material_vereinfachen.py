"""Meshy-PBR vereinfachen (Stil-Leitfaden): nur Farbtextur (verkleinert), keine Metall-/Rauheits-/Normalmaps, Rauheit 0.9, Metall 0.
  <blender-python> material_vereinfachen.py -- <entpackt.glb> <ziel.glb> <texturgroesse>"""
import bpy, sys
A = sys.argv[sys.argv.index('--') + 1:]; IN, OUT, TX = A[0], A[1], int(A[2])
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=IN)
for m in bpy.data.materials:
    if not m.use_nodes: continue
    nt = m.node_tree; b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if b is None: continue
    behalten = set(); st = [l.from_node for l in b.inputs['Base Color'].links]
    while st:
        n = st.pop(); behalten.add(n); st += [l.from_node for i in n.inputs for l in i.links if l.from_node not in behalten]
    for name in ('Metallic', 'Roughness', 'Normal'):
        for l in list(b.inputs[name].links): nt.links.remove(l)
    b.inputs['Metallic'].default_value = 0.0; b.inputs['Roughness'].default_value = 0.9
    for n in list(nt.nodes):
        if n not in behalten and n is not b and n.type in ('NORMAL_MAP', 'SEPARATE_COLOR', 'SEPRGB', 'TEX_IMAGE'): nt.nodes.remove(n)
    for n in behalten:
        if n.type == 'TEX_IMAGE' and n.image and max(n.image.size) > TX: n.image.scale(TX, TX); n.image.pack()
for o in bpy.data.objects: o.select_set(o.type in ('ARMATURE', 'MESH'))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True,
    export_yup=True, export_skins=True, export_apply=False, export_optimize_animation_size=True, export_image_format='WEBP')
print('vereinfacht', [a.name for a in bpy.data.actions], len(bpy.data.images))
