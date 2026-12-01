"""Mythara Fabrik – Helden v4: ein Rüstungsset in eine Stufe einfärben (nur Textur, Netz bleibt gleich).

  <blender-python> fabrik/v4_stufe.py -- <quelle.glb> <ziel.glb> <stufe>
  stufe: gewoehnlich | selten | episch | legendaer | mythisch

Gefärbt werden die Farbtexturen von Kopf, Brust und Beinen (Helmet_*, UpperBody_*, LowerBody_*) in einem Durchgang.
Jeder Bildpunkt wird nach seiner Farbe (Lab) einem Werkstoff zugeordnet, und jeder Werkstoff bekommt je Stufe seine eigene Behandlung –
der Werkstoff bleibt erkennbar (Leder bleibt Leder), die Stufe zeigt sich in drei Dingen, die mit der Stufe wertiger werden:
  Stoff     (farbig, nicht braun)      Stufenfarbe: verblichen graubraun → waldgrün → königsblau-violett → karmesin → schillerndes Violett
  Beschlag  (helles Braun/Kupfer), Borte (heller Stoffrand), Zier (schmale Randleisten blanker Platten)
                                       Eisen → Kupfer/Stahl → Silber → Gold → Weißgold; ab episch leuchten sie (blau, orange, türkis–magenta)
  Leder     (dunkles Braun)            ausgeblichen → wie geliefert → dunkel und satt → fast schwarz mit Rotstich → nachtviolett
  Platte    (helles Grau)              stumpfes, rostiges Eisen → blanker Stahl → gebläuter Stahl → dunkler Stahl mit Goldzier → Obsidian mit Schillern
Dunkles Grau (Unterzeug, Kettenhemd) und der schwarze Texturrand bleiben unverändert.
"""
import os, sys
import numpy as np
import bpy
from PIL import Image

a_ = sys.argv[sys.argv.index("--") + 1:]; QUELLE, ZIEL, STUFE = a_[:3]
STUFEN = ("gewoehnlich", "selten", "episch", "legendaer", "mythisch")
if STUFE not in STUFEN: sys.exit("Stufe unbekannt: " + STUFE)
def lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def srgb(c): return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(np.clip(c, 0, None), 1 / 2.4) - 0.055)
M_ = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]]); W_ = np.array([0.95047, 1.0, 1.08883])
def lab(rgb):
    x = (lin(rgb) @ M_.T) / W_; f = np.where(x > 0.008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[:, 1] - 16, 500 * (f[:, 0] - f[:, 1]), 200 * (f[:, 1] - f[:, 2])], 1)
def rgb(L):
    fy = (L[:, 0] + 16) / 116; fx = fy + L[:, 1] / 500; fz = fy - L[:, 2] / 200; f = np.stack([fx, fy, fz], 1)
    x = np.where(f ** 3 > 0.008856, f ** 3, (f - 16 / 116) / 7.787) * W_; return np.clip(srgb(x @ np.linalg.inv(M_).T), 0, 1)

# je Stufe: Stofffarbe (a, b, Helligkeit ×), Leder (Helligkeit ×, Sättigung ×, a +, b +), Platte (Helligkeit ×, a, b), Edelmetall (Helligkeit ×, +, a, b), Leuchten (Stärke, Farbe)
STOFF = {"gewoehnlich": (3, 9, 0.80), "selten": (-26, 24, 1.0), "episch": (22, -44, 0.95), "legendaer": (48, 24, 0.92), "mythisch": (30, -34, 0.70)}
LEDER = {"gewoehnlich": (0.95, 0.35, 0, 0), "selten": (1, 1, 0, 0), "episch": (0.78, 1.0, 2, 0), "legendaer": (0.58, 0.8, 9, -2), "mythisch": (0.42, 0.3, 8, -12)}
PLATTE = {"gewoehnlich": (0.66, 4, 10), "selten": (1.0, 0, 0), "episch": (0.50, -2, -16), "legendaer": (0.46, 4, 7), "mythisch": (0.30, 12, -18)}
EDEL = {"gewoehnlich": (0.70, -4, 1, 3), "selten": None, "episch": (1.08, 8, -1, -5), "legendaer": (0.98, 6, 7, 46), "mythisch": (1.0, 20, 2, 10)}
GLUT = {"gewoehnlich": (0, None), "selten": (0, None), "episch": (0.45, (0.35, 0.6, 1.0)), "legendaer": (0.9, (1.0, 0.55, 0.12)), "mythisch": (1.4, None)}

bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.abspath(QUELLE))
bilder = [b for b in bpy.data.images if "BaseColor" in b.name and any(t in b.name for t in ("Helmet", "UpperBody", "LowerBody"))]
if not bilder: sys.exit("keine Farbtexturen (…_Helmet/UpperBody/LowerBody_BaseColor) gefunden")
for img in bilder:
    B_, H_ = img.size; px = np.array(img.pixels[:], dtype=np.float32).reshape(-1, 4); L = lab(px[:, :3]); C = np.hypot(L[:, 1], L[:, 2]); h = np.degrees(np.arctan2(L[:, 2], L[:, 1])) % 360
    da = L[:, 0] > 4                                                         # schwarzer Texturrand: nichts
    grau = da & (C < 8); warm = da & ~grau & (h > 30) & (h < 95)             # Braun, Kupfer, Beige
    leder = warm & (L[:, 0] < 52); beschlag = warm & ~leder
    farbig = da & ~grau & ~warm; borte = farbig & (L[:, 0] > 60) & (C < 28); stoff = farbig & ~borte
    platte = grau & (L[:, 0] > 42)
    zier = np.zeros(len(L), bool)
    if platte.sum() > 0.2 * da.sum():                                        # nur bei Plattenrüstungen: schmale Texturstücke (Randleisten, Riemen, Nieten) werden zur Zier, große Platten bleiben ganz
        from PIL import ImageFilter
        r = max(2, round(B_ * float(os.environ.get("ZIER_BREITE", 0.009)))); bild_da = Image.fromarray((da.reshape(H_, B_) * 255).astype(np.uint8))
        gross = np.asarray(bild_da.filter(ImageFilter.MinFilter(2 * r + 1)).filter(ImageFilter.MaxFilter(2 * r + 3))).ravel() > 0   # Öffnung: was nach Schrumpfen und Wachsen bleibt, ist ein großes Stück
        zier = platte & ~gross
    edel = beschlag | borte | zier
    print(f"v4_stufe {img.name}: Stoff {stoff.sum() / da.sum():.0%}, Leder {leder.sum() / da.sum():.0%}, Platte {platte.sum() / da.sum():.0%}, Beschlag {beschlag.sum() / da.sum():.0%}, Borte {borte.sum() / da.sum():.0%}, Zier {zier.sum() / da.sum():.0%}")
    N = L.copy(); v_, u_ = np.divmod(np.arange(len(L)), B_); u_ = u_ / B_; v_ = v_ / H_; sch = np.stack([np.sin(u_ * 9 + v_ * 5), np.cos(u_ * 7 - v_ * 8)], 1)
    def farbe(maske, a, b, fL=1.0, dL=0.0, rest=0.25):                       # Farbton ersetzen, Helligkeitsmuster und etwas Struktur behalten
        if not maske.any(): return
        N[maske, 0] = L[maske, 0] * fL + dL; N[maske, 1] = a + (L[maske, 1] - L[maske, 1].mean()) * rest; N[maske, 2] = b + (L[maske, 2] - L[maske, 2].mean()) * rest
    a, b, fL = STOFF[STUFE]; farbe(stoff, a, b, fL)
    if STUFE == "mythisch" and stoff.any(): N[stoff, 1] += 12 * sch[stoff, 0]; N[stoff, 2] += 14 * sch[stoff, 1]
    fL, fC, da_, db_ = LEDER[STUFE]; N[leder, 0] = L[leder, 0] * fL; N[leder, 1] = L[leder, 1] * fC + da_; N[leder, 2] = L[leder, 2] * fC + db_
    fL, a, b = PLATTE[STUFE]; pl = platte & ~zier
    if STUFE != "selten": N[pl, 0] = L[pl, 0] * fL; N[pl, 1] = a; N[pl, 2] = b
    if STUFE == "mythisch": N[pl, 1] += 9 * sch[pl, 0]; N[pl, 2] += 9 * sch[pl, 1]
    if STUFE == "gewoehnlich" and pl.any(): rost = pl & (L[:, 0] < np.percentile(L[pl, 0], 30)); N[rost, 1] += 6; N[rost, 2] += 10   # Rostflecken in den dunkleren Stellen
    if EDEL[STUFE]:
        fL, dL, a, b = EDEL[STUFE]; farbe(edel, a, b, fL, dL, 0.1)
        if STUFE == "legendaer": N[edel, 0] = np.clip(N[edel, 0], 45, 88)    # Gold braucht Helligkeit
    px[:, :3] = rgb(N); img.pixels[:] = px.ravel(); img.pack()
    staerke, gfarbe = GLUT[STUFE]
    if staerke and edel.any():                                               # Leuchtkarte: Beschläge, Borten und Zier, weich ausgeblendet
        hell = edel & (L[:, 0] > np.percentile(L[edel, 0], 35))
        g = np.asarray(Image.fromarray((hell.reshape(H_, B_) * 255).astype(np.uint8)).resize((B_ // 2, H_ // 2), Image.BILINEAR).resize((B_, H_), Image.BILINEAR), np.float32).ravel() / 255
        t_ = (np.sin(v_ * 12 + u_ * 3) + 1) / 2; f_ = np.stack([0.2 + 0.8 * t_, 0.85 - 0.6 * t_, np.ones_like(t_)], 1) if gfarbe is None else np.tile(np.array(gfarbe, np.float32), (len(L), 1))
        e = np.zeros((len(L), 4), np.float32); e[:, 3] = 1; e[:, :3] = g[:, None] * f_
        eb = bpy.data.images.new(img.name.replace("BaseColor", "Glut"), B_, H_); eb.pixels[:] = e.ravel(); eb.pack()
        for m in bpy.data.materials:
            if not m.node_tree: continue
            bs = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None); uv = next((n for n in m.node_tree.nodes if n.type == "TEX_IMAGE" and n.image == img), None)
            if not bs or not uv: continue
            t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = eb
            if uv.inputs["Vector"].is_linked: m.node_tree.links.new(uv.inputs["Vector"].links[0].from_socket, t.inputs["Vector"])
            m.node_tree.links.new(t.outputs["Color"], bs.inputs["Emission Color"]); bs.inputs["Emission Strength"].default_value = staerke
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=os.path.abspath(ZIEL), export_format="GLB", use_selection=True, export_skins=True, export_animations=False, export_image_format="WEBP")
print(f"v4_stufe {STUFE}: {ZIEL}")
