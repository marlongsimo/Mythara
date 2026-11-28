"""Mythara Fabrik – eine geriggte Figur aus der alten Bild-Fabrik (fabrik/assets/gegner.*/v001/arbeit/figur.blend) für export3d vorbereiten.

  <blender-python> fabrik/alte_figur_export.py -- <figur.blend> <ziel.blend> [flaechen=14000] [kopie=springen:gehen,...]

- flaechen: der Körper (art koerper) wird auf so viele Flächen verkleinert. export3d verkleinert Körper nicht, die alten Figuren haben oft über 200 000.
- kopie=quelle:ziel: eine Bewegung unter einem zweiten Namen anlegen (z. B. springen:gehen, weil das Spiel zum Laufen „gehen“ oder „laufen“ spielt).
Danach: fabrik/export3d.py <ziel.blend> <figur3d.glb> flaechen=12000 textur=1024 webp, fabrik/mobil_figuren.py, realtime/werkzeug/modelle_komprimieren.mjs.
Die Quelle bleibt unverändert.
"""
import sys
import bpy

a = sys.argv[sys.argv.index("--") + 1:]; quelle, ziel = a[0], a[1]; opt = dict(x.split("=", 1) for x in a[2:] if "=" in x)
bpy.ops.wm.open_mainfile(filepath=quelle)
for o in [o for o in bpy.data.objects if o.type == "MESH" and o.get("art") == "koerper"]:
    n = len(o.data.polygons); z = int(opt.get("flaechen", 14000))
    if n > z:
        bpy.context.view_layer.objects.active = o; m = o.modifiers.new("weniger", "DECIMATE"); m.ratio = z / n
        bpy.ops.object.modifier_move_to_index(modifier="weniger", index=0); bpy.ops.object.modifier_apply(modifier="weniger")
    print(f"alte_figur_export: {o.name} {n} → {len(o.data.polygons)} Flächen")
for paar in [p for p in opt.get("kopie", "").split(",") if p]:
    q, z = paar.split(":"); k = bpy.data.actions[q].copy(); k.name = z; k.use_fake_user = True
    if z in ("gehen", "laufen"): k["schleife"] = True
    print(f"alte_figur_export: Bewegung {q} → {z}")
bpy.ops.wm.save_as_mainfile(filepath=ziel)
