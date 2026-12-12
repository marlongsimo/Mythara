"""Helden v4: Meshy-/Mixamo-Bewegungen (Bibliothek, Text-zu-Bewegung, Rig-Beigaben „walking“/„running“) auf das v4-Skelett (43 Knochen) umlegen
und auf das Spieltempo eichen. Übertragen wird je Knochen die Drehung gegenüber der Ruhepose (in Armaturachse), die Hüfte mit ihrem Weg im Verhältnis der Hüfthöhen.
Das Ergebnis ist eine GLB nur mit Skelett und den benannten Bewegungen (30 Bilder/s, erstes = letztes Bild), die fabrik/anim_einsetzen.mjs in die Spieldatei einsetzt.

Aufruf:  blender -b -P v4_meshy_umlegen.py -- ZIELSKELETT.glb AUSGABE.glb NAME=QUELLE.glb[=m/s] [NAME=QUELLE.glb[=m/s] ...]
         ZIELSKELETT = entpackte Spieldatei (held4mann.glb / held4frau.glb ohne Meshopt, Knochen Hips …) oder ein Gegner mit demselben Skelett
         m/s = Ziel-Schrittgeschwindigkeit der Standphase in Metern/s (Gehen 1,6, Rennen 4,2 – wie die Fabrik-Bewegungen des Helden bei 1,8 m); ohne Angabe bleibt das Tempo der Quelle
Messen:  blender -b -P v4_meshy_umlegen.py -- MESSEN ZIELSKELETT.glb [NAME ...]   (Schrittgeschwindigkeit der vorhandenen Bewegungen)"""
import bpy, sys, math, os, json
from mathutils import Matrix, Vector
A = sys.argv[sys.argv.index("--") + 1:]
M = {"Hips": "Hips", "Spine": "Spine", "Chest": "Spine1", "UpperChest": "Spine2", "Neck": "Neck", "Head": "Head"}
for sg in ("Left", "Right"):
    M.update({f"{sg}Shoulder": f"{sg}Shoulder", f"{sg}UpperArm": f"{sg}Arm", f"{sg}LowerArm": f"{sg}ForeArm", f"{sg}Hand": f"{sg}Hand", f"{sg}UpperLeg": f"{sg}UpLeg",
              f"{sg}LowerLeg": f"{sg}Leg", f"{sg}Foot": f"{sg}Foot", f"{sg}Toes": f"{sg}ToeBase", f"{sg}Index1": f"{sg}HandIndex1", f"{sg}Index2": f"{sg}HandIndex2",
              f"{sg}Middle1": f"{sg}HandMiddle1", f"{sg}Middle2": f"{sg}HandMiddle2", f"{sg}Ring1": f"{sg}HandRing1", f"{sg}Ring2": f"{sg}HandRing2",
              f"{sg}Little1": f"{sg}HandPinky1", f"{sg}Little2": f"{sg}HandPinky2", f"{sg}Thumb1": f"{sg}HandThumb1", f"{sg}Thumb2": f"{sg}HandThumb2"})
def leeren():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def importieren(pfad):
    vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=pfad); neu = [o for o in bpy.data.objects if o not in vor]
    return [o for o in neu if o.type == "ARMATURE"][0], neu
def rest_rot(arm, n): return arm.data.bones[n].matrix_local.to_3x3()
def zeitraum(ac):
    f0, f1 = [int(round(v)) for v in ac.frame_range]; return f0, f1
def zuweisen(arm, ac):
    arm.animation_data_create(); arm.animation_data.action = ac
    try: arm.animation_data.action_slot = ac.slots[0]
    except Exception: pass
def schritt_tempo(punkte, dt):
    """Geschwindigkeit der Standphase an den Zehenballen: in jedem Bild, in dem ein Ballen am Boden liegt (Höhe < eigener Tiefstwert + 2 cm), gleitet er mit der Zentraldifferenz
    seiner Lage nach hinten (Blick nach −Y, hinten = +Y). Der Mittelwert (Median) über alle Standbilder beider Füße ist das Tempo des Körpers über dem Boden."""
    n = len(punkte) - 1; v = []
    for f in (0, 1):
        zs = [punkte[i][f][1] for i in range(n)]; zmin = min(zs)
        for i in range(n):
            if zs[i] < zmin + 0.02: v.append((punkte[(i + 1) % n][f][0] - punkte[i - 1][f][0]) / (2 * dt))
    v.sort(); return v[len(v) // 2] if v else 0.0
def fuesse(arm):
    out = []; bpy.context.view_layer.update(); ae = arm.evaluated_get(bpy.context.evaluated_depsgraph_get())   # ausgewertete Fassung lesen (die Urfassung hängt ein Bild nach)
    for n in ("LeftToes", "RightToes"):
        p = ae.matrix_world @ ae.pose.bones[n].head; out.append((p.y, p.z))
    return out
if A[0] == "MESSEN":
    leeren(); dst, _ = importieren(A[1]); s = bpy.context.scene; wahl = A[2:] or [a.name for a in bpy.data.actions]
    for an in wahl:
        ac = bpy.data.actions.get(an)
        if not ac: print("MESS fehlt", an); continue
        zuweisen(dst, ac); f0, f1 = zeitraum(ac); fps = s.render.fps; pk = []; s.frame_set(f0 + 1); bpy.context.view_layer.update()
        for fr in range(f0, f1 + 1): s.frame_set(fr); bpy.context.view_layer.update(); pk.append(fuesse(dst))
        print("MESS", an, "Dauer", round((f1 - f0) / fps, 3), "s,", f1 - f0 + 1, "Bilder,", fps, "fps, Schritttempo", round(schritt_tempo(pk, 1.0 / fps), 2), "m/s")
    sys.exit(0)
ZIEL, AUS = A[:2]; JOBS = []
for x in A[2:]:
    t = x.split("="); JOBS.append((t[0], t[1], float(t[2]) if len(t) > 2 else None))
leeren(); dst, objs = importieren(ZIEL)
for o in objs:
    if o is not dst: bpy.data.objects.remove(o)
for ac in list(bpy.data.actions): bpy.data.actions.remove(ac)
s = bpy.context.scene; s.render.fps = 30; DB = dst.data.bones
ORD = []
def rec(b): ORD.append(b); [rec(c) for c in b.children]
[rec(b) for b in DB if b.parent is None]
neue = {}
for name, quelle, ziel_v in JOBS:
    s.render.fps = 30; src, so = importieren(quelle); sac = src.animation_data.action
    pre = "mixamorig:" if "mixamorig:Hips" in src.data.bones else ""; MQ = {k: pre + v for k, v in M.items()}
    fehlt = [k for k in MQ if k not in DB] + [v for v in MQ.values() if v not in src.data.bones]
    if fehlt: print("FEHLT", fehlt)
    f0, f1 = zeitraum(sac)
    K = DB["Hips"].head_local.z / src.data.bones[MQ["Hips"]].head_local.z
    KORR = 0.0; zuweisen(src, sac); s.frame_set(f0 + 1); bpy.context.view_layer.update()   # Aufwärmen: das erste Bild wird sonst noch als Ruhepose ausgewertet
    def pose_dst(frame_q):
        bpy.context.scene.frame_set(int(math.floor(frame_q)), subframe=frame_q - math.floor(frame_q)); bpy.context.view_layer.update(); PR = {}; qe = src.evaluated_get(bpy.context.evaluated_depsgraph_get())   # die ausgewertete Quelle lesen (die Urfassung hängt sonst ein Bild nach)
        for b in ORD:
            P = b.parent; RP = rest_rot(dst, P.name) if P else Matrix.Identity(3); PPr = PR[P.name] if P else Matrix.Identity(3); Rb = rest_rot(dst, b.name)
            if b.name in MQ and MQ[b.name] in src.pose.bones:
                sn = MQ[b.name]; rd = qe.pose.bones[sn].matrix.to_3x3().normalized() @ rest_rot(src, sn).inverted(); des = rd @ Rb
            else: des = PPr @ RP.inverted() @ Rb
            PR[b.name] = des; basis = (PPr @ RP.inverted() @ Rb).inverted() @ des; pb = dst.pose.bones[b.name]; pb.rotation_mode = "QUATERNION"; pb.rotation_quaternion = basis.to_quaternion()
            if b.name == "Hips": pb.location = Rb.inverted() @ ((qe.pose.bones[MQ["Hips"]].head - src.data.bones[MQ["Hips"]].head_local) * K + Vector((0, 0, KORR)))
    D = (f1 - f0) / 30.0; N0 = int(round(D * 30)); pk = []
    for j in range(N0 + 1): pose_dst(f0 + (f1 - f0) * j / N0); pk.append(fuesse(dst))
    if os.environ.get('DEBUGFUSS'):
        for j, q in enumerate(pk): print('FUSS', name, j, 'L y %.3f z %.3f R y %.3f z %.3f' % (q[0][0], q[0][1], q[1][0], q[1][1]))
    zr = DB["LeftToes"].head_local.z; korr = zr - min(min(q[0][1], q[1][1]) for q in pk); vq = schritt_tempo(pk, D / N0); r = (ziel_v / vq) if (ziel_v and vq > 0) else 1.0; D2 = D / r; N = max(4, int(round(D2 * 30)))
    print("EICHEN", name, "Quelle", round(D, 3), "s, Tempo", round(vq, 2), "m/s ->", ziel_v, "m/s: Dauer", round(D2, 3), "s,", N, "Bilder, Hüftmaßstab", round(K, 3), "Bodenkorrektur", round(korr * 100, 1), "cm")
    KORR = korr; ac = bpy.data.actions.new(name); zuweisen(dst, ac)
    for j in range(N + 1):
        pose_dst(f0 + (f1 - f0) * j / N)
        for pb in dst.pose.bones:
            pb.keyframe_insert("rotation_quaternion", frame=j)
            if pb.name == "Hips": pb.keyframe_insert("location", frame=j)
    ac.use_fake_user = True; neue[name] = ac
    for o in so: bpy.data.objects.remove(o)
    for a_ in [a_ for a_ in bpy.data.actions if a_ not in neue.values()]: bpy.data.actions.remove(a_)
    zuweisen(dst, ac)
for o in bpy.data.objects: o.select_set(False)
dst.select_set(True); bpy.context.view_layer.objects.active = dst; s.frame_start = 0; s.frame_end = int(max(a.frame_range[1] for a in neue.values()))   # erstes Schlüsselbild bei 0 s, damit die Schleife keinen Halt hat
bpy.ops.export_scene.gltf(filepath=AUS, export_format="GLB", use_selection=True, export_animations=True, export_animation_mode="ACTIONS", export_force_sampling=True, export_optimize_animation_size=True, export_skins=True, export_yup=True)
print("FERTIG", AUS, list(neue))
