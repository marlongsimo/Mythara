"""Gegner aus vorhandenem Baukasten-Modell umfärben (Palettentextur umrechnen) und Bewegungen kopieren.
  <blender-python> umfaerben.py -- <entpackt.glb> <ziel.glb> <art>
glutskorpion: Form des Sandskorpions in Basalt mit Glut (helle Felder werden glühendes Rot), 'zwicken' = Kopie von 'angriff'."""
import bpy, sys, colorsys
A = sys.argv[sys.argv.index('--') + 1:]; IN, OUT, ART = A
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=IN)
def basalt_glut(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    if l > 0.55: return colorsys.hls_to_rgb(0.04, 0.48, 0.9), True        # helle Akzente -> Glut
    return colorsys.hls_to_rgb(0.03, 0.08 + l * 0.32, min(0.35, s * 0.5)), False         # Rest -> dunkler Basalt mit Rotstich
for img in bpy.data.images:
    if img.size[0] == 0: continue
    px = list(img.pixels); glut = [0.0] * len(px)
    for i in range(0, len(px), 4):
        (r, g, b), gl = basalt_glut(*px[i:i + 3]); px[i:i + 3] = (r, g, b)
        if gl: glut[i:i + 4] = (r, g, b, 1)
        else: glut[i + 3] = 1
    img.pixels = px; img.pack()
    em = bpy.data.images.new('glut', img.size[0], img.size[1]); em.pixels = glut; em.pack()
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if b is None: continue
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = em; t.interpolation = 'Closest'
        m.node_tree.links.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.5
        b.inputs['Roughness'].default_value = 0.85; b.inputs['Metallic'].default_value = 0.0
    break
if 'angriff' in bpy.data.actions and 'zwicken' not in bpy.data.actions:
    z = bpy.data.actions['angriff'].copy(); z.name = 'zwicken'; z.use_fake_user = True
for o in bpy.data.objects: o.select_set(o.type in ('ARMATURE', 'MESH'))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True,
    export_yup=True, export_skins=True, export_apply=False, export_optimize_animation_size=True, export_image_format='WEBP')
print('umgefaerbt', ART, [a.name for a in bpy.data.actions])
