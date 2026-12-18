"""Mythara Fabrik – unbemalte Boss-Netze (Meshy, ohne Textur) fertig machen: Farben vom Referenzbild, Skelett, Bewegungen, glb.

  <blender-python> fabrik/boss_neu.py -- <sandfuerst|turmmeister> <quelle.glb> <referenz.png> <ausgabeordner>

1. Flächenfarbe: die Fläche wird von vorn auf das Referenzbild projiziert (Umriss auf Umriss gelegt), Farbe = Mitte der Fläche im Bild (Stilvorgabe: eine Farbe je Fläche, Licht eingebacken).
   Leuchtendes (Augen, Runen, Glutadern) kommt in eine eigene Leuchttextur.
2. Eine Palette von 256 Farbfeldern (16×16, je 8 px) als Textur; jede Fläche zeigt auf ihr Feld (Netz wird je Fläche aufgetrennt, flache Schattierung).
3. Skelett aus Gelenkpunkten (CFG), Gewichte nach Abstand zu den Knochen; kleine Einzelteile (Platten, Beutel, Fetzen) hängen starr an einem Knochen; die Waffe an „waffe“ (Kind der rechten Hand).
4. Bewegungen (24/s): ruhe, gehen, angriff, treffer, tod (Namen wie bei den anderen Bossen). Export: <name>3d.glb + .json.
"""
import bpy, bmesh, sys, os, json, math
import numpy as np
from PIL import Image
from scipy import ndimage
from mathutils import Vector, Matrix, Euler

a_ = sys.argv[sys.argv.index("--") + 1:]; NAME, QUELLE, REF, AUS = a_[:4]; AUS = os.path.abspath(AUS); os.makedirs(AUS, exist_ok=True)
# Gelenke in Netzkoordinaten (Höhe −0,5 … 0,5, vorn = −y, x = linke Körperseite der Figur)
CFG = {
 "sandfuerst": dict(hoehe=2.7, ybody=-0.07, glow=("orange",), 
   J=dict(huefte=(0, -0.02), kopf=(0, 0.40), hals=(0, 0.31), brust=(0, 0.20), bauch=(0, 0.06),
          schR=(-0.19, 0.26), elR=(-0.30, 0.12), haR=(-0.37, 0.05), schL=(0.20, 0.26), elL=(0.28, 0.12), haL=(0.25, -0.06),
          hueR=(-0.11, -0.08), knR=(-0.14, -0.28), knoR=(-0.17, -0.45), hueL=(0.12, -0.08), knL=(0.15, -0.28), knoL=(0.17, -0.45)),
   waffe=((-0.50, 0.47), (-0.19, -0.45)), umhang=True, wy=-0.04),
 "turmmeister": dict(hoehe=2.35, ybody=-0.02, glow=("gruen",),
   J=dict(huefte=(0, -0.08), kopf=(0.0, 0.42), hals=(0.0, 0.33), brust=(0, 0.24), bauch=(0, 0.10),
          schR=(-0.11, 0.27), elR=(-0.20, 0.14), haR=(-0.25, 0.12), schL=(0.13, 0.27), elL=(0.26, 0.17), haL=(0.33, 0.05),
          hueR=(-0.06, -0.14), knR=(-0.06, -0.30), knoR=(-0.07, -0.47), hueL=(0.06, -0.14), knL=(0.06, -0.30), knoL=(0.07, -0.47)),
   waffe=((-0.26, 0.47), (-0.17, -0.49)), umhang=False, wy=-0.21, pct=0.3),
}[NAME]
H = CFG["hoehe"]; PCT = CFG.get("pct", 0.5)

# ───────── Netz laden ─────────
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.abspath(QUELLE))
ob = next(o for o in bpy.data.objects if o.type == "MESH"); me = ob.data
V = np.array([tuple(ob.matrix_world @ v.co) for v in me.vertices]); F = [tuple(p.vertices) for p in me.polygons]
print("Netz:", len(V), "Punkte", len(F), "Flächen")
lo = V.min(0); hi = V.max(0)
def meter(p): return np.array([p[0] * H, p[1] * H, (p[2] + 0.5) * H])        # Netz → Meter, Füße auf z=0 (nur für Punkte)

# ───────── Farben aus dem Referenzbild ─────────
ref = np.array(Image.open(REF).convert("RGB")).astype(float); rh, rw = ref.shape[:2]
bg = np.median(np.concatenate([ref[:12].reshape(-1, 3), ref[-12:].reshape(-1, 3)]), axis=0)
maske = np.linalg.norm(ref - bg, axis=2) > 38; maske = ndimage.binary_opening(maske, iterations=2)
ys, xs = np.where(maske); bx0, bx1, by0, by1 = xs.min(), xs.max(), ys.min(), ys.max()
print("Referenz-Umriss", bx0, bx1, by0, by1)
_, (iy, ix) = ndimage.distance_transform_edt(~maske, return_indices=True)
def pix(x, z):
    px = bx0 + (x - lo[0]) / (hi[0] - lo[0]) * (bx1 - bx0); py = by0 + (hi[2] - z) / (hi[2] - lo[2]) * (by1 - by0)
    px = int(min(max(px, 0), rw - 1)); py = int(min(max(py, 0), rh - 1)); return ix[py, px] if not maske[py, px] else px, iy[py, px] if not maske[py, px] else py
def probe(x, z, r=3):
    px, py = pix(x, z); y0, x0 = max(0, py - r), max(0, px - r); c = ref[y0:py + r + 1, x0:px + r + 1].reshape(-1, 3); mk = maske[y0:py + r + 1, x0:px + r + 1].reshape(-1)
    c = c[mk] if mk.sum() > 3 else c
    if PCT == 0.5: return np.median(c, axis=0)
    lum = c @ np.array([0.3, 0.59, 0.11]); k = max(1, int(len(c) * PCT)); sel = c[np.argsort(lum)[max(0, k - 3):k + 2]]; return np.median(sel, axis=0)
import colorsys
def ist_leuchten(c):
    h, s, v = colorsys.rgb_to_hsv(*(c / 255.0))
    if v < 0.62 or s < 0.55: return False
    return (0.20 < h < 0.42) if CFG["glow"][0] == "gruen" else (0.04 < h < 0.13)
FC = []; GL = []
for f in F:
    P = V[list(f)]; m = P.mean(0)
    n = np.cross(P[1] - P[0], P[2] - P[0]); n = n / (np.linalg.norm(n) + 1e-9)
    rueck = n[1] > 0.25
    c = probe(m[0], m[2], 40) if rueck else 0.45 * probe(m[0], m[2], 3) + 0.55 * probe(m[0], m[2], 13); gl = (not rueck) and ist_leuchten(c)
    if not gl:
        hell = 0.80 + 0.20 * (n[2] * 0.5 + 0.5) + 0.06 * (-n[1])                 # Licht von oben/vorn eingebacken
        hell *= 0.86 + 0.14 * (m[2] - lo[2]) / (hi[2] - lo[2])                   # unten dunkler (Boden-Verschattung)
        if n[1] > 0.35: hell *= 0.88                                              # Rückseite etwas dunkler
        g = c.mean(); c = np.clip(g + (c - g) * 1.15, 0, 255)                    # etwas kräftiger (Flachfarben wirken sonst blass)
        c = np.clip(c * hell, 0, 255)
    FC.append(c); GL.append(gl)
FC = np.array(FC); GL = np.array(GL); print("Leuchtflächen:", int(GL.sum()))
# Palette: 256 Felder (16 für Leuchtendes)
def quant(cols, k):
    if len(cols) == 0: return np.zeros(0, int), np.zeros((0, 3))
    im = Image.fromarray(cols.astype(np.uint8).reshape(-1, 1, 3)); q = im.quantize(colors=k, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    pal = np.array(q.getpalette()[:3 * k]).reshape(-1, 3); idx = np.array(q).reshape(-1); return idx, pal
KL = 20
ni, npal = quant(FC[~GL], 256 - KL); gi, gpal = quant(FC[GL], KL) if GL.any() else (np.zeros(0, int), np.zeros((0, 3)))
idx = np.zeros(len(F), int); idx[~GL] = ni; idx[GL] = gi + 256 - KL
tex = np.zeros((16 * 8, 16 * 8, 3), np.uint8); leu = np.zeros_like(tex)
def feld(i, c, e):
    x, y = (i % 16) * 8, (i // 16) * 8; tex[y:y + 8, x:x + 8] = np.clip(c, 0, 255); leu[y:y + 8, x:x + 8] = np.clip(c, 0, 255) if e else 0
for i, c in enumerate(npal[:256 - KL]): feld(i, c, False)
for i, c in enumerate(gpal[:KL]): feld(256 - KL + i, c, True)
Image.fromarray(tex).save(os.path.join(AUS, NAME + "_palette.png")); Image.fromarray(leu).save(os.path.join(AUS, NAME + "_leuchten.png"))

# ───────── Skelett (Meter, Füße auf z=0) ─────────
yb = CFG["ybody"]; J = {k: Vector(((v[0]) * H, yb * H, (v[1] + 0.5) * H)) for k, v in CFG["J"].items()}
def vm(p): return Vector(((p[0]) * H, (p[1]) * H, (p[2] + 0.5) * H))
Vm = np.array([[p[0] * H, p[1] * H, (p[2] + 0.5) * H] for p in V])                   # Punkte in Meter
bpy.ops.object.select_all(action="DESELECT"); ob.select_set(True)
ARM = bpy.data.objects.new("skelett", bpy.data.armatures.new("skelett")); bpy.context.collection.objects.link(ARM)
bpy.context.view_layer.objects.active = ARM; bpy.ops.object.mode_set(mode="EDIT"); E = ARM.data.edit_bones
def kn(n, k, e, el=None, deform=True):
    b = E.new(n); b.head = Vector(k); b.tail = Vector(e); b.parent = E[el] if el else None; b.use_connect = False; b.use_deform = deform; return b
BONES = []   # (Name, Kopf, Ende)
def add(n, k, e, el=None, deform=True): kn(n, k, e, el, deform); BONES.append((n, Vector(k), Vector(e), el, deform))
fu = (J["huefte"].x, yb * H, 0)
add("boden", (0, J["huefte"].y, 0), (0, J["huefte"].y, 0.3), None, False)
add("becken", J["huefte"], J["bauch"], "boden"); add("bauch", J["bauch"], J["brust"], "becken"); add("brust", J["brust"], J["hals"], "bauch")
add("hals", J["hals"], (J["hals"].x, J["hals"].y, (J["hals"].z + J["kopf"].z) / 2), "brust"); add("kopf", (J["hals"].x, J["hals"].y, (J["hals"].z + J["kopf"].z) / 2), (0, J["kopf"].y, J["kopf"].z + 0.2 * H), "hals")
for S in ("R", "L"):
    add("oberarm." + S, J["sch" + S], J["el" + S], "brust"); add("unterarm." + S, J["el" + S], J["ha" + S], "oberarm." + S)
    h = J["ha" + S]; add("hand." + S, h, h + Vector((0, -0.12 * H * 0.5, -0.1 * H * 0.5)), "unterarm." + S)
    add("oberschenkel." + S, J["hue" + S], J["kn" + S], "becken"); add("unterschenkel." + S, J["kn" + S], J["kno" + S], "oberschenkel." + S)
    k = J["kno" + S]; add("fuss." + S, k, k + Vector((0, -0.12 * H * 0.5, 0)), "unterschenkel." + S)
w0, w1 = [vm((p[0], 0, p[1])) for p in CFG["waffe"]]; w0.y = w1.y = CFG["wy"] * H; J["haR"].y = CFG["wy"] * H; J["elR"].y = (CFG["wy"] + yb) / 2 * H
add("waffe", w1, w0, "hand.R")
if CFG["umhang"]: add("umhang", (0, J["brust"].y + 0.15 * H, J["hals"].z - 0.02), (0, J["brust"].y + 0.25 * H, 0.25 * H), "brust")
bpy.ops.object.mode_set(mode="OBJECT")

# ───────── Gewichte ─────────
def seg_dist(p, a, b):
    ab = b - a; t = np.clip(((p - a) @ ab) / (ab @ ab + 1e-9), 0, 1); return np.linalg.norm(p - (a + np.outer(t, ab)), axis=1)
defb = [b for b in BONES if b[4] and b[0] != "waffe"]
D = np.stack([seg_dist(Vm, np.array(b[1]), np.array(b[2])) for b in defb], axis=1)       # Abstand je Punkt zu jedem Knochen
# Inseln (zusammenhängende Teile)
parent = list(range(len(V)))
def fnd(a):
    while parent[a] != a: parent[a] = parent[parent[a]]; a = parent[a]
    return a
for f in F:
    for i in range(1, len(f)): parent[fnd(f[i])] = fnd(f[0])
inseln = {}
for i in range(len(V)): inseln.setdefault(fnd(i), []).append(i)
# Waffe: Inseln, deren Mitte nahe der Waffenachse liegt
wa, wb = np.array(w0), np.array(w1); WAFFE = np.zeros(len(V), bool)
for r, vs in inseln.items():
    c = Vm[vs].mean(0); d = seg_dist(c[None], wa, wb)[0]
    if d < 0.045 * H and len(vs) < 140: WAFFE[vs] = True
print("Waffenpunkte:", int(WAFFE.sum()))
W = np.zeros((len(V), len(defb)))
for i in range(len(V)):
    d = D[i]; o = np.argsort(d)[:3]; w = 1.0 / (d[o] + 0.04 * H) ** 3; W[i, o] = w / w.sum()
UMH = np.zeros(len(V))
if CFG["umhang"]:
    for r, vs in inseln.items():
        c = V[vs].mean(0)
        if (c[1] > 0.0 or abs(c[0]) > 0.3) and len(vs) < 140 and not WAFFE[vs].any():
            for i in vs: UMH[i] = min(1.0, max(0.0, (J["hals"].z - Vm[i, 2]) / (0.45 * H))) * 0.9
for r, vs in inseln.items():                      # kleine Einzelteile starr an einen Knochen (Stil: eigenständige Teile)
    if len(vs) <= 70 and not WAFFE[vs].any():
        m = W[vs].mean(0); b = int(m.argmax()); W[vs] = 0; W[vs, b] = 1.0
names = [b[0] for b in defb]
groups = {}
for n in [b[0] for b in BONES]: groups[n] = ob.vertex_groups.new(name=n) if False else None
# neues, aufgetrenntes Netz (eine Farbe je Fläche)
nv = []; nf = []; uvs = []; vmap = []
for fi, f in enumerate(F):
    base = len(nv); u, v = ((idx[fi] % 16) * 8 + 4) / 128.0, 1.0 - ((idx[fi] // 16) * 8 + 4) / 128.0
    for k in f: nv.append(tuple(Vm[k])); vmap.append(k); uvs.append((u, v))
    nf.append(tuple(range(base, base + len(f))))
mesh = bpy.data.meshes.new(NAME); mesh.from_pydata(nv, [], nf); mesh.update()
uvl = mesh.uv_layers.new(name="UVMap")
for li, l in enumerate(mesh.loops): uvl.data[li].uv = uvs[l.vertex_index]
for p in mesh.polygons: p.use_smooth = False
bpy.data.objects.remove(ob); mo = bpy.data.objects.new(NAME, mesh); bpy.context.collection.objects.link(mo)
vg = {b[0]: mo.vertex_groups.new(name=b[0]) for b in BONES if b[4]}
for j, k in enumerate(vmap):
    if WAFFE[k]: vg["waffe"].add([j], 1.0, "REPLACE"); continue
    u = UMH[k]
    for bi, w in enumerate(W[k]):
        if w * (1 - u) > 0.01: vg[names[bi]].add([j], float(w * (1 - u)), "ADD")
    if u > 0.01: vg["umhang"].add([j], float(u), "ADD")
mo.parent = ARM; mm = mo.modifiers.new("Armature", "ARMATURE"); mm.object = ARM
# Material: Palette + Leuchten
mat = bpy.data.materials.new(NAME); mat.use_nodes = True; nt = mat.node_tree; bs = nt.nodes["Principled BSDF"]
def bild(pfad, nm, farbraum):
    im = bpy.data.images.load(pfad); im.name = nm; im.colorspace_settings.name = farbraum; im.pack(); return im
t1 = nt.nodes.new("ShaderNodeTexImage"); t1.image = bild(os.path.join(AUS, NAME + "_palette.png"), NAME + "_palette", "sRGB"); t1.interpolation = "Closest"; nt.links.new(t1.outputs["Color"], bs.inputs["Base Color"])
t2 = nt.nodes.new("ShaderNodeTexImage"); t2.image = bild(os.path.join(AUS, NAME + "_leuchten.png"), NAME + "_leuchten", "sRGB"); t2.interpolation = "Closest"
nt.links.new(t2.outputs["Color"], bs.inputs["Emission Color"]); bs.inputs["Emission Strength"].default_value = 1.0
bs.inputs["Roughness"].default_value = 0.85; bs.inputs["Metallic"].default_value = 0.0
mo.data.materials.append(mat)

# ───────── Bewegungen ─────────
sc = bpy.context.scene; sc.render.fps = 24
bpy.context.view_layer.objects.active = ARM
REST = {b.name: (ARM.matrix_world @ b.matrix_local).to_3x3() for b in ARM.data.bones}
for pb in ARM.pose.bones: pb.rotation_mode = "QUATERNION"
def rot(n, ax=0, ay=0, az=0):
    """Drehung in Weltachsen (Grad: x = nach vorn/hinten nicken, y = seitlich kippen, z = drehen) vom Ruhezustand aus"""
    d = Euler((math.radians(ax), math.radians(ay), math.radians(az)), "XYZ").to_matrix(); R = REST[n]
    b = ARM.pose.bones[n]; b.rotation_quaternion = (R.inverted() @ d @ R).to_quaternion()
def pos(n, x=0, y=0, z=0):
    R = REST[n]; ARM.pose.bones[n].location = R.inverted() @ Vector((x, y, z))
def key(f):
    for pb in ARM.pose.bones: pb.keyframe_insert("rotation_quaternion", frame=f); pb.keyframe_insert("location", frame=f)
def neu(name, n, fn):
    ak = bpy.data.actions.new(name); ak.use_fake_user = True; ARM.animation_data_create(); ARM.animation_data.action = ak
    for pb in ARM.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
    for f in range(n):
        for pb in ARM.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
        fn(f, f / (n - 1) if n > 1 else 0); key(f)
    return ak
def sw(t, k=1.0, ph=0.0): return math.sin(2 * math.pi * (t * k + ph))
UM = CFG["umhang"]
def pose_basis(t, kamp=1.0):
    if UM: rot("umhang", ax=3 * sw(t))
SANDF = NAME == "sandfuerst"
def ruhe(f, t):       # 65 Bilder, Schleife: ruhig atmen, Gewicht verlagern
    s = sw(t)
    rot("brust", ax=-1.2 * s); rot("bauch", ax=0.6 * s); rot("kopf", ax=1.0 * s, az=2.0 * sw(t, 1, 0.25)); pos("becken", z=0.01 * H * s * 0.5)
    rot("oberarm.L", ay=-1.0 * s); rot("oberarm.R", ay=1.0 * s); pose_basis(t)
    if SANDF: rot("unterarm.R", ax=-2 * s)
def gehen(f, t):      # 33 Bilder, Schleife (ein Doppelschritt)
    s = sw(t); c = sw(t, 1, 0.25); amp = 24 if SANDF else 20
    rot("oberschenkel.L", ax=-amp * s); rot("oberschenkel.R", ax=amp * s)
    rot("unterschenkel.L", ax=max(0, amp * 1.4 * -sw(t, 1, 0.25) * -1) if False else amp * 1.2 * max(0, sw(t, 1, 0.25) * 1 if False else -c)); rot("unterschenkel.R", ax=amp * 1.2 * max(0, c))
    rot("fuss.L", ax=8 * s); rot("fuss.R", ax=-8 * s)
    pos("becken", z=-0.02 * H * abs(sw(t, 2) ) * 0.6, x=0.012 * H * s); rot("becken", az=4 * s); rot("brust", az=-5 * s, ax=3 * abs(s)); rot("kopf", az=3 * s)
    rot("oberarm.L", ax=14 * s); rot("unterarm.L", ax=-8 - 6 * s)
    if SANDF: rot("oberarm.R", ax=-3 * s)           # Speerarm hält fest
    else: rot("oberarm.R", ax=-3 * s)
    pose_basis(t, 1.5)
def treffer(f, t):    # 13 Bilder
    k = math.sin(math.pi * t) ** 1.2
    rot("brust", ax=12 * k, az=6 * k); rot("kopf", ax=10 * k); rot("becken", ax=4 * k); pos("becken", y=0.02 * H * k)
    rot("oberarm.L", ax=-10 * k); pose_basis(t)
def angriff_s(f, t):  # Sandfürst: Speerstoß, 31 Bilder
    a = 0 if t < 0.3 else None
    k1 = min(1, t / 0.3); hold = 1 - k1 if t > 0.3 else 0
    wind = math.sin(min(1, t / 0.35) * math.pi / 2) if t < 0.35 else max(0, 1 - (t - 0.35) / 0.12) if t < 0.47 else 0
    stoss = 0 if t < 0.35 else (min(1, (t - 0.35) / 0.12) if t < 0.5 else max(0, 1 - (t - 0.5) / 0.4))
    # Ausholen: Speerarm zurück, Oberkörper eindrehen; Stoß: Arm nach vorn, Ausfallschritt
    rot("brust", az=-25 * wind + 28 * stoss, ax=-4 * wind + 10 * stoss); rot("becken", az=-10 * wind + 14 * stoss, ax=5 * stoss); pos("becken", y=-0.10 * H * stoss + 0.02 * H * wind, z=-0.05 * H * stoss)
    rot("oberarm.R", ax=30 * wind - 62 * stoss, ay=-10 * wind); rot("unterarm.R", ax=-30 * wind - 10 * stoss)
    rot("oberarm.L", ax=-20 * stoss + 10 * wind); rot("unterarm.L", ax=-35 * stoss)
    rot("oberschenkel.L", ax=-34 * stoss + 6 * wind); rot("oberschenkel.R", ax=22 * stoss); rot("unterschenkel.L", ax=18 * stoss); rot("unterschenkel.R", ax=10 * stoss)
    rot("kopf", ax=-6 * stoss, az=8 * wind - 10 * stoss); pose_basis(t)
    if UM: rot("umhang", ax=-12 * stoss + 6 * wind)
def angriff_t(f, t):  # Turmmeister: Zauberhand (linke Hand), 25 Bilder
    heb = math.sin(min(1, t / 0.4) * math.pi / 2) if t < 0.4 else 1.0 if t < 0.55 else max(0, 1 - (t - 0.55) / 0.35) if t < 0.9 else 0
    stoss = 0 if t < 0.5 else (min(1, (t - 0.5) / 0.1) if t < 0.6 else max(0, 1 - (t - 0.6) / 0.3))
    rot("oberarm.L", ax=-75 * heb - 10 * stoss, ay=-15 * heb); rot("unterarm.L", ax=-25 * heb - 20 * stoss); rot("hand.L", ax=-10 * heb + 25 * stoss)
    rot("brust", ax=-4 * heb + 6 * stoss, az=-10 * heb + 14 * stoss); rot("kopf", ax=-3 * heb + 4 * stoss, az=-6 * heb); pos("becken", y=-0.03 * H * stoss)
    rot("oberarm.R", ax=-8 * heb); rot("oberschenkel.L", ax=-6 * stoss); pose_basis(t)
def tod(f, t):        # 65 Bilder: einknicken, nach hinten fallen, liegen bleiben
    k = min(1, t / 0.7); k = k * k * (3 - 2 * k); k2 = min(1, t / 0.45); k2 = k2 * k2 * (3 - 2 * k2)
    rot("boden", ax=-84 * k)                                 # Fall nach hinten um die Füße
    rot("oberschenkel.L", ax=-30 * k2); rot("oberschenkel.R", ax=-22 * k2); rot("unterschenkel.L", ax=36 * k2); rot("unterschenkel.R", ax=28 * k2)
    rot("brust", ax=14 * k2); rot("kopf", ax=18 * k); rot("oberarm.L", ay=-30 * k, ax=-20 * k); rot("oberarm.R", ay=35 * k, ax=-14 * k); rot("unterarm.L", ax=-20 * k); rot("unterarm.R", ax=-20 * k)
    pos("boden", z=0.0)
    if UM: rot("umhang", ax=-30 * k)
neu("ruhe", 65, ruhe); neu("gehen", 33, gehen); neu("treffer", 13, treffer)
neu("angriff", 31 if SANDF else 25, angriff_s if SANDF else angriff_t); neu("tod", 65, tod)
for pb in ARM.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
ARM.animation_data.action = bpy.data.actions["ruhe"]
# Hinweis: Zählung/Kontrolle
n3 = sum(len(p.vertices) - 2 for p in mesh.polygons); print("DREIECKE", n3)
bpy.ops.object.select_all(action="SELECT")
ziel = os.path.join(AUS, NAME + "3d.glb")
bpy.ops.export_scene.gltf(filepath=ziel, export_format="GLB", use_selection=True, export_animations=True, export_animation_mode="ACTIONS", export_force_sampling=True,
                          export_frame_range=False, export_skins=True, export_image_format="WEBP", export_yup=True)
aktionen = {k: {"bilder": n, "rate": 24, "schleife": k in ("ruhe", "gehen")} for k, n in (("angriff", 31 if SANDF else 25), ("gehen", 33), ("ruhe", 65), ("tod", 65), ("treffer", 13))}
punkte = {"gesicht": [round(float(x), 3) for x in (J["kopf"].x, -0.2 * H * 0.5 + yb * H - 0.1, J["kopf"].z)]}
punkte["waffe_spitze"] = [round(float(x), 3) for x in w0]; punkte["hand_rechts"] = [round(float(x), 3) for x in J["haR"]]
json.dump({"teile": {"koerper": {"art": "koerper", "platz": None, "bewegungen": []}}, "aktionen": aktionen, "punkte": punkte, "hoehe": H}, open(os.path.join(AUS, NAME + "3d.json"), "w"), ensure_ascii=False)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(AUS, NAME + ".blend"))
print("FERTIG", ziel, os.path.getsize(ziel))
