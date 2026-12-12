"""NPC-Frisuren und Bärte für das Heldenskelett (v4): Kappe aus der Kopfoberfläche plus kegelige Strähnen. Haar grau (mit Haarfarbe zu multiplizieren), doppelseitig.
Aufruf: blender -b -P npc_frisuren.py -- KOERPER.glb AUSGABE_ORDNER GESCHLECHT(mann|frau)  [VORSCHAU=1 für Bilder]"""
import bpy, bmesh, sys, math, random, os
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index("--") + 1:]; KOERPER, AUS, GESCH = a[:3]; W = GESCH == "frau"
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=KOERPER)
arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
for o in [o for o in bpy.data.objects if o.name.startswith("Icosphere")]: bpy.data.objects.remove(o)
teile = {o.name.split("_")[-1]: o for o in bpy.data.objects if o.type == "MESH"}; kopf = teile["Head"]; ober = teile["UpperBody"]
ZK = max(v.co.z for v in kopf.data.vertices); EAR_Z = ZK - (0.100 if W else 0.115); EAR_X = 0.072; NASE_Z = ZK - 0.140
def smooth(x): x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)
def bvh_von(o): return BVHTree.FromPolygons([o.matrix_world @ v.co for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons])
BH, BK = bvh_von(kopf), bvh_von(ober)
KV = [kopf.matrix_world @ v.co for v in kopf.data.vertices]; KN = [(kopf.matrix_world.to_3x3() @ v.normal).normalized() for v in kopf.data.vertices]
mat = bpy.data.materials.new("Haar"); mat.use_nodes = True; B = mat.node_tree.nodes["Principled BSDF"]; B.inputs["Base Color"].default_value = (0.58, 0.58, 0.58, 1); B.inputs["Roughness"].default_value = 0.8; mat.use_backface_culling = False
def ohr(x, y, z, zu=1.0):
    for sg in (-1, 1):
        if ((x - sg * EAR_X) / (0.06 * zu)) ** 2 + ((y - 0.012) / (0.038 * zu)) ** 2 + ((z - EAR_Z) / (0.056 * zu)) ** 2 < 1.0: return True
    return False
def kappe(maske, abstand=0.006):
    src = bmesh.new(); src.from_mesh(kopf.data); src.faces.ensure_lookup_table(); bm = bmesh.new(); vm = {}
    for f in src.faces:
        c = kopf.matrix_world @ f.calc_center_median()
        if not maske(c.x, c.y, c.z) or ohr(c.x, c.y, c.z): continue
        vs = []
        for v in f.verts:
            if v.index not in vm: vm[v.index] = bm.verts.new(KV[v.index] + KN[v.index] * abstand)
            vs.append(vm[v.index])
        try: bm.faces.new(vs)
        except ValueError: pass
    src.free(); bmesh.ops.triangulate(bm, faces=bm.faces); return bm
def nahe(p): return BH.find_nearest(p)
def aus(p, fr=0.006):
    for bvh, f in ((BH, fr), (BK, 0.012)):
        loc, nor, idx, d = bvh.find_nearest(p)
        if loc is None: continue
        s_ = (p - loc).dot(nor)
        if s_ < f and d < 0.05: p = p + nor * (f - s_)
    return p
def straehne(bm, p0, richtung, laenge, breite, schwer=0.0, kurve=0.35, dicke=0.45, anl=0.0):
    loc, n0, idx, d = nahe(p0); n0 = n0 if loc is not None else Vector((0, 0, 1)); dirn = Vector(richtung).normalized(); pts = [p0 - n0 * 0.003]; sl = laenge / 3.0
    for k in range(3):
        g = Vector((0, 0, -1)) * schwer; dirn = (dirn * (1 - kurve) + g.normalized() * kurve if g.length > 1e-6 else dirn).normalized(); pn = pts[-1] + dirn * sl
        if anl > 0:
            lo, no, ix, d2 = BH.find_nearest(pn)
            if lo is not None and d2 < 0.05: pn = pn * (1 - anl) + (lo + no * (0.008 + 0.004 * k)) * anl
        pts.append(aus(pn))
    ringe = []
    for k in range(3):
        t = (pts[k + 1] - pts[k]).normalized(); lo, nk, ix_, dd = nahe(pts[k]); nk = nk if lo is not None else Vector((0, 0, 1)); w = t.cross(nk); w = w.normalized() if w.length > 1e-5 else Vector((1, 0, 0))
        br = breite * (1.0 - 0.32 * k); th = br * dicke; top = (nk * 0.6 + Vector((0, 0, 1)) * 0.4).normalized()
        ringe.append([bm.verts.new(pts[k] - w * br), bm.verts.new(pts[k] + w * br), bm.verts.new(pts[k] + top * th)])
    sp = bm.verts.new(pts[3])
    for k in range(2):
        for i in range(3): j = (i + 1) % 3; bm.faces.new([ringe[k][i], ringe[k][j], ringe[k + 1][j], ringe[k + 1][i]])
    for i in range(3): bm.faces.new([ringe[2][i], ringe[2][(i + 1) % 3], sp])
def punkte(kap, filt, n, R):
    fl = [f for f in kap.faces if filt(f.calc_center_median())]; R.shuffle(fl)
    if not fl: return []
    out = []
    for i in range(n):
        f = fl[i % len(fl)]; a_, b_, c_ = [v.co for v in f.verts]; r1, r2 = R.random(), R.random()
        if r1 + r2 > 1: r1, r2 = 1 - r1, 1 - r2
        out.append(a_ + (b_ - a_) * r1 + (c_ - a_) * r2)
    return out
def objekt(name, bm, parent_arm=True, lang=False):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    ob.vertex_groups.new(name="Head"); ob.vertex_groups.new(name="UpperChest")
    for v in me.vertices:
        t = smooth((v.co.z - (ZK - 0.32)) / 0.12) if lang else 1.0; ob.vertex_groups["Head"].add([v.index], t, "REPLACE")
        if t < 1: ob.vertex_groups["UpperChest"].add([v.index], 1 - t, "REPLACE")
    for p in me.polygons: p.use_smooth = True
    me.materials.append(mat); ob.parent = arm; md = ob.modifiers.new("Armature", "ARMATURE"); md.object = arm; return ob
def mask_hut(nacken=0.12, stirn=0.048, schlaefe=0.10):
    def m(x, y, z):
        if y < -0.04: z0 = ZK - stirn - 0.022 * min(1.0, abs(x) / 0.07)
        elif y < 0.0: z0 = ZK - schlaefe if abs(x) > 0.05 else ZK - stirn - 0.01
        elif y < 0.045: z0 = ZK - 0.058
        else: z0 = ZK - 0.058 - (nacken - 0.058) * min(1.0, (y - 0.045) / 0.025)
        return z >= z0
    return m
KOPFMITTE_Y = 0.0
# --- Frisuren --------------------------------------------------------------------------------------------------------------------------------------------------
def f_kurz(R):
    kap = kappe(mask_hut(0.12)); bm = kap.copy()
    for p in punkte(kap, lambda c: c.z > ZK - 0.03, 12, R): straehne(bm, p, (R.uniform(-0.4, 0.4), R.uniform(0.2, 0.6), 0.8), R.uniform(0.025, 0.04), R.uniform(0.014, 0.018))
    for p in punkte(kap, lambda c: c.y < -0.05 and c.z > ZK - 0.07, 6, R): straehne(bm, p, (R.uniform(-0.4, 0.4), 0.6, 0.3), R.uniform(0.03, 0.04), 0.014, anl=0.5)
    return bm, False
def f_scheitel(R):
    kap = kappe(mask_hut(0.12)); bm = kap.copy()
    for p in punkte(kap, lambda c: c.z > ZK - 0.06 and c.x > -0.01, 10, R): straehne(bm, p, (1.0, 0.2, -0.1), R.uniform(0.05, 0.07), 0.018, 0.5, 0.5, anl=0.8)
    for p in punkte(kap, lambda c: c.z > ZK - 0.06 and c.x < 0.01, 6, R): straehne(bm, p, (-1.0, 0.3, -0.1), R.uniform(0.04, 0.05), 0.016, 0.5, 0.5, anl=0.8)
    return bm, False
def f_kranz(R):
    kap = kappe(lambda x, y, z: z < ZK - 0.085 and y > 0.025 and z > ZK - 0.17); bm = kap.copy()
    for p in punkte(kap, lambda c: c.y > 0.05 and c.z < ZK - 0.10, 8, R): straehne(bm, p, (R.uniform(-0.3, 0.3), 0.3, -0.9), R.uniform(0.04, 0.07), 0.018, 0.9, 0.5)
    return bm, False
def f_wuschel(R):
    kap = kappe(mask_hut(0.13)); bm = kap.copy()
    for p in punkte(kap, lambda c: True, 20, R):
        d = (R.uniform(-0.8, 0.8), R.uniform(-0.2, 0.8), R.uniform(0.2, 0.9)); straehne(bm, p, d, R.uniform(0.04, 0.07), R.uniform(0.016, 0.022), 0.2)
    return bm, False
def f_lang(R):
    kap = kappe(mask_hut(0.16)); bm = kap.copy()
    for p in punkte(kap, lambda c: c.y > 0.03 and c.z < ZK - 0.09, 14, R): straehne(bm, p, (R.uniform(-0.4, 0.4) + (0.4 if p.x > 0 else -0.4), 0.2, -0.9), R.uniform(0.15, 0.22), R.uniform(0.022, 0.028), 1.1, 0.55, 0.5)
    for p in punkte(kap, lambda c: c.y < 0.0 and abs(c.x) > 0.045 and c.z < ZK - 0.07, 4, R): straehne(bm, p, ((0.5 if p.x > 0 else -0.5), 0.25, -0.8), R.uniform(0.10, 0.14), 0.018, 1.0, 0.5, 0.5)
    return bm, True
def f_zopf(R):
    kap = kappe(mask_hut(0.12)); bm = kap.copy(); anker = Vector((0.0, 0.075, ZK - 0.05))
    for i in range(7): s = R.uniform(-0.012, 0.012); straehne(bm, anker + Vector((s, 0, R.uniform(-0.01, 0.01))), (s * 8, 0.6, 0.0), R.uniform(0.16, 0.22), R.uniform(0.020, 0.026), 1.4, 0.5, 0.5)
    for p in punkte(kap, lambda c: c.y < -0.05 and c.z > ZK - 0.07, 5, R): straehne(bm, p, (R.uniform(-0.5, 0.5), 0.7, 0.2), R.uniform(0.03, 0.05), 0.015, anl=0.6)
    return bm, True
def f_buerste(R): return kappe(mask_hut(0.11, 0.05, 0.10), 0.005), False
# weiblich
def f_dutt(R):
    kap = kappe(mask_hut(0.12)); bm = kap.copy(); c = Vector((0, 0.07, ZK - 0.03))
    ico = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.045); [setattr(v, "co", v.co * Vector((1, 0.9, 0.8)) + c) for v in ico["verts"]]
    return bm, False
def f_zopf_f(R):
    kap = kappe(mask_hut(0.12)); bm = kap.copy(); anker = Vector((0.0, 0.085, ZK - 0.07))
    for i in range(5): s = R.uniform(-0.01, 0.01); straehne(bm, anker + Vector((s, 0, 0)), (s * 6, 0.25, -0.9), R.uniform(0.20, 0.27), R.uniform(0.022, 0.028), 1.3, 0.5, 0.5)
    return bm, True
def f_seitenzopf(R):
    kap = kappe(mask_hut(0.12)); bm = kap.copy(); anker = Vector((0.065, 0.02, ZK - 0.09))
    for i in range(5): s = R.uniform(-0.008, 0.008); straehne(bm, anker + Vector((s, 0, 0)), (0.2, -0.3, -0.9), R.uniform(0.17, 0.22), R.uniform(0.020, 0.026), 1.2, 0.5, 0.5)
    return bm, True
def f_bob(R):
    kap = kappe(mask_hut(0.15)); bm = kap.copy()
    for p in punkte(kap, lambda c: c.z < ZK - 0.07, 14, R):
        side = 1.0 if p.x > 0 else -1.0; straehne(bm, p, (side * 0.5 * (1 if abs(p.x) > 0.04 else 0.2), 0.35 if p.y > 0.0 else -0.1, -0.9), R.uniform(0.09, 0.12), R.uniform(0.022, 0.028), 1.0, 0.5, 0.5, 0.4)
    return bm, False
def f_lang_f(R):
    kap = kappe(mask_hut(0.16)); bm = kap.copy()
    for p in punkte(kap, lambda c: c.y > 0.02 and c.z < ZK - 0.08, 15, R): straehne(bm, p, (R.uniform(-0.4, 0.4) + (0.4 if p.x > 0 else -0.4), 0.2, -0.9), R.uniform(0.17, 0.25), R.uniform(0.022, 0.028), 1.1, 0.55, 0.5)
    for p in punkte(kap, lambda c: c.y < 0.0 and abs(c.x) > 0.045 and c.z < ZK - 0.07, 4, R): straehne(bm, p, ((0.5 if p.x > 0 else -0.5), 0.25, -0.8), R.uniform(0.11, 0.15), 0.018, 1.0, 0.5, 0.5)
    return bm, True
def f_kurz_f(R):
    kap = kappe(mask_hut(0.13)); bm = kap.copy()
    for p in punkte(kap, lambda c: c.z < ZK - 0.07, 10, R): straehne(bm, p, ((0.6 if p.x > 0 else -0.6), 0.3, -0.8), R.uniform(0.05, 0.075), 0.02, 0.9, 0.5, 0.5, 0.5)
    return bm, False
def f_kranzzopf(R):
    kap = kappe(mask_hut(0.12)); bm = kap.copy(); n = 14; ring = []
    for ri, (rad, dz) in enumerate(((0.092, 0.0), (0.090, 0.012))):
        pass
    za = ZK - 0.04
    for k in range(n):
        ang = 2 * math.pi * k / n; p0 = Vector((math.cos(ang) * 0.088, 0.02 + math.sin(ang) * 0.088, za)); straehne(bm, p0, (-math.sin(ang), math.cos(ang), 0.0), 0.07, 0.020, 0.0, 0.4, 0.6, 0.6)
    return bm, False
# Bärte (nur Mann)
def b_vollbart(R, lang=0.0):
    k = kappe(lambda x, y, z: y < -0.02 and ZK - 0.205 < z < ZK - 0.135 and abs(x) < 0.085, 0.010); bm = k.copy()
    for p in punkte(k, lambda c: c.z < ZK - 0.17, 8, R): straehne(bm, p, (R.uniform(-0.2, 0.2), -0.3, -0.9), lang, 0.022, 0.8, 0.5) if lang else None
    return bm, False
def b_spitz(R):
    k = kappe(lambda x, y, z: y < -0.04 and ZK - 0.205 < z < ZK - 0.165 and abs(x) < 0.03, 0.010); bm = k.copy()
    for p in punkte(k, lambda c: True, 4, R): straehne(bm, p, (0, -0.3, -0.95), R.uniform(0.04, 0.06), 0.014, 0.9, 0.5)
    return bm, False
def b_schnurr(R):
    k = kappe(lambda x, y, z: y < -0.06 and ZK - 0.158 < z < ZK - 0.140 and abs(x) < 0.04, 0.010); return k, False
def b_backen(R):
    k = kappe(lambda x, y, z: abs(x) > 0.04 and ZK - 0.205 < z < ZK - 0.10 and -0.07 < y < 0.03 and not ohr(x, y, z, 1.2), 0.012); return k, False
if W: STILE = {"Dutt": f_dutt, "Zopf": f_zopf_f, "Seitenzopf": f_seitenzopf, "Bob": f_bob, "Lang": f_lang_f, "Kurz": f_kurz_f, "Haarkranz": f_kranzzopf}; BAERTE = {}
else: STILE = {"Kurz": f_kurz, "Scheitel": f_scheitel, "Kranz": f_kranz, "Wuschel": f_wuschel, "Lang": f_lang, "Zopf": f_zopf, "Buerste": f_buerste}; BAERTE = {"Schnurrbart": b_schnurr, "Spitzbart": b_spitz, "Vollbart": lambda R: b_vollbart(R, 0.0), "Vollbart_lang": lambda R: b_vollbart(R, 0.16), "Backenbart": b_backen}
def bauen(liste, praefix):
    objs = []
    for name, fn in liste.items():
        R = random.Random(sum(map(ord, name))); bm, lang = fn(R); ob = objekt(f"{praefix}_{name}", bm, lang=lang); ob.data.calc_loop_triangles(); objs.append(ob); print("N", praefix, name, len(ob.data.loop_triangles))
    return objs
def export(objs, pfad):
    os.makedirs(os.path.dirname(pfad), exist_ok=True)
    for o in bpy.data.objects: o.select_set(False)
    arm.select_set(True)
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=pfad, export_format="GLB", use_selection=True, export_animations=False, export_skins=True)
haare = bauen(STILE, "Hair"); baerte = bauen(BAERTE, "Beard")
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(AUS, GESCH + "_frisuren.blend"))
if os.environ.get("VORSCHAU"):
    s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.samples = 14; s.cycles.use_denoising = True; s.view_settings.view_transform = "AgX"
    w_ = bpy.data.worlds.new("w2"); s.world = w_; w_.use_nodes = True; w_.node_tree.nodes["Background"].inputs[0].default_value = (0.8, 0.84, 0.88, 1)
    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(50), 0, math.radians(-35))); bpy.context.object.data.energy = 3.4
    bpy.ops.object.light_add(type="SUN", rotation=(math.radians(60), 0, math.radians(160))); bpy.context.object.data.energy = 1.3
    arm.hide_render = True; bpy.ops.object.camera_add(); c = bpy.context.object; c.data.type = "ORTHO"; s.camera = c; s.render.resolution_x, s.render.resolution_y = 260, 300; c.data.ortho_scale = 0.62
    farben = {"Hair": (0.35, 0.22, 0.12), "Beard": (0.30, 0.20, 0.12)}
    for ob in haare + baerte:
        for o in haare + baerte: o.hide_render = o is not ob
        for k, rzg in enumerate((0, 40, -90, 180)):
            rz = math.radians(rzg); c.location = (math.sin(rz) * 8, -math.cos(rz) * 8, ZK - 0.10); c.rotation_euler = (math.radians(90), 0, rz)
            s.render.filepath = os.path.join(AUS, "vorschau", f"{ob.name}_{k}.png"); bpy.ops.render.render(write_still=True)
export(haare, os.path.join(AUS, "frisuren_npc", "quelle.glb"))
if baerte: export(baerte, os.path.join(AUS, "baerte_npc", "quelle.glb"))
