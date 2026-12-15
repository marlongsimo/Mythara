"""Held v5 fürs Spiel: Rüstungssets in Einzelteile je Platz und Stufe zerlegen (wie held4<g>.teile).
Albedo (und Leuchten) je Fassung getauscht; Albedo 1024, Normal/ORM 512."""
import bpy, sys, os, json
A = sys.argv[sys.argv.index("--") + 1:]; G, H5, AUS = A[0], A[1], A[2]
ST = ["gewoehnlich", "selten", "episch", "legendaer", "mythisch"]
SETS = {
  "embersteel": ("embersteel", dict(zip(ST, ["embersteel", "giftklinge", "frostwacht", "wuestenbrand", "schattenmond"]))),
  "pirscher": ("pirscher", dict(zip(ST, ["wuestenpirscher", "pirscher", "koenigspirscher", "herbstpirscher", "blutpirscher"]))),
  "magier": ("magier", dict(zip(ST, ["erdmagier", "hexer", "sturmmagier", "feuermagier", "magier"]))),
  "rabenmoor": ("rabenmoor", {"": "dunkellila"}), "bergwaechter": ("bergwaechter", {"": "bergwaechter"}),
  "adlerjaeger": ("adlerjaeger", {"": "schneeadler"}), "eiswitwe": ("eiswitwe", {"": "eiswitwe"}),
  "training": ("training", {"": "training"}), "hoernerhelm": ("hoernerhelm", {"": "hoernerhelm"}),
  "fellhaube": ("fellhaube", {"": "braunbaer"}), "federhut": ("federhut", {"": "federhut"}), "sternenhut": ("sternenhut", {"": "sternenhut"}),
}
HALB = bool(os.environ.get("HALB")); GA, GN = (512, 256) if HALB else (1024, 512)

SCHONEN = {"koerper.kopf": 0.7, "koerper.haende": 0.7, "koerper.augen": 1.0}
def halbieren(o, r=None):
    r = SCHONEN.get(o.name, 0.5) if r is None else r
    if r >= 1.0: return
    m = o.modifiers.new("halb", "DECIMATE"); m.ratio = r; m.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = o
    while o.modifiers[0].name != "halb": bpy.ops.object.modifier_move_up(modifier="halb")
    bpy.ops.object.modifier_apply(modifier="halb")
PLATZ = {"helm": "kopf.helm", "oberkoerper": "ruestung.brust", "unterkoerper": "ruestung.beine"}
ergebnis = {}
NUR = [x for x in os.environ.get("NUR", "").split(",") if x]
for setname, (teilname, fass) in SETS.items():
    if NUR and setname not in NUR: continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    d = f"{H5}/ruestung/{setname}/{G}"
    bpy.ops.import_scene.gltf(filepath=f"{d}/ruestung_{setname}_{G}.glb")
    for o in [o for o in bpy.data.objects if o.name.startswith("Icosphere")]: bpy.data.objects.remove(o)
    arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
    if HALB:
        for o in [o for o in bpy.data.objects if o.type == "MESH"]: halbieren(o, 0.8 if (setname == "bergwaechter" and o.name.startswith("oberkoerper")) else 0.6 if setname in ("rabenmoor", "bergwaechter", "adlerjaeger", "eiswitwe", "magier") else 0.5)
    mat = bpy.data.materials["ruestung"]; nt = mat.node_tree
    alb = [n for n in nt.nodes if n.type == "TEX_IMAGE" and n.image and "albedo" in n.image.name][0]
    leu = [n for n in nt.nodes if n.type == "TEX_IMAGE" and n.image and "leuchten" in n.image.name]
    for n in nt.nodes:
        if n.type == "TEX_IMAGE" and n.image and n is not alb and n not in leu and n.image.size[0] > GN: n.image.scale(GN, GN)
    for stufe, f in fass.items():
        alb.image = bpy.data.images.load(f"{d}/farben/albedo_{f}.jpg"); alb.image.scale(GA, GA)
        if leu and os.path.exists(f"{d}/farben/leuchten_{f}.jpg"):
            leu[0].image = bpy.data.images.load(f"{d}/farben/leuchten_{f}.jpg"); leu[0].image.scale(GN, GN)
        for o in [o for o in bpy.data.objects if o.type == "MESH"]:
            slot = o.name.split(".")[0]
            name = f"{PLATZ[slot]}.{teilname}"
            if setname == "training" and slot == "unterkoerper": name = "ruestung.beine.trainingshose"
            datei = name + (f".{stufe}" if stufe else "") + ".glb"
            bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm
            o.data.calc_loop_triangles()
            bpy.ops.export_scene.gltf(filepath=f"{AUS}/{datei}", export_format="GLB", use_selection=True, export_skins=True, export_animations=False,
                export_apply=False, export_image_format="JPEG", export_jpeg_quality=88, export_def_bones=False)
            ergebnis.setdefault(name, {"set": setname, "slot": slot, "dreiecke": len(o.data.loop_triangles), "stufen": {}})["stufen"][stufe or "-"] = f
    print("SET", setname, len(fass))
if not NUR: json.dump(ergebnis, open(f"{AUS}/teile_{G}.json", "w"), ensure_ascii=False, indent=1)
print("FERTIG", len(ergebnis))
