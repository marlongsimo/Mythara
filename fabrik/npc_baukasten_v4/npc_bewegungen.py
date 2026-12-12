"""NPC-Bewegungen auf dem Heldenskelett: `ruhe` aus der Spieldatei des Helden (held4<g>.glb, entpackt) und `gehen` (Meshy-Gehen, mit fabrik/v4_meshy_umlegen.py auf 1,8 m/s geeicht:
NPCs gehen im Spiel mit 2 Feldern/s bei Abspieltempo 1,0 und Maßstab 2,0/1,8). Eine GLB mit Skelett und beiden Bewegungen, die npc_bau.py an jeden NPC hängt.
Aufruf: blender -b -P npc_bewegungen.py -- HELD_ENTPACKT.glb GEHEN.glb AUSGABE.glb"""
import bpy, sys
HELD, GEHEN, AUS = sys.argv[sys.argv.index("--") + 1:][:3]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.scene.render.fps = 30; bpy.ops.import_scene.gltf(filepath=HELD)
arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
for o in list(bpy.data.objects):
    if o is not arm: bpy.data.objects.remove(o)
for ac in list(bpy.data.actions):
    if ac.name != "ruhe": bpy.data.actions.remove(ac)
vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=GEHEN)
for o in [o for o in bpy.data.objects if o not in vor]: bpy.data.objects.remove(o)
arm.animation_data_create()
for ac in list(bpy.data.actions):
    ac.use_fake_user = True; arm.animation_data.action = ac
    try: arm.animation_data.action_slot = ac.slots[0]
    except Exception: pass
for o in bpy.data.objects: o.select_set(False)
arm.select_set(True); bpy.context.view_layer.objects.active = arm
bpy.ops.export_scene.gltf(filepath=AUS, export_format="GLB", use_selection=True, export_animations=True, export_animation_mode="ACTIONS", export_force_sampling=True, export_optimize_animation_size=True, export_skins=True, export_yup=True)
print("FERTIG", AUS, [a.name for a in bpy.data.actions])
