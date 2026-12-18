"""Zubehör für v5-NPCs: Gürtel, Schürze, Tasche mit Riemen, Armbänder – auf die Kleidung gelegt (Strahlen von außen), Gewichte von der Kleidung."""
import bpy, bmesh, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
ARM_BONES = ("upperarm", "lowerarm", "hand", "index", "middle", "ring", "pinky", "thumb", "clavicle")
def _hex(h):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
def _mat(name, farbe, rau=0.8):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*farbe, 1); b.inputs["Roughness"].default_value = rau; return m
def _sammeln(arm, objs):
    """Alle Netze (Ruhepose, Welt) in ein bmesh; Flächen je Hauptknochen markiert."""
    bm = bmesh.new(); dg = bpy.context.evaluated_depsgraph_get(); armf = bm.faces.layers.int.new("arm")
    pts = []; wts = []
    for o in objs:
        if o.type != "MESH" or o.name.startswith(("Hair", "Eyebrows", "Eyes")): continue
        e = o.evaluated_get(dg); me = e.to_mesh(); mw = o.matrix_world; gn = {g.index: g.name for g in o.vertex_groups}
        vmap = []; vbone = []
        for v in me.vertices:
            p = mw @ v.co; vmap.append(bm.verts.new(p))
            ws = {gn[g.group]: g.weight for g in o.data.vertices[v.index].groups if g.group in gn and g.weight > 0.01} if v.index < len(o.data.vertices) else {}
            vbone.append(max(ws, key=ws.get) if ws else ""); pts.append(p); wts.append(ws)
        for pg in me.polygons:
            try: f = bm.faces.new([vmap[i] for i in pg.vertices])
            except ValueError: continue
            f[armf] = 1 if sum(1 for i in pg.vertices if vbone[i].startswith(ARM_BONES)) > len(pg.vertices) / 2 else 0
        e.to_mesh_clear()
    bm.faces.ensure_lookup_table(); kd = KDTree(len(pts))
    for i, p in enumerate(pts): kd.insert(p, i)
    kd.balance(); return bm, armf, kd, wts
def _bvh(bm, armf, arme):
    b2 = bm.copy(); lay = b2.faces.layers.int["arm"]
    bmesh.ops.delete(b2, geom=[f for f in b2.faces if (f[lay] == 1) != arme], context="FACES")
    t = BVHTree.FromBMesh(b2); b2.free(); return t
def _treffer(bvh, ziel, richtung, weit=0.6):
    h = bvh.ray_cast(ziel - richtung * weit, richtung, weit * 2)
    return h[0]
def _objekt(name, verts, faces, arm, kd, wts, mat, dicke=0.006, gewicht=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(mat)
    if dicke:
        m = o.modifiers.new("dick", "SOLIDIFY"); m.thickness = dicke; m.offset = 1
        bpy.context.view_layer.objects.active = o; [x.select_set(False) for x in bpy.context.selected_objects]; o.select_set(True)
        bpy.ops.object.modifier_apply(modifier="dick")
    for v in o.data.vertices:
        ws = gewicht(v.co) if gewicht else None
        if not ws:
            _, i, _ = kd.find(v.co); ws = wts[i]
        for bn, w in ws.items():
            g = o.vertex_groups.get(bn) or o.vertex_groups.new(name=bn); g.add([v.index], w, "REPLACE")
    m = o.modifiers.new("Armature", "ARMATURE"); m.object = arm; o.parent = arm
    for p in o.data.polygons: p.use_smooth = False
    return o
def _ring(bvh, z, mitte, n=28, ab=0.007):
    pts = []
    for k in range(n):
        a = 2 * math.pi * k / n; d = Vector((math.sin(a), -math.cos(a), 0))
        h = _treffer(bvh, Vector((mitte.x, mitte.y, z)), -d)   # von außen nach innen
        pts.append((h + d * ab) if h else Vector((mitte.x, mitte.y, z)) + d * 0.16)
    return pts
def zubehoer(arm, objs, liste):
    if not liste: return []
    bm, armf, kd, wts = _sammeln(arm, objs); rumpf = _bvh(bm, armf, False); arme = _bvh(bm, armf, True)
    mw = arm.matrix_world; B = lambda n: arm.data.bones[n]
    pel = mw @ B("pelvis").head_local; sp3 = mw @ B("spine_03").head_local
    mitte = Vector((0, pel.y, pel.z)); zg = pel.z + 0.07; neu = []
    for eintrag in liste:
        art, farbe = eintrag[0], _hex(eintrag[1]) if len(eintrag) > 1 else _hex("#3a2416")
        if art == "guertel":
            o1 = _ring(rumpf, zg - 0.022, mitte); o2 = _ring(rumpf, zg + 0.022, mitte); n = len(o1)
            v = o1 + o2; f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
            neu.append(_objekt("Zubehoer_Guertel", v, f, arm, kd, wts, _mat("guertel", farbe, 0.6), 0.008))
            # Schnalle
            vo = o1[0].lerp(o2[0], 0.5) + Vector((0, -0.006, 0)); s = 0.028
            bv = [vo + Vector((dx, 0, dz)) for dx, dz in ((-s, -s), (s, -s), (s, s), (-s, s))]
            neu.append(_objekt("Zubehoer_Schnalle", bv, [(0, 1, 2, 3)], arm, kd, wts, _mat("schnalle", _hex("#b89a50"), 0.35), 0.01))
        elif art == "schuerze":
            oben = zg + (0.30 if eintrag[2:3] == ["voll"] else 0.0); unten = pel.z - 0.21
            nx, nz = 9, 12; xs = [(-0.17 + 0.34 * i / (nx - 1)) for i in range(nx)]; zs = [oben - (oben - unten) * j / (nz - 1) for j in range(nz)]
            v = []; ylast = None
            for j, z in enumerate(zs):
                hs = [_treffer(rumpf, Vector((x, pel.y, z)), Vector((0, 1, 0))) for x in xs]
                ys = [h.y for h in hs if h]; yr = (min(ys) if ys else (ylast if ylast is not None else pel.y - 0.12))
                if ylast is not None: yr = min(yr, ylast)   # nur sanft zurückweichen
                ylast = yr; breite = 1.0 + 0.2 * j / (nz - 1)
                for x in xs: v.append(Vector((x * breite, yr - 0.022 - 0.05 * j / (nz - 1), z)))
            f = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(nz - 1) for i in range(nx - 1)]
            def gw(co, oben=oben, unten=unten):
                t = max(0.0, min(1.0, (oben - co.z) / max(0.01, oben - unten)))
                if co.z > zg: return None
                s_ = max(0.0, min(1.0, 0.5 + co.x / 0.34))
                s_ = s_ * s_ * (3 - 2 * s_); return {"pelvis": 1 - t, "thigh_l": t * s_, "thigh_r": t * (1 - s_)}
            neu.append(_objekt("Zubehoer_Schuerze", v, f, arm, kd, wts, _mat("schuerze", farbe, 0.85), 0.005, gw))
        elif art == "tasche":
            ring = _ring(rumpf, zg - 0.08, mitte, 28, 0.01); seite = ring[21]   # rechte Hüfte (x < 0)
            w, hh, t = 0.15, 0.15, 0.06; c = seite + Vector((-t / 2, 0, -hh / 2 + 0.02))
            bv = [c + Vector((dx, dy, dz)) for dx in (-t / 2, t / 2) for dy in (-w / 2, w / 2) for dz in (-hh / 2, hh / 2)]
            bf = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
            neu.append(_objekt("Zubehoer_Tasche", bv, bf, arm, kd, wts, _mat("tasche", farbe, 0.7), 0, lambda co: {"pelvis": 1.0}))
            # Riemen vorn und hinten: linke Schulter -> rechte Hüfte
            for seite_y, name in ((Vector((0, 1, 0)), "vorn"), (Vector((0, -1, 0)), "hinten")):
                a = Vector((0.13, 0, sp3.z + 0.16)); b = Vector((-0.17, 0, zg - 0.05)); v = []
                for k in range(10):
                    p = a.lerp(b, k / 9); h = _treffer(rumpf, Vector((p.x, pel.y, p.z)), seite_y)
                    q = (h - seite_y * 0.01) if h else Vector((p.x, pel.y - seite_y.y * 0.13, p.z))
                    quer = (b - a).normalized().cross(seite_y).normalized() * 0.018
                    v += [q - quer, q + quer]
                f = [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(9)]
                neu.append(_objekt("Zubehoer_Riemen_" + name, v, f, arm, kd, wts, _mat("riemen", farbe, 0.7), 0.004))
        elif art == "armbaender":
            for sd in ("l", "r"):
                bo = B("lowerarm_" + sd); h0 = mw @ bo.head_local; h1 = mw @ bo.tail_local; ax = (h1 - h0).normalized()
                u = ax.orthogonal().normalized(); w_ = ax.cross(u); rings = []
                for t in (0.62, 0.86):
                    c = h0.lerp(h1, t); r = []
                    for k in range(16):
                        a = 2 * math.pi * k / 16; d = u * math.cos(a) + w_ * math.sin(a)
                        hh = _treffer(arme, c, -d, 0.12); r.append((hh + d * 0.006) if hh else c + d * 0.04)
                    rings.append(r)
                v = rings[0] + rings[1]; f = [(i, (i + 1) % 16, 16 + (i + 1) % 16, 16 + i) for i in range(16)]
                neu.append(_objekt("Zubehoer_Armband_" + sd, v, f, arm, kd, wts, _mat("armband", farbe, 0.65), 0.006))
    bm.free(); return neu
