"""Mythara Fabrik – Körper einer Grundfigur (basemann3d/basefrau3d) gegen einen neuen tauschen (modularer Baukasten, „wie in klassischen Online-Rollenspielen“).

  <blender-python> fabrik/grundfigur_tauschen.py -- <alt.glb> <neu_koerper.glb> <ziel.glb> [gesicht=0.09] [gesicht_oben=0.12] [hals_r=0.075] [quelle=<module.glb> teile=0:kopf,1:rumpf,2:becken] – oder Modulfarbe am Körper (R 0/0,5/1)

alt.glb          heutige Grundfigur, entpackt (fabrik/entpacken.sh): Skelett, alle Bewegungen, Körper, Frisuren und Bärte
neu_koerper.glb  neuer Körper, schon an dasselbe Skelett gehängt (gleiche Knochennamen und Grundhaltung), Netz „koerper“

1. Skelett und Bewegungen bleiben die der alten Figur (Zeitachsen unverändert).
2. Der neue Körper ersetzt den alten und wird in Körperstellen zerlegt (je Fläche der Knochen mit dem größten Gewicht):
     koerper.schaedel · koerper.gesicht (vorn, mittig: bleibt unter Hauben frei) · koerper.hals · koerper.rumpf (brust, bauch)
     koerper.becken · koerper.arme · koerper.haende · koerper.beine · koerper.fuesse
   Flächen unter dem Halsansatz (hals + hals_rand) zählen immer zum Rumpf – sonst ragt der Hemdkragen des Körpers über Rüstungen.
   Eine Rüstung blendet die Stellen aus, die sie verdeckt (Angabe „verdeckt“ in der .json der Teile).
3. Frisuren und Bärte (kopf.haar.* / kopf.bart.*) werden auf den neuen Kopf übertragen (wie haar_anpassen.py): grob über den Kopfrahmen,
   fein per Strahl aus der Kopfmitte, mindestens 3 mm über der Haut. Die Kennungen bleiben – gewählte Frisuren und Bärte gelten weiter.
Ausgabe: <ziel.glb> (Skelett, Körperstellen, Frisuren, Bärte, Bewegungen). Die .json schreibt grundfigur_json.py.
"""
import math, os, sys
import bpy, bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

a = sys.argv[sys.argv.index("--") + 1:]; ALT, NEU, ZIEL = a[:3]; opt = dict(x.split("=", 1) for x in a[3:] if "=" in x)
GES, GES_OBEN = float(opt.get("gesicht", 0.09)), float(opt.get("gesicht_oben", 0.12))
STELLE = {"kopf": "schaedel", "hals": "hals", "brust": "rumpf", "bauch": "rumpf", "becken": "becken", "oberarm": "arme", "unterarm": "arme",
          "hand": "haende", "oberschenkel": "beine", "unterschenkel": "beine", "fuss": "fuesse"}

def laden(p):
    vor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=p); return [o for o in bpy.data.objects if o not in vor]

bpy.ops.wm.read_factory_settings(use_empty=True)
alt = laden(ALT); BEW = {x.name for x in bpy.data.actions}; arm = next(o for o in alt if o.type == "ARMATURE"); k_alt = next(o for o in alt if o.type == "MESH" and o.name == "koerper")
haare = [o for o in alt if o.type == "MESH" and o.name.startswith(("kopf.haar.", "kopf.bart."))]
for o in alt:
    if o.type == "MESH" and o is not k_alt and o not in haare: bpy.data.objects.remove(o)                # z. B. Hilfskugeln
neu = laden(NEU); k = next(o for o in neu if o.type == "MESH" and o.name.startswith("koerper"))
for o in neu:
    if o is not k: bpy.data.objects.remove(o)
for x in [x for x in bpy.data.actions if x.name not in BEW]: bpy.data.actions.remove(x)               # nur die Bewegungen der alten Figur
_b = bmesh.new(); _b.from_mesh(k.data); bmesh.ops.recalc_face_normals(_b, faces=_b.faces); _b.to_mesh(k.data); _b.free()   # Flächen nach außen (Tripo-Netze teils verdreht)
mw = k.matrix_world.copy(); k.parent = arm; k.matrix_parent_inverse.identity(); k.matrix_world = mw
for m in k.modifiers:
    if m.type == "ARMATURE": m.object = arm
if not any(m.type == "ARMATURE" for m in k.modifiers): k.modifiers.new("skelett", "ARMATURE").object = arm

# ── Frisuren und Bärte auf den neuen Kopf ──
def kopfhaut(o):
    nm = {g.index: g.name for g in o.vertex_groups}; kg = {i for i, n in nm.items() if n == "kopf"}
    am = {v.index for v in o.data.vertices if any(g.group in kg and g.weight > 0.5 for g in v.groups)}
    vs = [o.matrix_world @ v.co for v in o.data.vertices]; fl = [p.vertices[:] for p in o.data.polygons if sum(1 for i in p.vertices if i in am) >= len(p.vertices) - 1]
    return vs, fl, [vs[i] for i in am]
def rahmen(ps):
    top = max(p.z for p in ps); vorn = [p for p in ps if abs(p.x) < 0.02]; nase = min(vorn, key=lambda p: p.y)
    unter = [p for p in vorn if p.z < nase.z - 0.02]; kinn = min(unter, key=lambda p: p.z + 3 * (p.y - nase.y)) if unter else nase
    brx = max(abs(p.x) for p in ps); return Vector((-brx, nase.y, kinn.z)), Vector((brx, max(p.y for p in ps), top))
va, fa, pa = kopfhaut(k_alt); vn, fn, pn = kopfhaut(k)
a0, a1 = rahmen(pa); n0, n1 = rahmen(pn); sk = Vector(((n1 - n0)[i] / max(1e-6, (a1 - a0)[i]) for i in range(3)))
grob = lambda p: Vector(((p[i] - a0[i]) * sk[i] + n0[i] for i in range(3)))
bva = BVHTree.FromPolygons([grob(p) for p in va], fa); bvn = BVHTree.FromPolygons(vn, fn)
mitte = (n0 + n1) / 2; mitte.z = n0.z + (n1.z - n0.z) * 0.55; GLATT, ABST = 0.03, 0.003
for o in haare:
    mwo = o.matrix_world.copy(); P = [grob(mwo @ v.co) for v in o.data.vertices]; D = []
    for p in P:
        loc, _, _, _ = bva.find_nearest(p)
        if loc is None: D.append(Vector()); continue
        r = (loc - mitte); r.normalize(); hit = bvn.ray_cast(mitte, r, 0.5); D.append(hit[0] - loc if hit[0] is not None else Vector())
    kd = KDTree(len(P))
    for i, p in enumerate(P): kd.insert(p, i)
    kd.balance(); mi = mwo.inverted()
    for i, v in enumerate(o.data.vertices):
        nb = kd.find_range(P[i], GLATT); w = [max(1e-3, 1 - d / GLATT) for (_, _, d) in nb]
        q = P[i] + sum((D[j] * wi for (_, j, _), wi in zip(nb, w)), Vector()) / sum(w)
        loc, nrm, _, _ = bvn.find_nearest(q)
        if loc is not None and (q - loc).dot(nrm) < ABST: q = loc + nrm * ABST
        v.co = mi @ q
print(f"grundfigur_tauschen: {len(haare)} Frisuren/Bärte übertragen, Kopfmaßstab {tuple(round(x, 2) for x in sk)}")
bpy.data.objects.remove(k_alt)

# ── Körper in Stellen zerlegen ──
nm = {g.index: g.name for g in k.vertex_groups}
kz = (arm.matrix_world @ arm.data.bones["kopf"].head_local).z; nmat = k.matrix_world.to_3x3()
hz = (arm.matrix_world @ arm.data.bones["hals"].head_local).z + float(opt.get("hals_rand", 0.03))     # unterhalb des Halsansatzes gehört alles zum Rumpf (Kragen des Körpers)
def stelle(p):
    st = {}
    for vi in p.vertices:
        for g in k.data.vertices[vi].groups: st[nm[g.group]] = st.get(nm[g.group], 0) + g.weight
    kn = max(st, key=st.get) if st else "brust"; s_ = STELLE.get(kn.split(".")[0], "rumpf")
    if s_ == "schaedel":
        n_ = (nmat @ p.normal).normalized(); c_ = k.matrix_world @ p.center
        if n_.y < -0.35 and abs(c_.x) < GES and c_.z < kz + GES_OBEN: s_ = "gesicht"
    return s_
# quelle=<module.glb> teile=<nr>:<modul>,…: Zuordnung nach dem nächsten Modul (Module in denselben Koordinaten wie der Körper vor dem Riggen)
TEILSTELLE = None
if opt.get("quelle") and opt.get("teile"):
    from mathutils.bvhtree import BVHTree as _BV
    karte = dict(x.split(":") for x in opt["teile"].split(",")); vor_ = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=opt["quelle"])
    qs = [o for o in bpy.data.objects if o not in vor_ and o.type == "MESH"]; ps_ = [o.matrix_world @ v.co for o in qs for v in o.data.vertices]
    z0, sk_, cx, cy = 0.0, 1.0, 0.0, 0.0                                                       # Module liegen schon wie der Körper (gleiche Koordinaten)
    bvs_ = []
    for o in qs:
        vv = [Vector(((p.x - cx) * sk_, (p.y - cy) * sk_, (p.z - z0) * sk_)) for p in (o.matrix_world @ v.co for v in o.data.vertices)]
        bvs_.append((o.name.split("_")[-1], BVHTree.FromPolygons(vv, [p.vertices[:] for p in o.data.polygons])))
    for o in [o for o in bpy.data.objects if o not in vor_]: bpy.data.objects.remove(o)
    def TEILSTELLE(p):
        c = k.matrix_world @ p.center; best = min(((bv.find_nearest(c)[3] or 9, nr) for nr, bv in bvs_)); return karte.get(best[1])
# Modul je Punkt als Farbe (R = 0 Kopf, 0,5 Oberteil, 1 Hose), beim Zusammenfügen der Tripo-Module gesetzt – überlebt das Riggen
MODFARBE = k.data.color_attributes[0] if len(k.data.color_attributes) else None
def modul_aus_farbe(p):
    if MODFARBE is None: return None
    if MODFARBE.domain == "CORNER": r = sum(MODFARBE.data[l].color[0] for l in p.loop_indices) / len(p.loop_indices)
    else: r = sum(MODFARBE.data[i].color[0] for i in p.vertices) / len(p.vertices)
    return ("kopf", "rumpf", "becken")[min(2, max(0, round(r * 2)))]
def stelle2(p):
    """Grobe Stelle = Modul (Kopf / Oberteil / Hose), feine Stelle nach Knochen innerhalb des Moduls"""
    s_ = stelle(p)
    t_ = modul_aus_farbe(p) or (TEILSTELLE(p) if TEILSTELLE else None)
    if t_ is None: return s_
    if t_ == "kopf": return s_ if s_ in ("schaedel", "gesicht") else "hals"
    if t_ == "rumpf": return s_ if s_ in ("arme", "haende") else "rumpf"
    if t_ == "becken": return s_ if s_ in ("beine", "fuesse") else "becken"
    return s_
kl = [stelle2(p) for p in k.data.polygons]; teile = []
# Ärmel und Bündchen an den Armen gehören zum Hemd: Flächen der Stelle „arme“, deren Texturfarbe keine Haut ist, zur Stelle „rumpf“
_tex = next((n.image for m in k.data.materials for n in m.node_tree.nodes if n.type == "TEX_IMAGE" and n.image), None)
if _tex is not None:
    _W, _H = _tex.size; _px = np.array(_tex.pixels[:], np.float32).reshape(_H, _W, 4)[..., :3]; _uv = k.data.uv_layers.active.data
    def _farbe(p): return np.mean([_px[int(_uv[l].uv[1] % 1 * (_H - 1)), int(_uv[l].uv[0] % 1 * (_W - 1))] for l in p.loop_indices], 0)
    _arm = [i for i, x in enumerate(kl) if x == "arme"]; _fa = {i: _farbe(k.data.polygons[i]) for i in _arm}
    def _haut(c): mx, mn = c.max(), c.min(); return (c[0] - c[1]) > 0.15 and (c[0] - c[2]) > 0.2 and mx > 0 and (mx - mn) / mx > 0.36
    _lum = {i: float(c @ np.array([0.299, 0.587, 0.114])) for i, c in _fa.items()}; _hl = [l for i, l in _lum.items() if _haut(_fa[i])]
    _med = float(np.median(_hl)) if _hl else 1.0; n_ae = 0
    _nicht = {i for i in _arm if not _haut(_fa[i]) or _lum[i] > float(opt.get("aermel", 1.2)) * _med}
    _vf = {}                                                                                       # Fläche je Punkt (Nachbarschaft über gemeinsame Punkte)
    for p in k.data.polygons:
        for v in p.vertices: _vf.setdefault(v, []).append(p.index)
    _rand = [i for i in _nicht if any(kl[j] == "rumpf" for v in k.data.polygons[i].vertices for j in _vf[v])]   # Start: am Hemd anliegend
    _gesehen = set(); _st = list(_rand)
    while _st:                                                                                     # nur zusammenhängend am Hemd: Ärmel, nicht Lichtflecken am Unterarm
        i = _st.pop()
        if i in _gesehen: continue
        _gesehen.add(i); kl[i] = "rumpf"; n_ae += 1
        _st += [j for v in k.data.polygons[i].vertices for j in _vf[v] if j in _nicht and j not in _gesehen]
    print(f"grundfigur_tauschen: {n_ae} Ärmel-/Bündchenflächen der Arme zum Hemd (rumpf)")
    # Haut im Oberteil-Modul (Ausschnitt, Oberarm unter dem Ärmelrand): außen → arme, mittig → eigene Stelle „ausschnitt“ (färbt mit, Brustrüstungen verdecken sie)
    _sx = abs((arm.matrix_world @ arm.data.bones["oberarm.L"].head_local).x); n_h = n_a2 = 0
    _hb = arm.matrix_world @ arm.data.bones["hals"].head_local; _hz0, _hy0 = _hb.z, _hb.y; _schz = (arm.matrix_world @ arm.data.bones["oberarm.L"].head_local).z
    def _echt(c): mx, mn = c.max(), c.min(); return (c[0] - c[1]) > float(opt.get("haut_rg", 0.22)) and mx > 0 and (mx - mn) / mx > float(opt.get("haut_sat", 0.45))   # Haut deutlich gesättigter/röter als das beige Hemd
    def _haut_mehr(p):
        cs = [_px[int(_uv[l].uv[1] % 1 * (_H - 1)), int(_uv[l].uv[0] % 1 * (_W - 1))] for l in p.loop_indices]; cs.append(np.mean(cs, 0)); return sum(_echt(c) for c in cs) * 2 > len(cs)
    for p in k.data.polygons:
        if kl[p.index] != "rumpf" or not _haut_mehr(p): continue
        c = k.matrix_world @ p.center
        if abs(c.x) > _sx * 0.85: kl[p.index] = "arme"; n_a2 += 1
        elif abs(c.x) < float(opt.get("ausschnitt_x", 0.0)) and c.z > _hz0 - float(opt.get("ausschnitt_tief", 0.14)) and c.y < _hy0: kl[p.index] = "ausschnitt"; n_h += 1   # nur vorn am Kragen
    print(f"grundfigur_tauschen: Hautflächen im Oberteil: {n_a2} zu arme, {n_h} zu ausschnitt")
    # Oberteil-Modul: innerhalb der Schultern immer Hemd (rumpf); außerhalb nur Hautflächen (Textur) als arme/haende, Ärmelstoff zum Hemd
    if MODFARBE is not None:
        n_r = 0
        for p in k.data.polygons:
            if modul_aus_farbe(p) != "rumpf" or kl[p.index] not in ("arme", "haende", "rumpf"): continue
            c = k.matrix_world @ p.center; cs = [_px[int(_uv[l].uv[1] % 1 * (_H - 1)), int(_uv[l].uv[0] % 1 * (_W - 1))] for l in p.loop_indices]; cs.append(np.mean(cs, 0))
            hautig = sum(_echt(c_) for c_ in cs) * 2 > len(cs)
            if (abs(c.x) < _sx * 0.95 or c.z > _schz - float(opt.get("aermel_lang", 0.11))) and kl[p.index] != "haende": neu_ = "rumpf"   # Rumpf und kurzer Ärmel
            elif kl[p.index] == "rumpf":                                                           # außen und unter dem Ärmelrand: Haut, wenn nicht beige
                beige = sum(((c_.max() - c_.min()) / max(c_.max(), 1e-6)) < float(opt.get("beige_sat", 0.36)) for c_ in cs) * 2 > len(cs)
                neu_ = "arme" if (hautig or not beige) and abs(c.x) >= _sx * 0.95 else "rumpf"
            else:                                                                                  # Armfläche: nur Hemd, wenn überwiegend beige (wenig gesättigt) – Hautschatten bleiben Haut
                beige = sum(((c_.max() - c_.min()) / max(c_.max(), 1e-6)) < float(opt.get("beige_sat", 0.36)) for c_ in cs) * 2 > len(cs)
                neu_ = "rumpf" if beige else kl[p.index]
            if neu_ != kl[p.index]: kl[p.index] = neu_; n_r += 1
        print(f"grundfigur_tauschen: Oberteil nach Lage und Textur: {n_r} Flächen umgestellt")
for s_ in sorted(set(kl)):
    o = k.copy(); o.data = k.data.copy(); bpy.context.collection.objects.link(o); o.name = "koerper." + s_; o.data.name = o.name
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if kl[f.index] != s_], context="FACES"); bm.to_mesh(o.data); bm.free()
    for m in o.modifiers:
        if m.type == "ARMATURE": m.object = arm
    teile.append(o); print(f"grundfigur_tauschen: {o.name} · {len(o.data.polygons)} Flächen")
bpy.data.objects.remove(k)
for o in teile:                                                                                    # Modul-Farbe nicht mit ausliefern (three.js würde sonst Punktfarben nutzen)
    for ca in list(o.data.color_attributes): o.data.color_attributes.remove(ca)

for x in bpy.data.actions: x.use_fake_user = True
arm.animation_data_create(); arm.animation_data.action = bpy.data.actions.get("ruhe")
bpy.ops.object.select_all(action="DESELECT"); arm.select_set(True)
for o in teile + haare: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(ZIEL), export_format="GLB", use_selection=True, export_animations=True, export_animation_mode="ACTIONS",
                          export_force_sampling=True, export_frame_range=False, export_skins=True, export_yup=True, export_image_format="WEBP")
print(f"grundfigur_tauschen: {len(teile)} Körperstellen, {len(haare)} Frisuren/Bärte, {len(bpy.data.actions)} Bewegungen → {ZIEL} ({os.path.getsize(ZIEL) / 1e6:.1f} MB)")
