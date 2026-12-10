"""Stil-Leitfaden: Weltobjekt leichter machen, Form, Farben und Knoten bleiben.
  <blender-python> leichter.py -- <entpackt.glb> <ziel.glb> <max_dreiecke> [textur=512]
1. ebene Flächen zusammenfassen (Planar, 3°), 2. falls nötig auf das Budget reduzieren (Collapse, UV- und Materialgrenzen bleiben),
3. Skin und Bewegungen bleiben (Modifikatoren werden vor dem Skelett angewendet), flach schattiert, Rauheit mind. 0.8 (außer Metall), Texturen höchstens <textur> px."""
import bpy, sys
A = sys.argv[sys.argv.index('--') + 1:]; IN, OUT, ZIEL = A[0], A[1], int(A[2]); TX = int(A[3]) if len(A) > 3 else 512
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=IN)
ms = [o for o in bpy.data.objects if o.type == 'MESH']
def dreiecke(): return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in ms)
vorher = dreiecke()
for o in ms:
    bpy.context.view_layer.objects.active = o
    m = o.modifiers.new('eben', 'DECIMATE'); m.decimate_type = 'DISSOLVE'; m.angle_limit = 0.0524; m.delimit = {'MATERIAL', 'SEAM', 'UV'}
    bpy.ops.object.modifier_move_to_index(modifier=m.name, index=0); bpy.ops.object.modifier_apply(modifier=m.name)
    t = o.modifiers.new('drei', 'TRIANGULATE'); bpy.ops.object.modifier_move_to_index(modifier=t.name, index=0); bpy.ops.object.modifier_apply(modifier=t.name)
jetzt = dreiecke()
if jetzt > ZIEL:
    r = ZIEL / jetzt
    for o in ms:
        bpy.context.view_layer.objects.active = o
        m = o.modifiers.new('weniger', 'DECIMATE'); m.decimate_type = 'COLLAPSE'; m.ratio = r; m.use_collapse_triangulate = True
        bpy.ops.object.modifier_move_to_index(modifier=m.name, index=0); bpy.ops.object.modifier_apply(modifier=m.name)
for o in ms:
    for p in o.data.polygons: p.use_smooth = False
for mt in bpy.data.materials:
    if not mt.use_nodes: continue
    b = next((n for n in mt.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if b and not b.inputs['Roughness'].is_linked and b.inputs['Metallic'].default_value < 0.5: b.inputs['Roughness'].default_value = max(0.8, b.inputs['Roughness'].default_value)
for im in bpy.data.images:
    if im.size[0] > TX: im.scale(TX, int(TX * im.size[1] / im.size[0])); im.pack()
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_image_format='WEBP', export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True, export_skins=True, export_apply=False)
print('leichter', vorher, '->', dreiecke())
