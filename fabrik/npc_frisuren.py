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
def kappe(maske, dick=0.016, rand=0.002, ramp=0.035):
    """Geschlossene Haarschale: in der Mitte `dick` über der Haut, zum Rand hin (Geodäsie-Abstand `ramp`) auf `rand` auslaufend, der Rand liegt auf der Haut."""
    import heapq
    src = bmesh.new(); src.from_mesh(kopf.data); src.faces.ensure_lookup_table(); src.verts.ensure_lookup_table(); bm = bmesh.new(); vm = {}
    sel = []
    for f in src.faces:
        c = kopf.matrix_world @ f.calc_center_median()
        if maske(c.x, c.y, c.z) and not ohr(c.x, c.y, c.z): sel.append(f)
    selset = {f.index for f in sel}; vin = {v.index for f in sel for v in f.verts}
    dist = {v: 1e9 for v in vin}; h = []
    for v in vin:
        if any(f.index not in selset for f in src.verts[v].link_faces): dist[v] = 0.0; heapq.heappush(h, (0.0, v))
    while h:
        d, v = heapq.heappop(h)
        if d > dist[v]: continue
        for e in src.verts[v].link_edges:
            w = e.other_vert(src.verts[v]).index
            if w not in vin: continue
            nd = d + (KV[v] - KV[w]).length
            if nd < dist[w]: dist[w] = nd; heapq.heappush(h, (nd, w))
    for f in sel:
        vs = []
        for v in f.verts:
            if v.index not in vm: vm[v.index] = bm.verts.new(KV[v.index] + KN[v.index] * (rand + (dick - rand) * smooth(dist[v.index] / ramp)))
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
BF, CF = 1.35, 0.7
def straehne(bm, p0, richtung, laenge, breite, schwer=0.0, kurve=0.35, dicke=0.85, anl=0.0):
    breite *= BF; loc, n0, idx, d = nahe(p0); n0 = n0 if loc is not None else Vector((0, 0, 1)); dirn = Vector(richtung).normalized(); pts = [p0 - n0 * 0.003]; sl = laenge / 3.0
    for k in range(3):
        g = Vector((0, 0, -1)) * schwer; dirn = (dirn * (1 - kurve) + g.normalized() * kurve if g.length > 1e-6 else dirn).normalized(); pn = pts[-1] + dirn * sl
        if anl > 0:
            lo, no, ix, d2 = BH.find_nearest(pn)
            if lo is not None and d2 < 0.05: pn = pn * (1 - anl) + (lo + no * (0.008 + 0.004 * k)) * anl
        pts.append(aus(pn))
    ringe = []
    for k in range(3):
        t = (pts[k + 1] - pts[k]).normalized(); lo, nk, ix_, dd = nahe(pts[k]); nk = nk if lo is not None else Vector((0, 0, 1)); w = t.cross(nk); w = w.normalized() if w.length > 1e-5 else Vector((1, 0, 0))
        br = breite * (1.0 - 0.14 * k); th = br * dicke; top = (nk * 0.6 + Vector((0, 0, 1)) * 0.4).normalized()
        ringe.append([bm.verts.new(pts[k] - w * br), bm.verts.new(pts[k] + top * th), bm.verts.new(pts[k] + w * br), bm.verts.new(pts[k] - top * th * 0.6)])
    sp = bm.verts.new(pts[2] + (pts[3] - pts[2]) * 0.55)
    for k in range(2):
        for i in range(4): j = (i + 1) % 4; bm.faces.new([ringe[k][i], ringe[k][j], ringe[k + 1][j], ringe[k + 1][i]])
    for i in range(4): bm.faces.new([ringe[2][i], ringe[2][(i + 1) % 4], sp])
def punkte(kap, filt, n, R):
    n = max(2, round(n * CF))
    fl = [f for f in kap.faces if filt(f.calc_center_median())]; R.shuffle(fl)
    if not fl: return []
    out = []
    for i in range(n):
        f = fl[i % len(fl)]; a_, b_, c_ = [v.co for v in f.verts]; r1, r2 = R.random(), R.random()
        if r1 + r2 > 1: r1, r2 = 1 - r1, 1 - r2
        out.append(a_ + (b_ - a_) * r1 + (c_ - a_) * r2)
    return out
def objekt(name, bm, parent_arm=True, lang=False):
    bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    ob.vertex_groups.new(name="Head"); ob.vertex_groups.new(name="UpperChest")
    for v in me.vertices:
        t = smooth((v.co.z - (ZK - 0.32)) / 0.12) if lang else 1.0; ob.vertex_groups["Head"].add([v.index], t, "REPLACE")
        if t < 1: ob.vertex_groups["UpperChest"].add([v.index], 1 - t, "REPLACE")
    for p in me.polygons: p.use_smooth = True
    me.materials.append(mat); ob.parent = arm; md = ob.modifiers.new("Armature", "ARMATURE"); md.object = arm; return ob
def mask_hut(nacken=0.12, stirn=0.048, schlaefe=0.10):
    def m(x, y, z):
        if y < -0.04: z0 = ZK - stirn - 0.006 * min(1.0, abs(x) / 0.07)
        elif y < 0.0: z0 = ZK - schlaefe if abs(x) > 0.05 else ZK - stirn - 0.01
        elif y < 0.045: z0 = ZK - 0.058
        else: z0 = ZK - 0.058 - (nacken - 0.058) * min(1.0, (y - 0.045) / 0.025)
        return z >= z0
    return m
KOPFMITTE_Y = 0.0
# --- Parametrische Haube: Gitter über Winkel (th um den Kopf, ph Höhe), Radius = Schädeloberfläche + Dicke ---------------------------------------
C0 = Vector((0.0, 0.012, ZK - 0.09))
def wink(th): return (th + math.pi) % (2 * math.pi) - math.pi
def richtung(th, ph): return Vector((math.sin(th) * math.cos(ph), -math.cos(th) * math.cos(ph), math.sin(ph)))
def schaedel(th, ph):
    d = richtung(th, ph); loc, nor, idx, dist = BH.ray_cast(C0, d)
    if loc is None: return C0 + d * 0.09, d
    n = nor.normalized()
    if n.dot(d) < 0: n = -n
    return loc, (n * 0.5 + d * 0.5).normalized()
def pt(th_deg, ph_deg, off=0.0):
    loc, n = schaedel(math.radians(th_deg), math.radians(ph_deg)); return loc + n * off
def hl(stirn=24.0, ohr=27.0, nacken=-12.0):
    """Haarlinie (untere Kante) in Grad über der Kopfmitte: vorn stirn, über dem Ohr ohr (Ohr bleibt frei), hinten nacken."""
    def f(th):
        a = abs(wink(th)) * 180 / math.pi
        if a <= 35: v = stirn
        elif a <= 60: v = stirn + (ohr - stirn) * smooth((a - 35) / 25)
        elif a <= 110: v = ohr
        elif a <= 145: v = ohr + (nacken - ohr) * smooth((a - 110) / 35)
        else: v = nacken
        return math.radians(v)
    return f
def haube(unten, oben=None, th0=-math.pi, th1=math.pi, dick=0.016, rand=0.002, rand_u=None, NT=28, rows=(0.0, 0.4, 0.8), rippen=(7, 0.005)):
    offen = abs((th1 - th0) - 2 * math.pi) > 1e-3; nc = NT + (1 if offen else 0); bm = bmesh.new(); gitter = []
    for j in range(nc):
        th = th0 + (th1 - th0) * j / NT; pu = unten(th); po = oben(th) if oben else math.pi / 2; rr = rand_u(th) if rand_u else rand
        ek = smooth(min(j, nc - 1 - j) / 2.0) if offen else 1.0; col = []
        for u in rows:
            loc, nor = schaedel(th, pu + (po - pu) * u); e = smooth(min(u, 1 - u) / 0.3) if oben else smooth(u / 0.3)
            rip = rippen[1] * (0.5 + 0.5 * math.sin(rippen[0] * th + 1.0)) * smooth(u / 0.6) if rippen else 0.0
            col.append(bm.verts.new(loc + nor * (rand + ((rr + (dick - rr) * e) - rand) * ek + rip * ek)))
        gitter.append(col)
    for j in range(nc - 1 if offen else nc):
        j2 = (j + 1) % nc
        for k in range(len(rows) - 1): bm.faces.new([gitter[j][k], gitter[j2][k], gitter[j2][k + 1], gitter[j][k + 1]])
    if not oben:
        loc, nor = schaedel(0.0, math.pi / 2 - 0.0005); ap = bm.verts.new(loc + nor * dick)
        for j in range(nc): bm.faces.new([gitter[j][-1], gitter[(j + 1) % nc][-1], ap])
    bmesh.ops.triangulate(bm, faces=bm.faces); return bm
def vorhang(bm, unten, th0, th1, laenge, nc=10, rand_t=0.010, bulge=0.016, wechsel=0.16, R=None, nrow=3, ueber=6.0):
    """Geschlossener doppelwandiger Haarvorhang (außen + innen + Saum), hängt von der Haarlinie nach unten, Saum leicht versetzt."""
    R = R or random.Random(1); au, inn = [], []
    for j in range(nc + 1):
        th = th0 + (th1 - th0) * j / nc; ph = unten(th) + math.radians(ueber); loc, nor = schaedel(th, ph)
        o0 = loc + nor * (rand_t - 0.002); i0 = loc + nor * 0.002; L = laenge * (1 - wechsel + 2 * wechsel * R.random()); h = Vector((math.sin(th), -math.cos(th), 0.0)); co, ci = [], []
        for k in range(nrow + 1):
            s = k / nrow; co.append(aus(o0 + Vector((0, 0, -L * s)) + h * (bulge * s * (1.0 if j % 2 == 0 else 0.3)), 0.010)); ci.append(aus(i0 + Vector((0, 0, -L * s)), 0.006))
        au.append([bm.verts.new(p) for p in co]); inn.append([bm.verts.new(p) for p in ci])
    for j in range(nc):
        for k in range(nrow):
            bm.faces.new([au[j][k], au[j + 1][k], au[j + 1][k + 1], au[j][k + 1]]); bm.faces.new([inn[j][k], inn[j][k + 1], inn[j + 1][k + 1], inn[j + 1][k]])
        bm.faces.new([au[j][nrow], au[j + 1][nrow], inn[j + 1][nrow], inn[j][nrow]])
    for j in (0, nc):
        for k in range(nrow): bm.faces.new([au[j][k], au[j][k + 1], inn[j][k + 1], inn[j][k]])
def hinten_dicker(r_hinten=0.012, ab=115.0):
    return lambda th: r_hinten if abs(wink(th)) * 180 / math.pi > ab else 0.002
def schindeln(bm, R, ringe, laenge, breite, hub=0.0, streuung=0.2, fest=0.7, fluss=None):
    """Büschel in Reihen (Ring = (Höhe in Grad, Anzahl)), liegen wie Dachschindeln dem Haarstrom folgend auf der Haube."""
    for ph, n in ringe:
        for i in range(n):
            th = 360.0 * (i + R.uniform(-0.2, 0.2)) / n; p = pt(th, ph + R.uniform(-3, 3), 0.014); t = math.radians(th); rad = Vector((math.sin(t), -math.cos(t), 0.0))
            d = fluss(p, rad) if fluss else rad * 0.9 + Vector((0, 0, hub)); d = d + Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-0.3, 0.3))) * streuung
            vorn = abs(wink(t)) < math.radians(40) and ph < 62; straehne(bm, p, d, laenge * R.uniform(0.85, 1.15) * (0.6 if vorn else 1.0), breite, 0.55, 0.5, 0.75, fest)
# --- Frisuren --------------------------------------------------------------------------------------------------------------------------------------------------
def f_kurz(R):
    kap = haube(hl(24, 27, -10), dick=0.017); bm = kap.copy(); schindeln(bm, R, [(76, 5), (58, 8)], 0.045, 0.014, hub=0.25); return bm, False
def f_scheitel(R):
    kap = haube(hl(24, 27, -12), dick=0.016); bm = kap.copy(); schindeln(bm, R, [(74, 6), (56, 9)], 0.055, 0.014, streuung=0.1, fluss=lambda p, rad: Vector(((1.0 if p.x >= 0 else -1.0) * 0.9, 0.25, -0.1))); return bm, False
def f_kranz(R):
    kap = haube(lambda th: math.radians(-16), lambda th: math.radians(50), math.radians(100), math.radians(260), dick=0.022, NT=18, rows=(0.0, 0.33, 0.66, 1.0)); bm = kap.copy()
    for p in punkte(kap, lambda c: c.z < ZK - 0.085, 8, R): straehne(bm, p, (R.uniform(-0.3, 0.3), 0.3, -0.9), R.uniform(0.04, 0.06), 0.016, 0.9, 0.5)
    return bm, False
def f_wuschel(R):
    kap = haube(hl(24, 27, -10), dick=0.021); bm = kap.copy(); schindeln(bm, R, [(78, 4), (62, 6), (46, 8)], 0.06, 0.015, hub=0.7, streuung=0.45); return bm, False
def f_lang(R):
    u = hl(24, 27, -14); kap = haube(u, dick=0.017, rand_u=hinten_dicker()); bm = kap.copy(); vorhang(bm, u, math.radians(118), math.radians(242), 0.17, nc=12, R=R)
    return bm, True
def f_zopf(R):
    kap = haube(hl(24, 27, -4), dick=0.017); bm = kap.copy(); anker = pt(180, 24, 0.014)
    for i in range(5): s = R.uniform(-0.010, 0.010); straehne(bm, anker + Vector((s, 0, R.uniform(-0.008, 0.008))), (s * 8, 0.6, -0.15), R.uniform(0.17, 0.22), R.uniform(0.016, 0.020), 1.4, 0.5, 0.8)
    return bm, True
def f_buerste(R): return haube(hl(24, 27, -8), dick=0.006), False
# weiblich
def f_dutt(R):
    kap = haube(hl(26, 29, -4), dick=0.015); bm = kap.copy(); c = pt(180, 38, 0.034)
    ico = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.045); [setattr(v, "co", v.co * Vector((1, 0.9, 0.8)) + c) for v in ico["verts"]]
    return bm, False
def f_zopf_f(R):
    kap = haube(hl(26, 29, -8), dick=0.016); bm = kap.copy(); anker = pt(180, 22, 0.014)
    for i in range(4): s = R.uniform(-0.010, 0.010); straehne(bm, anker + Vector((s, 0, 0)), (s * 6, 0.25, -0.9), R.uniform(0.22, 0.27), R.uniform(0.016, 0.02), 1.3, 0.5, 0.8)
    return bm, True
def f_seitenzopf(R):
    kap = haube(hl(26, 29, -8), dick=0.016); bm = kap.copy(); anker = pt(125, 14, 0.014)
    for i in range(4): s = R.uniform(-0.008, 0.008); straehne(bm, anker + Vector((s, 0, 0)), (0.3, -0.35, -0.9), R.uniform(0.18, 0.23), R.uniform(0.016, 0.02), 1.2, 0.5, 0.8)
    return bm, True
def f_bob(R):
    u = hl(26, 27, -6); kap = haube(u, dick=0.017, rand_u=lambda th: 0.010, NT=24); bm = kap.copy(); vorhang(bm, u, math.radians(50), math.radians(310), 0.10, nc=16, bulge=0.014, R=R)
    return bm, False
def f_lang_f(R):
    u = hl(26, 29, -14); kap = haube(u, dick=0.017, rand_u=hinten_dicker()); bm = kap.copy(); vorhang(bm, u, math.radians(105), math.radians(255), 0.24, nc=12, R=R)
    return bm, True
def f_kurz_f(R):
    kap = haube(hl(26, 29, -6), dick=0.017); bm = kap.copy()
    for p in punkte(kap, lambda c: c.z < ZK - 0.06, 10, R): straehne(bm, p, ((0.6 if p.x > 0 else -0.6), 0.3, -0.8), R.uniform(0.05, 0.07), 0.018, 0.9, 0.5, 0.8, 0.5)
    return bm, False
def f_kranzzopf(R):
    kap = haube(hl(26, 29, -6), dick=0.016); bm = kap.copy(); n = 10; za = 38
    for k in range(n):
        ang = 360.0 * k / n; straehne(bm, pt(ang, za, 0.014), (-math.cos(math.radians(ang)), -math.sin(math.radians(ang)), 0.0), 0.08, 0.020, 0.0, 0.4, 0.8, 0.6)
    return bm, False
# Bärte (nur Mann)
def b_vollbart(R, lang=0.0):
    k = kappe(lambda x, y, z: y < -0.02 and ZK - 0.205 < z < ZK - 0.135 and abs(x) < 0.085, 0.014, 0.003, 0.02); bm = k.copy()
    for p in punkte(k, lambda c: c.z < ZK - 0.17, 8, R): straehne(bm, p, (R.uniform(-0.2, 0.2), -0.3, -0.9), lang, 0.022, 0.8, 0.5) if lang else None
    return bm, False
def b_spitz(R):
    k = kappe(lambda x, y, z: y < -0.04 and ZK - 0.205 < z < ZK - 0.165 and abs(x) < 0.03, 0.014, 0.003, 0.02); bm = k.copy()
    for p in punkte(k, lambda c: True, 4, R): straehne(bm, p, (0, -0.3, -0.95), R.uniform(0.04, 0.06), 0.014, 0.9, 0.5)
    return bm, False
def b_schnurr(R):
    k = kappe(lambda x, y, z: y < -0.06 and ZK - 0.158 < z < ZK - 0.140 and abs(x) < 0.04, 0.012, 0.003, 0.012); return k, False
def b_backen(R):
    k = kappe(lambda x, y, z: abs(x) > 0.04 and ZK - 0.205 < z < ZK - 0.10 and -0.07 < y < 0.03 and not ohr(x, y, z, 1.2), 0.014, 0.003, 0.02); return k, False
if W: STILE = {"Dutt": f_dutt, "Zopf": f_zopf_f, "Seitenzopf": f_seitenzopf, "Bob": f_bob, "Lang": f_lang_f, "Kurz": f_kurz_f, "Haarkranz": f_kranzzopf}; BAERTE = {}
else: STILE = {"Kurz": f_kurz, "Scheitel": f_scheitel, "Kranz": f_kranz, "Wuschel": f_wuschel, "Lang": f_lang, "Zopf": f_zopf, "Buerste": f_buerste}; BAERTE = {"Schnurrbart": b_schnurr, "Spitzbart": b_spitz, "Vollbart": lambda R: b_vollbart(R, 0.0), "Vollbart_lang": lambda R: b_vollbart(R, 0.16), "Backenbart": b_backen}
def bauen(liste, praefix):
    objs = []
    nur = os.environ.get('NUR')
    for name, fn in liste.items():
        if nur and name not in nur.split(','): continue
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
    arm.hide_render = True; bpy.ops.object.camera_add(); c = bpy.context.object; c.data.type = "ORTHO"; s.camera = c; s.render.resolution_x, s.render.resolution_y = (400, 460) if os.environ.get('GROSS') else (260, 300); c.data.ortho_scale = 0.62
    farben = {"Hair": (0.35, 0.22, 0.12), "Beard": (0.30, 0.20, 0.12)}
    for ob in haare + baerte:
        for o in haare + baerte: o.hide_render = o is not ob
        for k, rzg in enumerate((0, 40, -90, 180)):
            rz = math.radians(rzg); c.location = (math.sin(rz) * 8, -math.cos(rz) * 8, ZK - 0.10); c.rotation_euler = (math.radians(90), 0, rz)
            s.render.filepath = os.path.join(AUS, "vorschau", f"{ob.name}_{k}.png"); bpy.ops.render.render(write_still=True)
export(haare, os.path.join(AUS, "frisuren_npc", "quelle.glb"))
if baerte: export(baerte, os.path.join(AUS, "baerte_npc", "quelle.glb"))
