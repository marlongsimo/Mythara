"""Waffe als eigenes starres Teil an hand.R (wie die alten Spielmodelle: Knoten waffe.knueppel / waffe.schleuder).
  <blender-python> lauf2.py <rig.blend> wegelagerer_waffe.py -- <knueppel|schleuder> <ziel.blend>"""
import bpy, bmesh, sys, math
from mathutils import Vector, Matrix
A = sys.argv[sys.argv.index('--') + 1:]; ART, ZIEL = A[0], A[1]
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); B = arm.data.bones['hand.R']
H0 = arm.matrix_world @ B.head_local; T0 = arm.matrix_world @ B.tail_local
hand = H0 + (T0 - H0) * 0.55                                               # Griffpunkt mitten in der Hand
def mat(n, farbe):
    m = bpy.data.materials.new(n); m.use_nodes = True; bs = m.node_tree.nodes['Principled BSDF']
    bs.inputs['Base Color'].default_value = tuple(int(farbe[i:i + 2], 16) / 255 for i in (1, 3, 5)) + (1,); bs.inputs['Roughness'].default_value = 1.0; return m
bm = bmesh.new(); mats = []
def prisma(a, b, ra, rb, k, mi):
    d = (b - a).normalized(); u = d.orthogonal().normalized(); v = d.cross(u)
    ra_ = [bm.verts.new(a + (u * math.cos(t) + v * math.sin(t)) * ra) for t in [i / k * math.tau for i in range(k)]]
    rb_ = [bm.verts.new(b + (u * math.cos(t) + v * math.sin(t)) * rb) for t in [i / k * math.tau for i in range(k)]]
    fs = [bm.faces.new([ra_[i], ra_[(i + 1) % k], rb_[(i + 1) % k], rb_[i]]) for i in range(k)] + [bm.faces.new(ra_[::-1]), bm.faces.new(rb_)]
    for f in fs: f.material_index = mi
def kegel(a, b, r, k, mi):
    d = (b - a).normalized(); u = d.orthogonal().normalized(); v = d.cross(u)
    ra_ = [bm.verts.new(a + (u * math.cos(t) + v * math.sin(t)) * r) for t in [i / k * math.tau for i in range(k)]]; sp = bm.verts.new(b)
    fs = [bm.faces.new([ra_[i], ra_[(i + 1) % k], sp]) for i in range(k)] + [bm.faces.new(ra_[::-1])]
    for f in fs: f.material_index = mi
if ART == 'knueppel':
    mats = [mat('holz', '#6a4a2e'), mat('eisen', '#55555e'), mat('leder', '#2e221c')]
    d = Vector((0, -0.866, -0.5)).normalized()      # Keule zeigt in Grundhaltung nach vorn unten
    prisma(hand - d * 0.09, hand + d * 0.10, 0.021, 0.023, 6, 2)            # Lederwicklung am Griff
    prisma(hand + d * 0.10, hand + d * 0.62, 0.023, 0.052, 6, 0)            # Keule, nach vorn dicker
    s = d.orthogonal().normalized(); t = d.cross(s)
    for i, w in enumerate((0, 2.1, 4.2)):                                   # drei Eisennägel am Kopf
        r = (s * math.cos(w) + t * math.sin(w)); p = hand + d * (0.48 + 0.04 * i)
        kegel(p + r * 0.035, p + r * 0.085, 0.012, 4, 1)
    prisma(hand + d * 0.36, hand + d * 0.39, 0.042, 0.043, 6, 1)            # Eisenband
else:
    mats = [mat('leder', '#4a3426'), mat('stein', '#8a8680'), mat('schnur', '#7a6648')]
    unten = Vector((0, -0.04, -1)).normalized(); tasche = hand + unten * 0.42
    for sx in (-1, 1): prisma(hand + Vector((sx * 0.012, 0, 0)), tasche + Vector((sx * 0.045, 0, 0.02)), 0.010, 0.010, 4, 2)   # zwei Schnüre
    g = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.07)
    for v in g['verts']: v.co = tasche + Vector((v.co.x * 1.1, v.co.y * 0.75, v.co.z * 0.55))
    for f in {f for v in g['verts'] for f in v.link_faces}: f.material_index = 0
    g = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.045)
    for v in g['verts']: v.co = tasche + Vector((0, -0.012, 0.035)) + v.co
    for f in {f for v in g['verts'] for f in v.link_faces}: f.material_index = 1
bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
me = bpy.data.meshes.new('waffe.' + ART); bm.to_mesh(me); bm.free()
for m in mats: me.materials.append(m)
for p in me.polygons: p.use_smooth = False
ob = bpy.data.objects.new('waffe.' + ART, me); bpy.context.scene.collection.objects.link(ob)
arm.data.pose_position = 'REST'; bpy.context.view_layer.update()
ob.parent = arm; ob.parent_type = 'BONE'; ob.parent_bone = 'hand.R'; bpy.context.view_layer.update(); ob.matrix_world = Matrix.Identity(4)
arm.data.pose_position = 'POSE'
bpy.ops.wm.save_as_mainfile(filepath=ZIEL); print('Waffe', ART, len(me.polygons), 'Flaechen')
