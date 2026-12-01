"""Mythara Fabrik – eine geriggte Menschenfigur (figur.blend aus rig.py) zur Moorleiche machen (#193): vornübergebeugt, Arme greifend,
schlammig-moosig umgefärbt. Skelett, Gewichte und Bewegungen bleiben; die Haltung wird jedem Bild jeder Bewegung zugeschlagen.

  <blender-python> fabrik/moorleiche.py -- <figur.blend> <ziel.blend> [beugen=35] [arme=55] [schlamm=#6e5c40] [moos=#58693a] [haar=#3f4733]

beugen  Grad, um die sich Brust, Hals und Kopf zusammen nach vorn neigen (Brust die Hälfte, Hals und Kopf je ein Viertel)
arme    Grad, um die die Oberarme nach vorn gehoben werden (greifend, wie auf dem alten Bild)
schlamm, moos  Farbtöne der Haut/Kleidung: Helligkeit der Textur × Schlamm, in großen Flecken Moos
haar    Farbe von Haar und Bart (verfilzt, nass)
Danach: fabrik/export3d.py <ziel.blend> <moorleiche3d.glb> flaechen=12000 textur=1024 webp echtzeit=1
"""
import sys
import numpy as np
import bpy
from mathutils import Quaternion, Vector

a_ = sys.argv[sys.argv.index("--") + 1:]; quelle, ziel = a_[0], a_[1]; opt = dict(x.split("=", 1) for x in a_[2:] if "=" in x)
farbe = lambda h: np.array([int(h.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)            # sRGB, wie die Texturpixel
SCHLAMM, MOOS, HAAR = farbe(opt.get("schlamm", "#6e5c40")), farbe(opt.get("moos", "#58693a")), farbe(opt.get("haar", "#3f4733"))
BEUGEN, ARME = float(opt.get("beugen", 35)), float(opt.get("arme", 55))
bpy.ops.wm.open_mainfile(filepath=quelle)
arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")

# Haltung: Zusatzdrehung je Knochen, im Raum der Figur um die Querachse (x) – in den lokalen Raum des Knochens umgerechnet
def lokal(knochen, grad):
    m = arm.data.bones[knochen].matrix_local.to_quaternion(); w = Quaternion(Vector((1, 0, 0)), np.radians(grad))
    return m.inverted() @ w @ m
ZUSATZ = {"brust": lokal("brust", BEUGEN * 0.5), "hals": lokal("hals", BEUGEN * 0.25), "kopf": lokal("kopf", BEUGEN * 0.25),
          "oberarm.L": lokal("oberarm.L", ARME), "oberarm.R": lokal("oberarm.R", ARME)}
def kurven(a): return list(getattr(a, "fcurves", None) or []) or [fc for ly in a.layers for st in ly.strips for cb in st.channelbags for fc in cb.fcurves]
for a in bpy.data.actions:
    if not a.get("bilder"): continue
    if a.name == "tod": continue                                                                   # im Tod sackt die Figur ohnehin zusammen
    for kn, z in ZUSATZ.items():
        pfad = f'pose.bones["{kn}"].rotation_quaternion'; fc = {f.array_index: f for f in kurven(a) if f.data_path == pfad}
        if len(fc) != 4: continue
        for i in range(len(fc[0].keyframe_points)):
            q = z @ Quaternion([fc[k].keyframe_points[i].co[1] for k in range(4)])
            for k in range(4): fc[k].keyframe_points[i].co[1] = q[k]; fc[k].keyframe_points[i].handle_left[1] = q[k]; fc[k].keyframe_points[i].handle_right[1] = q[k]
    print("Moorleiche: Haltung in", a.name)

# Farben
rng = np.random.default_rng(7)
for m in bpy.data.materials:
    if not m.node_tree: continue
    b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None); tex = next((n for n in m.node_tree.nodes if n.type == "TEX_IMAGE" and n.image), None)
    if b: b.inputs["Roughness"].default_value = 0.85; b.inputs["Metallic"].default_value = 0.0
    if tex:
        im = tex.image; w, h = im.size; px = np.array(im.pixels[:], np.float32).reshape(h, w, 4); rgb = px[..., :3]
        L = np.clip(0.25 + (rgb @ np.array([0.3, 0.55, 0.15], np.float32)) * 1.1, 0, 1)[..., None]
        grob = rng.random((max(2, h // 64), max(2, w // 64)), dtype=np.float32)                           # große Moosflecken: grobes Rauschen hochgezogen
        grob = np.kron(grob, np.ones((h // grob.shape[0] + 1, w // grob.shape[1] + 1), np.float32))[:h, :w][..., None]
        moos = np.clip((grob - 0.45) * 2.5, 0, 1) * 0.7
        fein = (rng.random((h, w, 1), dtype=np.float32) - 0.5) * 0.05
        px[..., :3] = np.clip(L * 1.35 * (SCHLAMM * (1 - moos) + MOOS * moos) + fein, 0, 1); im.pixels[:] = px.ravel(); im.update(); im.pack()
        print("Moorleiche: Textur", im.name)
    elif b:
        for l in list(b.inputs["Base Color"].links): m.node_tree.links.remove(l)                     # Haar/Bart: Farbe kam aus den Punktfarben
        b.inputs["Base Color"].default_value = (*(HAAR ** 2.2), 1); b.inputs["Roughness"].default_value = 0.95; print("Moorleiche: Farbe", m.name)
for o in bpy.data.objects:
    if o.type == "MESH":
        for ca in list(o.data.color_attributes): o.data.color_attributes.remove(ca)
bpy.ops.wm.save_as_mainfile(filepath=ziel); print("Moorleiche:", ziel)
