"""Mythara Fabrik – für ausgelagerte Rüstungsteile berechnen, welche Körperstellen der Grundfigur sie verdecken (modularer Baukasten).

  <blender-python> fabrik/teil_verdeckt.py -- <grundfigur.glb> <ziel.json> <teil.glb> [<teil.glb> …] [schwelle=0.85]

Grundfigur: Skelett und Körperstellen koerper.<stelle> (fabrik/grundfigur_tauschen.py). Je Stelle und Teil: Anteil der Hautflächen, deren Strahl
entlang der Flächennormale das Teil trifft (außen bis 12 cm, innen bis 2,5 cm: eng angelegte Teile liegen stellenweise knapp unter der Haut). Eine Stelle gilt als verdeckt, wenn der Anteil ≥ schwelle ist – das Spiel blendet sie
dann aus, solange das Teil angelegt ist. haar: false, wenn das Teil den Schädel zur Hälfte bedeckt (Helm, Haube, Hut); bart: false, wenn es
das Gesicht zur Hälfte bedeckt (geschlossener Helm, Maske).
Ausgabe: { "<id>": { "verdeckt": [...], "haar": bool, "bart": bool, "anteile": {stelle: Anteil} } }
"""
import json, os, sys
import bpy
from mathutils.bvhtree import BVHTree

a = sys.argv[sys.argv.index("--") + 1:]; opt = dict(x.split("=", 1) for x in a if "=" in x); a = [x for x in a if "=" not in x]
GRUND, ZIEL, TEILE = a[0], a[1], a[2:]; SCHWELLE = float(opt.get("schwelle", 0.85))
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=GRUND)
stellen = {o.name.split(".", 1)[1]: o for o in bpy.data.objects if o.type == "MESH" and o.name.startswith("koerper.")}
ergebnis = json.load(open(ZIEL)) if os.path.exists(ZIEL) else {}
for pfad in TEILE:
    vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=pfad); neu = [o for o in bpy.data.objects if o not in vor]
    t = max((o for o in neu if o.type == "MESH"), key=lambda o: len(o.data.vertices)); dg = bpy.context.evaluated_depsgraph_get(); te = t.evaluated_get(dg); me = te.to_mesh()
    bv = BVHTree.FromPolygons([t.matrix_world @ v.co for v in me.vertices], [p.vertices[:] for p in me.polygons]); te.to_mesh_clear()   # Weltkoordinaten
    anteile = {}
    for s, o in stellen.items():
        mw = o.matrix_world; nm = mw.to_3x3(); n_ = treffer = 0
        for p in o.data.polygons:
            c = mw @ p.center; d = (nm @ p.normal).normalized(); n_ += 1
            if bv.ray_cast(c + d * 0.001, d, 0.12)[0] is not None or bv.ray_cast(c + d * 0.001, -d, 0.025)[0] is not None: treffer += 1   # außen, oder knapp unter der Haut (eng angelegt)
        anteile[s] = round(treffer / max(1, n_), 3)
    tid = os.path.basename(pfad)[:-4]
    ergebnis[tid] = {"verdeckt": sorted(s for s, x in anteile.items() if x >= SCHWELLE), "haar": anteile.get("schaedel", 0) < 0.5, "bart": anteile.get("gesicht", 0) < 0.5, "anteile": anteile}
    print(f"teil_verdeckt: {tid}: verdeckt {ergebnis[tid]['verdeckt']} · Haar {'bleibt' if ergebnis[tid]['haar'] else 'weg'} · Bart {'bleibt' if ergebnis[tid]['bart'] else 'weg'}")
    for o in neu: bpy.data.objects.remove(o)
json.dump(ergebnis, open(ZIEL, "w"), ensure_ascii=False, indent=1)
