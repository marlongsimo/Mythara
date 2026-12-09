"""Boss-Effekte direkt in die Bewegung bauen (Plan Boss-Effekte Teil B, Nutzer 09.12.): Effektteile hängen an eigenen fx-Knochen, die in
Ruhe 8 m unter dem Boden liegen (wie fx_blitz der Sturmschwinge) und nur in ihrer Bewegung hochkommen, wachsen und wieder verschwinden.
Farbe: eine leuchtende Zelle der vorhandenen Farbtafel (UV eines schon leuchtenden Teils), also kein neues Material.

  <blender-python> lauf.py boss_effekt.py -- <boss.glb ungepackt> <ziel.glb> <effekt>

Effekte:
  sturmboe   Sturmschwinge: Windring am Boden, der nach außen läuft (bis etwa 3 m), dazu drei Windbänder als Wirbel vom Boden zur Vogelhöhe
"""
import bpy, sys, math
from mathutils import Vector

a = sys.argv[sys.argv.index("--") + 1:]; IN, OUT, ART = a[0], a[1], a[2]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=IN)
arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]; k = bpy.data.objects["koerper"]
UNTEN = -8.0

def leucht_uv(gruppe):
    """UV einer Fläche, deren Punkte am Knochen <gruppe> hängen (dort liegt eine leuchtende Farbzelle)."""
    gi = k.vertex_groups[gruppe].index; me = k.data; uv = me.uv_layers.active.data
    for p in me.polygons:
        if all(any(g.group == gi and g.weight > 0.5 for g in me.vertices[v].groups) for v in p.vertices): return Vector(uv[p.loop_indices[0]].uv)
    raise SystemExit("keine Fläche an " + gruppe)

def knochen(name, eltern=None):
    bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode="EDIT")
    b = arm.data.edit_bones.new(name); b.head = (0, 0, UNTEN); b.tail = (0, 0, UNTEN + 0.3); b.parent = arm.data.edit_bones[eltern] if eltern else None   # ohne Eltern: bleibt am Boden, auch wenn die Bewegung boden hebt
    bpy.ops.object.mode_set(mode="OBJECT")

def netz(name, vs, fs):
    me = bpy.data.meshes.new(name); me.from_pydata([(x, y, z + UNTEN) for x, y, z in vs], [], fs); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o

def ring(r, dicke, hoehe, n=20):
    """flacher Ring (Querschnitt Dreieck: innen unten, außen unten, Mitte oben) – 3 Flächen je Abschnitt"""
    vs, fs = [], []
    for i in range(n):
        w = 2 * math.pi * i / n; c, s = math.cos(w), math.sin(w)
        vs += [((r - dicke) * c, (r - dicke) * s, 0.02), ((r + dicke) * c, (r + dicke) * s, 0.02), (r * c, r * s, hoehe)]
    for i in range(n):
        j = (i + 1) % n
        fs += [(3 * i, 3 * j, 3 * j + 2, 3 * i + 2), (3 * i + 2, 3 * j + 2, 3 * j + 1, 3 * i + 1)]
    return vs, fs

def band(r0, r1, h, drehung, breite, versatz, n=12):
    """Windband: Spirale vom Boden (Radius r0) nach oben (Radius r1, Höhe h), flaches Band, an beiden Enden spitz"""
    vs, fs = [], []
    for i in range(n + 1):
        t = i / n; w = versatz + drehung * t; r = r0 + (r1 - r0) * t; z = h * t; b = breite * math.sin(math.pi * t) + 0.01
        c, s = math.cos(w), math.sin(w)
        vs += [(r * c, r * s, z - b / 2), (r * c, r * s, z + b / 2)]
    for i in range(n): fs.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    return vs, fs

def anhaengen(objs, bone, uv):
    """Teile starr an <bone>, alle Ecken auf die Farbzelle uv, in den Körper fügen"""
    for o in objs:
        g = o.vertex_groups.new(name=bone); g.add([v.index for v in o.data.vertices], 1.0, "REPLACE")
        o.data.uv_layers.new(name=k.data.uv_layers.active.name)
        for l in o.data.uv_layers[0].data: l.uv = uv
        o.data.materials.append(k.data.materials[0])
        for p in o.data.polygons: p.use_smooth = False
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    k.select_set(True); bpy.context.view_layer.objects.active = k; bpy.ops.object.join()

def schluessel(akt, bone, keys):
    """keys: {bild: (hoch_an, skala, drehung_grad_um_hochachse)} – hoch_an False = unter dem Boden"""
    act = bpy.data.actions[akt]; arm.animation_data.action = act
    try: arm.animation_data.action_slot = act.slots[0]
    except Exception: pass
    pb = arm.pose.bones[bone]; pb.rotation_mode = "XYZ"
    for f, (an, sk, dr) in sorted(keys.items()):
        pb.location = (0, -UNTEN if an else 0, 0); pb.scale = (sk, sk, sk); pb.rotation_euler = (0, math.radians(dr), 0)   # Knochen zeigt nach oben: lokal y = Hochachse
        for p in ("location", "scale", "rotation_euler"): pb.keyframe_insert(p, frame=f, group=bone)

if ART == "sturmboe":
    uv = leucht_uv("fx_blitz")
    knochen("fx_boe"); knochen("fx_wirbel")
    r1 = netz("ring_a", *ring(1.0, 0.07, 0.16)); r2 = netz("ring_b", *ring(0.78, 0.045, 0.1, 16))
    anhaengen([r1, r2], "fx_boe", uv)
    bd = [netz("band%d" % i, *band(0.8, 1.6, 3.4, 1.4 * math.pi, 0.26, 2 * math.pi * i / 3)) for i in range(3)]
    anhaengen(bd, "fx_wirbel", uv)
    schluessel("sturmboe", "fx_boe", {0: (False, 0.3, 0), 11: (False, 0.3, 0), 12: (True, 0.35, 0), 16: (True, 1.6, 20), 22: (True, 2.6, 40), 28: (True, 3.3, 60), 29: (False, 3.3, 60), 36: (False, 0.3, 0)})
    schluessel("sturmboe", "fx_wirbel", {0: (False, 0.2, 0), 8: (False, 0.2, 0), 9: (True, 0.3, 0), 14: (True, 1.0, 200), 20: (True, 1.15, 420), 26: (True, 1.25, 640), 28: (True, 0.4, 720), 29: (False, 0.2, 720), 36: (False, 0.2, 720)})
    # Sprünge unter den Boden ohne Übergang
    act = bpy.data.actions["sturmboe"]
    from bpy_extras import anim_utils
    for fc in anim_utils.action_get_channelbag_for_slot(act, act.slots[0]).fcurves:
        if "fx_" in fc.data_path:
            for kp in fc.keyframe_points: kp.interpolation = "CONSTANT" if kp.co.x in (0, 8, 11, 28, 29) else "LINEAR"

arm.animation_data.action = None
for o in bpy.data.objects: o.select_set(o in (arm, k))
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_animation_mode="ACTIONS", export_force_sampling=True,
                          export_image_format="WEBP", export_yup=True)
k.data.calc_loop_triangles(); print("Dreiecke:", len(k.data.loop_triangles))
