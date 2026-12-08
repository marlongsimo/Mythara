"""Export eines Tier-Skeletts: GLB mit allen Aktionen + json (teile, aktionen{bilder,rate,schleife,mehr}, hoehe).
  <blender-python> tier_export.py -- <blend> <glb> <json>"""
import bpy, sys, json
blend, glb, jsn = sys.argv[sys.argv.index('--') + 1:][:3]
bpy.ops.wm.open_mainfile(filepath=blend)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
for o in bpy.data.objects: o.select_set(o.type in ('ARMATURE', 'MESH'))
bpy.context.view_layer.objects.active = arm
bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True,
    export_image_format='WEBP', export_yup=True, export_skins=True, export_apply=False, export_optimize_animation_size=True)
info = json.loads(arm['aktionen'])
d = {'teile': {'koerper': {'art': 'koerper', 'platz': None, 'bewegungen': []}}, 'aktionen': {}, 'hoehe': arm['hoehe']}
for k in sorted(info):
    a = dict(bilder=info[k]['bilder'], rate=24, schleife=info[k]['schleife'])
    if info[k].get('mehr'): a['mehr'] = info[k]['mehr']
    d['aktionen'][k] = a
json.dump(d, open(jsn, 'w'), ensure_ascii=False); print('exportiert', glb, list(d['aktionen']))
