"""Mythara Fabrik – Helden v4: den Trainingsbogen in Stufen und als Wachbogen einfärben (nur Textur; Netz und Spann-Form „Draw“ bleiben).

  <blender-python> fabrik/v4_bogen_stufen.py -- <quelle.glb> <ziel.glb> <gewoehnlich|wache|selten|episch|legendaer|mythisch> [laenge=1.0]
  laenge: Kurzbogen 0.85, Langbogen 1.3 (der Trainingsbogen ist 1,26 m lang)

Die Textur des Bogens ist ein Blatt mit festen Feldern (links Holz, Mitte Griffwicklung, rechts oben Wurfarm-Enden, darunter Sehne, unten Zierfaden).
Jedes Feld bekommt je Fassung seine Farbe; das Muster (Maserung, Rillen) bleibt:
  gewoehnlich  verwittertes graues Holz, stumpfe Wicklung, Enden aus Eisen
  wache        dunkel gebeiztes Holz, stahlblaue Wicklung und Faden, Enden aus Stahl (Farben der Wacht)
  selten       sattes Honigholz, waldgrüne Wicklung, Enden aus Messing
  episch       Nussbaum, königsblaue Wicklung, Enden aus Silber – leuchten schwach blau
  legendaer    Mahagoni, karmesinrote Wicklung, Enden und Faden aus Gold – leuchten orange
  mythisch     Ebenholz mit Violettstich, violette Wicklung, Enden aus Weißgold, Sehne und Enden leuchten türkis bis magenta
"""
import os, sys
import numpy as np
import bpy
a_ = sys.argv[sys.argv.index("--") + 1:]; QUELLE, ZIEL, ART = a_[:3]; opt = dict(x.split("=", 1) for x in a_[3:] if "=" in x)
LAENGE = float(opt.get("laenge", 1.0))                                       # Kurzbogen 0.85, Langbogen 1.3: Bogen und Spannweg strecken, die Griffdicke quer zur Hand bleibt fast gleich
def lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def srgb(c): return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(np.clip(c, 0, None), 1 / 2.4) - 0.055)
M_ = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]]); W_ = np.array([0.95047, 1.0, 1.08883])
def lab(rgb):
    x = (lin(rgb) @ M_.T) / W_; f = np.where(x > 0.008856, np.cbrt(x), 7.787 * x + 16 / 116); return np.stack([116 * f[:, 1] - 16, 500 * (f[:, 0] - f[:, 1]), 200 * (f[:, 1] - f[:, 2])], 1)
def rgb(L):
    fy = (L[:, 0] + 16) / 116; fx = fy + L[:, 1] / 500; fz = fy - L[:, 2] / 200; f = np.stack([fx, fy, fz], 1)
    x = np.where(f ** 3 > 0.008856, f ** 3, (f - 16 / 116) / 7.787) * W_; return np.clip(srgb(x @ np.linalg.inv(M_).T), 0, 1)
# je Feld: (a, b, Helligkeit ×, Helligkeit +); None = unverändert
FARBEN = {
    "gewoehnlich": dict(holz=(2, 8, 0.82, 0), wickel=(3, 8, 0.85, 0), enden=(0, 3, 0.62, 0), sehne=None, faden=(4, 8, 0.9, 0)),
    "wache":       dict(holz=(8, 16, 0.55, 0), wickel=(-4, -24, 1.0, 4), enden=(-1, -4, 0.85, 4), sehne=None, faden=(-2, -30, 1.0, 6)),
    "selten":      dict(holz=(14, 44, 0.98, 0), wickel=(-24, 22, 1.05, 4), enden=(6, 40, 0.95, 0), sehne=None, faden=(-30, 26, 1.0, 6)),
    "episch":      dict(holz=(12, 20, 0.55, 0), wickel=(18, -46, 1.05, 4), enden=(-1, -5, 1.0, 12), sehne=None, faden=(14, -44, 1.1, 8)),
    "legendaer":   dict(holz=(26, 22, 0.50, 0), wickel=(48, 26, 1.0, 2), enden=(7, 52, 0.95, 6), sehne=(2, 14, 1.0, 0), faden=(8, 54, 1.4, 14)),
    "mythisch":    dict(holz=(10, -12, 0.26, 0), wickel=(34, -36, 0.95, 2), enden=(2, 10, 1.0, 16), sehne=(-14, -8, 1.0, 2), faden=(40, -30, 1.3, 10)),
}
GLUT = {"episch": (0.5, (0.35, 0.6, 1.0), ("enden",)), "legendaer": (0.9, (1.0, 0.55, 0.12), ("enden", "faden")), "mythisch": (1.3, None, ("enden", "sehne", "faden"))}
if ART not in FARBEN: sys.exit("Fassung unbekannt: " + ART)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.abspath(QUELLE))
img = next(b for b in bpy.data.images if "BaseColor" in b.name); B_, H_ = img.size; px = np.array(img.pixels[:], np.float32).reshape(-1, 4); L = lab(px[:, :3])
v, u = np.divmod(np.arange(B_ * H_), B_); u = u / B_; v = 1 - v / H_                                       # v von oben gezählt wie im Bild
FELD = {"holz": u < 0.5, "wickel": (u >= 0.5) & (u < 0.75), "enden": (u >= 0.75) & (v < 0.5), "sehne": (u >= 0.75) & (v >= 0.5) & (v < 0.75), "faden": (u >= 0.75) & (v >= 0.75)}
N = L.copy()
for name, f in FARBEN[ART].items():
    if f is None: continue
    m = FELD[name]; a, b, fL, dL = f; N[m, 0] = np.clip(L[m, 0] * fL + dL, 0, 97); N[m, 1] = a + (L[m, 1] - L[m, 1].mean()) * 0.25; N[m, 2] = b + (L[m, 2] - L[m, 2].mean()) * 0.25
if ART == "mythisch": N[FELD["wickel"], 1] += 10 * np.sin(v[FELD["wickel"]] * 40); N[FELD["wickel"], 2] += 10 * np.cos(v[FELD["wickel"]] * 31)   # Schillern
px[:, :3] = rgb(N); img.pixels[:] = px.ravel(); img.pack()
if ART in GLUT:
    staerke, farbe, felder = GLUT[ART]; g = np.zeros(B_ * H_, np.float32)
    for name in felder: g[FELD[name]] = 0.35 if name == "sehne" else 1.0
    t_ = (np.sin(v * 12 + u * 3) + 1) / 2; f_ = np.stack([0.2 + 0.8 * t_, 0.85 - 0.6 * t_, np.ones_like(t_)], 1) if farbe is None else np.tile(np.array(farbe, np.float32), (B_ * H_, 1))
    e = np.zeros((B_ * H_, 4), np.float32); e[:, 3] = 1; e[:, :3] = g[:, None] * f_ * (L[:, 0:1] / 100)
    eb = bpy.data.images.new("Bogen_Glut", B_, H_); eb.pixels[:] = e.ravel(); eb.pack()
    for m in bpy.data.materials:
        if not m.node_tree: continue
        bs = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None); uvn = next((n for n in m.node_tree.nodes if n.type == "TEX_IMAGE" and n.image == img), None)
        if not bs or not uvn: continue
        t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = eb
        if uvn.inputs["Vector"].is_linked: m.node_tree.links.new(uvn.inputs["Vector"].links[0].from_socket, t.inputs["Vector"])
        m.node_tree.links.new(t.outputs["Color"], bs.inputs["Emission Color"]); bs.inputs["Emission Strength"].default_value = staerke
if LAENGE != 1.0:
    for o in bpy.data.objects:
        if o.type == "MESH":
            hoch = int(np.argmax(o.dimensions)); quer = int(np.argmin(o.dimensions)); sk = [LAENGE] * 3; sk[quer] = LAENGE ** 0.35   # längs und zur Sehne hin voll, quer nur wenig
            o.scale = [o.scale[i] * sk[i] for i in range(3)]
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=os.path.abspath(ZIEL), export_format="GLB", use_selection=True, export_animations=False, export_morph=True, export_image_format="WEBP", export_extras=True)
print("v4_bogen_stufen:", ART, "→", ZIEL)
