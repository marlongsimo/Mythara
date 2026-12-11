import bpy, sys, math
from mathutils import Vector, Matrix
a = sys.argv[sys.argv.index("--") + 1:]; BL, SK, OUT = a
bpy.ops.wm.open_mainfile(filepath=BL)
A = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]; A.name = "RigA"; body = [o for o in bpy.data.objects if o.type == "MESH"][0]
if A.animation_data: A.animation_data.action = None
vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=SK)
Z = [o for o in bpy.data.objects if o not in vor and o.type == "ARMATURE"][0]
for o in list(bpy.data.objects):
    if o not in vor and o.type == "MESH": bpy.data.objects.remove(o)
# alte Richtungen (Ruhepose des Skeletts)
alt = {b.name: ((b.tail_local - b.head_local).normalized(), (b.tail_local - b.head_local).length) for b in Z.data.bones}
# --- Pose: jede Knochenrichtung auf die alte Richtung drehen (Eltern zuerst) ---------------------------
bpy.context.view_layer.objects.active = A; bpy.ops.object.mode_set(mode="POSE")
for pb in A.pose.bones: pb.rotation_mode = "QUATERNION"; pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
bpy.context.view_layer.update()
def tiefe(b): return 0 if b.parent is None else 1 + tiefe(b.parent)
for b in sorted(A.data.bones, key=tiefe):
    if b.name in ("Root", "Hips") : continue
    pb = A.pose.bones[b.name]; bpy.context.view_layer.update()
    cur = (pb.tail - pb.head).normalized(); q = cur.rotation_difference(alt[b.name][0])
    M = pb.matrix.copy(); Mn = q.to_matrix() @ M.to_3x3()
    pb.matrix = Matrix.LocRotScale(M.translation, Mn.to_quaternion(), None)
bpy.context.view_layer.update()
pos = {pb.name: (pb.head.copy(), pb.tail.copy()) for pb in A.pose.bones}
dg = bpy.context.evaluated_depsgraph_get(); ev = body.evaluated_get(dg); me = bpy.data.meshes.new_from_object(ev)
import array
co = [0.0] * (len(me.vertices) * 3); me.vertices.foreach_get("co", co); body.data.vertices.foreach_set("co", co); body.data.update()
bpy.ops.object.mode_set(mode="OBJECT")
for m in list(body.modifiers): body.modifiers.remove(m)
body.parent = None; body.matrix_world = Matrix.Identity(4)
# --- Endskelett: altes Skelett, Gelenke an die neuen Stellen -------------------------------------------
bpy.ops.object.select_all(action="DESELECT"); bpy.context.view_layer.objects.active = Z; bpy.ops.object.mode_set(mode="EDIT")
E = Z.data.edit_bones
for n, (h, t) in pos.items():
    if n in E: E[n].head = h; E[n].tail = t
bpy.ops.object.mode_set(mode="OBJECT")
Z.name = "Skeleton_Humanoid"
bpy.data.objects.remove(A)
body.select_set(True); Z.select_set(True); bpy.context.view_layer.objects.active = Z; bpy.ops.object.parent_set(type="ARMATURE_NAME")
print("MODIFIER", [(m.type, m.object.name if m.object else None) for m in body.modifiers], "GRUPPEN", len(body.vertex_groups))
for an in ("Walk", "Idle", "Run"): print("ANIM", an, an in bpy.data.actions)
for ac in bpy.data.actions: ac.use_fake_user = True
bpy.ops.wm.save_as_mainfile(filepath=OUT + ".blend")
