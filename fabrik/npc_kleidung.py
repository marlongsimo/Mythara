"""NPC-Kleidungsbibliothek für das Heldenskelett (v4), nach dem Muster der Rüstungssets: je Set eine quelle.glb mit Skelett und den Teilen
Helmet_<E>, UpperBody_<E>, LowerBody_<E>, Hands_<E>, Feet_<E> (Frau: Endung _F). Die Teile entstehen als Schalen aus der Körperoberfläche des Helden.
Aufruf: blender -b -P npc_kleidung.py -- MANN.glb FRAU.glb AUSGABEORDNER [SET ...] ; Vorschau mit Umgebungsvariable VORSCHAU=GEHEN.glb"""
import bpy, bmesh, sys, math, os
from mathutils import Vector
from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index("--") + 1:]; MANN, FRAU, AUS = a[:3]; WAHL = a[3:]
def hexf(h): h = h.lstrip("#"); return tuple(pow(int(h[i:i + 2], 16) / 255.0, 2.2) for i in (0, 2, 4))
def smooth(x): x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)
class Szene:
    def __init__(s, pfad, weiblich):
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=pfad); s.w = weiblich
        s.arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
        for o in [o for o in bpy.data.objects if o.name.startswith("Icosphere")]: bpy.data.objects.remove(o)
        s.teile = {o.name.split("_")[-1] if not o.name.endswith("_F") else o.name.split("_")[-2]: o for o in bpy.data.objects if o.type == "MESH"}
        s.nm = {k: {vg.index: vg.name for vg in o.vertex_groups} for k, o in s.teile.items()}; dg = bpy.context.evaluated_depsgraph_get()
        s.bvh = {k: BVHTree.FromObject(o, dg) for k, o in s.teile.items()}; s.grp = [vg.name for vg in s.teile["UpperBody"].vertex_groups]
        ub = [v.co.z for v in s.teile["UpperBody"].data.vertices]; hd = [v.co.z for v in s.teile["Head"].data.vertices]; lb = [v.co.z for v in s.teile["LowerBody"].data.vertices]
        s.z_hueft = min(ub); s.z_hals = min(hd) + 0.03; s.z_kopf = max(hd); s.z_knoechel = min(lb); s.objekte = {"Helmet": [], "UpperBody": [], "LowerBody": [], "Hands": [], "Feet": []}
    def dom(s, teil, vi):
        v = s.teile[teil].data.vertices[vi]; return s.nm[teil][max(v.groups, key=lambda g: g.weight).group] if v.groups else None
    def mat(s, name, farbe, rau=0.9):
        m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (*hexf(farbe), 1); b.inputs["Roughness"].default_value = rau; return m
    def gewichte(s, ob, modus="koerper", z_rock=None):
        for g in s.grp: ob.vertex_groups.new(name=g)
        for v in ob.data.vertices:
            if modus == "umhang":
                t = smooth((s.z_hueft - v.co.z) / 0.35)
                for g, w in (("UpperChest", (1 - t) * 0.6), ("Chest", (1 - t) * 0.4), ("Hips", t)):
                    if w > 1e-3: ob.vertex_groups[g].add([v.index], w, "REPLACE")
                continue
            if modus == "rock":
                f = smooth((z_rock - 0.12 - v.co.z) / 0.5); sx = smooth((v.co.x + 0.07) / 0.14); u = smooth((0.55 - v.co.z) / 0.25)
                for g, w in (("Hips", 1 - f), ("LeftUpperLeg", f * sx * (1 - u)), ("RightUpperLeg", f * (1 - sx) * (1 - u)), ("LeftLowerLeg", f * sx * u), ("RightLowerLeg", f * (1 - sx) * u)):
                    if w > 1e-3: ob.vertex_groups[g].add([v.index], w, "REPLACE")
                continue
            teil = "Head" if v.co.z > s.z_hals + 0.02 else ("UpperBody" if v.co.z > s.z_hueft else "LowerBody")
            loc, nor, idx, d = s.bvh[teil].find_nearest(v.co); o = s.teile[teil]; pol = o.data.polygons[idx]; best = {}
            for vi in pol.vertices:
                for g in o.data.vertices[vi].groups: best[s.nm[teil][g.group]] = best.get(s.nm[teil][g.group], 0.0) + g.weight / len(pol.vertices)
            for gname, w in best.items():
                if w > 1e-3: ob.vertex_groups[gname].add([v.index], min(1.0, w), "REPLACE")
    def fertig(s, bm, slot, name, farbe, modus="koerper", z_rock=None, glatt=False):
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
        me.materials.append(s.mat(name, farbe)); s.gewichte(ob, modus, z_rock); ob.parent = s.arm; md = ob.modifiers.new("Armature", "ARMATURE"); md.object = s.arm
        for p in me.polygons: p.use_smooth = glatt
        s.objekte[slot].append(ob); return ob
    def schale(s, teil, pred, dicke, slot, name, farbe, ziehen=None, glatt=False):
        o = s.teile[teil]; bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table()
        dm = {v.index: s.dom(teil, v.index) for v in bm.verts}
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if not pred(f.calc_center_median(), dm[f.verts[0].index])], context="FACES"); bm.normal_update()
        rand = {v.index for e in bm.edges if e.is_boundary for v in e.verts}
        for v in bm.verts:
            v.co = v.co + v.normal * (dicke * (0.25 if v.index in rand else 1.0))                         # Rand liegt fast auf der Haut, keine Lücke zum Körper
            if ziehen: v.co = ziehen(v.co)
        return s.fertig(bm, slot, name, farbe, glatt=glatt)
    def band(s, ob, slot, name, farbe, abstand=0.035, dicke=0.004):
        """Saum-/Kragenband: die Flächen nahe dem offenen Rand der Schale, leicht abgesetzt, eigener Werkstoff."""
        bm = bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table(); rand = [v.co.copy() for e in bm.edges if e.is_boundary for v in e.verts]
        if not rand: bm.free(); return None
        keep = [f for f in bm.faces if min((f.calc_center_median() - r).length for r in rand) < abstand]
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f not in keep], context="FACES"); bm.normal_update()
        for v in bm.verts: v.co = v.co + v.normal * dicke
        for f in bm.faces: pass
        return s.fertig(bm, slot, name, farbe)
    def rock(s, slot, name, farbe, z_oben, z_unten, r_oben, r_unten, ringe=10, seg=24, winkel=(0.0, 360.0), plus=0.0, modus="rock"):
        bm = bmesh.new(); w0, w1 = winkel; ganz = w1 - w0 >= 359; n = seg if ganz else int(seg * (w1 - w0) / 360.0) + 1; reihen = []
        for ri in range(ringe + 1):
            t = ri / ringe; z = z_oben + (z_unten - z_oben) * t; r = r_oben + (r_unten - r_oben) * (t ** 0.85) + plus; reihe = []
            for k in range(n):
                ang = math.radians(w0 + (w1 - w0) * k / (n if ganz else n - 1)); reihe.append(bm.verts.new((math.cos(ang) * r, 0.02 + math.sin(ang) * r * 0.88, z)))
            reihen.append(reihe)
        for a_, b_ in zip(reihen[:-1], reihen[1:]):
            for i in (range(n) if ganz else range(n - 1)): bm.faces.new([a_[i], a_[(i + 1) % n], b_[(i + 1) % n], b_[i]])
        return s.fertig(bm, slot, name, farbe, modus, z_oben)
    def hut(s, slot, name, farbe, hoehe=0.10, krempe=0.17, z0=None, spitz=0.0):
        """Hut: Kappe über dem Kopf (aus den Kopfflächen) plus flache Krempe."""
        z0 = z0 or (s.z_kopf - 0.115)
        o = s.schale("Head", lambda c, g: c.z > z0 and c.y > -0.12, 0.012, slot, name + "_kappe", farbe)
        bm = bmesh.new(); mitte = Vector((0, 0.0, z0 + 0.012)); n = 18
        a_ = [bm.verts.new(mitte + Vector((math.cos(2 * math.pi * k / n) * 0.095, math.sin(2 * math.pi * k / n) * 0.10, 0))) for k in range(n)]
        b_ = [bm.verts.new(mitte + Vector((math.cos(2 * math.pi * k / n) * krempe, math.sin(2 * math.pi * k / n) * krempe * 1.02, -0.006))) for k in range(n)]
        for i in range(n): bm.faces.new([a_[i], a_[(i + 1) % n], b_[(i + 1) % n], b_[i]])
        s.fertig(bm, slot, name + "_krempe", farbe)
        return o
    def vorschau(s, ordner, gehen):
        import math as m
        sc = bpy.context.scene; sc.render.fps = 30; sc.render.engine = "CYCLES"; sc.cycles.samples = 14; sc.cycles.use_denoising = True; sc.view_settings.view_transform = "AgX"
        w_ = bpy.data.worlds.new("w2"); sc.world = w_; w_.use_nodes = True; w_.node_tree.nodes["Background"].inputs[0].default_value = (0.8, 0.84, 0.88, 1)
        bpy.ops.object.light_add(type="SUN", rotation=(m.radians(50), 0, m.radians(-35))); bpy.context.object.data.energy = 3.4
        bpy.ops.object.light_add(type="SUN", rotation=(m.radians(60), 0, m.radians(160))); bpy.context.object.data.energy = 1.3
        s.arm.hide_render = True; bpy.ops.object.camera_add(); c = bpy.context.object; c.data.type = "ORTHO"; sc.camera = c; os.makedirs(ordner, exist_ok=True)
        def rend(name, rzg):
            c.data.ortho_scale = 2.2; sc.render.resolution_x, sc.render.resolution_y = 300, 420; rz = m.radians(rzg)
            c.location = (m.sin(rz) * 10, -m.cos(rz) * 10, 0.92); c.rotation_euler = (m.radians(90), 0, rz); sc.render.filepath = name; bpy.ops.render.render(write_still=True)
        s.arm.animation_data_create(); s.arm.animation_data.action = None; sc.frame_set(1); bpy.context.view_layer.update()
        for k, rzg in enumerate((0, 35, -90, 180)): rend(os.path.join(ordner, f"ruhe{k}.png"), rzg)
        v0 = set(bpy.data.objects); n0 = set(bpy.data.actions); bpy.ops.import_scene.gltf(filepath=gehen)
        for o in [o for o in bpy.data.objects if o not in v0]: bpy.data.objects.remove(o)
        ac = [x for x in bpy.data.actions if x not in n0][0]; s.arm.animation_data.action = ac
        try: s.arm.animation_data.action_slot = ac.slots[0]
        except Exception: pass
        f0, f1 = [int(round(v)) for v in ac.frame_range]
        for i in range(4): sc.frame_set(f0 + int(round((f1 - f0) * (i + 0.5) / 4))); bpy.context.view_layer.update(); rend(os.path.join(ordner, f"gehen{i}.png"), -90)
    def speichern(s, ende, ordner, vorschau=None):
        """Teile je Slot zu einem Netz mit mehreren Werkstoffen verbinden, Körper löschen, als quelle.glb schreiben."""
        for k in ("UpperBody", "LowerBody", "Feet"): bpy.data.objects.remove(s.teile[k])
        if os.environ.get("VORSCHAU"): s.vorschau(ordner, os.environ["VORSCHAU"])
        for k in ("Head", "Hands"): bpy.data.objects.remove(s.teile[k])
        finale = []
        ZIEL = {"Helmet": 250, "UpperBody": 850, "LowerBody": 800, "Feet": 400, "Hands": 300}
        for slot, liste in s.objekte.items():
            if not liste: continue
            for o in liste: o.data.calc_loop_triangles()
            n = sum(len(o.data.loop_triangles) for o in liste); r = min(1.0, ZIEL[slot] / max(1, n)); print('SLOT', slot, 'vorher', n, 'Verhältnis', round(r, 2))
            if r < 0.97:
                for o in liste:
                    for q in bpy.data.objects: q.select_set(False)
                    bpy.context.view_layer.objects.active = o; o.select_set(True); md = o.modifiers.new("Dezimieren", "DECIMATE"); md.ratio = r
                    bpy.ops.object.modifier_move_to_index(modifier="Dezimieren", index=0); o.data.calc_loop_triangles(); v_ = len(o.data.loop_triangles); bpy.ops.object.modifier_apply(modifier="Dezimieren"); o.data.calc_loop_triangles(); print("  DEZ", o.name, v_, "->", len(o.data.loop_triangles), "Verhältnis", round(r, 2))
            for o in bpy.data.objects: o.select_set(False)
            for o in liste: o.select_set(True)
            bpy.context.view_layer.objects.active = liste[0]
            if len(liste) > 1: bpy.ops.object.join()
            ob = bpy.context.view_layer.objects.active; ob.name = f"{slot}_{ende}"; ob.data.name = ob.name; finale.append(ob)
        os.makedirs(ordner, exist_ok=True); pfad = os.path.join(ordner, "quelle.glb")
        for o in bpy.data.objects: o.select_set(False)
        s.arm.select_set(True)
        for o in finale: o.select_set(True)
        bpy.ops.export_scene.gltf(filepath=pfad, export_format="GLB", use_selection=True, export_animations=False, export_skins=True)
        for o in finale: o.data.calc_loop_triangles()
        return pfad, {o.name: len(o.data.loop_triangles) for o in finale}

ARME = ("LeftShoulder", "RightShoulder", "LeftUpperArm", "RightUpperArm", "LeftLowerArm", "RightLowerArm")
def aufweiten(oben, unten, faktor):
    def f(p):
        t = smooth((oben - p.z) / max(1e-6, oben - unten)); k = 1.0 + (faktor - 1.0) * t
        return Vector((p.x * k, 0.02 + (p.y - 0.02) * k, p.z))
    return f
def kopfteil(s): return {"Head": s.teile["Head"]}
def set_bauer(s, E):
    ho = s.z_hueft; zh = s.z_hals
    s.schale("LowerBody", lambda c, g: c.z > 0.30, 0.012, "LowerBody", "Hose", "#6b5a43")
    s.schale("LowerBody", lambda c, g: c.z > ho - 0.22, 0.030, "LowerBody", "Schoss", "#b9a47b", aufweiten(ho, ho - 0.22, 1.12))
    s.schale("LowerBody", lambda c, g: c.z < 0.34, 0.016, "Feet", "Stiefel_schaft", "#4a3224"); s.schale("Feet", lambda c, g: True, 0.014, "Feet", "Stiefel_fuss", "#4a3224")
    s.schale("UpperBody", lambda c, g: g not in ("Neck", "Head"), 0.018, "UpperBody", "Kittel", "#b9a47b")
    s.schale("UpperBody", lambda c, g: ho + 0.0 < c.z < ho + 0.06 and g in ("Hips", "Spine"), 0.030, "UpperBody", "Guertel", "#3b2a1c")
    s.schale("UpperBody", lambda c, g: c.y < -0.02 and ho + 0.03 < c.z < zh - 0.10 and abs(c.x) < 0.17, 0.028, "UpperBody", "Weste", "#6a4d30")
    s.hut("Helmet", "Strohhut", "#c9b36a", krempe=0.19)
def set_baeuerin(s, E):
    ho = s.z_hueft; zh = s.z_hals
    s.schale("UpperBody", lambda c, g: g not in ("Neck", "Head") and g not in ARME, 0.018, "UpperBody", "Mieder", "#8d6a4a")
    s.schale("UpperBody", lambda c, g: g in ARME, 0.024, "UpperBody", "Aermel", "#d8c9a6")
    s.rock("LowerBody", "Rock", "#7b5d3e", ho + 0.02, 0.12, 0.205, 0.33); s.rock("LowerBody", "Schuerze", "#c8b793", ho, 0.30, 0.215, 0.30, winkel=(215.0, 325.0), plus=0.022)
    s.schale("Feet", lambda c, g: True, 0.014, "Feet", "Schuhe", "#3e2c20")
    s.schale("Head", lambda c, g: c.z > zh + 0.10 and (c.y > -0.025 or c.z > s.z_kopf - 0.06), 0.012, "Helmet", "Haube", "#d8d2c0")
def set_handwerker(s, E):
    ho = s.z_hueft; zh = s.z_hals
    s.schale("LowerBody", lambda c, g: c.z > 0.30, 0.012, "LowerBody", "Hose", "#4e4a40")
    s.schale("LowerBody", lambda c, g: c.z < 0.34, 0.016, "Feet", "Stiefel_schaft", "#33261c"); s.schale("Feet", lambda c, g: True, 0.014, "Feet", "Stiefel_fuss", "#33261c")
    s.schale("UpperBody", lambda c, g: g not in ("Neck", "Head"), 0.018, "UpperBody", "Hemd", "#c8b896")
    s.schale("UpperBody", lambda c, g: c.y < -0.01 and ho - 0.02 < c.z < zh - 0.06 and abs(c.x) < 0.2, 0.030, "UpperBody", "Schuerze_oben", "#7a5a3a")
    s.schale("LowerBody", lambda c, g: c.y < 0.0 and c.z > 0.50 and abs(c.x) < 0.2, 0.030, "LowerBody", "Schuerze_unten", "#7a5a3a")
    s.schale("Head", lambda c, g: c.z > s.z_kopf - 0.11 and c.y > -0.08, 0.014, "Helmet", "Muetze", "#5a4a3a")
def set_moench(s, E):
    ho = s.z_hueft; zh = s.z_hals
    s.schale("UpperBody", lambda c, g: g not in ("Neck", "Head"), 0.026, "UpperBody", "Kutte_oben", "#6b5a43")
    s.schale("UpperBody", lambda c, g: ho - 0.01 < c.z < ho + 0.05 and g in ("Hips", "Spine"), 0.036, "UpperBody", "Strick", "#cdbf9a")
    s.rock("LowerBody", "Kutte_unten", "#6b5a43", ho + 0.02, 0.10, 0.205, 0.27)
    s.schale("Feet", lambda c, g: True, 0.014, "Feet", "Sandalen", "#4a3a2a")
    s.schale("Head", lambda c, g: c.z > zh + 0.03 and (c.y > -0.02 or c.z > s.z_kopf - 0.08), 0.030, "Helmet", "Kapuze", "#6b5a43")
def set_buerger(s, E):
    ho = s.z_hueft; zh = s.z_hals
    s.schale("UpperBody", lambda c, g: g not in ("Neck", "Head"), 0.020, "UpperBody", "Wams", "#3f4a5a")
    s.schale("UpperBody", lambda c, g: ho - 0.01 < c.z < ho + 0.05 and g in ("Hips", "Spine"), 0.032, "UpperBody", "Guertel", "#2e2218")
    s.schale("UpperBody", lambda c, g: zh - 0.07 < c.z < zh + 0.02, 0.026, "UpperBody", "Kragen", "#d8d2c0")
    s.schale("LowerBody", lambda c, g: c.z > 0.20, 0.012, "LowerBody", "Hose", "#4a3a2a"); s.schale("LowerBody", lambda c, g: c.z > ho - 0.14, 0.026, "LowerBody", "Schoss", "#3f4a5a", aufweiten(ho, ho - 0.14, 1.10))
    s.schale("Feet", lambda c, g: True, 0.014, "Feet", "Schuhe", "#2e2218"); s.schale("LowerBody", lambda c, g: c.z < 0.22, 0.014, "Feet", "Strumpf", "#8a7a68")
    s.schale("Head", lambda c, g: c.z > s.z_kopf - 0.10 and c.y > -0.07, 0.016, "Helmet", "Barett", "#7a2f2a")

def umhang(s, farbe, laenge, name="Umhang", slot="UpperBody", r_oben=0.165, r_unten=0.25):
    return s.rock(slot, name, farbe, s.z_hals - 0.01, s.z_hals - 0.01 - laenge, r_oben, r_unten, ringe=10, seg=26, winkel=(20.0, 160.0), plus=0.016, modus="umhang")
def stiefel(s, farbe, hoch=0.34):
    s.schale("LowerBody", lambda c, g: c.z < hoch, 0.016, "Feet", "Stiefel_schaft", farbe); s.schale("Feet", lambda c, g: True, 0.014, "Feet", "Stiefel_fuss", farbe)
def hose(s, farbe, ab=0.30):
    s.schale("LowerBody", lambda c, g: c.z > ab, 0.012, "LowerBody", "Hose", farbe)
def oberteil(s, farbe, name="Wams", dicke=0.020, ohne_arme=False):
    s.schale("UpperBody", lambda c, g: g not in ("Neck", "Head") and not (ohne_arme and g in ARME), dicke, "UpperBody", name, farbe)
def guertel(s, farbe, dicke=0.032):
    s.schale("UpperBody", lambda c, g: s.z_hueft - 0.01 < c.z < s.z_hueft + 0.05 and g in ("Hips", "Spine"), dicke, "UpperBody", "Guertel", farbe)
def schoss(s, farbe, laenge=0.20, auf=1.12, dicke=0.030):
    ho = s.z_hueft; s.schale("LowerBody", lambda c, g: c.z > ho - laenge, dicke, "LowerBody", "Schoss", farbe, aufweiten(ho, ho - laenge, auf))
def kleid(s, rock_farbe, mieder_farbe, aermel_farbe, weit=0.36, ende=0.12):
    ho = s.z_hueft
    s.schale("UpperBody", lambda c, g: g not in ("Neck", "Head") and g not in ARME, 0.018, "UpperBody", "Mieder", mieder_farbe)
    s.schale("UpperBody", lambda c, g: g in ARME, 0.024, "UpperBody", "Aermel", aermel_farbe)
    s.rock("LowerBody", "Rock", rock_farbe, ho + 0.02, ende, 0.205, weit); s.schale("Feet", lambda c, g: True, 0.014, "Feet", "Schuhe", "#2e2218")
def set_fischer(s, E):
    oberteil(s, "#4d5a66", "Pullover", 0.026); guertel(s, "#2e2a24"); hose(s, "#3a3d40", 0.40); stiefel(s, "#5a4a32", 0.46)
    s.schale("Head", lambda c, g: c.z > s.z_kopf - 0.10 and c.y > -0.06, 0.020, "Helmet", "Muetze", "#7a3b2e")
def set_jaeger(s, E):
    oberteil(s, "#53613a", "Wams", 0.022); guertel(s, "#3b2a1c"); schoss(s, "#53613a", 0.16, 1.10); hose(s, "#5a4a38"); stiefel(s, "#3b2a1c", 0.38)
    umhang(s, "#3f4a2e", 0.55, r_unten=0.23); s.hut("Helmet", "Filzhut", "#4a4a36", krempe=0.15)
def set_wache(s, E):
    ho = s.z_hueft; zh = s.z_hals
    oberteil(s, "#8a2f2a", "Gambeson", 0.022); guertel(s, "#2e2218", 0.034); schoss(s, "#8a2f2a", 0.14, 1.12); hose(s, "#3a3830"); stiefel(s, "#2e2218", 0.40)
    s.schale("UpperBody", lambda c, g: ho + 0.05 < c.z < zh - 0.06 and abs(c.x) < 0.16, 0.036, "UpperBody", "Brustplatte", "#8a8f93")
    s.schale("UpperBody", lambda c, g: abs(c.x) > 0.13 and zh - 0.13 < c.z < zh - 0.01, 0.046, "UpperBody", "Schulterstuecke", "#8a8f93")
    s.schale("Head", lambda c, g: c.z > s.z_kopf - 0.13 and c.y > -0.09, 0.022, "Helmet", "Eisenhut", "#8a8f93")
def set_adel(s, E):
    if s.w:
        kleid(s, "#2f3f6b", "#2f3f6b", "#c9a84a", weit=0.37); s.schale("UpperBody", lambda c, g: s.z_hals - 0.06 < c.z < s.z_hals + 0.02, 0.026, "UpperBody", "Kragen", "#c9a84a")
        s.schale("Head", lambda c, g: c.z > s.z_kopf - 0.07 and c.y > -0.05, 0.016, "Helmet", "Haube", "#c9a84a")
    else:
        oberteil(s, "#5a2a50", "Samtwams", 0.022); guertel(s, "#c9a84a", 0.034); schoss(s, "#5a2a50", 0.16, 1.12); hose(s, "#2a2230"); stiefel(s, "#1e1a1a", 0.40)
        s.schale("UpperBody", lambda c, g: s.z_hals - 0.06 < c.z < s.z_hals + 0.02, 0.028, "UpperBody", "Kragen", "#c9a84a"); umhang(s, "#3b1a3a", 0.75, r_unten=0.27)
        s.schale("Head", lambda c, g: c.z > s.z_kopf - 0.10 and c.y > -0.07, 0.016, "Helmet", "Barett", "#c9a84a")
def set_haendler(s, E):
    if s.w:
        kleid(s, "#5a6b4a", "#3f4a2e", "#d8c9a6", weit=0.33); umhang(s, "#6a4d30", 0.60, name="Schultertuch", r_unten=0.24)
        s.schale("Head", lambda c, g: c.z > s.z_zopf_dummy if False else c.z > s.z_kopf - 0.10 and c.y > -0.05, 0.016, "Helmet", "Tuch", "#d8d2c0")
    else:
        oberteil(s, "#b9a47b", "Hemd", 0.018); s.schale("UpperBody", lambda c, g: c.y < -0.02 and s.z_hueft + 0.03 < c.z < s.z_hals - 0.10 and abs(c.x) < 0.17, 0.030, "UpperBody", "Weste", "#3f4a2e")
        guertel(s, "#3b2a1c"); schoss(s, "#b9a47b", 0.14, 1.10); hose(s, "#4a3a2a"); stiefel(s, "#33261c", 0.36); umhang(s, "#5a4a2a", 0.70, r_unten=0.26)
        s.hut("Helmet", "Filzhut", "#3f3a2a", krempe=0.17)
def set_gelehrter(s, E):
    ho = s.z_hueft
    s.schale("UpperBody", lambda c, g: g not in ("Neck", "Head"), 0.028, "UpperBody", "Robe_oben", "#2f3a5a")
    s.schale("UpperBody", lambda c, g: s.z_hals - 0.06 < c.z < s.z_hals + 0.02, 0.034, "UpperBody", "Kragen", "#d8d2c0"); guertel(s, "#6a4d30", 0.038)
    s.rock("LowerBody", "Robe_unten", "#2f3a5a", ho + 0.02, 0.10, 0.205, 0.28); s.schale("Feet", lambda c, g: True, 0.014, "Feet", "Schuhe", "#2e2218")
    s.schale("Head", lambda c, g: c.z > s.z_kopf - 0.09 and c.y > -0.06, 0.018, "Helmet", "Gelehrtenkappe", "#2a2a3a")
def set_hirte(s, E):
    oberteil(s, "#8a6a4a", "Hemd", 0.018); s.schale("UpperBody", lambda c, g: s.z_hueft + 0.02 < c.z < s.z_hals - 0.05 and abs(c.x) < 0.19, 0.046, "UpperBody", "Fellweste", "#bfae8e")
    guertel(s, "#3b2a1c"); hose(s, "#5a5a48"); stiefel(s, "#4a3224", 0.40); s.hut("Helmet", "Hirtenhut", "#c9b36a", krempe=0.21)
def set_priester(s, E):
    ho = s.z_hueft
    s.schale("UpperBody", lambda c, g: g not in ("Neck", "Head"), 0.026, "UpperBody", "Albe_oben", "#e0dccb")
    s.schale("UpperBody", lambda c, g: c.y < -0.02 and ho < c.z < s.z_hals and abs(c.x) < 0.055 and g not in ARME, 0.040, "UpperBody", "Stola", "#7a2f2a")
    s.schale("UpperBody", lambda c, g: s.z_hals - 0.06 < c.z < s.z_hals + 0.02, 0.034, "UpperBody", "Kragen", "#e0dccb"); guertel(s, "#c9a84a", 0.036)
    s.rock("LowerBody", "Albe_unten", "#e0dccb", ho + 0.02, 0.10, 0.205, 0.30); s.schale("Feet", lambda c, g: True, 0.014, "Feet", "Schuhe", "#3e2c20")
    s.schale("Head", lambda c, g: c.z > s.z_kopf - 0.07 and c.y > -0.04, 0.016, "Helmet", "Kappe", "#7a2f2a")
SETS = {"Bauer": (set_bauer, "mann"), "Baeuerin": (set_baeuerin, "frau"), "Handwerker": (set_handwerker, "beide"), "Moench": (set_moench, "beide"), "Buerger": (set_buerger, "beide"), "Fischer": (set_fischer, "beide"), "Jaeger": (set_jaeger, "beide"), "Wache": (set_wache, "beide"), "Adel": (set_adel, "beide"), "Haendler": (set_haendler, "beide"), "Gelehrter": (set_gelehrter, "beide"), "Hirte": (set_hirte, "beide"), "Priester": (set_priester, "beide")}
ERGEBNIS = {}
for name, (fn, fuer) in SETS.items():
    if WAHL and name not in WAHL: continue
    for g, pfad in (("mann", MANN), ("frau", FRAU)):
        if fuer not in ("beide", g): continue
        sz = Szene(pfad, g == "frau"); fn(sz, name); ende = name + ("_F" if g == "frau" else "")
        out, zahlen = sz.speichern(ende, os.path.join(AUS, g, name.lower()))
        ERGEBNIS[f"{g}/{name}"] = zahlen; print("SET", g, name, zahlen, "Summe", sum(zahlen.values()))
