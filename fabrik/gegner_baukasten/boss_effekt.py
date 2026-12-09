"""Boss-Effekte direkt in die Bewegung bauen (Plan Boss-Effekte Teil B, Nutzer 09.12.): Effektteile hängen an eigenen fx-Knochen, die in
Ruhe 8 m unter dem Boden liegen (wie fx_blitz der Sturmschwinge) und nur in ihrer Bewegung hochkommen, wachsen und wieder verschwinden.
Farbe: eine leuchtende Zelle der vorhandenen Farbtafel (UV eines schon leuchtenden Teils), also kein neues Material.

  <blender-python> lauf.py boss_effekt.py -- <boss.glb ungepackt> <ziel.glb> <effekt>

Effekte:
  sturmboe       Sturmschwinge: Windring am Boden, der nach außen läuft (bis etwa 3 m), dazu drei Windbänder als Wirbel vom Boden zur Vogelhöhe
  saebelwirbel   Wrackkapitän (rundumschlag = Säbelwirbel und Geisterflut): geistergrüner Klingenbogen, der der Säbelspitze folgt,
                 dazu ein Geisterring am Boden beim Treffpunkt (Farbe der vorhandenen Geisterwelle fx_welle)
  rotmantel      Rotmantel (rundumschlag): helle Klingenspur und Staubring
  rabenpriester  Oberster Rabenpriester: dunkelviolette Klingenspur beim Rundumschlag; beim Schweben ein Schattenkreis am Boden und rieselnde Federn
  tjark          Tjark: Staubwolken an den Füßen beim Ansturm, drei goldene Hornstoß-Ringe beim Ruf (Sammelruf)
  federmutter    Federmutter (zauber = Federsturm): ein Wirbel aus Federn mit leuchtendem Ring fliegt aus den Händen etwa 5 m nach vorn
  turmmeister    Turmmeister: neue Bewegung „zauber“ (Geladener Zauber): beide Hände vor der Brust, eine Kugel lädt sich sichtbar auf,
                 Stoß nach vorn (Treffpunkt), die Kugel fliegt etwa 5 m und zerplatzt in einem Ring
  sandfuerst     Sandfürst: neue Bewegungen „rundumschlag“ (Drehung mit Klinge, Sandspur, Sandring) und „sandsturm“ (Arme hoch, Sandwirbel steigt auf)
  ole            Schwarzer Ole (rundumschlag): helle Klingenspur des Zweihänders und Staubring
Umgebungsvariable JSON=<boss.json>: Treffpunkte (mehr.treffer) aus der Spiel-JSON.
"""
import bpy, sys, math, json, os
from mathutils import Vector

a = sys.argv[sys.argv.index("--") + 1:]; IN, OUT, ART = a[0], a[1], a[2]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=IN)
arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
k = bpy.data.objects.get("koerper") or max((o for o in bpy.data.objects if o.type == "MESH" and o.parent == arm), key=lambda o: len(o.data.polygons))   # ältere Modelle: Netz heißt wie der Gegner
MITTE = "wurzel" if "wurzel" in arm.pose.bones else "becken"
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
    for f, kv in sorted(keys.items()):
        an, sk, dr = kv[:3]; dx, dy, dz = kv[3] if len(kv) > 3 else (0, 0, 0)
        pb.location = (dx, (-UNTEN if an else 0) + dz, -dy); pb.scale = (sk, sk, sk); pb.rotation_euler = (0, math.radians(dr), 0)   # Knochen zeigt nach oben: lokal x = Welt x, lokal y = Hochachse, lokal z = Welt -y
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

def leucht_mat(name, rgb, staerke=1.0):
    """eigenes Leuchtmaterial für Modelle ohne Leuchttafel (ältere Modelle): einfarbig, leuchtet in seiner Farbe"""
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; f = (*[(c / 255) ** 2.2 for c in rgb], 1)
    b.inputs["Base Color"].default_value = f; b.inputs["Emission Color"].default_value = f; b.inputs["Emission Strength"].default_value = staerke; return m
def anhaengen_mat(objs, bone, m):
    """wie anhaengen, aber mit eigenem Material statt Farbzelle"""
    for o in objs:
        g = o.vertex_groups.new(name=bone); g.add([v.index for v in o.data.vertices], 1.0, "REPLACE"); o.data.uv_layers.new(name=k.data.uv_layers.active.name)
        o.data.materials.append(m)
        for p_ in o.data.polygons: p_.use_smooth = False
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs: o.select_set(True)
    k.select_set(True); bpy.context.view_layer.objects.active = k; bpy.ops.object.join()

def neue_bewegung(name, vorlage, bilder, schl):
    """Neue Bewegung aus der Pose von <vorlage> Bild 0 plus Drehungen in Weltachsen je Knochen.
    schl: {bild: {knochen: (dreh_xyz_grad_welt[, ort_xyz_welt])}}; Weltachsen (vorn = -y): um X negativ = nach vorn heben/neigen, um Z = drehen."""
    from mathutils import Euler, Quaternion
    q = bpy.data.actions[vorlage]; arm.animation_data.action = q
    try: arm.animation_data.action_slot = q.slots[0]
    except Exception: pass
    bpy.context.scene.frame_set(0); basis = {p.name: (p.rotation_quaternion.copy(), p.location.copy()) for p in arm.pose.bones}
    for p in arm.pose.bones: p.rotation_mode = "QUATERNION"
    act = bpy.data.actions.new(name); act.use_fake_user = True; arm.animation_data.action = act
    for f, ks in sorted(schl.items()):
        for p in arm.pose.bones:
            if p.name.startswith("fx_"): continue
            bq, bl = basis[p.name]; r, l = (ks.get(p.name, ((0, 0, 0),)) + ((0, 0, 0),))[:2]
            M = p.bone.matrix_local.to_3x3(); Mi = M.inverted(); d = (Mi @ Euler([math.radians(x) for x in r]).to_matrix() @ M).to_quaternion()
            p.rotation_quaternion = d @ bq; p.location = bl + Mi @ Vector(l)
            p.keyframe_insert("rotation_quaternion", frame=f, group=p.name); p.keyframe_insert("location", frame=f, group=p.name)
    act["bilder"] = bilder; return act

def farb_uv(rgb):
    """UV der Farbzelle der Farbtafel, die rgb (0–255) am nächsten kommt (für Effekte ohne Leuchten: Staub, Federn, Stahl)"""
    import numpy as np
    img = None
    for n in k.data.materials[0].node_tree.nodes:
        if n.type == "TEX_IMAGE" and n.image and any(l.to_socket.name == "Base Color" for l in n.outputs[0].links): img = n.image; break
    if img is None: return None
    w, h = img.size; px = np.array(img.pixels[:]).reshape(h, w, 4)[:, :, :3]
    ziel = np.array([(c / 255) ** 2.2 for c in rgb]) if img.colorspace_settings.name != "sRGB" else np.array([c / 255 for c in rgb])
    d = ((px - ziel) ** 2).sum(axis=2); y, x = np.unravel_index(d.argmin(), d.shape)
    return Vector(((x + 0.5) / w, (y + 0.5) / h))

def sprunghaft(akt, bilder):
    """an diesen Bildern ohne Übergang springen (auftauchen, verschwinden)"""
    from bpy_extras import anim_utils
    act = bpy.data.actions[akt]
    for fc in anim_utils.action_get_channelbag_for_slot(act, act.slots[0]).fcurves:
        if "fx_" in fc.data_path:
            for kp in fc.keyframe_points: kp.interpolation = "CONSTANT" if int(round(kp.co.x)) in bilder else "LINEAR"

def spitze_je_bild(akt, bone, reich=0.0):
    """Klingenspitze je Bild: Winkel um die Hochachse (abgewickelt), Abstand, Höhe – Spitze = Knochenende + reich m weiter in Knochenrichtung"""
    act = bpy.data.actions[akt]; arm.animation_data.action = act
    try: arm.animation_data.action_slot = act.slots[0]
    except Exception: pass
    sc = bpy.context.scene; n = int(act.frame_range[1]); sp = []
    for f in range(n + 1):
        sc.frame_set(f); pb = arm.pose.bones[bone]; hd = arm.matrix_world @ pb.head; tl = arm.matrix_world @ pb.tail; t = tl + (tl - hd).normalized() * reich
        m = arm.matrix_world @ arm.pose.bones[MITTE].head; sp.append((math.atan2(t.y - m.y, t.x - m.x), math.hypot(t.x - m.x, t.y - m.y), t.z))
    w = [sp[0][0]]
    for f in range(1, n + 1):
        d = sp[f][0] - sp[f - 1][0]; d -= 2 * math.pi * round(d / (2 * math.pi)); w.append(w[-1] + d)
    return n, w, sp

def klingenbogen(akt, bone, reich, uv, ring_uv=None, treffer=20, name="bogen", breite=0.42, spanne=160, staub=False):
    """Klingenspur, die der Spitze folgt, solange sie schnell dreht; mit ring_uv dazu ein Ring am Boden beim Treffpunkt"""
    n, w, sp = spitze_je_bild(akt, bone, reich)
    schnell = [f for f in range(1, n + 1) if abs(w[f] - w[f - 1]) > math.radians(9)]
    von, bis = schnell[0], min(n - 1, schnell[-1] + 2); dreh = 1 if w[bis] > w[von] else -1
    R = sum(sp[f][1] for f in schnell) / len(schnell); H = sum(sp[f][2] for f in schnell) / len(schnell)
    print(name, ": Drehung", round(math.degrees(w[bis] - w[von])), "Grad, Bilder", von, "bis", bis, "Radius", round(R, 2), "Höhe", round(H, 2))
    knochen("fx_" + name); vs, fs = [], []; N = 14
    for i in range(N + 1):
        t = i / N; a_ = -dreh * math.radians(spanne) * t; b = breite * (1 - t) ** 1.3 + 0.01; r0, r1 = R * 0.45, R * 1.02; c, s_ = math.cos(a_), math.sin(a_)
        vs += [(r0 * c, r0 * s_, H - b * 0.3), (r1 * c, r1 * s_, H + b * 0.15 - 0.05 * t)]
    for i in range(N): fs.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    (anhaengen_mat if isinstance(uv, bpy.types.Material) else anhaengen)([netz(name, vs, fs)], "fx_" + name, uv)
    kb = {0: (False, 1.0, 0), von - 1: (False, 1.0, math.degrees(w[von]))}
    for f in range(von, bis + 1): kb[f] = (True, 1.0 if f < bis - 1 else 0.7, math.degrees(w[f]))
    kb[bis + 1] = (False, 1.0, math.degrees(w[bis])); kb[n] = (False, 1.0, math.degrees(w[bis]))
    schluessel(akt, "fx_" + name, kb); sprung = {0, von - 1, bis}
    if ring_uv is not None:
        knochen("fx_" + name + "_ring"); T = treffer
        if staub: teile = [netz("st", *versetzt(wolke(0.16 + 0.05 * (i % 3)), math.cos(2 * math.pi * i / 12), math.sin(2 * math.pi * i / 12), 0.08, 0.3 * i, 0.7 * i)) for i in range(12)]   # Staubring aus Wolken
        else: teile = [netz(name + "_r1", *ring(1.0, 0.09, 0.22, 18)), netz(name + "_r2", *ring(0.7, 0.05, 0.12, 14))]
        (anhaengen_mat if isinstance(ring_uv, bpy.types.Material) else anhaengen)(teile, "fx_" + name + "_ring", ring_uv)
        schluessel(akt, "fx_" + name + "_ring", {0: (False, 0.4, 0), T - 3: (False, 0.4, 0), T - 2: (True, 0.5, 0), T + 3: (True, 1.5, 30), T + 8: (True, 2.0, 50), T + 9: (False, 2.0, 50), n: (False, 0.4, 0)})
        sprung |= {T - 3, T + 8}
    sprunghaft(akt, sprung)

def treffer_von(akt, std=20):
    try: return int(json.load(open(os.environ["JSON"]))["aktionen"][akt]["mehr"]["treffer"])
    except Exception: return std

def wolke(r, n=1):
    """grobe Staubwolke: Oktaeder (8 Dreiecke), leicht verzogen"""
    vs = [(r, 0, 0), (-r, 0, 0), (0, r * 0.9, 0), (0, -r * 0.9, 0), (0, 0, r * 0.8), (0, 0, -r * 0.5)]
    fs = [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)]
    return vs, fs
def feder(l, b):
    """Feder: flache Raute (2 Dreiecke), liegt in x-z"""
    return [(0, 0, 0), (b, 0.01, l * 0.4), (0, 0, l), (-b, -0.01, l * 0.4)], [(0, 1, 2), (0, 2, 3)]
def versetzt(vf, dx, dy, dz, kipp=0.0, dreh=0.0):
    vs, fs = vf; out = []
    for x, y, z in vs:
        x, z = x * math.cos(kipp) - z * math.sin(kipp), x * math.sin(kipp) + z * math.cos(kipp)
        x, y = x * math.cos(dreh) - y * math.sin(dreh), x * math.sin(dreh) + y * math.cos(dreh)
        out.append((x + dx, y + dy, z + dz))
    return out, fs

if ART == "saebelwirbel":                                                                          # Wrackkapitän
    uv = leucht_uv("fx_welle"); klingenbogen("rundumschlag", "saebel", 0.0, uv, uv, treffer_von("rundumschlag"))

if ART == "rotmantel":                                                                            # Rotmantel: Rundumschlag mit heller Klingenspur und Staubring
    stahl = farb_uv((225, 225, 232)); staub = farb_uv((190, 170, 140))
    klingenbogen("rundumschlag", "hand.R", 0.85, stahl, staub, treffer_von("rundumschlag"), breite=0.36, staub=True)

if ART == "rabenpriester":                                                                        # Oberster Rabenpriester: dunkle Klingenspur; beim Schweben Federn und ein dunkler Kreis
    lila = farb_uv((120, 70, 170)); dunkel = farb_uv((40, 32, 52))
    klingenbogen("rundumschlag", "hand.R", 0.6, lila, dunkel, treffer_von("rundumschlag"), breite=0.4)
    knochen("fx_schattenkreis"); knochen("fx_fallfedern_a"); knochen("fx_fallfedern_b")
    anhaengen([netz("kreis1", *ring(1.3, 0.1, 0.06, 20)), netz("kreis2", *ring(0.9, 0.05, 0.04, 16))], "fx_schattenkreis", lila)
    import random; random.seed(3)
    for kn in ("fx_fallfedern_a", "fx_fallfedern_b"):
        teile = [netz("f", *versetzt(feder(0.32, 0.07), random.uniform(-1.6, 1.6), random.uniform(-1.2, 1.0), random.uniform(1.0, 2.2), random.uniform(-1, 1), random.uniform(0, 6))) for _ in range(6)]
        anhaengen(teile, kn, dunkel)
    n = int(bpy.data.actions["schweben"].frame_range[1])
    schluessel("schweben", "fx_schattenkreis", {0: (True, 0.9, 0), n // 2: (True, 1.1, 30), n: (True, 0.9, 60)})
    # Federn sinken 1 m je halber Schleife, zwei Sätze versetzt → stetiges Rieseln (Schleife nahtlos)
    for kn, ab in (("fx_fallfedern_a", 0), ("fx_fallfedern_b", n // 2)):
        keys = {}
        for f in range(0, n + 1):
            t = ((f + ab) % n) / n
            keys[f] = (True, 1.0, 40 * t, (0, 0, -1.0 * t))
        schluessel("schweben", kn, keys)
    sprunghaft("schweben", set())

if ART == "tjark":                                                                                # Tjark: Staub beim Ansturm, Hornstöße beim Sammelruf
    staub = farb_uv((196, 178, 150)); gold = farb_uv((230, 200, 120))
    knochen("fx_staub"); knochen("fx_schall")
    import random; random.seed(5)
    wolken = [netz("w", *versetzt(wolke(random.uniform(0.3, 0.5)), random.uniform(-0.7, 0.7), random.uniform(0.4, 2.2), random.uniform(0.1, 0.5), random.uniform(0, 1), random.uniform(0, 3))) for _ in range(7)]
    anhaengen(wolken, "fx_staub", staub)
    n = int(bpy.data.actions["ansturm"].frame_range[1])
    schluessel("ansturm", "fx_staub", {0: (True, 0.8, 0, (0, 0, 0)), n // 2: (True, 1.25, 20, (0, 0.25, 0.08)), n: (True, 0.8, 0, (0, 0, 0))})
    anhaengen([netz("s1", *ring(1.0, 0.05, 0.08, 18)), netz("s2", *versetzt(ring(0.8, 0.04, 0.06, 16), 0, 0, 0.35))], "fx_schall", gold)
    r = int(bpy.data.actions["ruf"].frame_range[1]); keys = {0: (False, 0.3, 0)}
    for st in (16, 32, 48):                                                                         # drei Stöße, je ein Ring auf Hornhöhe nach außen
        keys[st - 1] = (False, 0.3, 0, (0, 0, 1.6)); keys[st] = (True, 0.4, 0, (0, 0, 1.6)); keys[st + 10] = (True, 3.0, 20, (0, 0, 1.3)); keys[st + 11] = (False, 3.0, 20, (0, 0, 1.3))
    keys[r] = (False, 0.3, 0)
    schluessel("ruf", "fx_schall", keys); sprunghaft("ruf", {0, 15, 26, 31, 42, 47, 58})

if ART == "federmutter":                                                                          # Federmutter: Federsturm – Federn wirbeln aus den Händen nach vorn zum Ziel
    uvf = farb_uv((70, 46, 96)); glanz = leucht_uv("fx_kreis") if "fx_kreis" in k.vertex_groups else farb_uv((200, 160, 255))
    knochen("fx_federsturm")
    import random; random.seed(8)
    teile = []
    for i in range(10):
        w_ = 2 * math.pi * i / 10; rr = random.uniform(0.25, 0.6)
        teile.append(netz("f", *versetzt(feder(0.34, 0.08), rr * math.cos(w_), random.uniform(-0.3, 0.3), 1.5 + rr * math.sin(w_), random.uniform(-1, 1), w_)))
    teile.append(netz("k", *versetzt(ring(0.5, 0.04, 0.05, 14), 0, 0, 1.5)))
    anhaengen(teile[:-1], "fx_federsturm", uvf); anhaengen([teile[-1]], "fx_federsturm", glanz)
    T = treffer_von("zauber", 18); n = int(bpy.data.actions["zauber"].frame_range[1])
    schluessel("zauber", "fx_federsturm", {0: (False, 0.3, 0), T - 7: (False, 0.3, 0, (0, -0.6, 0)), T - 6: (True, 0.4, 0, (0, -0.6, 0)), T: (True, 1.1, 300, (0, -3.5, -0.2)),
                                           T + 5: (True, 1.5, 520, (0, -5.0, -0.6)), T + 6: (False, 1.5, 520, (0, -5.0, -0.6)), n: (False, 0.3, 0)})
    sprunghaft("zauber", {0, T - 7, T + 5})

if ART == "turmmeister":
    LILA = leucht_mat("fx_magie", (170, 120, 255), 1.0); HELL = leucht_mat("fx_magie_hell", (235, 215, 255), 1.0)
    vor = {"oberarm.R": ((-55, 0, 25),), "unterarm.R": ((-35, 0, 15),), "oberarm.L": ((-55, 0, -25),), "unterarm.L": ((-35, 0, -15),), "brust": ((-6, 0, 0),), "kopf": ((8, 0, 0),)}
    hoch = {"oberarm.R": ((-80, 0, 20),), "unterarm.R": ((-30, 0, 10),), "oberarm.L": ((-80, 0, -20),), "unterarm.L": ((-30, 0, -10),), "brust": ((4, 0, 0),), "kopf": ((-4, 0, 0),)}
    stoss = {"oberarm.R": ((-85, 0, 12),), "unterarm.R": ((-5, 0, 0),), "oberarm.L": ((-85, 0, -12),), "unterarm.L": ((-5, 0, 0),), "brust": ((-12, 0, 0),), "becken": ((0, 0, 0), (0, -0.15, 0))}
    T = 30; N = 41
    neue_bewegung("zauber", "ruhe", N, {0: {}, 6: vor, 14: hoch, 22: vor, 27: hoch, T: stoss, 34: stoss, N - 1: {}})
    knochen("fx_kugel"); knochen("fx_knall")
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.22); kern = bpy.context.object; kern.location = (0, 0, UNTEN)
    hof = netz("hof", *ring(0.34, 0.03, 0.03, 14)); hof2 = netz("hof2", *versetzt(ring(0.3, 0.025, 0.02, 12), 0, 0, 0, 1.4, 0.6))
    for o in (hof, hof2):
        for v in o.data.vertices: v.co.z += 0
    anhaengen_mat([kern], "fx_kugel", HELL); anhaengen_mat([hof, hof2], "fx_kugel", LILA)
    anhaengen_mat([netz("k1", *ring(1.0, 0.08, 0.18, 18)), netz("k2", *ring(0.6, 0.05, 0.1, 14))], "fx_knall", LILA)
    # Kugel zwischen den Händen (vor der Brust, ~1,65 m), wächst und pulst; beim Stoß fliegt sie nach vorn und sinkt zum Ziel
    H = 1.85; Y = -0.7
    kk = {0: (False, 0.2, 0), 5: (False, 0.2, 0, (0, Y, H)), 6: (True, 0.25, 0, (0, Y, H)), 12: (True, 0.6, 120, (0, Y, H + 0.25)), 16: (True, 0.5, 200, (0, Y, H + 0.25)),
          22: (True, 0.85, 320, (0, Y, H)), 25: (True, 0.75, 400, (0, Y, H + 0.1)), 28: (True, 1.1, 480, (0, Y - 0.1, H + 0.1)),
          T: (True, 1.0, 520, (0, Y - 0.6, H)), T + 4: (True, 0.9, 600, (0, -5.0, 0.4)), T + 5: (False, 0.2, 600, (0, -5.0, 0.4)), N - 1: (False, 0.2, 0)}
    schluessel("zauber", "fx_kugel", kk)
    schluessel("zauber", "fx_knall", {0: (False, 0.3, 0), T + 3: (False, 0.3, 0, (0, -5.0, 0)), T + 4: (True, 0.4, 0, (0, -5.0, 0)), T + 9: (True, 1.6, 40, (0, -5.0, 0)), T + 10: (False, 1.6, 40, (0, -5.0, 0)), N - 1: (False, 0.3, 0)})
    sprunghaft("zauber", {0, 5, T + 4, T + 3, T + 9})

if ART == "sandfuerst":
    SAND = leucht_mat("fx_sand", (214, 180, 120), 0.35); KLINGE = leucht_mat("fx_klinge", (240, 228, 200), 0.6)
    # Rundumschlag: Klinge seitlich ausgestreckt, ganze Drehung (über boden), Treffpunkt 20
    aus = {"oberarm.R": ((0, 70, 0),), "unterarm.R": ((0, 10, 0),), "oberarm.L": ((0, -40, 0),)}
    R = 37; keys = {0: {}, 6: {**aus, "brust": ((0, 0, 30),)}}
    for i, f in enumerate(range(10, 29, 3)): keys[f] = {**aus, "boden": ((0, 0, -360 * (i + 1) / 7),)}
    keys[29] = {**aus, "boden": ((0, 0, -360),)}; keys[R - 1] = {}
    neue_bewegung("rundumschlag", "ruhe", R, keys)
    # Sandsturm: Arme hoch, Kopf zurück, Treffpunkt 26
    hoch = {"oberarm.R": ((-20, 140, 0),), "unterarm.R": ((0, 20, 0),), "oberarm.L": ((-20, -140, 0),), "unterarm.L": ((0, -20, 0),), "kopf": ((15, 0, 0),), "brust": ((8, 0, 0),)}
    S = 41; neue_bewegung("sandsturm", "ruhe", S, {0: {}, 10: hoch, 18: {**hoch, "brust": ((12, 0, 0),)}, 26: {**hoch, "brust": ((-8, 0, 0),), "kopf": ((-5, 0, 0),)}, 34: hoch, S - 1: {}})
    # Effekte: Klingenspur und Sandring beim Rundumschlag, Sandwirbel beim Sandsturm
    bpy.context.view_layer.update()
    klingenbogen_mat = None
    n, w, sp = spitze_je_bild("rundumschlag", "hand.R", 0.9)
    knochen("fx_bogen"); vs, fs = [], []; Nn = 14; Rr = min(2.0, sum(x[1] for x in sp[10:29]) / 19); Hh = sum(x[2] for x in sp[10:29]) / 19
    for i in range(Nn + 1):
        t = i / Nn; a_ = math.radians(160) * t; b = 0.4 * (1 - t) ** 1.3 + 0.01; c, s_ = math.cos(a_), math.sin(a_)
        vs += [(Rr * 0.45 * c, Rr * 0.45 * s_, Hh - b * 0.3), (Rr * 1.02 * c, Rr * 1.02 * s_, Hh + b * 0.15)]
    for i in range(Nn): fs.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    anhaengen_mat([netz("bogen", vs, fs)], "fx_bogen", KLINGE)
    kb = {0: (False, 1, 0), 9: (False, 1, math.degrees(w[10]))}
    for f in range(10, 30): kb[f] = (True, 1.0, math.degrees(w[f]))
    kb[30] = (False, 1, math.degrees(w[29])); kb[R - 1] = (False, 1, 0)
    schluessel("rundumschlag", "fx_bogen", kb)
    knochen("fx_sandring")
    anhaengen_mat([netz("st", *versetzt(wolke(0.2 + 0.06 * (i % 3)), math.cos(2 * math.pi * i / 12), math.sin(2 * math.pi * i / 12), 0.1, 0.3 * i, 0.7 * i)) for i in range(12)], "fx_sandring", SAND)
    schluessel("rundumschlag", "fx_sandring", {0: (False, 0.4, 0), 17: (False, 0.4, 0), 18: (True, 0.6, 0), 23: (True, 1.6, 30), 28: (True, 2.2, 50), 29: (False, 2.2, 50), R - 1: (False, 0.4, 0)})
    sprunghaft("rundumschlag", {0, 9, 29, 17, 28})
    knochen("fx_sandwirbel")
    anhaengen_mat([netz("sw%d" % i, *band(0.7, 1.8, 3.6, 1.6 * math.pi, 0.34, 2 * math.pi * i / 4)) for i in range(4)] +
                  [netz("sk", *versetzt(wolke(0.25 + 0.05 * (i % 2)), 1.3 * math.cos(i * 1.1), 1.3 * math.sin(i * 1.1), 0.4 + 0.35 * i, 0.4 * i, i)) for i in range(8)], "fx_sandwirbel", SAND)
    schluessel("sandsturm", "fx_sandwirbel", {0: (False, 0.2, 0), 7: (False, 0.2, 0), 8: (True, 0.3, 0), 14: (True, 0.8, 200), 20: (True, 1.0, 400), 26: (True, 1.2, 620), 32: (True, 1.3, 820), 35: (True, 0.5, 900), 36: (False, 0.2, 900), S - 1: (False, 0.2, 0)})
    sprunghaft("sandsturm", {0, 7, 35})

if ART == "ole":
    stahl = farb_uv((215, 215, 222)) or leucht_mat("fx_klinge", (235, 235, 240), 0.5); staub = farb_uv((170, 150, 120)) or leucht_mat("fx_staub", (180, 160, 128), 0.15)
    # Das alte Modell dreht sich im Rundumschlag kaum (Hand bleibt vorn) – die Spur läuft deshalb selbst einmal um ihn herum, auf Hüfthöhe
    n = int(bpy.data.actions["rundumschlag"].frame_range[1]); knochen("fx_bogen"); vs, fs = [], []; N = 14
    for i in range(N + 1):
        t = i / N; a_ = -math.radians(200) * t; b = 0.4 * (1 - t) ** 1.3 + 0.01; c, s_ = math.cos(a_), math.sin(a_)
        vs += [(0.6 * c, 0.6 * s_, 0.95 - b * 0.3), (1.45 * c, 1.45 * s_, 0.95 + b * 0.15)]
    for i in range(N): fs.append((2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1))
    (anhaengen_mat if isinstance(stahl, bpy.types.Material) else anhaengen)([netz("bogen", vs, fs)], "fx_bogen", stahl)
    kb = {0: (False, 1, 0), 5: (False, 1, 0)}
    for i, f in enumerate(range(6, 15)): kb[f] = (True, 1.0, 360 * i / 8 + 90)
    kb[15] = (False, 1, 0); kb[n] = (False, 1, 0); schluessel("rundumschlag", "fx_bogen", kb)
    knochen("fx_staubring")
    (anhaengen_mat if isinstance(staub, bpy.types.Material) else anhaengen)([netz("st", *versetzt(wolke(0.14 + 0.04 * (i % 3)), math.cos(2 * math.pi * i / 12), math.sin(2 * math.pi * i / 12), 0.06, 0.3 * i, 0.7 * i)) for i in range(12)], "fx_staubring", staub)
    schluessel("rundumschlag", "fx_staubring", {0: (False, 0.4, 0), 9: (False, 0.4, 0), 10: (True, 0.6, 0), 14: (True, 1.5, 30), 18: (True, 1.9, 50), n: (False, 1.9, 50)})
    sprunghaft("rundumschlag", {0, 5, 14, 9, 18})

arm.animation_data.action = None
for o in bpy.data.objects: o.select_set(o == arm or (o.type == "MESH" and o.parent == arm))   # auch Waffen-Netze (Federmutter)
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", use_selection=True, export_animation_mode="ACTIONS", export_force_sampling=True,
                          export_image_format="WEBP", export_yup=True)
k.data.calc_loop_triangles(); print("Dreiecke:", len(k.data.loop_triangles))
