"""Meshy-Modell (ohne Textur) -> 1,80 m, Füße am Boden, unterteilt, mit Punktfarben bemalt (Turmwächter: bemooster Stein; Grabwächter: rostiges Eisen, morscher Stoff)
  <blender-python> fabrik/meshy_bemalen.py <modell.glb> <ziel.glb> <turm|grab>
Danach: fabrik/rig.py (ausruestung.json mit den sechs Bewegungen), fabrik/export3d.py echtzeit=1 webp, gltf-transform meshopt (mobil: erst simplify --ratio 0.5)."""
import sys, math, numpy as np, bpy, bmesh
from mathutils import Matrix, Vector
q, ziel, typ = sys.argv[-4:-1] if sys.argv[-1].endswith(".png") else sys.argv[-3:]
vor = sys.argv[-1] if sys.argv[-1].endswith(".png") else None
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=q)
for o in list(bpy.data.objects):
    if o.type != "MESH": bpy.data.objects.remove(o)
ob = [o for o in bpy.data.objects if o.type == "MESH"][0]; bpy.context.view_layer.objects.active = ob; ob.select_set(True)
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM"); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = ob.data; me.materials.clear()
P = np.array([v.co[:] for v in me.vertices]); k = 1.8 / np.ptp(P[:, 2]); me.transform(Matrix.Scale(k, 4)); P = np.array([v.co[:] for v in me.vertices]); me.transform(Matrix.Translation(Vector((0, 0, -P[:, 2].min())))); P = np.array([v.co[:] for v in me.vertices])
print("ptp",np.ptp(P[:,2]),P.shape);yr = float(np.median(P[(P[:, 2] > 0.9) & (P[:, 2] < 1.4) & (np.abs(P[:, 0]) < 0.15), 1]))
me.transform(Matrix.Translation(Vector((0.0, -yr, 0))))
# unterteilen (flach, Form bleibt), damit die Punktfarben fein genug sind
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=2, use_grid_fill=True); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
me.update(); bpy.ops.object.shade_smooth()
P = np.array([v.co[:] for v in me.vertices]); N = np.array([v.normal[:] for v in me.vertices]); x, y, z = P.T
print("Punkte", len(P), "x", x.min(), x.max(), "y", y.min(), y.max(), "z", z.min(), z.max())
# Rauschen
rng = np.random.default_rng(7)
def vnoise(p, f, s):
    g = rng.random((17, 17, 17)); q_ = (p * f + s) % 16; i = np.floor(q_).astype(int); t = q_ - i; t = t * t * (3 - 2 * t); j = (i + 1) % 16; r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (t[:, 0] if dx else 1 - t[:, 0]) * (t[:, 1] if dy else 1 - t[:, 1]) * (t[:, 2] if dz else 1 - t[:, 2])
                r = r + w * g[(j if dx else i)[:, 0], (j if dy else i)[:, 1], (j if dz else i)[:, 2]]
    return r
n1, n2, n3 = vnoise(P, 3, 0), vnoise(P, 9, 3), vnoise(P, 24, 5)
def lin(h): h = h.lstrip("#"); c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]); return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def mix(a, b, t): t = np.clip(t, 0, 1)[:, None]; return a * (1 - t) + b * t
def sm(v, a, b): return np.clip((v - a) / (b - a), 0, 1)
AO = None
# ---- Ambient Occlusion in Punktfarben backen (Cycles, Prozessor) ----
def ao_backen():
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = 24; sc.cycles.bake_type = "AO"
    ca = me.color_attributes.new("ao", "FLOAT_COLOR", "POINT"); me.color_attributes.active_color = ca
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
    m = bpy.data.materials.new("m"); m.use_nodes = True; me.materials.append(m)
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS") if False else None
    sc.render.bake.target = "VERTEX_COLORS"; bpy.ops.object.bake(type="AO")
    a = np.zeros(len(me.vertices) * 4, np.float32); ca.data.foreach_get("color", a); return a.reshape(-1, 4)[:, 0]
AO = ao_backen(); AO = np.clip(AO, 0, 1)
me.color_attributes.remove(me.color_attributes["ao"]); me.materials.clear()
ys = y  # vorn = -y
if typ == "turm":
    STEIN, STEIN2, MOOS, MOOS2, HOLZ, EISEN, GRUEN = lin("8f8070"), lin("4a4540"), lin("5f7f30"), lin("33501f"), lin("4a3524"), lin("2f3236"), lin("5cff9a")
    c = mix(np.tile(STEIN, (len(P), 1)), np.tile(STEIN2, (len(P), 1)), (n1 - 0.5) * 2.2 + 0.35 + (n2 - 0.5) * 1.0)
    schaft = (x < -0.30) & (z < 1.45) & (np.abs(y) < 0.2); kopf_ = (x < -0.25) & (z >= 1.45)
    c = mix(c, np.tile(HOLZ, (len(P), 1)), schaft * sm(n2, 0.2, 0.5) * 0 + schaft * 1.0)
    c = mix(c, np.tile(EISEN, (len(P), 1)), kopf_ * 1.0)
    moos = sm(N[:, 2] * 0.8 + (n1 - 0.5) * 1.3 + (n2 - 0.5) * 0.6 + sm(1.4 - z, 0, 1.4) * 0.35, 0.24, 0.58) * (1 - schaft * 0.6)
    c = mix(c, mix(np.tile(MOOS, (len(P), 1)), np.tile(MOOS2, (len(P), 1)), n3), moos)
    c = c * (0.3 + 0.7 * AO)[:, None]
    # grünes Glühen: Augen (Helmschlitz vorn auf Augenhöhe) und Kanten des Schilds
    kopf_z = z.max() - 0.13; aug = (z > kopf_z - 0.035) & (z < kopf_z + 0.02) & (ys < -0.0) & (np.abs(x) < 0.07) & (N[:, 1] < -0.2)
    rand = (x > 0.12) & (ys < -0.1) & (AO > 0.9) & (n3 > 0.78) & (z > 0.4) & (z < 1.5)
    glow = np.clip(aug * 1.0 + rand * 0.5, 0, 1)
else:
    EISEN, EISEN2, ROST, STOFF, STOFF2, HAUT, GRUEN = lin("2a2f3a"), lin("4c5866"), lin("8a4a24"), lin("55261c"), lin("2f6a45"), lin("5e7f66"), lin("5dffc0")
    c = mix(np.tile(EISEN, (len(P), 1)), np.tile(EISEN2, (len(P), 1)), (n1 - 0.5) * 1.4 + 0.4 + (n3 - 0.5) * 0.6)
    c = mix(c, np.tile(ROST, (len(P), 1)), sm(n2 * 0.8 + n3 * 0.5 - 0.1 + (1 - AO) * 0.2, 0.55, 0.85) * 0.8)
    kopfz = z.max(); gesicht = (z > kopfz - 0.22) & (z < kopfz - 0.06) & (ys < 0.0) & (np.abs(x) < 0.09) & (N[:, 1] < -0.1)
    hand = (np.abs(x) > 0.5 * np.abs(x).max()) & (z > 0.45) & (z < 1.25) | (np.abs(x) > 0.62 * np.abs(x).max())
    stoff = ((np.abs(x) < 0.3) & (z > 0.5) & (z < 1.06) & (ys < -0.04)) | ((ys > 0.04) & (z > 0.4) & (z < 1.45) & (np.abs(x) < 0.42) & (N[:, 1] > 0.2)) | ((z > 0.15) & (z < 0.62) & (np.abs(x) < 0.3) & (ys < -0.05))
    c = mix(c, mix(np.tile(STOFF, (len(P), 1)), np.tile(STOFF2, (len(P), 1)), n1 + (n3 - 0.5) * 0.6), stoff * 0.95)
    c = mix(c, np.tile(HAUT, (len(P), 1)) * (0.7 + 0.5 * n2)[:, None], np.maximum(gesicht, hand) * 0.95)
    c = c * (0.28 + 0.72 * AO)[:, None]
    aug = (z > kopfz - 0.14) & (z < kopfz - 0.09) & (ys < 0.0) & (np.abs(x) > 0.012) & (np.abs(x) < 0.07) & (N[:, 1] < -0.2)
    glow = aug * 1.0
g_ = c.mean(1, keepdims=True); c = np.clip(g_ + (c - g_) * 1.2, 0, None)  # kräftigere Farben
# Glühen als Farbe (leuchtend, über dem Weiß): einfach hell einfärben
c = mix(c, np.tile(GRUEN, (len(P), 1)) * 1.0, glow)
# zurück nach sRGB für die Punktfarben des Modells (der Export nimmt Linearwerte; Blender legt die Punktfarben als Linear ab)
ca = me.color_attributes.new("Col", "BYTE_COLOR", "POINT"); arr = np.concatenate([c, np.ones((len(P), 1))], 1).astype(np.float32).ravel(); ca.data.foreach_set("color", arr); me.color_attributes.active_color = ca
mt = bpy.data.materials.new("koerper"); mt.use_nodes = True; nt = mt.node_tree; f = nt.nodes.new("ShaderNodeVertexColor"); f.layer_name = "Col"; nt.links.new(f.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"]); nt.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.9; me.materials.append(mt)
bpy.ops.object.select_all(action="DESELECT"); ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=ziel, export_format="GLB", use_selection=True, export_vertex_color="ACTIVE" if hasattr(bpy.types, "x") else "MATERIAL", export_attributes=False)
print("fertig", ziel)
