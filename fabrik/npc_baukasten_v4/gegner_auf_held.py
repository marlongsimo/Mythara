"""Test: einen humanoiden Gegner (eigenes Skelett aus der Figuren-Fabrik: 17, 21 oder 32 Knochen) auf das Skelett des Helden v4 umbinden.
Schritte: Arme des Gegners in die Armhaltung des Helden schwenken und den Körper so festhalten, Gewichte auf die v4-Knochen umbenennen, das v4-Skelett an die Gelenke des
Gegners anpassen, Körper an das v4-Skelett binden. Danach laufen alle Bewegungen des Helden (Gehen, Laufen, Hieb, Stich, Tod …) auf dem Gegner.
Aufruf: blender -b -P gegner_auf_held.py -- GEGNER_ENTPACKT.glb SKELETT.glb(held4<g>_u.glb oder bewegungen/<g>.glb) AUSGABE   (schreibt AUSGABE.blend)
Waffen und Schilde des Gegners (eigene Netze mit Knochenbindung) werden hier nicht übernommen."""
import bpy, sys, math, os
from mathutils import Matrix, Vector
a = sys.argv[sys.argv.index("--") + 1:]; GEGNER, SKEL, ZIEL = a[:3]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=GEGNER); N = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
for o in [o for o in bpy.data.objects if o.name.startswith("Icosphere")]: bpy.data.objects.remove(o)
koerper = [o for o in bpy.data.objects if o.type == "MESH" and o.name == "koerper"]
for o in [o for o in bpy.data.objects if o.type == "MESH" and o not in koerper]: bpy.data.objects.remove(o)            # Waffen, Schilde
v0 = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=SKEL); hneu = [o for o in bpy.data.objects if o not in v0]; H = [o for o in hneu if o.type == "ARMATURE"][0]
for o in hneu:
    if o.type == "MESH": bpy.data.objects.remove(o)
for ac in list(bpy.data.actions): bpy.data.actions.remove(ac)
B = N.data.bones; HB = H.data.bones; print("Gegner", GEGNER.split("/")[-1], len(B), "Knochen; Körper", [(o.name, len(o.data.polygons)) for o in koerper])
# --- 1. Armhaltung: die Oberarme des Gegners auf die Richtung der Oberarme des Helden schwenken (um die Querachse Y), Körper in dieser Pose backen -----------------------------------------
def winkel(v): return math.atan2(v.x, -v.z)
for sg, S in (("L", "Left"), ("R", "Right")):
    if f"oberarm.{sg}" not in B: continue
    e = B[f"unterarm.{sg}"].head_local - B[f"oberarm.{sg}"].head_local; h = HB[f"{S}LowerArm"].head_local - HB[f"{S}UpperArm"].head_local; ziel = winkel(h) - winkel(e)
    best = min(range(-90, 91), key=lambda g: abs(math.atan2((Matrix.Rotation(math.radians(g), 3, "Y") @ e).x, -(Matrix.Rotation(math.radians(g), 3, "Y") @ e).z) - winkel(h)))
    pb = N.pose.bones[f"oberarm.{sg}"]; R = Matrix.Rotation(math.radians(best), 3, "Y"); Rrest = B[f"oberarm.{sg}"].matrix_local.to_3x3(); pb.rotation_mode = "QUATERNION"
    pb.rotation_quaternion = (Rrest.inverted() @ R @ Rrest).to_quaternion(); print("Arm", sg, "geschwenkt um", best, "Grad (Gegner", round(math.degrees(winkel(e))), "Held", round(math.degrees(winkel(h))), ")")
bpy.context.view_layer.update()
for o in koerper:
    dg = bpy.context.evaluated_depsgraph_get(); eo = o.evaluated_get(dg); me = bpy.data.meshes.new_from_object(eo, preserve_all_data_layers=True, depsgraph=dg)
    for m in list(o.modifiers): o.modifiers.remove(m)
    o.data = me; o.parent = None; o.matrix_parent_inverse = Matrix.Identity(4)
# --- 2. Gewichte auf v4-Namen ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
MAP = {"becken": "Hips", "wurzel": "Hips", "bauch": "Spine", "brust": "Chest", "hals": "Neck", "kopf": "Head"}
for sg, S in (("L", "Left"), ("R", "Right")):
    MAP.update({f"schulter.{sg}": f"{S}Shoulder", f"oberarm.{sg}": f"{S}UpperArm", f"unterarm.{sg}": f"{S}LowerArm", f"hand.{sg}": f"{S}Hand", f"daumen.{sg}": f"{S}Thumb1", f"finger_a.{sg}": f"{S}Index1",
                f"oberschenkel.{sg}": f"{S}UpperLeg", f"unterschenkel.{sg}": f"{S}LowerLeg", f"fuss.{sg}": f"{S}Foot", f"zehen.{sg}": f"{S}Toes"})
for o in koerper:
    alt = {vg.index: vg.name for vg in o.vertex_groups}; data = {}; ohne = set()
    for v in o.data.vertices:
        for g in v.groups:
            nm = alt.get(g.group)
            if nm in ("rock_h", "rock_v") and g.weight > 1e-4:
                for ziel in ("LeftUpperLeg", "RightUpperLeg"): data.setdefault(ziel, {}); data[ziel][v.index] = data[ziel].get(v.index, 0.0) + g.weight * 0.5
            elif nm in MAP and g.weight > 1e-4: data.setdefault(MAP[nm], {}); data[MAP[nm]][v.index] = data[MAP[nm]].get(v.index, 0.0) + g.weight
            elif nm and g.weight > 1e-4: ohne.add(nm)
    o.vertex_groups.clear()
    for nm, d in data.items():
        vg = o.vertex_groups.new(name=nm)
        for vi, w in d.items(): vg.add([vi], min(1.0, w), "REPLACE")
    print("Gewichte", o.name, len(data), "v4-Gruppen; nicht zugeordnet:", sorted(ohne))
# --- 3. v4-Skelett an die Gelenke des Gegners anpassen ---------------------------------------------------------------------------------------------------------------------------------------
FIT = {"Hips": "becken", "Spine": "bauch", "Chest": "brust", "Neck": "hals", "Head": "kopf"}
for sg, S in (("L", "Left"), ("R", "Right")):
    FIT.update({f"{S}Shoulder": f"schulter.{sg}", f"{S}UpperArm": f"oberarm.{sg}", f"{S}LowerArm": f"unterarm.{sg}", f"{S}Hand": f"hand.{sg}", f"{S}UpperLeg": f"oberschenkel.{sg}", f"{S}LowerLeg": f"unterschenkel.{sg}", f"{S}Foot": f"fuss.{sg}"})
npos = {n: (N.matrix_world @ N.pose.bones[n].head) for n in N.pose.bones.keys()}; skal = npos["becken"].z / HB["Hips"].head_local.z; print("Maßstab Held → Gegner (Hüfthöhe)", round(skal, 3))
bpy.context.view_layer.objects.active = H; bpy.ops.object.mode_set(mode="EDIT"); EB = H.data.edit_bones
for b in EB: b.head = b.head * skal; b.tail = b.tail * skal
verschieb = {hn: npos[nn] - EB[hn].head for hn, nn in FIT.items() if hn in EB and nn in npos}
for hn, d in verschieb.items(): EB[hn].head = EB[hn].head + d
KETTE = {"Hips": "Spine", "Spine": "Chest", "Chest": "UpperChest", "Neck": "Head", "LeftShoulder": "LeftUpperArm", "RightShoulder": "RightUpperArm", "LeftUpperArm": "LeftLowerArm", "RightUpperArm": "RightLowerArm",
         "LeftLowerArm": "LeftHand", "RightLowerArm": "RightHand", "LeftUpperLeg": "LeftLowerLeg", "RightUpperLeg": "RightLowerLeg", "LeftLowerLeg": "LeftFoot", "RightLowerLeg": "RightFoot"}
for b in EB:
    if b.name in KETTE and KETTE[b.name] in EB: b.tail = EB[KETTE[b.name]].head.copy()
    elif b.name in verschieb: b.tail = b.tail + verschieb[b.name]
bpy.ops.object.mode_set(mode="OBJECT"); print("v4-Skelett angepasst:", len(verschieb), "Knochen an Gelenke des Gegners gesetzt")
for o in koerper:
    o.parent = H; md = o.modifiers.new("Armature", "ARMATURE"); md.object = H
bpy.data.objects.remove(N); bpy.ops.wm.save_as_mainfile(filepath=ZIEL + ".blend"); print("FERTIG")
