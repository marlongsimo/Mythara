"""Export (GLB mit Skin und Aktionen) und JSON im Format der Gegner (teile, aktionen{bilder,rate,schleife,mehr}, hoehe).
  <blender-python> vier_export.py -- <blend> <glb> <json>"""
import bpy, sys, json
blend, glb, jsn = sys.argv[sys.argv.index('--') + 1:][:3]
bpy.ops.wm.open_mainfile(filepath=blend)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
for o in bpy.data.objects: o.select_set(o.type in ('ARMATURE', 'MESH'))
bpy.context.view_layer.objects.active = arm
bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True,
    export_image_format='WEBP', export_yup=True, export_skins=True, export_apply=False, export_optimize_animation_size=True)
akt = {}
for a in sorted(bpy.data.actions, key=lambda a: a.name):
    if 'bilder' not in a: continue
    d = {'bilder': int(a['bilder']), 'rate': int(a['rate']), 'schleife': bool(a['schleife'])}; m = json.loads(a['mehr'])
    if m: d['mehr'] = m
    akt[a.name] = d
json.dump({'teile': {'koerper': {'art': 'koerper', 'platz': None, 'bewegungen': []}}, 'aktionen': akt, 'hoehe': round(float(arm['hoehe']), 2)}, open(jsn, 'w'), ensure_ascii=False)
print('exportiert', glb, list(akt))
