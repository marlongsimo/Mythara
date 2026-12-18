"""Pet „Kernsetzling“: ein junger, gesunder Kernbaum, der mitläuft (Pet des Kranken Kernbaums, Wunsch des Nutzers 09.12.).

  <blender-python> lauf.py pet_setzling.py -- <ziel.glb> <ziel.json>

Angelehnt an den Kranken Kernbaum (fabrik/assets/gegner.kranker_kernbaum/v003): gleiche Rinde, Wurzelfüße, Astarme, Moos –
aber jung und gesund: Blätterkrone statt kahlem Geweih, große freundliche Augen, ein kleiner goldener Kern als Frucht in der Krone.
Starre Teile je Knochen (wie im Gegner-Baukasten), Stamm weich zwischen becken und stamm. Etwa 1,1 m hoch (Pet-Regel: hüfthoch).
Bewegungen im Pet-Schema (realtime/shared/pets.ts): ruhe (wiegt sich, blinzelt) · gehen (watschelt auf den Wurzelfüßen) ·
laufen (hüpft schnell) · freude (hüpft und schüttelt die Krone, die Blätter wirbeln).
"""
import bpy, bmesh, sys, math, json, random
from mathutils import Vector, Matrix, Euler

a = sys.argv[sys.argv.index("--") + 1:]; GLB, JSN = a[0], a[1]
bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(11)

def mat(n, c, r=0.85, leucht=0.0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; f = (*[(x / 255) ** 2.2 for x in c], 1)
    b.inputs["Base Color"].default_value = f; b.inputs["Roughness"].default_value = r
    if leucht: b.inputs["Emission Color"].default_value = f; b.inputs["Emission Strength"].default_value = leucht
    return m
RINDE = mat("rinde", (110, 72, 48)); RINDE2 = mat("rinde_dunkel", (84, 54, 36)); HOLZ = mat("holz_hell", (176, 128, 84))
LAUB = mat("laub", (92, 156, 64)); LAUB2 = mat("laub_hell", (132, 186, 78)); LAUB3 = mat("laub_dunkel", (64, 122, 52)); MOOS = mat("moos", (150, 176, 70))
AUGE = mat("auge", (26, 22, 20), 0.25); GLANZ = mat("glanz", (255, 255, 255), 0.2, 1.0); KERN = mat("kern", (240, 196, 80), 0.3, 1.0); WANGE = mat("wange", (214, 130, 110))

TEILE = []   # (objekt, knochen) – starr; ("stamm", None) weich
def fertig(o, m, kn):
    o.data.materials.append(m); TEILE.append((o, kn))
    for p in o.data.polygons: p.use_smooth = False
    return o
def kegel(p0, p1, r0, r1, m, kn, n=7):
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r0, radius2=r1, depth=d.length, location=(p0 + p1) / 2, end_fill_type="NGON" if r1 else "NOTHING")
    o = bpy.context.object; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized()); return fertig(o, m, kn)
def kugel(ort, r, m, kn, sk=(1, 1, 1), stufe=1, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=stufe, radius=r, location=ort, rotation=rot); o = bpy.context.object; o.scale = sk
    for v in o.data.vertices: v.co *= 1 + random.uniform(-0.08, 0.08)                              # leicht unregelmäßig, wie Laubballen
    return fertig(o, m, kn)
def blatt(ort, gr, m, kn, rot):
    me = bpy.data.meshes.new("blatt"); me.from_pydata([(0, 0, 0), (0.35 * gr, gr * 0.5, 0.04 * gr), (0, gr, 0), (-0.35 * gr, gr * 0.5, 0.04 * gr)], [], [(0, 1, 2), (0, 2, 3)])
    o = bpy.data.objects.new("blatt", me); bpy.context.collection.objects.link(o); o.location = ort; o.rotation_euler = rot; return fertig(o, m, kn)

# ---------------- Form (vorn = -y, Boden z = 0)
# Stamm: gedrehter Kegel aus Ringen (weich), Fuß breit wie beim großen Kernbaum
me = bpy.data.meshes.new("stamm"); vs, fs = [], []; N = 8; RINGE = [(0.13, 0.17), (0.3, 0.135), (0.48, 0.125), (0.66, 0.115), (0.8, 0.1)]
for j, (z, r) in enumerate(RINGE):
    for i in range(N):
        w = 2 * math.pi * i / N + j * 0.12; rr = r * (1 + 0.08 * math.sin(3 * w))
        vs.append((rr * math.cos(w), rr * math.sin(w) * 0.92, z))
for j in range(len(RINGE) - 1):
    for i in range(N): fs.append((j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i))
fs.append(tuple(range(N))[::-1]); fs.append(tuple(range((len(RINGE) - 1) * N, len(RINGE) * N)))
me.from_pydata(vs, [], fs); o = bpy.data.objects.new("stamm", me); bpy.context.collection.objects.link(o); fertig(o, RINDE, None)
for k in range(4):                                                                               # Rindenleisten (dunkel), starr am Stamm
    w = 2 * math.pi * (k + 0.3) / 4; kegel((0.14 * math.cos(w), 0.13 * math.sin(w), 0.2), (0.115 * math.cos(w + .2), 0.105 * math.sin(w + .2), 0.62), 0.025, 0.012, RINDE2, "stamm", 4)
kugel((0, 0.02, 0.16), 0.19, MOOS, "becken", (1, 0.95, 0.35))                                    # Mooskragen am Fuß
# Wurzelfüße: zwei dicke Wurzeln mit je drei Zehen (Knochen fuss.L/R), hinten eine kleine Stützwurzel
for s, kn in ((1, "fuss.L"), (-1, "fuss.R")):
    kegel((s * 0.08, 0, 0.2), (s * 0.17, -0.04, 0.05), 0.075, 0.06, RINDE, kn, 6)
    for z, (dx, dy) in enumerate(((0.07, -0.09), (0.11, 0.0), (0.02, -0.12))):
        kegel((s * 0.17, -0.04, 0.05), (s * (0.17 + dx), -0.04 + dy, 0.015), 0.045, 0.0, RINDE2 if z == 1 else RINDE, kn, 5)
kegel((0, 0.1, 0.16), (0, 0.22, 0.02), 0.05, 0.0, RINDE2, "becken", 5)
# Gesicht: große Augen mit Lichtpunkt, kleines Lächeln, Wangen
for s in (1, -1):
    kugel((s * 0.058, -0.106, 0.53), 0.05, AUGE, "stamm", (1, 0.6, 1.25), 1)
    kugel((s * 0.058 - 0.014, -0.135, 0.555), 0.015, GLANZ, "stamm", stufe=1)
    kugel((s * 0.085, -0.1, 0.475), 0.02, WANGE, "stamm", (1, 0.5, 0.7), 1)
    kegel((s * 0.03, -0.12, 0.6), (s * 0.085, -0.115, 0.615), 0.012, 0.008, RINDE2, "stamm", 4)   # Brauen
kegel((-0.025, -0.118, 0.465), (0.025, -0.118, 0.465), 0.008, 0.008, RINDE2, "stamm", 4)           # Mund als kleiner Strich …
for s in (1, -1): kegel((s * 0.025, -0.118, 0.465), (s * 0.038, -0.113, 0.478), 0.008, 0.006, RINDE2, "stamm", 4)   # … mit Mundwinkeln nach oben
# Astarme mit Blattbüscheln (Knochen arm.L/R)
for s, kn in ((1, "arm.L"), (-1, "arm.R")):
    kegel((s * 0.09, 0, 0.6), (s * 0.24, -0.02, 0.7), 0.035, 0.022, RINDE, kn, 5)
    kegel((s * 0.24, -0.02, 0.7), (s * 0.3, -0.05, 0.82), 0.022, 0.012, RINDE, kn, 5)
    kegel((s * 0.24, -0.02, 0.7), (s * 0.33, 0.0, 0.69), 0.016, 0.006, RINDE, kn, 4)
    for b in range(3): blatt((s * 0.3, -0.05, 0.82), 0.09, LAUB2 if b % 2 else LAUB, kn, (random.uniform(-.6, .2), s * random.uniform(0.2, 1.0), s * (-0.8 + b * 0.8)))
# Krone: Laubballen, ein goldener Kern als Frucht, abstehende Blätter (Knochen krone)
for ort, r, m, sk in (((0, 0.02, 0.98), 0.24, LAUB, (1.1, 1, 0.85)), ((-0.17, 0.05, 0.9), 0.15, LAUB3, (1, 1, 0.9)), ((0.17, 0.04, 0.92), 0.16, LAUB2, (1, 1, 0.9)),
                      ((0.02, 0.1, 1.13), 0.14, LAUB2, (1, 1, 0.9)), ((0.0, -0.1, 0.86), 0.12, LAUB, (1.2, 0.7, 0.6))):
    kugel(ort, r, m, "krone", sk)
kegel((0, 0, 0.78), (0, 0.01, 0.9), 0.1, 0.07, RINDE, "krone", 7)                                 # Stammhals in die Krone
kugel((0.12, -0.17, 1.0), 0.06, KERN, "krone", (1, 1, 1.15), 1); kegel((0.12, -0.17, 1.06), (0.13, -0.17, 1.11), 0.008, 0.004, RINDE2, "krone", 4)
for k in range(7):
    w = 2 * math.pi * k / 7; blatt((0.2 * math.cos(w), 0.2 * math.sin(w) + 0.03, 1.06 + 0.06 * math.sin(2 * w)), 0.11, (LAUB, LAUB2, LAUB3)[k % 3], "krone", (0.5 + random.uniform(-.2, .2), 0, w - math.pi / 2))

# ---------------- Skelett
bpy.ops.object.armature_add(location=(0, 0, 0)); arm = bpy.context.object; arm.name = "skelett"; ad = arm.data; ad.name = "skelett"
bpy.ops.object.mode_set(mode="EDIT"); eb = ad.edit_bones; eb.remove(eb[0])
def kn(n, k, s, eltern=None):
    b = eb.new(n); b.head = k; b.tail = s
    if eltern: b.parent = eb[eltern]
    return b
kn("wurzel", (0, 0, 0), (0, 0, 0.1)); kn("becken", (0, 0, 0.2), (0, 0, 0.4), "wurzel"); kn("stamm", (0, 0, 0.4), (0, 0, 0.78), "becken")
kn("krone", (0, 0, 0.78), (0, 0, 1.1), "stamm"); kn("arm.L", (0.09, 0, 0.6), (0.26, -0.02, 0.72), "stamm"); kn("arm.R", (-0.09, 0, 0.6), (-0.26, -0.02, 0.72), "stamm")
kn("fuss.L", (0.08, 0, 0.2), (0.17, -0.04, 0.05), "wurzel"); kn("fuss.R", (-0.08, 0, 0.2), (-0.17, -0.04, 0.05), "wurzel")
bpy.ops.object.mode_set(mode="OBJECT")

# ---------------- Gewichte, zu einem Netz zusammenfügen
for o, k in TEILE:
    for g in ("wurzel", "becken", "stamm", "krone", "arm.L", "arm.R", "fuss.L", "fuss.R"): o.vertex_groups.new(name=g)
    for v in o.data.vertices:
        if k: o.vertex_groups[k].add([v.index], 1.0, "REPLACE")
        else:                                                                                     # Stamm: von becken zu stamm überblenden
            z = (o.matrix_world @ v.co).z; t = min(1, max(0, (z - 0.25) / 0.3))
            o.vertex_groups["becken"].add([v.index], 1 - t, "REPLACE"); o.vertex_groups["stamm"].add([v.index], t, "REPLACE")
bpy.ops.object.select_all(action="DESELECT")
for o, k in TEILE: o.select_set(True)
bpy.context.view_layer.objects.active = TEILE[0][0]; bpy.ops.object.join(); koerper = bpy.context.object; koerper.name = "koerper"
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
koerper.parent = arm; mo = koerper.modifiers.new("skelett", "ARMATURE"); mo.object = arm
koerper.data.calc_loop_triangles(); print("Dreiecke:", len(koerper.data.loop_triangles))

# ---------------- Bewegungen (Drehungen und Verschiebungen in Weltachsen, je Knochen in seine Ruhelage umgerechnet)
# Weltachsen (vorn = -y): Drehung um X positiv = nach vorn neigen · um Y positiv = zur Seite +x (links der Figur) kippen · um Z = drehen.
# Arme: arm.L (bei +x) heben = Y negativ, arm.R heben = Y positiv. Bewegungsdaten ruhen auf wurzel (Ort), Knochen sonst nur drehen.
pb = arm.pose.bones
for p in pb: p.rotation_mode = "QUATERNION"
def bewegung(name, bilder, schleife, schl):
    """schl: {bild: {knochen: (dreh_xyz_grad_welt, ort_xyz_welt)}}; fehlende Knochen = Ruhelage."""
    act = bpy.data.actions.new(name); act.use_fake_user = True; act["bilder"] = bilder; act["schleife"] = schleife
    arm.animation_data_create(); arm.animation_data.action = act
    for f, ks in sorted(schl.items()):
        for p in pb:
            r, l = ks.get(p.name, ((0, 0, 0), (0, 0, 0)))
            M = p.bone.matrix_local.to_3x3(); Mi = M.inverted()
            qw = Euler([math.radians(x) for x in r], "XYZ").to_quaternion()
            p.rotation_quaternion = (Mi @ qw.to_matrix() @ M).to_quaternion(); p.location = Mi @ Vector(l)
            p.keyframe_insert("rotation_quaternion", frame=f); p.keyframe_insert("location", frame=f)
    return act
def S(r=(0, 0, 0), l=(0, 0, 0)): return (r, l)
ruhe = {}
for f in (0, 18, 36, 54, 72):
    w = math.sin(2 * math.pi * f / 72)
    ruhe[f] = {"becken": S((0, 2 * w, 0)), "stamm": S((0, 3 * w, 0)), "krone": S((2 * abs(w), 5 * w, 0)), "arm.L": S((0, -8 - 6 * w, 0)), "arm.R": S((0, 8 - 6 * w, 0))}
bewegung("ruhe", 73, True, ruhe)
def watscheln(bilder, hub, neig, schw):
    d = {}; n = 8
    for k in range(n + 1):
        f = round(k * (bilder - 1) / n); t = 2 * math.pi * k / n; s = math.sin(t); c = abs(math.cos(t))
        d[f] = {"wurzel": S((0, 0, 0), (0, 0, hub * (1 - c))), "becken": S((neig, 9 * s, 0)), "stamm": S((0, 4 * s, 0)), "krone": S((-neig / 2, -6 * s, 0)),
                "fuss.L": S((-25 * max(0, s), 0, 0), (0, -0.04 * max(0, s), 0.05 * max(0, s))), "fuss.R": S((-25 * max(0, -s), 0, 0), (0, -0.04 * max(0, -s), 0.05 * max(0, -s))),
                "arm.L": S((schw * s, -15, 0)), "arm.R": S((-schw * s, 15, 0))}
    return d
bewegung("gehen", 33, True, watscheln(33, 0.03, 6, 25))
bewegung("laufen", 17, True, watscheln(17, 0.08, 14, 40))
fr = {0: {}, 6: {"wurzel": S(l=(0, 0, -0.04)), "becken": S((10, 0, 0)), "arm.L": S((0, 20, 0)), "arm.R": S((0, -20, 0))}}          # in die Knie
fr[12] = {"wurzel": S(l=(0, 0, 0.22)), "becken": S((-6, 0, 0)), "arm.L": S((-35, -45, 0)), "arm.R": S((-35, 45, 0)), "fuss.L": S((-20, 0, 0)), "fuss.R": S((-20, 0, 0))}   # Hüpfer, Arme hoch
fr[18] = {"wurzel": S(l=(0, 0, 0)), "becken": S((5, 0, 0)), "arm.L": S((-30, -40, 0)), "arm.R": S((-30, 40, 0))}
for k, f in enumerate(range(21, 44, 3)):                                                          # Krone schütteln
    s = 1 if k % 2 else -1; fr[f] = {"becken": S((0, 4 * s, 0)), "stamm": S((0, 6 * s, 6 * s)), "krone": S((0, 14 * s, 18 * s)), "arm.L": S((-30, -35 - 12 * s, 0)), "arm.R": S((-30, 35 - 12 * s, 0))}
fr[48] = {}
bewegung("freude", 49, False, fr)
arm.animation_data.action = None
for p in pb: p.rotation_quaternion = (1, 0, 0, 0); p.location = (0, 0, 0)

for o in bpy.data.objects: o.select_set(o.type in ("ARMATURE", "MESH"))
bpy.ops.export_scene.gltf(filepath=GLB, export_format="GLB", use_selection=True, export_animations=True, export_animation_mode="ACTIONS", export_force_sampling=True,
                          export_yup=True, export_skins=True, export_optimize_animation_size=True)
akt = {x.name: {"bilder": int(x["bilder"]), "rate": 24, "schleife": bool(x["schleife"])} for x in bpy.data.actions}
json.dump({"teile": {"koerper": {"art": "koerper", "platz": None, "bewegungen": []}}, "aktionen": akt}, open(JSN, "w"), indent=1, ensure_ascii=False)
print("exportiert", GLB, list(akt))
