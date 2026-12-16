"""Quaternius-NPC-Baukasten: baut NPCs aus Rezepten (katalog.json + rezepte.json).
Aufruf: blender -b -P bau.py -- REZEPTE.json AUSGABE_PREFIX
Umgebung: ZIEL_AUS=1 (Rezept-'ziel' verkleinern), FING (Fingerbeugung, 0.35), WALK=1, NUR=id1,id2, SPALTEN=6, AZ=Drehung"""
import bpy, sys, math, os, json, bmesh
from mathutils import Vector, Matrix, Quaternion, kdtree
S = os.environ.get("NPC_S", "/tmp/claude-0/s/744156721948/scratchpad/"); BK = os.environ.get("NPC_KATALOG", S + "bk2/"); QS = os.environ.get("NPC_ROH", S + "pk/qs/")   # S: Ordner mit vgl/ual1.glb; NPC_ROH: entpackte Quaternius-Pakete (base/ und outfits/ oder ubc/ und mco/, siehe Pfade unten)
A = sys.argv[sys.argv.index("--") + 1:]; REZ = json.load(open(A[0])); OUT = A[1]
KAT = json.load(open(BK + "katalog.json")); TE = KAT["teile"]
BASIS = QS + "ubc/Base Characters/Exports/Godot - UE/Regular_%s_%s.gltf"
TEILE = QS + "mco/Modular Character Outfits - Fantasy[Source]/Exports/glTF (Godot-Unreal)/Outfits/"
HAAR = QS + "ubc/Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)/%s/"
TEX = QS + "mco/Modular Character Outfits - Fantasy[Source]/Textures/"
HAUT = QS + "ubc/Base Characters/Textures/T_Regular_%s_%s_BaseColor.png"
BEREICH = [("kopf", ("Head",)), ("hals", ("neck_01",)), ("rumpf", ("spine_", "clavicle_")), ("becken", ("pelvis",)), ("oberarm", ("upperarm_",)), ("unterarm", ("lowerarm_",)),
           ("hand", ("hand_", "index_", "middle_", "ring_", "pinky_", "thumb_")), ("oberschenkel", ("thigh_",)), ("unterschenkel", ("calf_",)), ("fuss", ("foot_", "ball_"))]
def bereich_von(n):
    for b, pre in BEREICH:
        if n.startswith(pre): return b
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.fps = 30
def imp(p):
    vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=p); return [o for o in bpy.data.objects if o not in vor]
qo = imp(S + "vgl/ual1.glb"); src = [o for o in qo if o.type == "ARMATURE"][0]
for o in [o for o in qo if o.type == "MESH"]: bpy.data.objects.remove(o)
src.location = Vector((0, 40, 0))
def dreiecke(o): o.data.calc_loop_triangles(); return len(o.data.loop_triangles)
def bild_tauschen(o, suche, pfad):
    for mat in o.data.materials:
        if not mat or not mat.node_tree: continue
        for nd in mat.node_tree.nodes:
            if nd.type == "TEX_IMAGE" and nd.image and suche in nd.image.name and "BaseColor" in nd.image.name:
                ni = bpy.data.images.load(pfad); ni.colorspace_settings.name = nd.image.colorspace_settings.name; nd.image = ni
def eigene_materialien(o):
    for i_, m in enumerate(o.data.materials):
        if m: o.data.materials[i_] = m.copy()
def tint(o, farbe, modus="MULTIPLY", fak=1.0):
    for mat in o.data.materials:
        if not mat or not mat.node_tree: continue
        nt = mat.node_tree; bsdf = [n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"]
        if not bsdf or not bsdf[0].inputs["Base Color"].links: continue
        qs = bsdf[0].inputs["Base Color"].links[0].from_socket; mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = modus; mx.inputs[0].default_value = fak
        nt.links.new(qs, mx.inputs[6]); mx.inputs[7].default_value = (*farbe, 1.0); nt.links.new(mx.outputs[2], bsdf[0].inputs["Base Color"])
def size_backen(o, wert):
    sk = o.data.shape_keys
    if not sk or "Size" not in sk.key_blocks: return
    kb = sk.key_blocks["Size"]; ba = sk.key_blocks[0]
    for i_, v in enumerate(o.data.vertices): v.co = v.co + (kb.data[i_].co - ba.data[i_].co) * wert
    o.shape_key_clear(); o.data.update()
def stulpe(o, arm):
    me = o.data
    for nm in ("lowerarm_l", "lowerarm_r"):
        E = arm.data.bones[nm].head_local
        for v in me.vertices:
            d = (v.co - E).length
            if d < 0.12: v.co = v.co + v.normal * (0.03 * (1.0 - 0.5 * d / 0.12))
    me.update()
OBEN = {"oberkoerper", "oberkoerper_zusatz", "arme", "arme_zusatz", "zubehoer"}; UNTEN = {"beine", "fuesse", "fuesse_zusatz"}
GESCHLOSSEN = ("Head_Armet", "Head_Horns")   # geschlossene Helme: Kopf des Körpers weg
def ids_fuer(g, outfit, bereich):
    """Teile eines Outfits für 'oben', 'unten' oder 'kopf' (Mann/Frau)"""
    pre = f"{g}_{'Knight' if outfit == 'KnightCloth' else outfit}_"; out = []
    for tid, e in TE.items():
        if not tid.startswith(pre) or e["geschlecht"] != ("m" if g == "Male" else "w"): continue
        stoff = ("Cloth" in tid or "Horns" in tid)
        if outfit == "Knight" and (stoff or "Spike" in tid or "Scarf" in tid): continue   # Ritterin: keine Stachel-Schulterstücke, kein Schal (16.12.)
        if outfit == "KnightCloth" and ("Armor" in tid and "Body" in tid or "Armet" in tid or "Scarf" in tid or "Spike" in tid): continue
        sl = e["slot"]
        if bereich == "oben" and sl in OBEN or bereich == "unten" and sl in UNTEN or bereich == "kopf" and sl == "kopf": out.append(tid)
    return out
def bauen(i, r, x):
    g = "Male" if r["geschlecht"] == "m" else "Female"; bericht = dict(id=r["id"])
    oben, vo = r["oben"]; unten, vu = r["unten"]; kopf = r.get("kopf")
    ids = [(t, vo) for t in ids_fuer(g, oben, "oben")] + [(t, vu) for t in ids_fuer(g, unten, "unten")] + ([(t, kopf[1]) for t in ids_fuer(g, kopf[0], "kopf")] if kopf else [])
    bericht["teile"] = [t for t, v in ids]
    voll = (oben == "Peasant")          # Bauer-Oberteil lässt Unterarme/Hände frei: ganzer Körper
    bo = imp(BASIS % (g, "FullBody" if voll else "OnlyHead")); arm = [o for o in bo if o.type == "ARMATURE"][0]
    weg = [o for o in bo if o.type == "MESH" and o.name.startswith("Icosphere")]
    basis = [o for o in bo if o.type == "MESH" and o not in weg and not o.name.startswith(("Eyes", "Eyebrows"))][0]
    augen = [o for o in bo if o.type == "MESH" and o.name.startswith(("Eyes", "Eyebrows"))]
    for o in weg: bpy.data.objects.remove(o)
    helm = bool(kopf) and any(any(k in t for k in GESCHLOSSEN) for t, v in ids)
    bm = bmesh.new(); bm.from_mesh(basis.data); lay = bm.verts.layers.deform.active; loe = []
    behalten = ("Head", "neck_01") + ((("lowerarm_", "hand_", "index_", "middle_", "ring_", "pinky_", "thumb_") if g == "Male" else ()) if voll else ())
    for v in bm.verts:
        if not v[lay]: loe.append(v); continue
        nm = basis.vertex_groups[max(v[lay].items(), key=lambda kv: kv[1])[0]].name
        if (voll and not nm.startswith(behalten)) or (helm and nm == "Head"): loe.append(v)
    bmesh.ops.delete(bm, geom=loe, context="VERTS"); bm.to_mesh(basis.data); bm.free()
    teile = []; gruppen = {}
    for tid, var in ids: gruppen.setdefault(TE[tid]["quelle"], {})[tid] = var
    for quelle, wunsch in gruppen.items():
        po = imp(TEILE + quelle + ".gltf"); w2 = []
        for o in po:
            n = o.name.split(".")[0]
            if o.type == "MESH" and n in wunsch:
                info = TE[n]; var = wunsch[n]; size_backen(o, KAT["size"])
                if info.get("fix") == "stulpe_3cm": stulpe(o, arm)
                if var and int(var) > 1: bild_tauschen(o, f"T_{info['outfit']}_", TEX + f"{info['outfit']}/T_{info['outfit']}_{var}_BaseColor.png")
                zone = "oben" if info["slot"] in OBEN else ("fuss" if info["slot"] in ("fuesse", "fuesse_zusatz") else ("unten" if info["slot"] in UNTEN else None))
                if zone and r.get("farben", {}).get(zone) and not (zone == "oben" and info["slot"] in ("zubehoer",)):
                    eigene_materialien(o); tint(o, r["farben"][zone], "COLOR", 0.9)
                for m in o.modifiers:
                    if m.type == "ARMATURE": m.object = arm
                o.parent = arm; teile.append(o)
            else: w2.append(o)
        for o in w2: bpy.data.objects.remove(o)
    bild_tauschen(basis, "Regular", HAUT % (g, r["haut"].get("basis", "Light")))
    if r["haut"].get("ton"): eigene_materialien(basis); tint(basis, r["haut"]["ton"])
    objs = [basis] + teile
    if helm:
        for o in augen: bpy.data.objects.remove(o)
    else:
        objs += augen
        for stil in r["haar"]["stile"]:
            po = imp(HAAR % ("Male" if g == "Male" else "Female") + "Hair_" + stil + ".gltf"); w2 = []
            for o in po:
                if o.type in ("ARMATURE", "EMPTY") or o.name.startswith("Icosphere"): w2.append(o); continue
                for m in o.modifiers:
                    if m.type == "ARMATURE": m.object = arm
                o.parent = arm; objs.append(o)
            for o in w2: bpy.data.objects.remove(o)
        for o in objs:
            if o.type == "MESH" and o.name.startswith(("Hair", "Eyebrows")): eigene_materialien(o); tint(o, r["haar"]["farbe"])
    if r.get("zubehoer"):
        import sys as _s; _s.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        from zubehoer import zubehoer as _zb
        bpy.context.view_layer.update(); objs += _zb(arm, objs, r["zubehoer"])
    sk = float(r.get("skala", 1.0)); arm.scale = (sk, sk, sk)
    arm.location = Vector((x, 0, 0)); bericht["voll"] = sum(dreiecke(o) for o in objs); bericht["verdeckt"] = ["(Kopf des Körpers)" if helm else ""] if helm else []
    return arm, objs, bericht
nur = os.environ.get("NUR"); liste = [r for r in REZ["npcs"] if not nur or r["id"] in nur.split(",")]
NPC = []; BER = []
for i, r in enumerate(liste):
    spalten = int(os.environ.get("SPALTEN", "6")); a, o, b = bauen(i, r, ((i % spalten) - (min(spalten, len(liste)) - 1) / 2) * 0.98); NPC.append((a, o, r)); BER.append(b)
def verkleinern():
    for (arm, objs, r), b in zip(NPC, BER):
        zz = float(r.get("ziel", 3000)); ms = [o for o in objs if o.type == "MESH"]; tr = {o.name: dreiecke(o) for o in ms}; fest = {}; rest = []
        for o in ms:
            n = o.name
            if n.startswith(("Regular", "Female_Regular")): fest[n] = min(tr[n], 900)
            elif n.startswith("Eyes"): fest[n] = min(tr[n], 160)
            elif n.startswith("Eyebrows"): fest[n] = min(tr[n], 70)
            elif n.startswith("Hair"): fest[n] = max(120, tr[n] * 0.3)
            else: rest.append(n)
        bleibt = max(300.0, zz - sum(fest.values())); gew = lambda n: 1.8 if ("Feet" in n or "Legs" in n) else 1.0; summe = sum(tr[n] * gew(n) for n in rest) or 1
        ziele = dict(fest); ziele.update({n: min(tr[n], tr[n] * gew(n) * bleibt / summe) for n in rest})
        for o in ms:
            rr = min(1.0, ziele[o.name] / max(1, tr[o.name]))
            if rr >= 0.999: continue
            bpy.ops.object.select_all(action="DESELECT"); bpy.context.view_layer.objects.active = o; o.select_set(True)
            m0 = o.modifiers.new("pl", "DECIMATE"); m0.decimate_type = "DISSOLVE"; m0.angle_limit = math.radians(15); m0.delimit = {"UV", "MATERIAL"}
            bpy.ops.object.modifier_move_to_index(modifier="pl", index=0); bpy.ops.object.modifier_apply(modifier="pl")
            rr = min(1.0, ziele[o.name] / max(1, dreiecke(o)))
            if rr < 0.999:
                m = o.modifiers.new("dec", "DECIMATE"); m.decimate_type = "COLLAPSE"; m.ratio = rr; m.use_collapse_triangulate = True
                bpy.ops.object.modifier_move_to_index(modifier="dec", index=0); bpy.ops.object.modifier_apply(modifier="dec")
        for im in {img for o in objs for mat in o.data.materials if mat and mat.node_tree for nd in mat.node_tree.nodes if nd.type == "TEX_IMAGE" and nd.image for img in [nd.image]}:
            if im.size[0] > 512: im.scale(512, 512)
        b["ziel"] = sum(dreiecke(o) for o in objs if o.type == "MESH")
if os.environ.get("ZIEL_AUS"): verkleinern()
json.dump(BER, open(OUT + "_bericht.json", "w"), ensure_ascii=False, indent=1)
for b in BER: print("NPC", b["id"], b["voll"], b.get("ziel", ""), b["verdeckt"])
def pose(frame, aktion):
    ac = bpy.data.actions[aktion]; src.animation_data_create(); src.animation_data.action = ac
    try: src.animation_data.action_slot = ac.slots[0]
    except Exception: pass
    s.frame_set(frame); bpy.context.view_layer.update(); e = src.evaluated_get(bpy.context.evaluated_depsgraph_get())
    for arm, objs, r in NPC:
        K = arm.data.bones["pelvis"].head_local.z / src.data.bones["pelvis"].head_local.z
        for pb in arm.pose.bones:
            if pb.name not in e.pose.bones: continue
            q = e.pose.bones[pb.name]; pb.rotation_mode = "QUATERNION"; pb.rotation_quaternion = q.rotation_quaternion.copy()
            if pb.name.startswith(("index_", "middle_", "ring_", "pinky_", "thumb_")): pb.rotation_quaternion = Quaternion((1, 0, 0, 0)).slerp(q.rotation_quaternion, float(os.environ.get("FING", "0.35")))
            pb.location = q.location * K if pb.name in ("pelvis", "root") else (0, 0, 0)
    bpy.context.view_layer.update()
if os.environ.get("EXPORT"):
    AUS = os.environ["EXPORT"]; os.makedirs(AUS, exist_ok=True)
    KLIPS = [("ruhe", "Idle_Loop"), ("gehen", "Walk_Loop")]
    for arm, objs, r in NPC:
        arm.animation_data_create()
        for pb in arm.pose.bones: pb.rotation_mode = "QUATERNION"
    for klip, quelle in KLIPS:
        f0, f1 = [int(round(v)) for v in bpy.data.actions[quelle].frame_range]
        neu_ac = {}
        for arm, objs, r in NPC:
            ac = bpy.data.actions.new(klip + "_" + r["id"]); arm.animation_data.action = ac; neu_ac[arm.name] = ac
        for f in range(f0, f1 + 1):
            pose(f, quelle)
            for arm, objs, r in NPC:
                for pb in arm.pose.bones:
                    pb.keyframe_insert("rotation_quaternion", frame=f - f0 + 1)
                    if pb.name in ("pelvis", "root"): pb.keyframe_insert("location", frame=f - f0 + 1)
        for arm, objs, r in NPC:
            ac = arm.animation_data.action; tr = arm.animation_data.nla_tracks.new(); tr.name = klip
            st = tr.strips.new(klip, 1, ac); st.name = klip; arm.animation_data.action = None
    for ac in list(bpy.data.actions):
        if not any(ac.name.startswith(k + "_") for k, q in KLIPS): bpy.data.actions.remove(ac)
    for arm, objs, r in NPC:
        for pb in arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
        arm.location = Vector((0, 0, 0)); arm.name = "npc." + r["id"]
        bpy.ops.object.select_all(action="DESELECT")
        ms = [o for o in objs if o.type == "MESH" and o.name in bpy.data.objects]
        for o in ms: o.select_set(True)
        bpy.context.view_layer.objects.active = ms[0]; bpy.ops.object.join(); ein = bpy.context.view_layer.objects.active; ein.name = "NPC_" + r["id"]; ein.data.name = "NPC_" + r["id"]
        bpy.ops.object.select_all(action="DESELECT")
        for o in (arm, ein): o.select_set(True)
        bpy.context.view_layer.objects.active = arm
        bpy.ops.export_scene.gltf(filepath=f"{AUS}/npc.{r['id']}.glb", export_format="GLB", use_selection=True, export_skins=True, export_animations=True,
            export_animation_mode="NLA_TRACKS", export_apply=False, export_image_format="JPEG", export_jpeg_quality=85, export_def_bones=False)
        print("EXPORT", r["id"], os.path.getsize(f"{AUS}/npc.{r['id']}.glb") // 1024, "KB")
    print("FERTIG"); raise SystemExit(0)
for arm, objs, r in NPC: arm.animation_data_clear(); arm.rotation_mode = "XYZ"; arm.rotation_euler = (0, 0, math.radians(float(os.environ.get("AZ", "0"))))
s.render.engine = "CYCLES"; s.cycles.samples = 14; s.cycles.use_denoising = True; s.view_settings.view_transform = "AgX"
w_ = bpy.data.worlds.new("w"); s.world = w_; w_.use_nodes = True; w_.node_tree.nodes["Background"].inputs[0].default_value = (0.8, 0.84, 0.88, 1)
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(50), 0, math.radians(-35))); bpy.context.object.data.energy = 3.4
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(60), 0, math.radians(160))); bpy.context.object.data.energy = 1.3
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0)); bpy.context.object.data.materials.append(bpy.data.materials.new("b")); bpy.context.object.data.materials[0].diffuse_color = (0.72, 0.74, 0.76, 1)
cam = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", cam); bpy.context.collection.objects.link(co); s.camera = co
sp_ = int(os.environ.get("SPALTEN", "6")); breite = min(sp_, len(NPC)) * 0.98 + 0.8; dist = 5.6; cam.lens = 36 * dist / breite
co.location = Vector((0, -dist, 0.95)); co.rotation_euler = (math.radians(90), 0, 0)
s.render.resolution_x = 2400; s.render.resolution_y = int(2400 * 2.4 / breite)
def zeilen(name, aktion, frame):
    pose(frame, aktion)
    for z0 in range(0, len(NPC), sp_):
        for k, (arm, objs, r) in enumerate(NPC):
            sichtbar = z0 <= k < z0 + sp_
            for o in objs: o.hide_render = not sichtbar
        s.render.filepath = f"{OUT}_{name}_z{z0 // sp_}.png"; bpy.ops.render.render(write_still=True)
    for arm, objs, r in NPC:
        for o in objs: o.hide_render = False
zeilen("idle", "Idle_Loop", 1)
if os.environ.get("WALK"):
    f0, f1 = [int(round(v)) for v in bpy.data.actions["Walk_Loop"].frame_range]
    for j in range(12): zeilen(f"walk{j:02d}", "Walk_Loop", int(f0 + (f1 - f0) * j / 12))
print("FERTIG")
