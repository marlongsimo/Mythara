# Stil-Leitfaden Abschnitt 8: Meshy-Netz ohne Textur selbst färben (Vierbeiner-Zonen; Farben oben anpassen).
# Färbt ein Meshy-Netz ohne Textur nach dem Stil-Leitfaden: Flächenfarben aus Palette, Facetten, ±8 % Streuung.
# blender -- <in.glb> <out.glb> <hoehe>
import bpy, sys, random, mathutils
a = sys.argv[sys.argv.index("--") + 1:]; IN, OUT, H = a[0], a[1], float(a[2])
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=IN)
ms = [o for o in bpy.context.scene.objects if o.type == "MESH"]
bpy.ops.object.select_all(action="DESELECT")
for o in ms: o.select_set(True)
bpy.context.view_layer.objects.active = ms[0]
if len(ms) > 1: bpy.ops.object.join()
o = bpy.context.view_layer.objects.active; o.parent = None
o.data.transform(o.matrix_world); o.matrix_world = mathutils.Matrix.Identity(4)
me = o.data; vs = [v.co for v in me.vertices]
lo = min(v.z for v in vs); hi = max(v.z for v in vs); s = H / (hi - lo)
cx = sum(v.x for v in vs) / len(vs); cy = sum(v.y for v in vs) / len(vs)
me.transform(mathutils.Matrix.Scale(s, 4) @ mathutils.Matrix.Translation((-cx, -cy, -lo)))
vs = [v.co for v in me.vertices]
# Längsachse und Kopf finden
ex = max(v.x for v in vs) - min(v.x for v in vs); ey = max(v.y for v in vs) - min(v.y for v in vs)
ax = 0 if ex > ey else 1
lmin = min(v[ax] for v in vs); lmax = max(v[ax] for v in vs); L = lmax - lmin
def endz(seite):
    sel = [v.z for v in vs if (v[ax] - lmin) / L > 0.8] if seite > 0 else [v.z for v in vs if (v[ax] - lmin) / L < 0.2]
    return max(sel)
kopf = 1 if endz(1) > endz(-1) else -1
def vorne(p): t = (p[ax] - lmin) / L; return t if kopf > 0 else 1 - t
# Kopf nach -Y (glTF +Z vorwärts nach Export) drehen: Blender -Y = vorne
win = {(0, 1): 1.5708, (0, -1): -1.5708, (1, 1): 3.14159, (1, -1): 0.0}[(ax, kopf)]
me.transform(mathutils.Matrix.Rotation(win, 4, "Z")); vs = [v.co for v in me.vertices]
lmin = min(-v.y for v in vs); lmax = max(-v.y for v in vs); L = lmax - lmin
def vorne(p): return (-p.y - lmin) / L
hx = lambda h: mathutils.Color((int(h[1:3], 16) / 255, int(h[3:5], 16) / 255, int(h[5:7], 16) / 255))
FELL, RUECKEN, BAUCH, BEIN, PFOTE, NASE, SPITZE = map(hx, ["#7a6a56", "#4a3f33", "#cfc2a4", "#5e5042", "#3a302a", "#1e1a18", "#8a7488"])
random.seed(3)
if not me.color_attributes: me.color_attributes.new("Col", "BYTE_COLOR", "CORNER")
ca = me.color_attributes[0]
for p in me.polygons:
    p.use_smooth = False
    c = p.center; n = p.normal; f = vorne(c); hz = c.z / H
    col = FELL.copy()
    if hz < 0.06: col = PFOTE
    elif hz < 0.32 and abs(c.x) > 0.02 and f > 0.12: col = BEIN
    if n.z < -0.35 and hz > 0.2: col = BAUCH
    if f > 0.62 and n.z < 0.1 and hz > 0.3 and hz < 0.72 and n.y < 0.2: col = BAUCH  # Kehle/Brust
    if n.z > 0.5 and hz > 0.55: col = RUECKEN
    if hz > 0.78 and f < 0.75 and n.z > 0.2: col = SPITZE if random.random() < 0.35 else RUECKEN
    if f > 0.965: col = NASE
    k = 0.92 + random.random() * 0.16
    rgb = (min(1, col.r * k), min(1, col.g * k), min(1, col.b * k * 0.99))
    for li in p.loop_indices: ca.data[li].color_srgb = (*rgb, 1.0)
m = bpy.data.materials.new("heidewolf"); m.use_nodes = True
b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.9; b.inputs["Metallic"].default_value = 0
at = m.node_tree.nodes.new("ShaderNodeVertexColor"); at.layer_name = ca.name
m.node_tree.links.new(at.outputs["Color"], b.inputs["Base Color"])
me.materials.clear(); me.materials.append(m)
for x in list(bpy.context.scene.objects):
    if x != o: bpy.data.objects.remove(x)
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_vertex_color="ACTIVE")
print("FERTIG", len(me.polygons), "Flächen, Kopfachse", ax, kopf)
