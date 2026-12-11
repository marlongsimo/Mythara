import bpy, sys, math, os
import numpy as np
from mathutils import Vector
from PIL import Image
from scipy import ndimage
a = sys.argv[sys.argv.index("--") + 1:]; BL, OUT, G = a[0], a[1], int(a[2])
bpy.ops.wm.open_mainfile(filepath=BL); s = bpy.context.scene
arm = bpy.data.objects["Skeleton_Humanoid"]; body = [o for o in bpy.data.objects if o.type == "MESH"][0]; body.name = "Base_NewMale_Body"
if arm.animation_data: arm.animation_data.action = None
for pb in arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
bpy.context.view_layer.update()
# --- UV ---------------------------------------------------------------------------------------------------
bpy.ops.object.select_all(action="DESELECT"); body.select_set(True); bpy.context.view_layer.objects.active = body
while body.data.uv_layers: body.data.uv_layers.remove(body.data.uv_layers[0])
body.data.uv_layers.new(name="UV"); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=0.004, area_weight=0.6, correct_aspect=True, scale_to_bounds=False)
bpy.ops.uv.pack_islands(margin=0.004); bpy.ops.object.mode_set(mode="OBJECT")
# --- AO backen --------------------------------------------------------------------------------------------
img = bpy.data.images.new("Body_BaseColor", G, G); body.data.materials.clear()
m = bpy.data.materials.new("Body"); m.use_nodes = True; nt = m.node_tree; tex = nt.nodes.new("ShaderNodeTexImage"); tex.image = img; nt.nodes.active = tex
nt.links.new(tex.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"]); nt.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.85
body.data.materials.append(m)
s.render.engine = "CYCLES"; s.cycles.samples = 48; s.cycles.use_denoising = False; s.render.bake.margin = 6
bpy.ops.object.bake(type="AO")
ao = np.array(img.pixels[:], np.float32).reshape(G, G, 4)[..., 0]
# --- Position und Normale je Bildpunkt (Rasterung im UV-Raum) -----------------------------------------------------
me = body.data; me.calc_loop_triangles(); uv = me.uv_layers[0].data
P = np.zeros((G, G, 3), np.float32); N = np.zeros((G, G, 3), np.float32); cov = np.zeros((G, G), bool)
for t in me.loop_triangles:
    L = t.loops; U = np.array([[uv[l].uv[0] * G, uv[l].uv[1] * G] for l in L]); V = [me.vertices[i] for i in t.vertices]
    x0, x1 = int(max(0, np.floor(U[:, 0].min()) - 1)), int(min(G - 1, np.ceil(U[:, 0].max()) + 1)); y0, y1 = int(max(0, np.floor(U[:, 1].min()) - 1)), int(min(G - 1, np.ceil(U[:, 1].max()) + 1))
    xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
    d = (U[1, 1] - U[2, 1]) * (U[0, 0] - U[2, 0]) + (U[2, 0] - U[1, 0]) * (U[0, 1] - U[2, 1])
    if abs(d) < 1e-9: continue
    l0 = ((U[1, 1] - U[2, 1]) * (xs - U[2, 0]) + (U[2, 0] - U[1, 0]) * (ys - U[2, 1])) / d
    l1 = ((U[2, 1] - U[0, 1]) * (xs - U[2, 0]) + (U[0, 0] - U[2, 0]) * (ys - U[2, 1])) / d; l2 = 1 - l0 - l1
    ok = (l0 >= -0.02) & (l1 >= -0.02) & (l2 >= -0.02)
    pc = np.stack([np.array(v.co) for v in V]); nc = np.stack([np.array(v.normal) for v in V])
    pp = l0[..., None] * pc[0] + l1[..., None] * pc[1] + l2[..., None] * pc[2]; nn = l0[..., None] * nc[0] + l1[..., None] * nc[1] + l2[..., None] * nc[2]
    sub = (slice(y0, y1 + 1), slice(x0, x1 + 1)); P[sub][ok] = pp[ok]; N[sub][ok] = nn[ok]; cov[sub] |= ok
# Raender auffuellen (Padding)
idx = ndimage.distance_transform_edt(~cov, return_distances=False, return_indices=True)
P = P[idx[0], idx[1]]; N = N[idx[0], idx[1]]; AO = np.clip(ao[idx[0], idx[1]] if False else ao, 0, 1)
px, py, pz = P[..., 0], P[..., 1], P[..., 2]; nx, ny, nz = N[..., 0], N[..., 1], N[..., 2]
HAUT = np.array([212, 160, 122], np.float32); C = np.tile(HAUT, (G, G, 1)).astype(np.float32)
def mix(mask, farbe, k=1.0):
    global C
    mk = (np.clip(mask, 0, 1) * k)[..., None]; C = C * (1 - mk) + np.array(farbe, np.float32) * mk
def weich(d, r): return np.clip(1 - d / r, 0, 1)
# Hose, Guertel, Schuhe
rand = ndimage.gaussian_filter((np.random.RandomState(3).rand(G, G)), 4.0)
bein = np.clip((0.31 - abs(px)) / 0.004, 0, 1)                                                   # nur Beine und Hueften, Arme und Haende bleiben Haut
mix(np.clip((0.93 - pz) / 0.004, 0, 1) * np.clip((pz - 0.35) / 0.004, 0, 1) * bein, (100, 70, 46))               # Hose z 0.35 .. 0.93
mix(np.clip((0.35 - pz) / 0.004, 0, 1) * (pz > 0.30) * bein, (74, 52, 36))                                         # Saum (Aufschlag)
mix(np.clip((pz - 0.93) / 0.003, 0, 1) * np.clip((0.99 - pz) / 0.003, 0, 1) * bein, (66, 46, 32))                 # Guertel
mix(((abs(px + 0.0) < 0.016) & (pz > 0.935) & (pz < 0.985) & (ny < -0.4)).astype(np.float32), (200, 164, 62))   # Schnalle
mix(np.clip((0.092 - pz) / 0.004, 0, 1), (82, 56, 38))                                                      # Schuhe
mix(np.clip((0.115 - pz) / 0.004, 0, 1) * np.clip((pz - 0.088) / 0.004, 0, 1), (60, 42, 30))                # Schuhrand
# Gesicht
cx = -0.0075; ez = 1.686; vorn = (py < -0.09) & (ny < -0.15) & (pz > 1.58) & (pz < 1.78)
for sg in (-1, 1):
    ex = cx + sg * 0.030; e = ((px - ex) / 0.0118) ** 2 + ((pz - ez) / 0.0068) ** 2
    mix(vorn * (e < 1.25), (70, 48, 38), 0.75)                                    # Lidrand
    mix(vorn * (e < 1.0), (232, 228, 218))                                           # Augapfel
    r = np.sqrt((px - ex - sg * 0.0) ** 2 + (pz - ez + 0.0004) ** 2); mix(vorn * (r < 0.0052), (58, 78, 96)); mix(vorn * (r < 0.0026), (14, 14, 18)); mix(vorn * (e < 1.0) * (pz > ez + 0.0035), (60, 44, 36), 0.55)
    # Braue: Strecke von aussen (sg*0.052, ez+0.017) nach innen (sg*0.014, ez+0.0105)
    a0 = np.array([cx + sg * 0.054, ez + 0.0165]); a1 = np.array([cx + sg * 0.013, ez + 0.0105]); ab = a1 - a0; t = np.clip(((px - a0[0]) * ab[0] + (pz - a0[1]) * ab[1]) / (ab @ ab), 0, 1)
    dd = np.sqrt((px - (a0[0] + t * ab[0])) ** 2 + (pz - (a0[1] + t * ab[1])) ** 2); mix(vorn * (dd < 0.0030 * (1 - 0.35 * t)), (62, 42, 32), 0.92)
    mix(vorn * weich(np.sqrt((px - (cx + sg * 0.052)) ** 2 + (pz - 1.654) ** 2), 0.030), (226, 138, 118), 0.22)   # Wange
lip = ((px - cx) / 0.021) ** 2 + ((pz - 1.6275) / 0.0062) ** 2; mix(vorn * (lip < 1), (184, 104, 98), 0.8)
mund = np.sqrt(((np.clip(px - cx, -0.018, 0.018)) - (px - cx)) ** 2 + (pz - 1.6275) ** 2); mix(vorn * (mund < 0.0010), (104, 54, 54), 0.9)
# Augenbrauen-Ansatz/Schatten: nur durch AO. Beleuchtung einrechnen
shade = 0.50 + 0.50 * AO ** 0.85
C = C * shade[..., None] * (1.0 + 0.018 * (rand - rand.mean()) / max(rand.std(), 1e-6))[..., None]
out = Image.fromarray(np.clip(C, 0, 255).astype(np.uint8)); out = out.transpose(Image.FLIP_TOP_BOTTOM); out.save(OUT + "_textur.png")
# in Blender-Bild zurueck (Bild ist unten-links-Ursprung)
arr = np.asarray(Image.open(OUT + "_textur.png").transpose(Image.FLIP_TOP_BOTTOM).convert("RGB")).astype(np.float32) / 255
rgba = np.concatenate([arr, np.ones((G, G, 1), np.float32)], -1); img.pixels.foreach_set(rgba.ravel()); img.pack()
bpy.ops.wm.save_as_mainfile(filepath=OUT + "_tex.blend")
print("TEXTUR OK")
