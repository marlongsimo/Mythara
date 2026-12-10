# NPC-Zubehör (Stil-Leitfaden): kleine kantige Gegenstände an Knochen des NPC-Baukastens hängen.
# <blender> <npc.blend> --python zubehoer.py -- <name> <ziel.blend>
# Ruhehaltung: Arme hängen, vorn = -y, linke Hand (x > 0) hält Gegenstände (rechts winkt/gestikuliert).
import bpy, bmesh, sys, math
from mathutils import Vector, Matrix
A = sys.argv[sys.argv.index('--') + 1:]; NAME, ZIEL = A[0], A[1]
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); B = arm.data.bones
GRIFF_L = B['hand.L'].tail_local + Vector((0.007, -0.005, -0.02)); GRIFF_R = B['hand.R'].tail_local + Vector((-0.007, -0.005, -0.02))
KZ = B['kopf'].tail_local.z; HZ = B['hals'].head_local.z; SK = HZ / 1.42
MATS = {}
def mat(hexf, leucht=None, rau=0.9):
    k = (hexf, leucht)
    if k in MATS: return MATS[k]
    m = bpy.data.materials.new('zb_' + hexf[1:]); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    c = tuple((int(hexf[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)); b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = rau; b.inputs['Metallic'].default_value = 0
    if leucht: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = leucht
    MATS[k] = m; return m
TEILE = []
def teil(art, knochen, farbe, ort, mass, dreh=(0, 0, 0), ecken=6, leucht=None, rau=0.9):
    if art == 'zyl': bpy.ops.mesh.primitive_cylinder_add(vertices=ecken, radius=mass[0], depth=mass[1])
    elif art == 'kegel': bpy.ops.mesh.primitive_cone_add(vertices=ecken, radius1=mass[0], radius2=mass[2] if len(mass) > 2 else 0, depth=mass[1])
    elif art == 'kugel': bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=mass[0])
    else: bpy.ops.mesh.primitive_cube_add(size=1); bpy.context.object.scale = mass
    o = bpy.context.object; o.rotation_euler = [math.radians(a) for a in dreh]; o.location = ort
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.data.materials.append(mat(farbe, leucht, rau)); o['knochen'] = knochen; TEILE.append(o); return o
def bogen_ruecken(holz='#6b4a32'):   # Bogen schräg über dem Rücken, Köcher
    for i in range(5):
        t = (i - 2) / 2; y = 0.13 + 0.05 * (1 - t * t); z = (1.25 + t * 0.42) * SK; x = -t * 0.18
        teil('box', 'brust', holz, (x, y, z), (0.03, 0.03, 0.22), dreh=(0, 40 + t * 0, 0))
    teil('zyl', 'brust', '#5a3a22', (0.1, 0.16, 1.28 * SK), (0.045, 0.42), dreh=(0, -20, 0))
    for dx in (-0.015, 0.015): teil('kegel', 'brust', '#d6ccb2', (0.17 + dx, 0.17, 1.52 * SK), (0.02, 0.08), dreh=(0, -20, 0), ecken=3)
def feder(farbe='#d8d0bc', seite=1):
    teil('kegel', 'kopf', farbe, (0.07 * seite, 0.04, KZ - 0.02), (0.025, 0.16), dreh=(0, -25 * seite, 0), ecken=3)
def stab(laenge=1.3, farbe='#6b4a32', oben=None):
    g = GRIFF_L; teil('zyl', 'hand.L', farbe, (g.x, g.y, laenge / 2 + 0.02), (0.018, laenge))
    if oben: teil('kugel', 'hand.L', oben[0], (g.x, g.y, laenge + 0.05), (0.04,), leucht=oben[1])
Z = {
 'arvid_thorn': lambda: (teil('zyl', 'hand.L', '#6b4a32', GRIFF_L + Vector((0, 0, -0.2)), (0.016, 0.42)), teil('box', 'hand.L', '#6c7078', GRIFF_L + Vector((0, 0, -0.41)), (0.06, 0.13, 0.07), rau=0.5)),
 'hasim': lambda: stab(1.25),
 'hauke_morn': lambda: (stab(1.3, '#5a3e28'), teil('box', 'brust', '#7a5a3a', (0, 0.12, 1.02), (0.36, 0.035, 0.75), dreh=(-6, 0, 0)), teil('box', 'brust', '#6b4a32', (0, 0.06, 1.42), (0.36, 0.14, 0.05))),
 'kaja': lambda: (bogen_ruecken(), feder('#e0d8c8'), feder('#b8a888', -1)),
 'kraeuterhof': lambda: (teil('zyl', 'hand.L', '#8a6542', GRIFF_L + Vector((0, 0, -0.2)), (0.09, 0.17), ecken=7), teil('box', 'hand.L', '#5a5650', GRIFF_L + Vector((0, 0, -0.06)), (0.012, 0.17, 0.012)), teil('kugel', 'hand.L', '#5f8a3c', GRIFF_L + Vector((0, 0, -0.1)), (0.06,))),
 'liam': lambda: (teil('box', 'brust', '#c8a040', (0, -0.115, 1.32), (0.05, 0.02, 0.05), dreh=(0, 45, 0), rau=0.5),),
 'merle_haff': lambda: (teil('zyl', 'hand.L', '#a2553a', GRIFF_L + Vector((0, 0, -0.1)), (0.055, 0.14), ecken=7), teil('box', 'hand.L', '#a2553a', GRIFF_L + Vector((0.05, 0, -0.08)), (0.015, 0.02, 0.07))),
 'mette': lambda: (stab(1.85, '#8b6542'), teil('kegel', 'hand.L', '#6c7078', (GRIFF_L.x, GRIFF_L.y, 1.94), (0.03, 0.16), ecken=4, rau=0.5)),
 'nalia': lambda: [teil('zyl', 'hand.L', '#9a8a5a', GRIFF_L + Vector((0.08, -0.05, -0.12)), (0.13, 0.03 if i % 2 else 0.02), dreh=(0, 90, 0), ecken=8) for i in range(1)] + [teil('zyl', 'hand.L', '#9a7c58', GRIFF_L + Vector((0.08 + dx, -0.05, -0.12)), (0.125 - abs(dx) * 0.4, 0.025), dreh=(0, 90, 0), ecken=8) for dx in (-0.12, -0.04, 0.04, 0.12)] + [teil('box', 'hand.L', '#8a7a50', GRIFF_L + Vector((0.08, -0.05, -0.12 + s * 0.11)), (0.3, 0.015, 0.015)) for s in (-1, 1)],
 'quellwaechterin': lambda: stab(1.6, '#8a7a64', ('#7fd2ea', 1.5)),
 'runa': lambda: (bogen_ruecken('#5a3e28'), feder('#8a3a2a')),
 'ruwen': lambda: (),
 'selma': lambda: (teil('zyl', 'hand.L', '#a2553a', GRIFF_L + Vector((0, 0, -0.1)), (0.055, 0.14), ecken=7), teil('box', 'hand.L', '#a2553a', GRIFF_L + Vector((0.05, 0, -0.08)), (0.015, 0.02, 0.07))),
 'telse_brack': lambda: [teil('box', 'kopf', '#2a2624', (math.cos(a) * 0.1, math.sin(a) * 0.1 - 0.01, KZ - 0.03), (0.2, 0.05, 0.035), dreh=(0, 0, math.degrees(a) + 90)) for a in (math.radians(90), math.radians(210), math.radians(330))] + [teil('zyl', 'kopf', '#2a2624', (0, -0.01, KZ), (0.09, 0.09), ecken=7)] + [teil('box', 'kopf', '#c8a040', (math.cos(a) * 0.12, math.sin(a) * 0.12 - 0.01, KZ - 0.025), (0.16, 0.008, 0.01), dreh=(0, 0, math.degrees(a) + 90), rau=0.5) for a in (math.radians(90), math.radians(210), math.radians(330))],
 'thora': lambda: (bogen_ruecken('#4a3e32'), feder('#e8e2d4'), feder('#d0c8b8', -1), teil('zyl', 'brust', '#9a948a', (0, 0, HZ + 0.01), (0.2, 0.07), ecken=8)),
 'waerterin': lambda: (teil('box', 'hand.L', '#3a3434', GRIFF_L + Vector((0, 0, -0.06)), (0.01, 0.01, 0.1)), teil('box', 'hand.L', '#3a3434', GRIFF_L + Vector((0, 0, -0.11)), (0.13, 0.13, 0.02)), teil('box', 'hand.L', '#d8803a', GRIFF_L + Vector((0, 0, -0.2)), (0.1, 0.1, 0.15), leucht=1.2), teil('box', 'hand.L', '#3a3434', GRIFF_L + Vector((0, 0, -0.29)), (0.13, 0.13, 0.02))),
 'wigand': lambda: (
    teil('box', 'schulter.L', '#7a7e86', (0.2, 0.0, 1.43), (0.16, 0.18, 0.07), dreh=(0, -18, 0), rau=0.55), teil('box', 'schulter.R', '#7a7e86', (-0.2, 0.0, 1.43), (0.16, 0.18, 0.07), dreh=(0, 18, 0), rau=0.55),
    teil('box', 'unterarm.L', '#6b4a32', (0.42, -0.05, 1.05), (0.04, 0.34, 0.42), dreh=(0, 0, 0)), teil('box', 'unterarm.L', '#8a8e96', (0.445, -0.05, 1.05), (0.02, 0.06, 0.32), rau=0.55), teil('box', 'unterarm.L', '#8c2f24', (0.445, -0.05, 1.12), (0.022, 0.22, 0.06)),
    teil('box', 'hand.R', '#9a9ea6', GRIFF_R + Vector((0, -0.02, -0.38)), (0.02, 0.05, 0.62), rau=0.5), teil('box', 'hand.R', '#5a5650', GRIFF_R + Vector((0, -0.02, -0.05)), (0.03, 0.16, 0.03), rau=0.55), teil('zyl', 'hand.R', '#3a2416', GRIFF_R + Vector((0, -0.02, 0.04)), (0.018, 0.12))),
}
Z[NAME]()
koerper = next(o for o in bpy.data.objects if o.type == 'MESH' and not o.get('knochen'))
for o in TEILE:
    for p in o.data.polygons: p.use_smooth = False
    vg = o.vertex_groups.new(name=o['knochen']); vg.add(list(range(len(o.data.vertices))), 1.0, 'REPLACE')
    o.parent = arm; md = o.modifiers.new('skelett', 'ARMATURE'); md.object = arm
if TEILE:
    bpy.ops.object.select_all(action='DESELECT')
    for o in TEILE: o.select_set(True)
    bpy.context.view_layer.objects.active = TEILE[0]; bpy.ops.object.join(); TEILE[0].name = 'zubehoer'
bpy.ops.wm.save_as_mainfile(filepath=ZIEL)
print('zubehoer', NAME, sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH' and o.name == 'zubehoer'), 'Flaechen')
