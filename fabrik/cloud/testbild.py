"""Mythara Fabrik – Testbild einer Figur in Blender (Cycles auf der CPU, ohne Grafikkarte, ohne Oberfläche).
   <blender-python> fabrik/cloud/testbild.py -- <figur.glb (ohne Meshopt!)> <ausgabe.png> [bewegung=ruhe] [bild=1] [breite=480 hoehe=720] [blick=vorn|seite|hinten] [stichproben=24]
   Zweck: schneller Blick auf Modell + Bewegung im Cloud-Strang. Wer bewegen will, nimmt mehrere 'bild='-Läufe (Bildnummer der Bewegung). Schreibt nur die Ausgabedatei."""
import bpy, sys, math
a = sys.argv[sys.argv.index("--") + 1:]; glb, aus = a[0], a[1]
o = {k: v for k, v in (x.split("=", 1) for x in a[2:] if "=" in x)}; bew = next((x for x in a[2:] if "=" not in x), o.get("bewegung", "ruhe"))
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=glb)
arm = next((x for x in bpy.data.objects if x.type == "ARMATURE"), None)
if arm and bew in bpy.data.actions:
    arm.animation_data_create().action = bpy.data.actions[bew]; bpy.context.scene.frame_set(int(o.get("bild", 1)))
else: print("testbild: Bewegung '%s' nicht gefunden, Ruhepose. Vorhanden: %s" % (bew, ", ".join(x.name for x in bpy.data.actions)))
sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = int(o.get("stichproben", 24)); sc.cycles.use_denoising = False
sc.render.resolution_x = int(o.get("breite", 480)); sc.render.resolution_y = int(o.get("hoehe", 720)); sc.render.filepath = aus
sc.world = bpy.data.worlds.new("w"); sc.world.color = (0.45, 0.45, 0.5)
l = bpy.data.lights.new("sonne", "SUN"); l.energy = 4; lo = bpy.data.objects.new("sonne", l); lo.rotation_euler = (0.8, 0.2, 0.5); sc.collection.objects.link(lo)
cam = bpy.data.objects.new("kamera", bpy.data.cameras.new("kamera")); sc.collection.objects.link(cam); sc.camera = cam
w = {"vorn": 0, "seite": 90, "hinten": 180}[o.get("blick", "vorn")]; r = math.radians(w)
cam.location = (4.5 * math.sin(r), -4.5 * math.cos(r), 1.0); cam.rotation_euler = (math.pi / 2, 0, r)
bpy.ops.render.render(write_still=True); print("testbild:", aus)
