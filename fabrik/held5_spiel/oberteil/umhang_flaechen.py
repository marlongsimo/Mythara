import bpy, sys, bmesh, json
import numpy as np
from PIL import Image
A = sys.argv[sys.argv.index("--") + 1:]; F, ALB, OUT = A[:3]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=F)
o = [x for x in bpy.data.objects if x.type == "MESH" and not x.name.startswith("Icosphere")][0]
im = np.array(Image.open(ALB).convert("HSV"), np.float32); H, W = im.shape[:2]
bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); uvl = bm.loops.layers.uv.active
seen = set(); inseln = []
for f in bm.faces:
    if f.index in seen: continue
    stack = [f]; grp = []; seen.add(f.index)
    while stack:
        g = stack.pop(); grp.append(g)
        for e in g.edges:
            for n in e.link_faces:
                if n.index not in seen: seen.add(n.index); stack.append(n)
    inseln.append(grp)
erg = []; polys = []
for grp in inseln:
    zs = [(o.matrix_world @ g.calc_center_median()).z for g in grp]; xs = [abs((o.matrix_world @ g.calc_center_median()).x) for g in grp]
    creme = 0
    for g in grp:
        u = sum((l[uvl].uv for l in g.loops), g.loops[0][uvl].uv * 0) / len(g.loops); x, y = int(u.x * W) % W, int((1 - u.y) * H) % H
        h, s, v = im[y, x]; creme += (v > 110 and 10 < s < 85 and 12 < h < 48)
    anteil = creme / len(grp); z = sum(zs) / len(zs)
    erg.append((len(grp), round(z, 2), round(max(xs), 2), round(anteil, 2)))
    if anteil > 0.5 and z > 1.42 and max(xs) < 0.33 and sum(xs) / len(xs) < 0.22:
        polys += [[list(l[uvl].uv) for l in g.loops] for g in grp]
print("INSELN", len(inseln)); print("GROSS", sorted([e for e in erg if e[0] > 40], key=lambda e: -e[0])[:25])
json.dump(polys, open(OUT, "w")); print("UMHANG", len(polys))
