"""Gemeinsame Teile für eigene Tier-Skelette (Greif, Skorpion): Import, Inseln, Palette, Skelett, Gewichte, Bewegungshilfen.
Wird per exec() aus greif_bau.py / skorpion_bau.py geladen."""
import bpy, bmesh, sys, os, json, math, random
from mathutils import Vector, Quaternion
def importiere(roh, hoehe):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=roh)
    o = next(x for x in bpy.data.objects if x.type == 'MESH'); o.name = 'koerper'; o.parent = None
    o.data.transform(o.matrix_world); o.matrix_world.identity(); return o
def inselliste(me):
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); seen = set(); out = []
    for v in bm.verts:
        if v.index in seen: continue
        st = [v]; c = []; seen.add(v.index)
        while st:
            a = st.pop(); c.append(a.index)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b.index not in seen: seen.add(b.index); st.append(b)
        out.append(c)
    bm.free(); return out
def inseln_zuordnen(me, karte):
    """Inselnummer (wie in ins.json) je Punkt"""
    K = json.load(open(karte)); INS = {}
    for c in inselliste(me):
        m = sum((me.vertices[i].co for i in c), Vector()) / len(c)
        k = min(K, key=lambda r: (Vector(r[2:5]) - m).length + (0 if r[1] == len(c) else 1))
        assert (Vector(k[2:5]) - m).length < 0.01 and k[1] == len(c), ('Insel passt nicht', len(c), m)
        for i in c: INS[i] = k[0]
    return INS
def palette(me, FARB, name, farbe_von, seed):
    KEY = list(FARB); SW = 128 if len(KEY) <= 16 else 256
    def hexrgb(h): return tuple(int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
    bild = bpy.data.images.new('pal_' + name, SW, SW, alpha=False); PX = [0.0] * (SW * SW * 4)
    for ki, k in enumerate(KEY):
        for si, c in enumerate(FARB[k]):
            r, g, b = hexrgb(c)
            for yy in range(8):
                for xx in range(8): X_ = ki * 8 + xx; Y_ = si * 8 + yy; PX[(Y_ * SW + X_) * 4:(Y_ * SW + X_) * 4 + 4] = (r, g, b, 1)
    bild.pixels = PX; bild.pack(); bild.file_format = 'PNG'
    mat = bpy.data.materials.new('farben'); mat.use_nodes = True; nt = mat.node_tree; bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bild; t.interpolation = 'Closest'; nt.links.new(t.outputs[0], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = 1.0
    me.materials.clear(); me.materials.append(mat); uv = me.uv_layers.new(name='UV'); rnd = random.Random(seed); zaehl = {}
    for pg in me.polygons:
        r = farbe_von(pg); zaehl[r] = zaehl.get(r, 0) + 1; ki = KEY.index(r); si = min(2, int(((pg.normal.z * 0.5 + 0.5) * 1.6 + rnd.random() * 0.5)) % 3)
        for li in pg.loop_indices: uv.data[li].uv = ((ki * 8 + 4) / SW, (si * 8 + 4) / SW)
        pg.use_smooth = False
    print('Farben', zaehl)
def skelett(KN, P):
    ad = bpy.data.armatures.new('skelett'); arm = bpy.data.objects.new('skelett', ad); bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
    for n, h, tl, p in KN:
        e = ad.edit_bones.new(n); e.head = P(*h); e.tail = P(*tl); e.roll = 0
        if p: e.parent = ad.edit_bones[p]; e.use_connect = False
    bpy.ops.object.mode_set(mode='OBJECT'); return arm
def dist(p, a, b):
    d = b - a; t = max(0.0, min(1.0, (p - a).dot(d) / max(d.length_squared, 1e-9))); return (p - (a + d * t)).length
def weich(p, kand, SEG, eps):
    ds = sorted(((dist(p, *SEG[n]), n) for n in kand))[:2]
    ws = [(n, 1 / max(d, eps) ** 4) for d, n in ds]; s = sum(w for _, w in ws); return [(n, w / s) for n, w in ws if w / s > 0.08]
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
def k1(pkt, u):
    for (a, va), (b, vb) in zip(pkt, pkt[1:]):
        if a <= u <= b: t = (u - a) / max(b - a, 1e-9); t = t * t * (3 - 2 * t); return va + (vb - va) * t
    return pkt[-1][1]
class Pose:
    def __init__(s, arm, P): s.arm = arm; s.PB = arm.pose.bones; s.BN = arm.data.bones; s.P = P
    def dreh(s, n, *schritte):
        R = s.BN[n].matrix_local.to_quaternion(); q = Quaternion()
        for achse, grad in schritte:
            if grad: q = Quaternion(achse, math.radians(grad)) @ q
        s.PB[n].rotation_mode = 'QUATERNION'; s.PB[n].rotation_quaternion = R.inverted() @ q @ R
    def schieb(s, n, dx=0.0, dy=0.0, dz=0.0):
        R = s.BN[n].matrix_local.to_3x3(); s.PB[n].location = R.inverted() @ (Vector((dx, dy, dz)))
    def null(s):
        for p in s.PB: p.rotation_mode = 'QUATERNION'; p.rotation_quaternion = Quaternion(); p.location = Vector(); p.scale = Vector((1, 1, 1))
def backen(arm, pose, BEW):
    """BEW: name -> (fn(u), bilder, schleife, mehr). Schleife: u = f/n (Bild n = Bild 0); sonst u = f/n bis 1."""
    bpy.context.scene.render.fps = 24; arm.animation_data_create(); info = {}
    for name, (fn, n, schl, mehr) in BEW.items():
        act = bpy.data.actions.new(name); arm.animation_data.action = act
        for f in range(n + 1):
            u = f / n; pose.null(); fn(u)
            for p in pose.PB:
                p.keyframe_insert('rotation_quaternion', frame=f); p.keyframe_insert('location', frame=f); p.keyframe_insert('scale', frame=f)
        act.use_fake_user = True; info[name] = dict(bilder=n + 1, rate=24, schleife=schl, mehr=mehr)
    pose.null(); arm.animation_data.action = None; return info
