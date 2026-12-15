"""NPC-Baukasten v4: baut NPCs aus Rezepten (Format wie fabrik/npc_baukasten_neu/rezepte_*.json) auf dem Körper und dem Skelett des Helden v4.
Körper = Heldenkörper (Kopf, Hände), Kleidung = Schalen aus der Körperoberfläche (fabrik/npc_baukasten_v4/bausteine.py), Frisur und Bart aus
fabrik/assets/helden.v4/{mann,frau}/frisuren_npc und mann/baerte_npc, Hautton = Hauttextur des Helden. Bewegungen ruhe und gehen laufen auf dem Heldenskelett.
Aufruf: blender -b -P npc_bau.py -- KONFIG.json AUSGABEORDNER [NAME ...]      (ohne NAME: alle Rezepte)
Ergebnis je NPC: npc.<name>.glb (volle Fassung, unkomprimiert; danach Meshopt) + npc.<name>.json. Umgebung: VORSCHAU=1 schreibt zusätzlich Bilder (<name>_0..3.png, Gehen)."""
import bpy, bmesh, sys, math, os, json, random
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bausteine import *
a = sys.argv[sys.argv.index("--") + 1:]; KONFIG, AUS = a[:2]; WAHL = a[2:]
WURZEL = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
K = json.load(open(KONFIG)); P = lambda p: os.path.join(WURZEL, p)
REZ = json.load(open(P(K["rezepte"])))
HAUT = ["hell", "mittel", "oliv", "braun", "dunkel", "dunkel"]
MOBIL = bool(os.environ.get("MOBIL"))   # MOBIL=1: schlankere Handy-Fassung (weniger Dreiecke, gröbere Röcke), Ausgabe nach AUSGABEORDNER/mobil
ZIEL = {"Helmet": 110, "UpperBody": 330, "LowerBody": 320, "Feet": 170} if MOBIL else {"Helmet": 250, "UpperBody": 850, "LowerBody": 800, "Feet": 400}; BUDGET = 1500 if MOBIL else 3500
HANDRATIO = 0.15 if MOBIL else 0.45; RSEG, RRING = (14, 5) if MOBIL else (24, 9); GROSS = 120 if MOBIL else 300
def dezimieren(ob, r):
    if r >= 0.97: return
    for q in bpy.data.objects: q.select_set(False)
    bpy.context.view_layer.objects.active = ob; ob.select_set(True); md = ob.modifiers.new("Dezimieren", "DECIMATE"); md.ratio = r
    bpy.ops.object.modifier_move_to_index(modifier="Dezimieren", index=0); bpy.ops.object.modifier_apply(modifier="Dezimieren")
def tris(ob): ob.data.calc_loop_triangles(); return len(ob.data.loop_triangles)

class Npc(Szene):
    """Szene mit Körper plus Hautschalen für nicht bedeckte Stellen; Schalen weich schattiert (wie die Rüstungen des Helden), nicht flächig kantig."""
    def schale(s, *a, glatt=True, **k): return super().schale(*a, glatt=glatt, **k)
    def haut(s, teil, pred, slot, name, dicke=0.002):
        return s.schale(teil, pred, dicke, slot, name, s.hautfarbe)
def holen(s, pfad, name):
    vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=P(pfad)); neu = [o for o in bpy.data.objects if o not in vor]
    ziel = [o for o in neu if o.type == "MESH" and o.name == name]
    if not ziel: raise SystemExit(f"{name} nicht in {pfad}")
    ziel = ziel[0]
    for o in neu:
        if o is not ziel: bpy.data.objects.remove(o)
    ziel.parent = s.arm
    for md in ziel.modifiers: md.object = s.arm
    return ziel

def kleiden(s, rez, mit_haar):
    t = {n: p for n, p in rez["teile"]}; ho = s.z_hueft; zh = s.z_hals; w = s.w; ST = {"farbe1": "#7a6a55", "farbe2": "#c8b890", "leder": "#5a3a22", "metall": "#b8b0a0"}
    F = lambda n, k: t[n].get(k, ST[k])
    rock_art = "rock" in t or "kleid" in t; oben = [n for n in ("hemd", "tunika", "kleid") if n in t]; kurz = "hemd_kurz" in t
    kopf_dick = 0.034 if mit_haar else 0.014
    s.haut("UpperBody", lambda c, g: g in ("Neck", "Head"), "UpperBody", "Haut_Hals")
    # --- Körper darunter (Haut), nur wo nichts bedeckt -------------------------------------------------------------------------------------------------
    if not oben and not kurz: s.haut("UpperBody", lambda c, g: g not in ("Neck", "Head"), "UpperBody", "Haut_Rumpf")
    elif kurz and not oben: s.haut("UpperBody", lambda c, g: g in ("LeftLowerArm", "RightLowerArm"), "UpperBody", "Haut_Arme")
    if "hose" not in t and not rock_art: s.haut("LowerBody", lambda c, g: c.z > 0.0, "LowerBody", "Haut_Beine")
    elif rock_art and "hose" not in t: s.haut("LowerBody", lambda c, g: c.z < 0.52, "LowerBody", "Haut_Waden")
    if "stiefel" not in t and "schuhe" not in t: s.haut("Feet", lambda c, g: True, "Feet", "Haut_Fuesse")
    elif "schuhe" in t and "hose" not in t: s.haut("LowerBody", lambda c, g: c.z < 0.34, "LowerBody", "Haut_Knoechel")
    # --- Unterkörper -----------------------------------------------------------------------------------------------------------------------------------
    if "hose" in t: hose(s, F("hose", "farbe1"), 0.30 if "stiefel" in t else 0.10)
    if "stiefel" in t: stiefel(s, F("stiefel", "leder"))
    if "schuhe" in t: s.schale("Feet", lambda c, g: True, 0.014, "Feet", "Schuhe", F("schuhe", "leder"))
    if "rock" in t:
        s.rock("LowerBody", "Rock", F("rock", "farbe1"), ho + 0.02, 0.15, 0.195, 0.255, ringe=RRING, seg=RSEG, glatt=True, kurve=1.4)
    # --- Oberkörper ------------------------------------------------------------------------------------------------------------------------------------
    if "hemd" in t: oberteil(s, F("hemd", "farbe1"), "Hemd", 0.016)
    if "hemd_kurz" in t: s.schale("UpperBody", lambda c, g: g not in ("Neck", "Head", "LeftLowerArm", "RightLowerArm"), 0.020, "UpperBody", "Hemd_kurz", F("hemd_kurz", "farbe1"))
    if "tunika" in t:
        oberteil(s, F("tunika", "farbe1"), "Tunika", 0.028); schoss(s, F("tunika", "farbe2"), 0.26, 1.10, 0.032)
    if "kleid" in t:
        p = t["kleid"]; kleid(s, p.get("farbe1", ST["farbe1"]), p.get("farbe1", ST["farbe1"]), p.get("farbe2", ST["farbe2"]), weit=0.255, ende=0.15, schuhe=False, glatt=True, kurve=1.4, r_oben=0.195)
    if "weste" in t: s.schale("UpperBody", lambda c, g: g not in ("Neck", "Head") and g not in ARME and ho + 0.0 < c.z < zh - 0.06, 0.042, "UpperBody", "Weste", F("weste", "farbe1"), schnitt=[("z", ho), ("z", zh - 0.06)])
    if "schuerze" in t:
        f = F("schuerze", "farbe1")
        if rock_art:
            rr = lambda z: 0.195 + 0.06 * (max(0.0, (ho + 0.02 - z) / (ho + 0.02 - 0.15)) ** 1.4)   # Radius des Rocks in Höhe z: die Schürze folgt ihm genau, 2,4 cm weiter außen
            s.rock("LowerBody", "Schuerze", f, ho + 0.02, 0.22, 0.195, rr(0.22), ringe=RRING, seg=RSEG, winkel=(215.0, 325.0), plus=0.024, glatt=True, kurve=1.4)
            s.schale("UpperBody", lambda c, g: c.y < -0.01 and ho - 0.02 < c.z < zh - 0.06 and abs(c.x) < 0.17 and g not in ARME, 0.040, "UpperBody", "Latz", f, schnitt=[("z", ho - 0.02), ("z", zh - 0.06), ("x", -0.17), ("x", 0.17)])
        else:
            s.schale("UpperBody", lambda c, g: c.y < -0.01 and ho - 0.02 < c.z < zh - 0.06 and abs(c.x) < 0.2 and g not in ARME, 0.046, "UpperBody", "Schuerze_oben", f, schnitt=[("z", ho - 0.02), ("z", zh - 0.06), ("x", -0.2), ("x", 0.2)])
            s.schale("LowerBody", lambda c, g: c.y < 0.0 and c.z > 0.50 and abs(c.x) < 0.2, 0.046, "LowerBody", "Schuerze_unten", f, schnitt=[("z", 0.50), ("x", -0.2), ("x", 0.2)])
    if "guertel" in t:
        guertel(s, F("guertel", "leder"), 0.046)
        loc, nor, idx, d = s.bvh["UpperBody"].find_nearest(Vector((0, -0.4, ho + 0.02))); bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0); [setattr(v, "co", Vector((v.co.x * 0.040, v.co.y * 0.012, v.co.z * 0.032)) + loc + Vector((0, -0.052, 0.0))) for v in bm.verts]
        s.fertig(bm, "UpperBody", "Schnalle", F("guertel", "metall"))
    if "armbaender" in t:
        for sg in ("Left", "Right"):
            hand = s.arm.data.bones[sg + "Hand"].head_local
            s.schale("UpperBody", lambda c, g, sg=sg, hand=hand: g == sg + "LowerArm" and (c - hand).length < 0.075, 0.040, "UpperBody", "Armband_" + sg, F("armbaender", "leder"))
    if "tasche" in t:
        loc, nor, idx, d = s.bvh["LowerBody"].find_nearest(Vector((0.4, 0.0, ho - 0.08))); bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0); [setattr(v, "co", Vector((v.co.x * 0.050, v.co.y * 0.115, v.co.z * 0.100)) + loc + Vector((0.040, 0.0, -0.02))) for v in bm.verts]
        s.fertig(bm, "LowerBody", "Tasche", F("tasche", "leder"))
    # --- Kopfbedeckung ---------------------------------------------------------------------------------------------------------------------------------
    if "hut" in t:
        s.hut("Helmet", "Hut", F("hut", "farbe1"), krempe=0.17, z0=s.z_kopf - 0.088, dicke=kopf_dick)
    if "kappe" in t: s.schale("Head", lambda c, g: c.z > s.z_kopf - 0.09 and c.y > -0.08, kopf_dick + 0.004, "Helmet", "Kappe", F("kappe", "farbe1"))
    if "kopftuch" in t: s.schale("Head", lambda c, g: c.z > zh + 0.10 and (c.y > -0.025 or c.z > s.z_kopf - 0.06), kopf_dick + 0.004, "Helmet", "Kopftuch", F("kopftuch", "farbe1"))


def kompaktes_bild(objekte, img, breite=512, rand=3):
    """Das Hautbild des Helden ist ein Atlas voller Kleidung. Der NPC braucht nur die Inseln von Kopf und Händen: sie werden in ein kleines Bild gleicher Pixeldichte umgepackt
    (UVs der Netze angepasst). Das Gesicht bleibt so scharf wie im 1024er Original, das Bild wird viel kleiner."""
    import numpy as np
    B, H0 = img.size; src = np.empty(B * H0 * 4, dtype=np.float32); img.pixels.foreach_get(src); src = src.reshape(H0, B, 4)
    elter = {}
    def find(k):
        while elter.setdefault(k, k) != k: elter[k] = elter[elter[k]]; k = elter[k]
        return k
    schluessel = lambda uv: (round(uv[0], 4), round(uv[1], 4))
    for o in objekte:
        uv = o.data.uv_layers.active.data
        for pg in o.data.polygons:
            ks = [schluessel(uv[l].uv) for l in pg.loop_indices]
            for k in ks[1:]: elter[find(k)] = find(ks[0])
    kasten = {}
    for k in list(elter):
        r = find(k); b = kasten.setdefault(r, [k[0], k[1], k[0], k[1]]); b[0] = min(b[0], k[0]); b[1] = min(b[1], k[1]); b[2] = max(b[2], k[0]); b[3] = max(b[3], k[1])
    rechtecke = []
    for r, (u0, v0, u1, v1) in kasten.items():
        x0 = max(0, int(math.floor(u0 * B)) - rand); x1 = min(B, int(math.ceil(u1 * B)) + rand); y0 = max(0, int(math.floor(v0 * H0)) - rand); y1 = min(H0, int(math.ceil(v1 * H0)) + rand); rechtecke.append((r, x0, y0, x1, y1))
    rechtecke.sort(key=lambda q: -(q[4] - q[2])); H = breite; dst = np.zeros((H, breite, 4), dtype=np.float32); dst[:, :, 3] = 1.0; dst[:, :, :3] = 0.6
    x = 0; y = 0; zeile = 0; platz = {}
    for r, x0, y0, x1, y1 in rechtecke:
        w, h = x1 - x0, y1 - y0
        if x + w > breite: x = 0; y += zeile; zeile = 0
        if y + h > H: raise SystemExit("kompaktes Bild zu klein: %d Inseln" % len(rechtecke))
        dst[y:y + h, x:x + w] = src[y0:y1, x0:x1]; platz[r] = (x0, y0, x, y); x += w; zeile = max(zeile, h)
    for o in objekte:
        uv = o.data.uv_layers.active.data
        for l in range(len(uv)):
            k = schluessel(uv[l].uv); x0, y0, nx, ny = platz[find(k)]; uv[l].uv = ((nx + uv[l].uv[0] * B - x0) / breite, (ny + uv[l].uv[1] * H0 - y0) / H)
    neu = bpy.data.images.new("Haut_kompakt", breite, H, alpha=False); neu.colorspace_settings.name = "sRGB"; neu.pixels.foreach_set(dst.ravel()); neu.update(); neu.pack()
    print("BILD", len(rechtecke), "Inseln in", breite, "px, belegt bis Zeile", y + zeile)
    return neu

def haarwahl(rez, name, kopfbedeckt):
    g = rez.get("koerper", "mann"); fr = rez.get("frisur", "kurz"); h = sum(map(ord, name))
    if kopfbedeckt and fr not in ("lang", "zopf"): fr = "glatze"
    if fr == "glatze": return None
    if g == "frau": return {"dutt": "Hair_Dutt", "kurz": "Hair_Kurz", "lang": "Hair_Lang", "zopf": "Hair_Zopf"}.get(fr)
    return {"kurz": ["Hair_Kurz", "Hair_Scheitel"][h % 2], "lang": "Hair_Lang", "zopf": "Hair_Zopf", "dutt": "Hair_Kranz"}.get(fr)

def bauen(name, rez):
    g = rez.get("koerper", "mann"); g = "frau" if g == "frau" else "mann"; s = Npc(P(K["koerper"][g]), g == "frau")
    ton = HAUT[min(5, int(rez.get("haut", 1)))]; s.hautfarbe = K["hautfarbe"][f"{g}.{ton}"]
    body = bpy.data.materials["Body"]
    for n in body.node_tree.nodes:
        if n.type == "TEX_IMAGE": n.image = kompaktes_bild([s.teile["Head"], s.teile["Hands"]], bpy.data.images.load(P(K["haut"][g].replace("{ton}", ton)), check_existing=True))
    kopfbedeckt = any(n in dict(rez["teile"]) for n in ("hut", "kappe", "kopftuch")); hw = haarwahl(rez, name, kopfbedeckt); bart = rez.get("bart") if g == "mann" else None
    kleiden(s, rez, bool(hw))
    haare = []; hf = rez.get("haarfarbe", "#4a3020")
    if hw: haare.append(holen(s, K["haare"][g], hw))
    if bart in ("voll", "schnurr"): haare.append(holen(s, K["haare"]["baerte"], "Beard_Vollbart" if bart == "voll" else "Beard_Schnurrbart"))
    for h_ in haare: h_.data.materials.clear(); h_.data.materials.append(s.mat("Haar", hf, 0.8))
    # Körper unter der Kleidung entfernen; Kopf und Hände bleiben (Hautbild), Hände vereinfacht
    for k in ("UpperBody", "LowerBody", "Feet"): bpy.data.objects.remove(s.teile[k])
    dezimieren(s.teile["Hands"], HANDRATIO)
    gesamt = lambda: sum(tris(o) for o in [s.teile["Head"], s.teile["Hands"]] + [x for l in s.objekte.values() for x in l] + haare)
    gross = lambda o: tris(o) > GROSS and not o.get("fest")
    for slot, liste in s.objekte.items():
        if not liste: continue
        n = sum(tris(o) for o in liste); r = min(1.0, ZIEL[slot] / max(1, n))
        if r < 0.97:
            for o in liste:
                if gross(o): dezimieren(o, r)
    if gesamt() > BUDGET:
        ueber = gesamt() / BUDGET
        for slot, liste in s.objekte.items():
            for o in liste:
                if gross(o): dezimieren(o, min(1.0, 1.0 / ueber * 0.97))
    alle = [s.teile["Head"], s.teile["Hands"]] + [x for l in s.objekte.values() for x in l] + haare
    for o in bpy.data.objects: o.select_set(False)
    for o in alle: o.select_set(True)
    bpy.context.view_layer.objects.active = alle[0]; bpy.ops.object.join(); ob = bpy.context.view_layer.objects.active; ob.name = "NPC_" + name; ob.data.name = ob.name
    dreiecke = tris(ob)
    # Bewegungen ruhe, gehen (die Körperdatei bringt eigene Meshy-Clips Idle/Run/Walk mit: weg)
    for ac in list(bpy.data.actions): bpy.data.actions.remove(ac)
    vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=P(K["bewegungen"][g]))
    for o in [o for o in bpy.data.objects if o not in vor]: bpy.data.objects.remove(o)
    s.arm.animation_data_create(); aktionen = {}
    for ac in list(bpy.data.actions):
        ac.use_fake_user = True; s.arm.animation_data.action = ac
        try: s.arm.animation_data.action_slot = ac.slots[0]
        except Exception: pass
        f0, f1 = [int(round(v)) for v in ac.frame_range]; aktionen[ac.name] = {"bilder": f1 - f0 + 1, "rate": 30, "schleife": True}
    datei = name if name.startswith("npc") else "npc." + name; AUSD = os.path.join(AUS, "mobil") if MOBIL else AUS; out = os.path.join(AUSD, datei + ".glb"); os.makedirs(AUSD, exist_ok=True)
    for o in bpy.data.objects: o.select_set(False)
    s.arm.select_set(True); ob.select_set(True); bpy.context.view_layer.objects.active = s.arm
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_animations=True, export_animation_mode="ACTIONS", export_force_sampling=True,
                              export_image_format="WEBP", export_optimize_animation_size=True, export_skins=True, export_yup=True)
    json.dump({"teile": {"koerper": {"art": "koerper", "platz": None, "bewegungen": []}}, "aktionen": aktionen, "hoehe": 1.7 if g == "frau" else 1.8, "dreiecke": dreiecke, "baukasten": "v4"},
              open(os.path.join(AUSD, datei + ".json"), "w"), indent=1, ensure_ascii=False)
    print("NPC", name, g, "Dreiecke", dreiecke, "Materialien", len(ob.data.materials))
    if os.environ.get("VORSCHAU"): vorschau(s, ob, os.path.join(AUS, "vorschau", datei))

def vorschau(s, ob, pfad):
    sc = bpy.context.scene; sc.render.fps = 30; sc.render.engine = "CYCLES"; sc.cycles.samples = 8; sc.cycles.use_denoising = True; sc.view_settings.view_transform = "AgX"
    w_ = bpy.data.worlds.new("w2"); sc.world = w_; w_.use_nodes = True; w_.node_tree.nodes["Background"].inputs[0].default_value = (0.8, 0.84, 0.88, 1)
    for L in [o for o in bpy.data.objects if o.type == "LIGHT"]: bpy.data.objects.remove(L)
    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(50), 0, math.radians(-35))); bpy.context.object.data.energy = 3.4
    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(60), 0, math.radians(160))); bpy.context.object.data.energy = 1.3
    s.arm.hide_render = True; bpy.ops.object.camera_add(); c = bpy.context.object; c.data.type = "ORTHO"; sc.camera = c; os.makedirs(os.path.dirname(pfad), exist_ok=True)
    ac = bpy.data.actions["gehen"]; s.arm.animation_data.action = ac
    try: s.arm.animation_data.action_slot = ac.slots[0]
    except Exception: pass
    f0, f1 = [int(round(v)) for v in ac.frame_range]
    def rend(name, rzg, frame):
        c.data.ortho_scale = 2.2; sc.render.resolution_x, sc.render.resolution_y = 260, 340; rz = math.radians(rzg); sc.frame_set(frame); bpy.context.view_layer.update()
        c.location = (math.sin(rz) * 10, -math.cos(rz) * 10, 0.92); c.rotation_euler = (math.radians(90), 0, rz); sc.render.filepath = name; bpy.ops.render.render(write_still=True)
    rend(pfad + "_0.png", 0, f0); rend(pfad + "_1.png", 35, f0 + (f1 - f0) // 5)
    if os.environ.get("VORSCHAU") != "2": rend(pfad + "_2.png", -90, f0 + (f1 - f0) * 2 // 5); rend(pfad + "_3.png", 180, f0 + (f1 - f0) * 3 // 5)

for name, rez in REZ.items():
    if WAHL and name not in WAHL: continue
    bauen(name, rez)
