"""Pet „Mini-Steinbohrer“ aus dem Bergbau-Boss Steinbohrer (Wunsch des Nutzers 09.12.: das Pet ist eine verkleinerte Version des Bosses).

  <blender-python> lauf.py pet_steinbohrer.py -- <steinbohrer3d.glb ungepackt> <pet.steinbohrer.glb> [dreiecke=1450] [hoehe=1.0]

- Nimmt das Bossmodell (Skelett, Bewegungen, Farben bleiben), fügt die Erzadern in den Körper (Pets haben keine abbaubaren Teile),
  verkleinert auf etwa <dreiecke> (Bohrkopf geschont) und holt die Farbe jeder Fläche vom nächsten Originaldreieck zurück.
- Skaliert auf <hoehe> m im Stand (Pet-Regel fabrik/pet_groesse.py: hüfthoch ≈ 1,17 m in der Datei; der Bohrer ist breit und flach, darum etwas niedriger).
- Bewegungen im Pet-Schema (realtime/shared/pets.ts): ruhe (Boss-ruhe) · gehen (Boss-gehen) · laufen (gehen, schneller) ·
  freude (abtauchen + ausbrechen gekürzt: bohrt sich kurz ein und springt wieder heraus).
Danach: meshopt, .mobil.glb = gleiche Datei, JSON mit aktionen.
"""
import bpy, sys, bmesh, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from bpy_extras import anim_utils

a = sys.argv[sys.argv.index("--") + 1:]; IN, OUT = a[0], a[1]
opt = dict(x.split("=") for x in a[2:]); ZIEL = int(opt.get("dreiecke", 1450)); HOEHE = float(opt.get("hoehe", 1.0))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=IN)
arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
netze = [o for o in bpy.data.objects if o.type == "MESH"]
# Höhe im Stand messen (ruhe, Bild 0), bevor etwas geändert wird
arm.animation_data.action = bpy.data.actions["ruhe"]; bpy.context.scene.frame_set(0); dg = bpy.context.evaluated_depsgraph_get()
zs = [(o.evaluated_get(dg).matrix_world @ v.co).z for o in netze for v in o.evaluated_get(dg).to_mesh().vertices]
hoch = max(zs) - max(0.0, min(z for z in zs if z > -0.05)); print("Boss im Stand:", round(hoch, 2), "m")
# Erzadern in den Körper
bpy.ops.object.select_all(action="DESELECT")
k = bpy.data.objects["koerper"]
for o in netze: o.select_set(True)
bpy.context.view_layer.objects.active = k; bpy.ops.object.join(); me = k.data
bm0 = bmesh.new(); bm0.from_mesh(me); bmesh.ops.triangulate(bm0, faces=bm0.faces[:]); uvl0 = bm0.loops.layers.uv.active
uv0 = [sum((l[uvl0].uv for l in f.loops), start=Vector((0, 0))) / 3 for f in bm0.faces]; bvh = BVHTree.FromBMesh(bm0)
bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.remove_doubles(threshold=0.0005); bpy.ops.object.mode_set(mode="OBJECT")
vor = sum(len(p.vertices) - 2 for p in me.polygons)
d = k.modifiers.new("d", "DECIMATE"); d.ratio = ZIEL / vor; d.use_collapse_triangulate = True
if "bohrer" in k.vertex_groups: d.vertex_group = "bohrer"; d.invert_vertex_group = True; d.vertex_group_factor = 3.0
bpy.ops.object.modifier_apply(modifier="d")
uvl = me.uv_layers.active.data
for p in me.polygons:
    i = bvh.find_nearest(p.center)[2]
    for li in p.loop_indices: uvl[li].uv = uv0[i]
    p.use_smooth = False
me.calc_loop_triangles(); print("Dreiecke:", vor, "→", len(me.loop_triangles))
# Größe: Wurzel (Armatur) skalieren
f = HOEHE / hoch; arm.scale = [s * f for s in arm.scale]; print("Skala", round(f, 3))

def kurven(act):
    return anim_utils.action_get_channelbag_for_slot(act, act.slots[0]).fcurves
def kopie(name, quelle, zeit=1.0):
    n = bpy.data.actions[quelle].copy(); n.name = name
    for fc in kurven(n):
        for kp in fc.keyframe_points:
            for p in (kp.co, kp.handle_left, kp.handle_right): p.x *= zeit
    return n
def anhaengen(ziel, quelle, ab, zeit=1.0):
    q = kurven(bpy.data.actions[quelle]); zk = {(fc.data_path, fc.array_index): fc for fc in kurven(ziel)}
    for fc in q:
        z = zk.get((fc.data_path, fc.array_index))
        if z is None: continue
        for kp in fc.keyframe_points: z.keyframe_points.insert(ab + kp.co.x * zeit, kp.co.y, options={"FAST"})
        z.update()
neu = {"ruhe": kopie("p_ruhe", "ruhe"), "gehen": kopie("p_gehen", "gehen"), "laufen": kopie("p_laufen", "gehen", 0.5)}
fr = kopie("p_freude", "abtauchen", 0.6)                                                      # 48 Bilder → 29: einbohren
anhaengen(fr, "ausbrechen", 29 + 3, 0.7)                                                       # kurz unten, dann heraus (40 → 28)
neu["freude"] = fr
for alt in [x for x in bpy.data.actions if not x.name.startswith("p_")]: bpy.data.actions.remove(alt)
for n, act in neu.items(): act.name = n; act.use_fake_user = True
arm.animation_data.action = None
for t in list(arm.animation_data.nla_tracks): arm.animation_data.nla_tracks.remove(t)
for o in bpy.data.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_animation_mode="ACTIONS", export_image_format="WEBP", export_yup=True)
for n, act in neu.items(): print("Bewegung", n, int(act.frame_range[1]) + 1, "Bilder")
