"""Kontaktbögen: je Clip mehrere Bilder nebeneinander, Workbench (läuft ohne Grafikkarte)."""
import math
import os
import numpy as np
import bpy
import cv2
from PIL import Image, ImageDraw, ImageFont

from .clip import aktion_zuweisen

SCHRIFT = None


def _schrift(g=15):
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/dejavu/DejaVuSans.ttf'):
        if os.path.exists(p):
            return ImageFont.truetype(p, g)
    return ImageFont.load_default()


def szene(arm, sichtbar=None, breite=260, hoehe=300):
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sh = sc.display.shading
    sh.light = 'STUDIO'
    sh.color_type = 'MATERIAL'
    sh.show_shadows = True
    sh.show_cavity = True
    sc.display.shadow_focus = 0.4
    sc.render.resolution_x, sc.render.resolution_y = breite, hoehe
    sc.render.film_transparent = False
    sc.world = sc.world or bpy.data.worlds.new('w')
    if sichtbar is not None:
        for o in bpy.data.objects:
            if o.type == 'MESH' and o.parent == arm:
                o.hide_render = o.name not in sichtbar
    if 'Boden' not in bpy.data.objects:
        bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, 0))
        boden = bpy.context.active_object
        boden.name = 'Boden'
        m = bpy.data.materials.new('Boden')
        m.diffuse_color = (0.55, 0.57, 0.6, 1)
        boden.data.materials.append(m)
        # Rasterlinien (10 cm) als dünne Quader, damit Rutschen sichtbar wird
        for i in range(-10, 11):
            for achse in (0, 1):
                bpy.ops.mesh.primitive_cube_add(size=1)
                c = bpy.context.active_object
                c.scale = (6, 0.004, 0.001) if achse == 0 else (0.004, 6, 0.001)
                c.location = (0, i * 0.1, 0.0005) if achse == 0 else (i * 0.1, 0, 0.0005)
                c.name = f'Raster_{achse}_{i}'
                mm = bpy.data.materials.get('Raster') or bpy.data.materials.new('Raster')
                mm.diffuse_color = (0.42, 0.44, 0.47, 1)
                c.data.materials.append(mm)
    if 'Kamera' not in bpy.data.objects:
        cam = bpy.data.cameras.new('Kamera')
        co = bpy.data.objects.new('Kamera', cam)
        sc.collection.objects.link(co)
    co = bpy.data.objects['Kamera']
    sc.camera = co
    return co


def kamera(co, winkel=35.0, abstand=4.6, hoehe=1.0, ziel_z=0.85, linse=50):
    a = math.radians(winkel)
    co.location = (abstand * math.sin(a), -abstand * math.cos(a), hoehe)
    from mathutils import Vector
    richtung = Vector((0, 0, ziel_z)) - co.location
    co.rotation_euler = richtung.to_track_quat('-Z', 'Y').to_euler()
    co.data.lens = linse


def bild(pfad):
    bpy.context.scene.render.filepath = pfad
    bpy.ops.render.render(write_still=True)
    return cv2.imread(pfad)


def kontaktbogen(arm, aktionen, pfad, bilder_je=6, titel=None, winkel=35.0, tmp='/tmp/rk.png', breite=200,
                 hoehe=250, abstand=4.2):
    """Zeilen = Clips, Spalten = gleichmäßig verteilte Bilder."""
    co = szene(arm, None, breite, hoehe)
    kamera(co, winkel, abstand)
    zeilen = []
    f_ = _schrift(15)
    for a in aktionen:
        aktion_zuweisen(arm, a)
        f1 = int(a.frame_range[1])
        reihe = []
        for f in np.linspace(0, f1, bilder_je).round().astype(int):
            bpy.context.scene.frame_set(int(f))
            img = bild(tmp)
            cv2.putText(img, str(int(f)), (6, hoehe - 8), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (40, 40, 40), 1, cv2.LINE_AA)
            reihe.append(img)
        z = np.hstack(reihe)
        kopf = Image.new('RGB', (z.shape[1], 24), (245, 245, 245))
        d = ImageDraw.Draw(kopf)
        d.text((8, 3), f'{a.name}  ({f1 + 1} Bilder)', fill=(20, 20, 20), font=f_)
        zeilen.append(np.vstack([cv2.cvtColor(np.array(kopf), cv2.COLOR_RGB2BGR), z]))
    gesamt = np.vstack(zeilen)
    if titel:
        k = Image.new('RGB', (gesamt.shape[1], 34), (255, 255, 255))
        ImageDraw.Draw(k).text((8, 6), titel, fill=(0, 0, 0), font=_schrift(20))
        gesamt = np.vstack([cv2.cvtColor(np.array(k), cv2.COLOR_RGB2BGR), gesamt])
    cv2.imwrite(pfad, gesamt, [cv2.IMWRITE_JPEG_QUALITY, 88] if pfad.endswith('.jpg') else [])
    return pfad


def vergleich(arm, paare, pfad, bilder_je=5, winkel=90.0, breite=180, hoehe=230, abstand=3.6, ziel_z=0.5):
    """Je Clip zwei Zeilen: Original und verbessert (Seitenansicht, Kamera tief auf die Füße)."""
    co = szene(arm, None, breite, hoehe)
    kamera(co, winkel, abstand, hoehe=ziel_z + 0.12, ziel_z=ziel_z, linse=50)
    zeilen = []
    f_ = _schrift(14)
    for vor, nach in paare:
        for a, etikett in ((vor, 'vorher'), (nach, 'nachher')):
            aktion_zuweisen(arm, a)
            f1 = int(a.frame_range[1])
            reihe = []
            for f in np.linspace(0, f1, bilder_je).round().astype(int):
                bpy.context.scene.frame_set(int(f))
                reihe.append(bild('/tmp/rv.png'))
            z = np.hstack(reihe)
            kopf = Image.new('RGB', (z.shape[1], 22), (245, 245, 245) if etikett == 'vorher' else (225, 240, 225))
            ImageDraw.Draw(kopf).text((8, 2), f'{vor.name.replace("_original", "")}: {etikett}', fill=(20, 20, 20), font=f_)
            zeilen.append(np.vstack([cv2.cvtColor(np.array(kopf), cv2.COLOR_RGB2BGR), z]))
    cv2.imwrite(pfad, np.vstack(zeilen), [cv2.IMWRITE_JPEG_QUALITY, 88])
    return pfad
