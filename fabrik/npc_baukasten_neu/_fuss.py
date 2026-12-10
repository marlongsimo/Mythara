# ------------------------------------------------------------------ Netz, Palette, Material ------------------------------------------------------------------
me = bpy.data.meshes.new('koerper'); me.from_pydata([tuple(v) for v in B.v], [], B.f)
fa = me.attributes.new('fidx', 'INT', 'FACE'); fa.data.foreach_set('value', list(range(len(B.f)))); me.validate(); me.update()
FIDX = [d.value for d in me.attributes['fidx'].data]; B.c = [B.c[i] for i in FIDX]; B.t = [B.t[i] for i in FIDX]; me.attributes.remove(me.attributes['fidx'])
if NORMALEN_NEU: bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free(); me.update()
ob = bpy.data.objects.new('koerper', me); bpy.context.collection.objects.link(ob)
# ------------------------------------------------------------------ Muster aus Flächen, Licht und Schatten eingebacken ------------------------------------------------------------------
from mathutils.bvhtree import BVHTree
random.seed(9)
FC = list(B.c)
for i, c in enumerate(FC):
    pass
bvh = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
RICHT = []
for i in range(24):
    z = 1 - (i + 0.5) / 24; r = math.sqrt(max(0, 1 - z * z)); a = i * 2.39996; RICHT.append(Vector((r * math.cos(a), r * math.sin(a), z)))
HELL = []
for v in me.vertices:
    n = v.normal; frei = 0; tests = 0
    for d in RICHT:
        dd = d if d.dot(n) > 0 else -d
        if dd.dot(n) < 0.1: continue
        tests += 1
        if bvh.ray_cast(v.co + n * 0.006, dd, 0.5)[0] is None: frei += 1
    ao = frei / max(1, tests); licht = 0.5 + 0.5 * n.z
    HELL.append(min(1.0, max(0.0, (0.2 + 0.6 * licht ** 1.2 + 0.15 * min(1.0, max(0.0, v.co.z / HOEHE))) * (0.45 + 0.55 * ao))))
uv = me.uv_layers.new(name='UVMap')
for poly, col in zip(me.polygons, FC):
    u_ = spalte_u(col); jit = 0.0
    for li in poly.loop_indices:
        vi = me.loops[li].vertex_index
        vv = (0.45 + 0.55 * (B.vv[vi] if B.vv[vi] is not None else 0.8)) if col in LEUCHT else min(1.0, max(0.0, HELL[vi] + jit))
        uv.data[li].uv = (u_, 0.04 + 0.92 * vv)
    poly.use_smooth = True
try:
    me.set_sharp_from_angle(angle=math.radians(SCHARF))
except Exception as e: print('scharfe Kanten:', e)
gruppen = {}
for i, w in enumerate(B.w):
    for n, x in w.items():
        if n not in gruppen: gruppen[n] = ob.vertex_groups.new(name=n)
        gruppen[n].add([i], x, 'REPLACE')
def palette_bild(name, leucht):
    import numpy as np
    im = bpy.data.images.new(name, TEXW, TEXH, alpha=False); px = np.zeros((TEXH, TEXW, 4), np.float32); px[..., 3] = 1
    v = (np.arange(TEXH) + 0.5) / TEXH                                   # 0 unten (dunkel) … 1 oben (hell)
    kuehl = np.array([0.04, 0.05, 0.07])
    for i, n in enumerate(NAMEN):
        c = np.array(PAL[n], np.float32)
        if leucht and n not in LEUCHT: continue
        if n in LEUCHT: f = (0.3 + 0.7 * v ** 1.4)[:, None] * c[None]
        else:
            hell = 0.3 + 0.95 * v ** 0.9; f = c[None] * hell[:, None]
            f = f * (1 - 0.35 * (1 - v)[:, None]) + kuehl[None] * 0.35 * (1 - v)[:, None]   # Schatten kühl-violett
            f = f + (0.06 * np.clip((v - 0.85) / 0.15, 0, 1))[:, None] * (c[None] * 0.5 + 0.5)   # Glanzkante oben
        px[:, i * SPALTE:(i + 1) * SPALTE, :3] = np.clip(f, 0, 1)[:, None, :]
    im.pixels.foreach_set(px.ravel()); im.filepath_raw = os.path.join(ORDNER, name + '.png'); im.file_format = 'PNG'; im.save(); im.pack(); return im
farbe = palette_bild(NAME + '_palette', False); leucht = palette_bild(NAME + '_leuchten', True)
mat = bpy.data.materials.new(NAME); mat.use_nodes = True; nt = mat.node_tree; bs = nt.nodes['Principled BSDF']
t1 = nt.nodes.new('ShaderNodeTexImage'); t1.image = farbe; t1.interpolation = 'Linear'; nt.links.new(t1.outputs[0], bs.inputs['Base Color'])
t2 = nt.nodes.new('ShaderNodeTexImage'); t2.image = leucht; t2.interpolation = 'Linear'; nt.links.new(t2.outputs[0], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 1.1
bs.inputs['Roughness'].default_value = 0.9; mat.use_backface_culling = False
me.materials.append(mat)
# ------------------------------------------------------------------ Waffen als eigene Teile abtrennen (das Spiel blendet je Stil eine ein) ------------------------------------------------------------------
ob['ebene'] = 'koerper'; ob['art'] = 'koerper'
assert len(ob.data.polygons) == len(B.t), (len(ob.data.polygons), len(B.t))
TT = list(B.t); dreiecke = {}
for teil in sorted(set(TT) - {'koerper'}):
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT')
    for p, t in zip(ob.data.polygons, TT): p.select = (t == teil)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
    neu = [o for o in bpy.context.selected_objects if o is not ob][0]; neu.name = teil; neu.data.name = teil; neu['ebene'] = teil; neu['art'] = 'waffe'
    TT = [t for t in TT if t != teil]; dreiecke[teil] = sum(len(p.vertices) - 2 for p in neu.data.polygons)
    benutzt = {neu.vertex_groups[g.group].name for v in neu.data.vertices for g in v.groups}
    for g in [g for g in neu.vertex_groups if g.name not in benutzt]: neu.vertex_groups.remove(g)
dreiecke['koerper'] = sum(len(p.vertices) - 2 for p in ob.data.polygons); print('Teile:', dreiecke)
_gj = {S: {k: (list(v) if not isinstance(v, list) else [list(x) for x in v]) for k, v in G[S].items()} for S in G}
ob['gelenke'] = json.dumps(_gj); json.dump(_gj, open(os.path.join(ORDNER, 'gelenke.json'), 'w'), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=ZIEL)
print('Modell:', len(me.vertices), 'Punkte,', sum(len(p.vertices) - 2 for p in me.polygons), 'Dreiecke,', len(gruppen), 'Gruppen →', ZIEL)

