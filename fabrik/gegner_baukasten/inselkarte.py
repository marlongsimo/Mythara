"""Inselkarte eines rohen Meshy-Modells: findet die Einzelteile (zusammenhängende Netzinseln), schreibt ins.json ([nr, punkte, x, y, z] je Insel, groesste zuerst)
und inseln.glb (jede Insel eigene Farbe) zum Ansehen. Mit dem Bild ordnet man jeder Insel Farbe und Knochen zu (ROLLE in gnom2_bau.py).
  <blender-python> -c "import runpy,sys; sys.argv=['x','--','roh.glb','zielordner']; runpy.run_path('inselkarte.py')" """
import bpy, bmesh, sys, os, json, colorsys
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; ROH, ZIEL = A[0], A[1]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=ROH)
o = next(x for x in bpy.data.objects if x.type == 'MESH'); o.data.transform(o.matrix_world); o.matrix_world.identity(); me = o.data
bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); seen = set(); comps = []
for v in bm.verts:
    if v.index in seen: continue
    st = [v]; c = []; seen.add(v.index)
    while st:
        a = st.pop(); c.append(a)
        for e in a.link_edges:
            b = e.other_vert(a)
            if b.index not in seen: seen.add(b.index); st.append(b)
    comps.append(c)
cs = sorted(comps, key=len, reverse=True); out = []; vi = {}
for k, c in enumerate(cs):
    m = sum((v.co for v in c), Vector()) / len(c); out.append([k, len(c), m.x, m.y, m.z])
    for v in c: vi[v.index] = k
    print(k, len(c), 'Mitte', [round(x, 2) for x in m])
os.makedirs(ZIEL, exist_ok=True); json.dump(out, open(os.path.join(ZIEL, 'ins.json'), 'w'))
me.materials.clear()
for k in range(len(cs)):
    mt = bpy.data.materials.new(f'i{k}'); r, g, b = colorsys.hsv_to_rgb((k * 0.37) % 1, 0.75, 0.95); mt.use_nodes = True
    mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (r, g, b, 1); me.materials.append(mt)
for p in me.polygons: p.material_index = vi[p.vertices[0]]
bpy.ops.export_scene.gltf(filepath=os.path.join(ZIEL, 'inseln.glb'), export_format='GLB'); print(len(cs), 'Inseln,', len(bm.faces), 'Flaechen')
