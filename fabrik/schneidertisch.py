"""Mythara Fabrik – Schneidertisch (Station der Schneiderei, Big Update: Handwerk wird in Holzkunst und Schneiderei geteilt).
Webstuhl mit Gerbrahmen als EIN Modell, Größe und Stil wie die Werkbank (fabrik/werkbank.py): Bohlentisch 1,8 × 0,8 m, Platte auf 0,9 m.
Links ein kleiner Tisch-Webstuhl (Kettbaum, Litzenstab, halb gewebtes Tuch, Schiffchen), rechts ein Gerbrahmen mit eingespannter, verschnürter Haut,
auf der Platte Stoffstapel, Garnspulen, Schere und Schabeisen.
  <blender-python> fabrik/schneidertisch.py -- <ziel ohne Endung>   → <ziel>.blend; weiter mit fabrik/werkbank_backen.py (backt das Holz)"""
import bpy, math, sys, random
from mathutils import Vector
ziel = sys.argv[sys.argv.index("--")+1]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; random.seed(3)
def holz(name, farbe, rau=0.7, maser=8.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes["Principled BSDF"]; bs.inputs["Roughness"].default_value = rau
    tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (0.25, 6.0, 6.0)   # Maserung längs (x), fein quer
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    w = nt.nodes.new("ShaderNodeTexNoise"); w.inputs["Scale"].default_value = maser * 0.6; w.inputs["Detail"].default_value = 4; w.inputs["Distortion"].default_value = 1.5; nt.links.new(mp.outputs["Vector"], w.inputs["Vector"])
    r = nt.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = 0.35; r.color_ramp.elements[1].position = 0.65
    r.color_ramp.elements[0].color = [c * 0.78 for c in farbe] + [1]; r.color_ramp.elements[1].color = list(farbe) + [1]
    nt.links.new(w.outputs["Fac"], r.inputs["Fac"]); nt.links.new(r.outputs["Color"], bs.inputs["Base Color"]); return m
def metall(name, farbe, rau=0.4):
    m = bpy.data.materials.new(name); m.use_nodes = True; bs = m.node_tree.nodes["Principled BSDF"]; bs.inputs["Base Color"].default_value = list(farbe) + [1]; bs.inputs["Metallic"].default_value = 0.9; bs.inputs["Roughness"].default_value = rau; return m
HELL = holz("eiche", (0.55, 0.36, 0.18)); DUNKEL = holz("bein", (0.36, 0.22, 0.11), maser=5); EISEN = metall("eisen", (0.32, 0.32, 0.34)); MESSING = metall("messing", (0.75, 0.55, 0.22), 0.3)
def kiste(name, ort, mass, mat, dreh=(0, 0, 0), fase=0.012):
    bpy.ops.mesh.primitive_cube_add(location=ort, rotation=dreh); o = bpy.context.object; o.name = name; o.scale = [m / 2 for m in mass]
    bpy.ops.object.transform_apply(scale=True); b = o.modifiers.new("fase", "BEVEL"); b.width = fase; b.segments = 2; o.data.materials.append(mat); return o
def zyl(name, ort, r, h, mat, dreh=(0, 0, 0), n=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=h, location=ort, rotation=dreh); o = bpy.context.object; o.name = name; o.data.materials.append(mat); return o
L, T, H = 1.8, 0.8, 0.9                                                       # wie die Werkbank
_kiste = kiste
def kiste(name, ort, mass, mat, dreh=(0, 0, 0), fase=0.012):                 # ohne Fase (0) kein Bevel-Modifier, sonst bricht das Backen ab
    o = _kiste(name, ort, mass, mat, dreh, max(fase, 0.0001))
    if fase <= 0 or max(mass) < 0.5: o.modifiers.clear()                         # sparsam (Ziel ~2000 Dreiecke): Fasen nur an großen Teilen
    elif o.modifiers: o.modifiers[0].segments = 1
    return o
_zyl = zyl
def zyl(name, ort, r, h, mat, dreh=(0, 0, 0), n=16): return _zyl(name, ort, r, h, mat, dreh, min(n, 8))
def stoff(name, farbe, rau=0.95):
    m = bpy.data.materials.new(name); m.use_nodes = True; bs = m.node_tree.nodes["Principled BSDF"]; bs.inputs["Base Color"].default_value = list(farbe) + [1]; bs.inputs["Roughness"].default_value = rau; return m
KETTE = stoff("kettfaden", (0.55, 0.48, 0.34)); TUCH = stoff("tuch_rot", (0.42, 0.05, 0.04)); TUCH2 = stoff("tuch_blau", (0.05, 0.09, 0.24)); TUCH3 = stoff("tuch_hell", (0.6, 0.52, 0.36))
HAUT = stoff("haut", (0.30, 0.16, 0.08)); SCHNUR = stoff("schnur", (0.2, 0.14, 0.08)); GARN = [stoff("garn_rot", (0.45, 0.04, 0.03)), stoff("garn_gruen", (0.06, 0.2, 0.05)), stoff("garn_gelb", (0.6, 0.38, 0.06))]
for i in range(5): kiste(f"platte{i}", (0, -T / 2 + T / 10 + i * T / 5, H - 0.04), (L, T / 5 - 0.006, 0.08), HELL)
for sx in (-1, 1):
    for sy in (-1, 1): kiste("bein", (sx * (L / 2 - 0.12), sy * (T / 2 - 0.1), (H - 0.08) / 2), (0.11, 0.11, H - 0.08), DUNKEL)
    kiste("quer", (sx * (L / 2 - 0.12), 0, 0.2), (0.07, T - 0.2, 0.08), DUNKEL)
for sy in (-1, 1): kiste("zarge", (0, sy * (T / 2 - 0.1), H - 0.14), (L - 0.24, 0.05, 0.1), DUNKEL)
for i in range(4): kiste(f"boden{i}", (0, -T / 2 + 0.17 + i * 0.155, 0.27), (L - 0.36, 0.14, 0.025), HELL)            # Ablage unten
for i, m in enumerate((TUCH2, TUCH3, TUCH)): kiste(f"ballen{i}", (-0.45 + i * 0.02, -0.02, 0.33 + i * 0.07), (0.6, 0.4, 0.07), m, (0, 0, math.radians(4 * i)), 0.02)   # Stoffballen unten
# ---------------- Webstuhl links (x = -0.85 … -0.1): zwei Pfosten, Kettbaum oben, Brustbaum unten, Kettfäden, Litzenstab, gewebtes Tuch
X0, X1, YW = -0.82, -0.12, 0.18
for x in (X0, X1):
    kiste("webpfosten", (x, YW, H + 0.47), (0.06, 0.06, 0.94), DUNKEL)
    kiste("webfuss", (x, YW - 0.08, H + 0.03), (0.07, 0.3, 0.06), DUNKEL)
zyl("kettbaum", ((X0 + X1) / 2, YW, H + 0.88), 0.035, X1 - X0 + 0.12, HELL, (0, math.radians(90), 0), 12)
zyl("brustbaum", ((X0 + X1) / 2, YW - 0.12, H + 0.16), 0.03, X1 - X0 + 0.1, HELL, (0, math.radians(90), 0), 12)
w = math.atan2(0.12, 0.72)
kiste("kette", ((X0 + X1) / 2, YW - 0.06, H + 0.52), (X1 - X0 - 0.08, 0.004, 0.72), KETTE, (w, 0, 0), 0.0)                        # Kettfäden als Fläche
for k in range(5): kiste(f"faden{k}", (X0 + 0.1 + k * (X1 - X0 - 0.2) / 4, YW - 0.065, H + 0.52), (0.006, 0.006, 0.72), SCHNUR, (w, 0, 0), 0.0)
kiste("gewebe", ((X0 + X1) / 2, YW - 0.105, H + 0.3), (X1 - X0 - 0.08, 0.008, 0.26), TUCH, (w, 0, 0), 0.0)                          # schon gewebtes Tuch
for k in range(3): kiste(f"streifen{k}", ((X0 + X1) / 2, YW - 0.112, H + 0.22 + k * 0.07), (X1 - X0 - 0.08, 0.006, 0.02), TUCH3, (w, 0, 0), 0.0)
kiste("litzenstab", ((X0 + X1) / 2, YW - 0.05, H + 0.6), (X1 - X0 + 0.04, 0.03, 0.03), DUNKEL, (w, 0, 0))
bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=4, radius=0.09, location=(-0.45, -0.22, H + 0.035)); s_ = bpy.context.object; s_.scale = (1.4, 0.35, 0.25); s_.data.materials.append(HELL)   # Schiffchen
zyl("spule_im_schiff", (-0.45, -0.22, H + 0.05), 0.012, 0.12, GARN[0], (0, math.radians(90), 0), 8)
# ---------------- Gerbrahmen rechts (x = 0.35 … 0.85): Rahmen aus Stangen, leicht nach hinten geneigt, eingespannte Haut mit Schnüren
GX, GY, GW, GH = 0.6, 0.22, 0.5, 0.78; nei = math.radians(-12)
gr = bpy.data.objects.new("gerbrahmen", None); sc.collection.objects.link(gr); gr.location = (GX, GY, H + 0.05); gr.rotation_euler = (nei, 0, 0)
teile = []
for x in (-GW / 2, GW / 2): teile.append(zyl("rahmen_s", (x, 0, GH / 2), 0.025, GH + 0.1, DUNKEL, (0, 0, 0), 8))
for z in (0.04, GH): teile.append(zyl("rahmen_q", (0, 0, z), 0.022, GW + 0.12, DUNKEL, (0, math.radians(90), 0), 8))
import bmesh
bm = bmesh.new(); ring = []
for k in range(14):                                                           # Haut: unregelmäßiges Achteck, leicht gewölbt
    a = 2 * math.pi * k / 14; r = 1 + 0.12 * math.sin(3 * a) + 0.08 * math.cos(5 * a)
    ring.append(bm.verts.new((math.cos(a) * 0.17 * r, -0.01, GH / 2 + math.sin(a) * 0.28 * r)))
mitte = bm.verts.new((0, -0.035, GH / 2))
for k in range(14): bm.faces.new([ring[k], ring[(k + 1) % 14], mitte])
me = bpy.data.meshes.new("haut"); bm.to_mesh(me); h_ = bpy.data.objects.new("haut", me); sc.collection.objects.link(h_); me.materials.append(HAUT); teile.append(h_)
for k in range(0, 14, 2):                                                    # Schnüre von der Haut zum Rahmen
    p = ring[k].co; zr = min(max(p.z, 0.04), GH); ziel_ = Vector((GW / 2 * (1 if p.x > 0 else -1), 0, zr)) if abs(p.x) > 0.08 else Vector((p.x, 0, 0.04 if p.z < GH / 2 else GH))
    d = ziel_ - p; bpy.ops.mesh.primitive_cylinder_add(vertices=4, radius=0.005, depth=d.length, location=(p + ziel_) / 2); c = bpy.context.object
    c.rotation_mode = "QUATERNION"; c.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized()); c.data.materials.append(SCHNUR); teile.append(c)
for o in teile: o.parent = gr
for x in (GX - GW / 2, GX + GW / 2): kiste("gerbfuss", (x, GY, H + 0.03), (0.06, 0.3, 0.06), DUNKEL)
# ---------------- auf der Platte: Stoffstapel, Garnspulen, Schere, Schabeisen
for i, m in enumerate((TUCH3, TUCH2, TUCH)): kiste(f"stoff{i}", (0.05, -0.18, H + 0.02 + i * 0.03), (0.32, 0.24, 0.03), m, (0, 0, math.radians(6 * i - 6)), 0.008)
for i, m in enumerate(GARN):
    zyl(f"garn{i}", (0.32 + i * 0.09, -0.25, H + 0.05), 0.03, 0.08, m, n=10); zyl(f"garnrand{i}", (0.32 + i * 0.09, -0.25, H + 0.093), 0.036, 0.01, HELL, n=10)
for dw in (-14, 14): kiste("schere", (-0.1, -0.3, H + 0.012), (0.2, 0.018, 0.012), EISEN, (0, 0, math.radians(dw)), 0.004)
zyl("scherenauge", (-0.19, -0.3, H + 0.012), 0.025, 0.012, MESSING, n=8)
kiste("schabeisen", (0.62, -0.18, H + 0.012), (0.22, 0.05, 0.012), EISEN, (0, 0, math.radians(-20)), 0.004)
for sx in (-1, 1): kiste("schabgriff", (0.62 + sx * 0.13, -0.18 - sx * 0.047, H + 0.02), (0.07, 0.03, 0.03), DUNKEL, (0, 0, math.radians(-20)))
bpy.ops.mesh.primitive_plane_add(size=8); bpy.context.object.name = "Plane"
bpy.ops.wm.save_as_mainfile(filepath=ziel + ".blend"); print("Schneidertisch gespeichert", ziel + ".blend")
