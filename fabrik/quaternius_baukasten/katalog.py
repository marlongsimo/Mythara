"""Katalog bauen: je Kleidungsteil Dreiecke, Platz (Slot), Outfit und welche Körperbereiche es verdeckt (geometrisch gemessen)."""
import bpy, sys, os, json, math
from mathutils import Vector, kdtree
S = os.environ.get("QB_ARBEIT", "./arbeit/") ; QS = S + "pk/qs/"
BASIS = QS + "ubc/Base Characters/Exports/Godot - UE/Regular_%s_FullBody.gltf"
TEILE = QS + "mco/Modular Character Outfits - Fantasy[Source]/Exports/glTF (Godot-Unreal)/Modular Parts/"
OUT = sys.argv[sys.argv.index("--") + 1]
BEREICH = [("kopf", ("Head",)), ("hals", ("neck_01",)), ("rumpf", ("spine_", "clavicle_")), ("becken", ("pelvis",)), ("oberarm", ("upperarm_",)), ("unterarm", ("lowerarm_",)),
           ("hand", ("hand_", "index_", "middle_", "ring_", "pinky_", "thumb_")), ("oberschenkel", ("thigh_",)), ("unterschenkel", ("calf_",)), ("fuss", ("foot_", "ball_"))]
def bereich_von(name):
    for b, pre in BEREICH:
        if name.startswith(pre): return b
    return None
def slot_von(n):
    k = n.split("_", 2)[2] if n.count("_") >= 2 else n
    for pre, sl in (("Head", "kopf"), ("Acc", "zubehoer"), ("Body_Belt", "oberkoerper_zusatz"), ("Body", "oberkoerper"), ("Arms_", "arme_zusatz"), ("Arms", "arme"), ("Legs", "beine"), ("Feet_Kneepads", "fuesse_zusatz"), ("Feet_KneePads", "fuesse_zusatz"), ("Feet", "fuesse")):
        if k.startswith(pre): return sl
    return "sonst"
def imp(p):
    vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=p); return [o for o in bpy.data.objects if o not in vor]
res = {}
for g in ("Male", "Female"):
    bo = imp(BASIS % g); basis = [o for o in bo if o.type == "MESH" and not o.name.startswith(("Icosphere", "Eyes", "Eyebrows"))][0]
    me = basis.data; me.calc_loop_triangles()
    reg = {}; pos = {}; nor = {}
    for v in me.vertices:
        if not v.groups: continue
        gi = max(v.groups, key=lambda x: x.weight).group; b = bereich_von(basis.vertex_groups[gi].name)
        if b: reg.setdefault(b, []).append(v.index)
    OUTFITS = QS + "mco/Modular Character Outfits - Fantasy[Source]/Exports/glTF (Godot-Unreal)/Outfits/"
    gesehen = set()
    for outfit in ("Knight", "Knight_Cloth", "Noble", "Peasant", "Ranger", "Wizard"):
        quelle = f"{g}_{outfit}"; po = imp(OUTFITS + quelle + ".gltf"); pm = [o for o in po if o.type == "MESH" and not o.name.startswith("Icosphere")]
        for o in pm:
            t = o.name.split(".")[0]
            if t in gesehen: continue
            gesehen.add(t)
            pts = [o.matrix_world @ v.co for v in o.data.vertices]
            sk = o.data.shape_keys
            if sk and "Size" in sk.key_blocks:
                kb = sk.key_blocks["Size"]; ba = sk.key_blocks[0]
                pts += [o.matrix_world @ (v.co + (kb.data[i].co - ba.data[i].co)) for i, v in enumerate(o.data.vertices)]
            kd = kdtree.KDTree(len(pts))
            for i, p in enumerate(pts): kd.insert(p, i)
            kd.balance(); o.data.calc_loop_triangles(); tris = len(o.data.loop_triangles); cov = {}
            for bb, idx in reg.items():
                n = 0
                for i in idx:
                    v = me.vertices[i]; hit = False
                    for (co, k, d) in kd.find_range(v.co, 0.04):
                        if (co - v.co).dot(v.normal) > 0.002: hit = True; break
                    n += hit
                cov[bb] = round(n / len(idx), 2)
            res.setdefault(g, {})[t] = dict(slot=slot_von(t), outfit=t.split("_")[1], quelle=quelle, dreiecke=tris, deckung=cov)
            print("TEIL", g, t, tris, {k: v for k, v in cov.items() if v >= 0.3})
        for o in po: bpy.data.objects.remove(o)
    for o in bo: bpy.data.objects.remove(o)
json.dump(res, open(OUT, "w"), ensure_ascii=False, indent=1); print("FERTIG")
