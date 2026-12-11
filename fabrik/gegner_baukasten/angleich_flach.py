"""Stil-Leitfaden: vorhandenes Flach-Modell angleichen, Form und Bewegungen bleiben.
  <blender-python> angleich_flach.py -- <entpackt.glb> <ziel.glb> <regeln.json> <art>
Regeln je Art: farben {material: "#hex"}, saett (Faktor für übrige Farben), kleiner {regex: faktor} (Inseln zur Mitte skalieren,
z. B. Augen), weg [regex] (Materialflächen löschen, z. B. Glanzpunkte), leucht {regex: stärke}, streuung (±Anteil je Fläche).
Alle Flächen flach, Rauheit 0.9, Metall 0; Helligkeitsstreuung je Fläche als Vertexfarbe (COLOR_0)."""
import bpy, bmesh, sys, json, re, random, colorsys
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; IN, OUT, REG, ART = A[0], A[1], json.load(open(A[2])), A[3]
R = REG[ART]; rnd = random.Random(ART)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=IN)
lin = lambda h: tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5))
for m in bpy.data.materials:
    if not m.use_nodes: continue
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not b: continue
    b.inputs['Roughness'].default_value = 0.9; b.inputs['Metallic'].default_value = 0.0
    name = m.name.split('.')[0]
    if name in R.get('farben', {}): b.inputs['Base Color'].default_value = (*lin(R['farben'][name]), 1)
    elif 'saett' in R:
        c = b.inputs['Base Color'].default_value; h, l, s = colorsys.rgb_to_hls(*[x ** (1 / 2.2) for x in c[:3]])
        r, g, bb = colorsys.hls_to_rgb(h, l, s * R['saett']); b.inputs['Base Color'].default_value = (r ** 2.2, g ** 2.2, bb ** 2.2, 1)
    st = next((v for k, v in R.get('leucht', {}).items() if re.search(k, name)), None)
    if st is not None:
        b.inputs['Emission Color'].default_value = b.inputs['Base Color'].default_value; b.inputs['Emission Strength'].default_value = st
    elif 'Emission Strength' in b.inputs: b.inputs['Emission Strength'].default_value = 0.0
for o in [x for x in bpy.data.objects if x.type == 'MESH']:
    me = o.data; bm = bmesh.new(); bm.from_mesh(me)
    mats = [m.name.split('.')[0] if m else '' for m in me.materials] + ['']
    weg = [f for f in bm.faces if any(re.search(k, mats[f.material_index]) for k in R.get('weg', []))]
    for rx, fak in R.get('kleiner', {}).items():
        fs = [f for f in bm.faces if re.search(rx, mats[f.material_index])]; seen = set()
        for f in fs:
            if f.index in seen: continue
            st = [f]; insel = []; seen.add(f.index)
            while st:
                a = st.pop(); insel.append(a)
                for e in a.edges:
                    for g in e.link_faces:
                        if g.index not in seen and g in fs: seen.add(g.index); st.append(g)
            vs = {v for g in insel for v in g.verts}; m = sum((v.co for v in vs), Vector()) / len(vs)
            for v in vs: v.co = m + (v.co - m) * fak
    if weg: bmesh.ops.delete(bm, geom=weg, context='FACES')
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = False
    for a in list(me.color_attributes): me.color_attributes.remove(a)
    ca = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER'); s_ = R.get('streuung', 0.08)
    for p in me.polygons:
        k = 1 - s_ + rnd.random() * s_
        for li in p.loop_indices: ca.data[li].color_srgb = (k, k, k, 1)
for o in bpy.data.objects: o.select_set(o.type in ('ARMATURE', 'MESH'))
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True,
    export_yup=True, export_skins=True, export_apply=False, export_vertex_color='ACTIVE', export_optimize_animation_size=True)
print('angeglichen', ART, [a.name for a in bpy.data.actions])
