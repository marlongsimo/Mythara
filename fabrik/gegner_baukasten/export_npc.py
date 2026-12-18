import bpy, sys, json, os
blend, glb, jsn = sys.argv[sys.argv.index('--') + 1:][:3]
bpy.ops.wm.open_mainfile(filepath=blend)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
for o in bpy.data.objects: o.select_set(False)
arm.select_set(True)
for o in bpy.data.objects:
    if o.type == 'MESH': o.select_set(True)
bpy.context.view_layer.objects.active = arm
for a in bpy.data.actions: a.use_fake_user = True
bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True,
    export_image_format=os.environ.get('IMG', 'WEBP'), export_yup=True, export_skins=True, export_apply=False, export_optimize_animation_size=True)
akt = {}
for a in bpy.data.actions: akt[a.name] = {'bilder': int(a.get('bilder', 0)), 'rate': int(a.get('rate', 24)), 'schleife': bool(a.get('schleife', True))}
json.dump({'teile': {'koerper': {'art': 'koerper', 'platz': None, 'bewegungen': []}}, 'aktionen': akt, 'hoehe': float(arm.get('hoehe', 1.8))}, open(jsn, 'w'), indent=1)
print('exportiert', glb, list(akt))
