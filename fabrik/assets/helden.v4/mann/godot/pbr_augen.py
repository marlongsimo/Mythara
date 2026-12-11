"""v4 Mann, Computer-Stufe für Godot: Normalkarte, ORM (Occlusion/Rauheit/Metall) und Augen als eigene Netze."""
import bpy, sys, math, os
import numpy as np
from mathutils import Vector
from PIL import Image
from scipy import ndimage
a = sys.argv[sys.argv.index("--") + 1:]; BL, ALB, OUT = a[0], a[1], a[2]; G = 2048
bpy.ops.wm.open_mainfile(filepath=BL); s = bpy.context.scene
arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
if arm.animation_data: arm.animation_data.action = None
for pb in arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
bpy.context.view_layer.update()
teile = [o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("Base_")]; kopf = bpy.data.objects["Base_PlainMale_Head"]
# --- Atlas: 3D-Position und Teilnummer je Bildpunkt -------------------------------------------------------------------------------
def raster():
    P = np.zeros((G, G, 3), np.float32); T = np.full((G, G), -1, np.int8); cov = np.zeros((G, G), bool)
    for ti, o in enumerate(teile):
        me = o.data; me.calc_loop_triangles(); uv = me.uv_layers[0].data; VP = np.array([v.co[:] for v in me.vertices], np.float32)
        for t in me.loop_triangles:
            U = np.array([[uv[l].uv[0] * G, uv[l].uv[1] * G] for l in t.loops]); vi = list(t.vertices)
            x0, x1 = int(max(0, np.floor(U[:, 0].min()) - 1)), int(min(G - 1, np.ceil(U[:, 0].max()) + 1)); y0, y1 = int(max(0, np.floor(U[:, 1].min()) - 1)), int(min(G - 1, np.ceil(U[:, 1].max()) + 1))
            xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5); d = (U[1, 1] - U[2, 1]) * (U[0, 0] - U[2, 0]) + (U[2, 0] - U[1, 0]) * (U[0, 1] - U[2, 1])
            if abs(d) < 1e-9: continue
            l0 = ((U[1, 1] - U[2, 1]) * (xs - U[2, 0]) + (U[2, 0] - U[1, 0]) * (ys - U[2, 1])) / d; l1 = ((U[2, 1] - U[0, 1]) * (xs - U[2, 0]) + (U[0, 0] - U[2, 0]) * (ys - U[2, 1])) / d; l2 = 1 - l0 - l1
            ok = (l0 >= -0.01) & (l1 >= -0.01) & (l2 >= -0.01); pp = l0[..., None] * VP[vi[0]] + l1[..., None] * VP[vi[1]] + l2[..., None] * VP[vi[2]]
            sl = (slice(y0, y1 + 1), slice(x0, x1 + 1)); P[sl][ok] = pp[ok]; T[sl][ok] = ti; cov[sl] |= ok
    return P, T, cov
P, T, cov = raster(); print("ATLAS", round(cov.mean(), 3))
# Blender-Bild hat Ursprung unten links: Zeile 0 = unten. Alle Karten unten-links-basiert rechnen, dann passend speichern.
alb = np.asarray(Image.open(ALB).convert("RGB")).astype(np.float32) / 255            # Bildzeile 0 = oben
albB = alb[::-1]                                                                      # wie Blender (unten zuerst), passend zu P/T
r, g, b = albB[..., 0], albB[..., 1], albB[..., 2]; mx = albB.max(-1); mn = albB.min(-1); v = mx; sat = (mx - mn) / np.maximum(mx, 1e-4); hue = np.degrees(np.arctan2(np.sqrt(3) * (g - b), 2 * r - g - b)) % 360
haut = (hue > 8) & (hue < 38) & (sat > 0.28) & (sat < 0.75) & (v > 0.42) & (r > g) & (g > b); haut = ndimage.binary_opening(haut, iterations=1); haut = ndimage.binary_closing(haut, iterations=2)
metall = ndimage.binary_opening((sat < 0.22) & (v > 0.42) & ~haut, iterations=1); stoffrot = ((hue > 340) | (hue < 8)) & (sat > 0.35) & ~haut
braun = ~haut & ~metall & ~stoffrot
pz = P[..., 2]; fuss = (T == teile.index(bpy.data.objects["Base_PlainMale_Feet"])) | (pz < 0.10); guertel = (pz > 1.005) & (pz < 1.06) & (np.abs(P[..., 0]) < 0.31)
leder = braun & (fuss | guertel)
RO = np.full((G, G), 0.9, np.float32); ME = np.zeros((G, G), np.float32)
RO[haut] = 0.58; RO[stoffrot] = 0.92; RO[leder] = 0.55; RO[metall] = 0.28; ME[metall] = 1.0
rg = ndimage.gaussian_filter(np.random.RandomState(5).randn(G, G).astype(np.float32), 3.0); RO = np.clip(RO + 0.05 * rg / rg.std(), 0.05, 1)
RO = ndimage.gaussian_filter(RO, 0.8)
# --- AO backen ---------------------------------------------------------------------------------------------------------------------
m0 = teile[0].data.materials[0]; nt = m0.node_tree; bimg = bpy.data.images.new("ao", G, G); tn = nt.nodes.new("ShaderNodeTexImage"); tn.image = bimg; nt.nodes.active = tn
bpy.ops.object.select_all(action="DESELECT")
for o in teile: o.select_set(True)
bpy.context.view_layer.objects.active = teile[0]
s.render.engine = "CYCLES"; s.cycles.samples = 48; s.cycles.use_denoising = False; s.render.bake.margin = 8
bpy.ops.object.bake(type="AO"); ao = np.array(bimg.pixels[:], np.float32).reshape(G, G, 4)[..., 0]; nt.nodes.remove(tn)
ao = np.clip(ao, 0, 1); ao = np.where(cov, ao, 1.0)
# --- Normalkarte ---------------------------------------------------------------------------------------------------------------------
lum = (0.3 * r + 0.55 * g + 0.15 * b); hp = lum - ndimage.gaussian_filter(lum, 6.0)                     # Hochpass: Nähte, Schnürung, Falten aus der Malerei
def feld(seed, sig): f = ndimage.gaussian_filter(np.random.RandomState(seed).randn(G, G).astype(np.float32), sig); return f / f.std()
poren = 0.75 * feld(11, 0.9) + 0.32 * feld(12, 2.4)
gx_ = np.arange(G); gew = (np.sin(gx_[None, :] * 1.9) * np.sin(gx_[:, None] * 1.9)).astype(np.float32) * 0.35 + 0.25 * feld(14, 1.0)          # Stoffgewebe
h = np.where(haut, poren * 0.9, np.where(metall, 0.0, hp / max(hp.std(), 1e-6) * 2.2 + gew * 0.8 + 0.5 * feld(15, 1.2)))
h = np.where(metall, hp / max(hp.std(), 1e-6) * 1.2, h)
gy_row, gx_col = np.gradient(h); st = 0.055
# Blender-Zeilen: Zeile steigt nach oben (v). Gruen = +v (OpenGL): n_y = -dh/dv
gv, gu = np.gradient(h, axis=0), np.gradient(h, axis=1)
nm = np.stack([-gu * st, -gv * st, np.ones_like(h)], -1); nm /= np.linalg.norm(nm, axis=-1, keepdims=True); nm = np.where(cov[..., None], nm, np.array([0, 0, 1.0], np.float32))
def spei(arr, pfad, fmt="PNG", q=92):
    im = Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8))
    im.transpose(Image.FLIP_TOP_BOTTOM).save(pfad, fmt, **({"quality": q} if fmt == "JPEG" else {}))      # Datei: Zeile 0 oben
spei(nm * 0.5 + 0.5, OUT + "_normal.png"); orm = np.stack([ao ** 0.8, RO, ME], -1); spei(orm, OUT + "_orm.jpg", "JPEG", 94)
# --- Augen -------------------------------------------------------------------------------------------------------------------------------
kme = kopf.data; kme.calc_loop_triangles(); uvk = kme.uv_layers[0].data; KV = np.array([v.co[:] for v in kme.vertices], np.float32)
kn = np.array([v.normal[:] for v in kme.vertices], np.float32)
TU = np.array([[[uvk[l].uv[0] * G, uvk[l].uv[1] * G] for l in t.loops] for t in kme.loop_triangles]); TV = np.array([list(t.vertices) for t in kme.loop_triangles])
def uv_zu_3d(px, py):                                         # Bildpunkt (Zeile oben) -> 3D-Punkt und Normale auf dem Kopfnetz
    q = np.array([px, G - py]); A, B, C = TU[:, 0], TU[:, 1], TU[:, 2]; d = (B[:, 1] - C[:, 1]) * (A[:, 0] - C[:, 0]) + (C[:, 0] - B[:, 0]) * (A[:, 1] - C[:, 1])
    l0 = ((B[:, 1] - C[:, 1]) * (q[0] - C[:, 0]) + (C[:, 0] - B[:, 0]) * (q[1] - C[:, 1])) / d; l1 = ((C[:, 1] - A[:, 1]) * (q[0] - C[:, 0]) + (A[:, 0] - C[:, 0]) * (q[1] - C[:, 1])) / d; l2 = 1 - l0 - l1
    ok = (l0 >= -1e-4) & (l1 >= -1e-4) & (l2 >= -1e-4)
    if not ok.any(): return None, None
    i = int(np.argmax(ok)); p = l0[i] * KV[TV[i, 0]] + l1[i] * KV[TV[i, 1]] + l2[i] * KV[TV[i, 2]]; n = l0[i] * kn[TV[i, 0]] + l1[i] * kn[TV[i, 1]] + l2[i] * kn[TV[i, 2]]
    return p, n / np.linalg.norm(n)
LA, BR, NEIG = 18.0, 6.5, -12.0; IRIS = np.array([70, 44, 30]) / 255
AUGEN = [((1458.0, 80.0), (0.159, 0.987), (0.93, -0.368)), ((1562.8, 1976.7), (0.281, 0.96), (0.997, -0.071))]
def augenfarbe(u, vv, nr):                                    # genau die Malerei aus fabrik/augen_malen.py, aber in Augenkoordinaten
    INNEN = 0.15 if nr == 0 else -0.35; LICHT_U = 0.3 if nr == 0 else -0.3
    rand = np.where(vv < 0, 1.0, 0.8) * np.clip(1 - u ** 2, 0, None) ** 0.75; weich = np.clip((rand - np.abs(vv)) * BR / 1.2, 0, 1) * (np.abs(u) < 1)
    f = np.zeros(u.shape + (3,), np.float32); f[:] = [0.74, 0.66, 0.60]; f *= (1 - np.clip(-vv, 0, 1) * 0.35)[..., None]
    di = np.hypot((u + INNEN) * LA / (BR * 1.15), (vv + 0.1) / 1.15); iris = np.clip((1 - di) * 5, 0, 1); ring = np.clip((di - 0.7) * 4, 0, 1) * iris
    f = f * (1 - iris[..., None]) + IRIS[None, None, :] * (1 - 0.5 * ring[..., None]) * iris[..., None]; pup = np.clip((0.45 - di) * 12, 0, 1); f = f * (1 - pup[..., None]) + np.array([0.05, 0.04, 0.04]) * pup[..., None]
    licht = np.clip((0.16 - np.hypot((u + INNEN - LICHT_U * 0.5) * LA / BR, vv + 0.3)) * 16, 0, 1); f = f * (1 - licht[..., None]) + 0.92 * licht[..., None]
    lid = np.clip(1 - np.abs(vv + rand) * BR / 2.2, 0, 1) * (np.abs(u) < 1.05) * (vv < 0.25); f = f * (1 - 0.92 * lid[..., None]) + np.array([0.10, 0.06, 0.04]) * 0.92 * lid[..., None]
    return f, np.maximum(weich, lid * 0.92)
augenobj = []
for nr, ((cx, cy), L, Q) in enumerate(AUGEN):
    L = np.array(L) - np.tan(np.radians(NEIG if nr == 0 else -NEIG)) * np.array(Q); L = L / np.linalg.norm(L); Q = np.array(Q)
    NU, NV = 26, 14; us = np.linspace(-1.05, 1.05, NU)
    vv_ = np.linspace(-1.4, 1.0, 400)                            # Umriss je Spalte: dort, wo die Malerei deckt
    ranges = []
    for u in us:
        f_, al = augenfarbe(np.full_like(vv_, u), vv_, nr); idx = np.where(al > 0.5)[0]; ranges.append((vv_[idx.min()], vv_[idx.max()]) if len(idx) else None)
    vmin = min(r_[0] for r_ in ranges if r_); vmax = max(r_[1] for r_ in ranges if r_)
    verts = []; nrm = []; uvs = []; grid = -np.ones((NU, NV), int)
    for i, u in enumerate(us):
        if ranges[i] is None: continue
        v0, v1 = ranges[i]
        for j in range(NV):
            vv = v0 + (v1 - v0) * j / (NV - 1); px = cx + L[0] * LA * u + Q[0] * BR * vv; py = cy + L[1] * LA * u + Q[1] * BR * vv; p, n = uv_zu_3d(px, py)
            if p is None: continue
            wolb = 0.00035 + 0.0006 * max(0.0, 1 - (u ** 2 + (vv / 0.9) ** 2)); verts.append(tuple(float(x) for x in (p + n * wolb))); nrm.append(tuple(n)); uvs.append(((u + 1.05) / 2.1, (vv - vmin) / (vmax - vmin))); grid[i, j] = len(verts) - 1
    faces = []
    for i in range(NU - 1):
        for j in range(NV - 1):
            q = [grid[i, j], grid[i + 1, j], grid[i + 1, j + 1], grid[i, j + 1]]
            if min(q) >= 0: faces.append([int(k) for k in q])
    me = bpy.data.meshes.new(f"Eye_{'LR'[nr]}"); me.from_pydata(verts, [], faces); me.update(); ob = bpy.data.objects.new(f"Base_PlainMale_Eye_{'LR'[nr]}", me); bpy.context.collection.objects.link(ob)
    uvl = me.uv_layers.new(name="UV")
    for l in me.loops: uvl.data[l.index].uv = uvs[l.vertex_index]
    for pg in me.polygons:
        pg.use_smooth = True; nn = np.array(pg.normal); vn = np.mean([nrm[me.loops[k].vertex_index] for k in pg.loop_indices], axis=0)
    # Windung: Flaechennormale nach aussen (wie die Kopfnormale)
    flip = sum(1 for pg in me.polygons if np.dot(np.array(pg.normal), np.mean([nrm[me.loops[k].vertex_index] for k in pg.loop_indices], axis=0)) < 0) > len(me.polygons) / 2
    if flip:
        bm_ = __import__("bmesh").new(); bm_.from_mesh(me); __import__("bmesh").ops.reverse_faces(bm_, faces=bm_.faces); bm_.to_mesh(me); bm_.free()
    # Textur 256 x 128 (Breite = u, Hoehe = v), Zeile 0 = unten
    W, H = 256, 128; uu, vq = np.meshgrid(np.linspace(-1.05, 1.05, W), np.linspace(vmin, vmax, H)); col, _ = augenfarbe(uu, vq, nr)
    img = bpy.data.images.new(f"Eye_{'LR'[nr]}_BaseColor", W, H); rgba = np.concatenate([col, np.ones((H, W, 1), np.float32)], -1); img.pixels.foreach_set(rgba.astype(np.float32).ravel()); img.pack(); img.colorspace_settings.name = "sRGB"
    ma = bpy.data.materials.new(f"Eye_{'LR'[nr]}"); ma.use_nodes = True; nt2 = ma.node_tree; B2 = nt2.nodes["Principled BSDF"]; t2 = nt2.nodes.new("ShaderNodeTexImage"); t2.image = img; nt2.links.new(t2.outputs["Color"], B2.inputs["Base Color"])
    B2.inputs["Roughness"].default_value = 0.1; B2.inputs["Metallic"].default_value = 0.0; ob.data.materials.append(ma)
    vg = ob.vertex_groups.new(name="Head")
    vg.add(list(range(len(verts))), 1.0, "REPLACE")
    augenobj.append(ob)
    print("AUGE", nr, len(verts), "Punkte", len(faces), "Flaechen", "Umdrehen" if flip else "")
# Augen an das Skelett haengen
bpy.ops.object.select_all(action="DESELECT")
for ob in augenobj: ob.select_set(True)
arm.select_set(True); bpy.context.view_layer.objects.active = arm; bpy.ops.object.parent_set(type="ARMATURE_NAME")
# --- Koerpermaterial: Farbe + Normal + ORM -----------------------------------------------------------------------------------------------
def lade(pfad, name, nonc):
    i = bpy.data.images.load(pfad); i.name = name; i.colorspace_settings.name = "Non-Color" if nonc else "sRGB"; i.pack(); return i
ia = lade(ALB, "Body_BaseColor", False); inr = lade(OUT + "_normal.png", "Body_Normal", True); io = lade(OUT + "_orm.jpg", "Body_ORM", True)
m = bpy.data.materials.new("Body"); m.use_nodes = True; nt = m.node_tree; B = nt.nodes["Principled BSDF"]
ta = nt.nodes.new("ShaderNodeTexImage"); ta.image = ia; nt.links.new(ta.outputs["Color"], B.inputs["Base Color"])
tn = nt.nodes.new("ShaderNodeTexImage"); tn.image = inr; nn_ = nt.nodes.new("ShaderNodeNormalMap"); nt.links.new(tn.outputs["Color"], nn_.inputs["Color"]); nt.links.new(nn_.outputs["Normal"], B.inputs["Normal"])
to = nt.nodes.new("ShaderNodeTexImage"); to.image = io; sp = nt.nodes.new("ShaderNodeSeparateColor"); nt.links.new(to.outputs["Color"], sp.inputs["Color"]); nt.links.new(sp.outputs["Green"], B.inputs["Roughness"]); nt.links.new(sp.outputs["Blue"], B.inputs["Metallic"])
grp = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree"); grp.interface.new_socket(name="Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
gn = nt.nodes.new("ShaderNodeGroup"); gn.node_tree = grp; nt.links.new(sp.outputs["Red"], gn.inputs["Occlusion"])
for o in teile: o.data.materials.clear(); o.data.materials.append(m)
for x in list(bpy.data.materials):
    if x.name == "Body" and x is not m: bpy.data.materials.remove(x)
m.name = "Body"
for ac in bpy.data.actions: ac.use_fake_user = True
bpy.ops.wm.save_as_mainfile(filepath=OUT + ".blend")
bpy.ops.object.select_all(action="DESELECT")
for o in teile + augenobj + [arm]: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT + ".glb", export_format="GLB", use_selection=True, export_animations=True, export_animation_mode="ACTIONS", export_skins=True, export_image_format="AUTO")
print("PBR OK")
