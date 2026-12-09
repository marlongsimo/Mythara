"""Export wie export_npc.py, die json aber genau im Format der alten Datei (teile, aktionen mit bilder/rate/schleife, ohne hoehe).
  <blender-python> kroete_export.py -- <blend> <glb> <json> <alt.json>"""
import bpy, sys, json, os
blend, glb, jsn, alt = sys.argv[sys.argv.index('--') + 1:][:4]
bpy.ops.wm.open_mainfile(filepath=blend)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
for o in bpy.data.objects: o.select_set(o.type in ('ARMATURE', 'MESH'))
bpy.context.view_layer.objects.active = arm
bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True,
    export_image_format='WEBP', export_yup=True, export_skins=True, export_apply=False, export_optimize_animation_size=True)
A = json.load(open(alt)); neu = {k: v for k, v in A.items() if k != 'aktionen'}; neu['aktionen'] = {}
for name, d in A['aktionen'].items():
    a = bpy.data.actions[name]; assert int(a['bilder']) == d['bilder'], name
    neu['aktionen'][name] = dict(d)
json.dump(neu, open(jsn, 'w'), ensure_ascii=False); print('exportiert', glb, list(neu['aktionen']))
