"""Mythara Fabrik – Körpertextur einer Grundfigur für die Hautfärbung im Spiel vorbereiten (welt3d/held3d.ts hautFaerben).

  <blender-python> fabrik/haut_vorbereiten.py -- <grundfigur.glb> <ziel.glb> [quelle=tripo.glb kleid=6,7 hemd=3] [probe=r,g,b]

Das Spiel färbt Pixel um, die wie Haut aussehen (sRGB: r−g > 0,15, r−b > 0,2, Sättigung > 0,36): Zielfarbe × Helligkeit / HAUT_BEZUG.
1. HAUT_BEZUG messen: mittlere Helligkeit (0–255) der Hautpixel unter koerper.gesicht, koerper.arme, koerper.haende.
2. Kleidung, die wie Haut aussieht, aus dem Hautbereich schieben – Sättigung knapp unter die Schwelle, Farbton bleibt fast gleich:
   unter koerper.fuesse alles; überall dunkles Leder (Helligkeit < dunkel=0,30); mit quelle=<tripo.glb> (gleiche Textur)
   die UV-Bereiche ganzer Kleidungsteile kleid=6,7 und das Hemd hemd=3 ganz, ohne V-Ausschnitt vorn oben (hemd_v=Breite,Tiefe relativ zur Quelle, 0.06,0.1).
eine_haut=1: eine feste Hautfarbe für alle Spieler (Textur unverändert sichtbar, die Spielfärbung greift nirgends).
nur_haut=1: Baukasten-Körper – Kleidung nicht verändern; probe/bild färben nur die Hautstellen (schaedel, gesicht, hals, arme, haende).
bild=<ziel.webp>: nur die (mit probe umgefärbte) Körpertextur speichern – die Hauttexturen img/figuren-echt3d/haut/<figur>.<haut>.webp.
probe=r,g,b: zusätzlich alle Hautpixel so umfärben, wie das Spiel es mit dieser Hautfarbe täte (nur zur Ansicht, nicht fürs Spiel).
"""
import os, sys
import bpy
import numpy as np

a = sys.argv[sys.argv.index("--") + 1:]; Q, Z = a[0], a[1]; opt = dict(x.split("=", 1) for x in a[2:] if "=" in x)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=Q)
koerper = [o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("koerper.")]
bilder = {n.image for o in koerper for m in o.data.materials for n in m.node_tree.nodes if n.type == "TEX_IMAGE" and n.image}
assert len(bilder) == 1, f"erwartet eine Körpertextur, gefunden {len(bilder)}"
im = bilder.pop(); W, H = im.size; px = np.array(im.pixels[:], np.float32).reshape(H, W, 4); rgb = px[..., :3]   # Bildpixel wie gespeichert (sRGB)

def maske_stelle(namen, auswahl=None):
    """Pixel, die die UV-Dreiecke dieser Körperstellen bedecken (auswahl: nur Flächen, für die auswahl(o, polygon) wahr ist)"""
    m = np.zeros((H, W), bool); yy, xx = np.mgrid[0:H, 0:W]; P = np.stack([xx + 0.5, yy + 0.5], -1)
    for o in koerper:
        if o.name.split(".", 1)[1] not in namen: continue
        uv = o.data.uv_layers.active.data
        for p in o.data.polygons:
            if auswahl and not auswahl(o, p): continue
            pts = [np.array([uv[l].uv[0] % 1 * W, uv[l].uv[1] % 1 * H]) for l in p.loop_indices]
            for i in range(1, len(pts) - 1):
                A, B, C = pts[0], pts[i], pts[i + 1]; x0, x1 = int(max(0, min(A[0], B[0], C[0]))), int(min(W - 1, max(A[0], B[0], C[0])) + 1)
                y0, y1 = int(max(0, min(A[1], B[1], C[1]))), int(min(H - 1, max(A[1], B[1], C[1])) + 1)
                if x1 <= x0 or y1 <= y0: continue
                q = P[y0:y1, x0:x1]; v0, v1, v2 = C - A, B - A, q - A; d00, d01, d11 = v0 @ v0, v0 @ v1, v1 @ v1
                d20 = v2 @ v0; d21 = v2 @ v1; den = d00 * d11 - d01 * d01
                if abs(den) < 1e-9: continue
                u = (d11 * d20 - d01 * d21) / den; v = (d00 * d21 - d01 * d20) / den
                m[y0:y1, x0:x1] |= (u >= -0.01) & (v >= -0.01) & (u + v <= 1.02)
    return m
mx, mn = rgb.max(-1), rgb.min(-1); sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
haut = ((rgb[..., 0] - rgb[..., 1]) > 0.15) & ((rgb[..., 0] - rgb[..., 2]) > 0.2) & (sat > 0.36)
lum = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
rein = maske_stelle({"gesicht", "ausschnitt", "arme", "haende"}) & haut
bezug = float(np.median(lum[rein]) * 255); print(f"haut_vorbereiten: HAUT_BEZUG = {bezug:.1f} (aus {int(rein.sum())} Hautpixeln)")
def maske_quelle(teile, v_ausnehmen=None):
    """Pixel der UV-Bereiche dieser Teile der Tripo-Quelle (gleiche Textur): quelle=<tripo.glb>"""
    m = np.zeros((H, W), bool)
    if "quelle" not in opt or not teile: return m
    vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=opt["quelle"]); neu = [o for o in bpy.data.objects if o not in vor]
    global koerper; alt = koerper; koerper = [o for o in neu if o.type == "MESH"]
    for o in koerper: o.name = "koerper." + o.name.split("_")[-1]
    aus = None
    if v_ausnehmen:                                                                                  # V-Ausschnitt (Haut) vorn oben im Hemd ausnehmen
        dx, dz = v_ausnehmen; ps = [o.matrix_world @ v.co for o in koerper for v in o.data.vertices]; zt = max(p.z for p in ps); ym = sum(p.y for p in ps) / len(ps)
        def aus(o, p):
            c = o.matrix_world @ p.center; v = abs(c.x) < dx * (c.z - (zt - dz)) / dz and c.z > zt - dz and c.y < ym + 0.02
            return not (v or c.z > zt - float(opt.get("hals", 0.045)))                                  # V vorn oder Hals rundum (oberer Rand des Hemdteils)
    m = maske_stelle(set(teile), aus); koerper = alt
    for o in neu: bpy.data.objects.remove(o)
    return m
rg = rgb[..., 0] - rgb[..., 1]
kleid = (maske_stelle({"fuesse"}) & haut) | (haut & (lum < float(opt.get("dunkel", 0.30))))                      # Schuhe; dunkles Leder überall
kleid |= maske_quelle([x for x in opt.get("kleid", "").split(",") if x]) & haut                                      # ganze Kleidungsteile (Hose, Gürtel)
VA = tuple(float(x) for x in opt.get("hemd_v", "0.06,0.1").split(","))
kleid |= maske_quelle([x for x in opt.get("hemd", "").split(",") if x], VA) & haut                                    # Hemd ganz, ohne den V-Ausschnitt
if opt.get("stellen_kleid", "1") == "1":                                                           # Module: Hemd/Hose/Schuhe sind ganze Körperstellen; helle Ärmel an den Armen
    kleid |= maske_stelle({"rumpf", "becken", "beine", "fuesse"}) & haut
    kleid |= maske_stelle({"arme"}) & haut & (lum * 255 > float(opt.get("aermel", 1.22)) * bezug)
# Kleidung aus dem Hautbereich schieben – mit der kleinsten Farbänderung: entweder Grün anheben (r−g < 0,12, Farbton etwas gelblicher,
# Sättigung bleibt) oder die Sättigung knapp unter 0,34 senken (Farbton bleibt, grauer); je Pixel das, was weniger verändert
k = np.clip(0.33 / np.maximum(sat, 1e-6), 0, 1)[..., None]; neu_s = mx[..., None] - (mx[..., None] - rgb) * k
neu_g = rgb.copy(); neu_g[..., 1] = np.maximum(rgb[..., 1], rgb[..., 0] - 0.12)
neu = np.where((np.abs(neu_g - rgb).sum(-1) <= np.abs(neu_s - rgb).sum(-1))[..., None], neu_g, neu_s)
rgb[kleid] = neu[kleid]; print(f"haut_vorbereiten: {int(kleid.sum())} Kleidungspixel aus dem Hautbereich geschoben")
if opt.get("eine_haut") == "1":                                                                    # eine Hautfarbe für alle: alle Pixel aus der Hauterkennung des Spiels schieben (kleinste Änderung je Pixel) → das Spiel färbt nichts um
    o_ = np.array(im.pixels[:], np.float32).reshape(H, W, 4)[..., :3]; mx_, mn_ = o_.max(-1), o_.min(-1); sa_ = np.where(mx_ > 0, (mx_ - mn_) / np.maximum(mx_, 1e-6), 0)
    trifft = ((o_[..., 0] - o_[..., 1]) > 0.125) & ((o_[..., 0] - o_[..., 2]) > 0.175) & (sa_ > 0.335)
    a_ = o_.copy(); a_[..., 1] = np.maximum(o_[..., 1], o_[..., 0] - 0.125)                         # Grün anheben (r−g ≤ 0,125)
    b_ = o_.copy(); b_[..., 2] = np.maximum(o_[..., 2], o_[..., 0] - 0.175)                         # Blau anheben (r−b ≤ 0,175)
    k_ = np.clip(0.33 / np.maximum(sa_, 1e-6), 0, 1)[..., None]; c_ = mx_[..., None] - (mx_[..., None] - o_) * k_   # Sättigung senken
    d = [np.abs(x - o_).sum(-1) for x in (a_, b_, c_)]; wahl = np.argmin(np.stack(d, -1), -1)
    neu_ = np.where((wahl == 0)[..., None], a_, np.where((wahl == 1)[..., None], b_, c_))
    rgb[:] = np.where(trifft[..., None], neu_, o_); print(f"haut_vorbereiten: eine Hautfarbe – {int(trifft.sum())} Pixel aus der Hauterkennung geschoben")
    HAUTMASKE = None
elif opt.get("nur_haut") == "1":                                                                     # Baukasten: Kleidung bleibt unverändert (Stellen mit haut false färbt das Spiel nicht)
    rgb[:] = np.array(im.pixels[:], np.float32).reshape(H, W, 4)[..., :3]
    HAUTMASKE = maske_stelle({"schaedel", "gesicht", "hals", "ausschnitt", "arme", "haende"})
else: HAUTMASKE = None
if HAUTMASKE is not None:                                                                          # Hautstellen: Hautpixel, die die Spielfärbung verfehlen würde (eingebackenes Licht → zu blass), sanft sättigen – Helligkeit bleibt
    L_ = (rgb @ np.array([0.299, 0.587, 0.114], np.float32))[..., None]; mx_, mn_ = rgb.max(-1), rgb.min(-1); sat_ = np.where(mx_ > 0, (mx_ - mn_) / np.maximum(mx_, 1e-6), 0)
    warm = (rgb[..., 0] >= rgb[..., 1]) & (rgb[..., 1] >= rgb[..., 2] - 0.02) & ((rgb[..., 0] - rgb[..., 2]) > 0.06) & (L_[..., 0] > 0.18) & (L_[..., 0] < 0.97)
    ok_ = ((rgb[..., 0] - rgb[..., 1]) > 0.17) & ((rgb[..., 0] - rgb[..., 2]) > 0.22) & (sat_ > 0.39)
    ziel_ = HAUTMASKE & warm & ~ok_; neu_ = rgb.copy()
    for kk in (1.15, 1.3, 1.5, 1.75, 2.0, 2.4, 3.0):
        c_ = np.clip(L_ + (rgb - L_) * kk, 0, 1); m_, n_ = c_.max(-1), c_.min(-1); s_ = np.where(m_ > 0, (m_ - n_) / np.maximum(m_, 1e-6), 0)
        gut = ((c_[..., 0] - c_[..., 1]) > 0.17) & ((c_[..., 0] - c_[..., 2]) > 0.22) & (s_ > 0.39) & ziel_ & ~ok_
        neu_[gut] = c_[gut]; ok_ = ok_ | gut
    rgb[ziel_] = neu_[ziel_]; print(f"haut_vorbereiten: {int(ziel_.sum())} blasse Hautpixel gesichert, davon {int((ziel_ & ok_).sum())} erreicht")
    # alle übrigen Pixel der Hautstellen (Lichtflecken, Schatten) erkennbar machen – gleiche Helligkeit, Hautton; das Spiel färbt nach Helligkeit × Hautfarbe
    mx_, mn_ = rgb.max(-1), rgb.min(-1); sat_ = np.where(mx_ > 0, (mx_ - mn_) / np.maximum(mx_, 1e-6), 0); L1 = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    ok2 = ((rgb[..., 0] - rgb[..., 1]) > 0.17) & ((rgb[..., 0] - rgb[..., 2]) > 0.22) & (sat_ > 0.39)
    auge = (rgb[..., 2] > rgb[..., 0] + 0.02) | (rgb[..., 1] > rgb[..., 0] + 0.02)                  # Augen, Brauen-/Lidfarben, die nicht warm sind
    rest = HAUTMASKE & ~ok2 & ~auge & (L1 > float(opt.get("dunkel_rest", 0.14)))
    ref = np.median(rgb[HAUTMASKE & ok2], 0); ref = ref / max(1e-6, float(ref @ np.array([0.299, 0.587, 0.114])))   # Hautton je Helligkeit 1
    A = np.clip(L1[..., None] * ref, 0, 1)                                                          # gleicher Ton (hell)
    Bv = np.stack([L1 + 0.141, np.maximum(0, L1 - 0.049), np.maximum(0, L1 - 0.119)], -1)               # feste Abstände (dunkel)
    def gut(c): m, n = c.max(-1), c.min(-1); return ((c[..., 0] - c[..., 1]) > 0.17) & ((c[..., 0] - c[..., 2]) > 0.22) & ((m - n) / np.maximum(m, 1e-6) > 0.39)
    gA, gB = gut(A), gut(np.clip(Bv, 0, 1)); neu2 = np.where(gA[..., None], A, np.clip(Bv, 0, 1))
    w2 = rest & (gA | gB); rgb[w2] = neu2[w2]; print(f"haut_vorbereiten: {int(w2.sum())} weitere Hautpixel (Licht/Schatten) erkennbar gemacht, {int((rest & ~(gA | gB)).sum())} nicht möglich")
if "probe" in opt:                                                                                     # Ansicht: wie das Spiel umfärbt
    f = np.array([float(x) for x in opt["probe"].split(",")], np.float32) / bezug
    mx, mn = rgb.max(-1), rgb.min(-1); sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    w = np.clip(((rgb[..., 0] - rgb[..., 1]) - 0.13) / 0.04, 0, 1) * np.clip(((rgb[..., 0] - rgb[..., 2]) - 0.18) / 0.04, 0, 1) * np.clip((sat - 0.34) / 0.04, 0, 1)
    if HAUTMASKE is not None: w = w * HAUTMASKE
    t = np.clip((rgb @ np.array([0.299, 0.587, 0.114], np.float32))[..., None] * f, 0, 1); rgb[:] = rgb * (1 - w[..., None]) + t * w[..., None]
px[..., :3] = rgb; im.pixels[:] = px.ravel(); im.update()
if "bild" in opt:                                                                                      # nur die Körpertextur speichern (Hauttexturen des Heldeneditors, echt3d/darsteller.ts haut())
    im.filepath_raw = os.path.abspath(opt["bild"]); im.file_format = "WEBP"; bpy.context.scene.render.image_settings.quality = 85; im.save(); print("haut_vorbereiten: Bild", opt["bild"]); sys.exit(0)
im.pack()
for x in bpy.data.actions: x.use_fake_user = True
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE"); arm.animation_data_create(); arm.animation_data.action = bpy.data.actions.get("ruhe")
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=os.path.abspath(Z), export_format="GLB", use_selection=True, export_animations=True, export_animation_mode="ACTIONS",
                          export_force_sampling=True, export_frame_range=False, export_skins=True, export_yup=True, export_image_format="WEBP")
print("haut_vorbereiten:", Z)
