import bpy, sys, math, os
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index("--") + 1:]; SK, MESH, OUT = a
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SK); arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
for o in list(bpy.data.objects):
    if o.type == "MESH": bpy.data.objects.remove(o)
vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=MESH)
body = [o for o in bpy.data.objects if o not in vor and o.type == "MESH"][0]
for o in bpy.data.objects:
    if o not in vor and o is not body: o.select_set(False)
body.parent = None; body.scale = (1.8, 1.8, 1.8); body.location = (0, 0, 0.9); body.rotation_euler = (0, 0, 0)
bpy.context.view_layer.objects.active = body; body.select_set(True); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for p in body.data.polygons: p.use_smooth = True
body.name = "Base_NewMale_Body"
# --- Skelett einpassen (Meter, Fuesse z=0) ---------------------------------------------------------
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT"); E = arm.data.edit_bones
old = {b.name: (b.head.copy(), b.tail.copy()) for b in E}
def setb(n, h, t=None):
    b = E[n]; b.head = Vector(h)
    if t is not None: b.tail = Vector(t)
def seite(s, n): return ("Left" if s > 0 else "Right") + n
for s in (1, -1):
    X = lambda x: s * x
    # Beine
    hip = (X(0.12), 0.03, 0.88); knie = (X(0.19), 0.04, 0.47); knoechel = (X(0.22), 0.065, 0.10)
    setb(seite(s, "UpperLeg"), hip, knie); setb(seite(s, "LowerLeg"), knie, knoechel)
    setb(seite(s, "Foot"), knoechel, (X(0.24), -0.095, 0.03)); setb(seite(s, "Toes"), (X(0.24), -0.095, 0.03), (X(0.25), -0.20, 0.03))
    # Arme
    sch = (X(0.27), 0.07, 1.40); ell = (X(0.40), 0.06, 1.12); hand = (X(0.49), 0.0, 0.86); spitze = (X(0.53), -0.03, 0.73)
    setb(seite(s, "Shoulder"), (X(0.06), 0.057, 1.47), sch); setb(seite(s, "UpperArm"), sch, ell); setb(seite(s, "LowerArm"), ell, hand); setb(seite(s, "Hand"), hand, spitze)
    # Finger: Aehnlichkeitsabbildung alte Hand -> neue Hand
    oh, ot = old[seite(s, "Hand")]; dv_alt = (ot - oh); dv_neu = Vector(spitze) - Vector(hand); sc = dv_neu.length / dv_alt.length
    R = dv_alt.rotation_difference(dv_neu).to_matrix()
    for f in ("Index1", "Index2", "Little1", "Little2", "Middle1", "Middle2", "Ring1", "Ring2", "Thumb1", "Thumb2"):
        h0, t0 = old[seite(s, f)]
        # alte Hand spiegeln nicht noetig: Abbildung je Seite
        mp = lambda p: Vector(hand) + R @ ((p - oh) * sc)
        setb(seite(s, f), mp(h0), mp(t0))
# Rumpf
setb("Root", (0, 0, 0), (0, 0, 0.93)); setb("Hips", (0, 0.049, 0.93), (0, 0.044, 1.03)); setb("Spine", (0, 0.039, 1.10), (0, 0.046, 1.22))
setb("Chest", (0, 0.046, 1.22), (0, 0.067, 1.34)); setb("UpperChest", (0, 0.067, 1.34), (0, 0.056, 1.50)); setb("Neck", (0, 0.053, 1.50), (0, 0.003, 1.60)); setb("Head", (0, 0.003, 1.60), (0, 0.003, 1.74))
bpy.ops.object.mode_set(mode="OBJECT")
# --- Gewichte: automatisch ----------------------------------------------------------------------------
bpy.ops.object.select_all(action="DESELECT"); body.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm
bpy.ops.object.parent_set(type="ARMATURE_AUTO")
print("GRUPPEN", len(body.vertex_groups), "OHNE GEWICHT", sum(1 for v in body.data.vertices if not any(g.weight > 0 for g in v.groups)))
# Material
m = bpy.data.materials.new("haut"); m.use_nodes = True; m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.7, 0.55, 0.45, 1); body.data.materials.append(m)
bpy.ops.wm.save_as_mainfile(filepath=OUT + ".blend")
for an in ("Walk", "Idle", "Run"): print("ANIM", an, bpy.data.actions[an].frame_range[:])
