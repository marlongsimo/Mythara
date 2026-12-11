import bpy, sys
a = sys.argv[sys.argv.index("--") + 1:]; SRC, OUT = a
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC)
for o in [o for o in bpy.data.objects if o.name.startswith("Icosphere")]: bpy.data.objects.remove(o)
arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
if arm.animation_data: arm.animation_data.action = None
for pb in arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
bpy.context.view_layer.update()
teile = [o for o in bpy.data.objects if o.type == "MESH"]
for o in teile:
    for m in list(o.modifiers): o.modifiers.remove(m)
    o.parent = None; o.vertex_groups.clear()
bpy.ops.object.select_all(action="DESELECT")
for o in teile: o.select_set(True)
bpy.context.view_layer.objects.active = teile[0]; bpy.ops.object.join()
bpy.data.objects.remove(arm)
o = bpy.context.object; o.name = "HeldV4"; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = o.data; me.calc_loop_triangles(); print("DREIECKE", len(me.loop_triangles), "Material", [m.name for m in me.materials], "bbox z", round(min(v.co.z for v in me.vertices), 3), round(max(v.co.z for v in me.vertices), 3), "x", round(min(v.co.x for v in me.vertices), 2), round(max(v.co.x for v in me.vertices), 2))
bpy.ops.object.select_all(action="DESELECT"); o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_image_format="JPEG", export_jpeg_quality=92)
print("STATISCH OK")
