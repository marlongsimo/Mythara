"""Mythara Fabrik – Körper einer Grundfigur (basemann3d/basefrau3d) gegen einen neuen tauschen (modularer Baukasten, „wie RuneScape“).

  <blender-python> fabrik/grundfigur_tauschen.py -- <alt.glb> <neu_koerper.glb> <ziel.glb> [gesicht=0.09] [gesicht_oben=0.12] [hals_r=0.075] [quelle=<tripo.glb> teile=3:rumpf,2:kopf]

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
# quelle=<tripo.glb> teile=<nr>:<stelle>,…: Zuordnung nach dem nächsten Tripo-Teil (gleiche Lage wie fabrik-Normierung: Füße 0, Mitte x/y, Höhe hoehe)
TEILSTELLE = None
if opt.get("quelle") and opt.get("teile"):
    from mathutils.bvhtree import BVHTree as _BV
    karte = dict(x.split(":") for x in opt["teile"].split(",")); vor_ = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=opt["quelle"])
    qs = [o for o in bpy.data.objects if o not in vor_ and o.type == "MESH"]; ps_ = [o.matrix_world @ v.co for o in qs for v in o.data.vertices]
    z0 = min(p.z for p in ps_); sk_ = float(opt.get("hoehe", 1.8)) / (max(p.z for p in ps_) - z0); cx = (max(p.x for p in ps_) + min(p.x for p in ps_)) / 2; cy = (max(p.y for p in ps_) + min(p.y for p in ps_)) / 2
    bvs_ = []
    for o in qs:
        vv = [Vector(((p.x - cx) * sk_, (p.y - cy) * sk_, (p.z - z0) * sk_)) for p in (o.matrix_world @ v.co for v in o.data.vertices)]
        bvs_.append((o.name.split("_")[-1], BVHTree.FromPolygons(vv, [p.vertices[:] for p in o.data.polygons])))
    for o in [o for o in bpy.data.objects if o not in vor_]: bpy.data.objects.remove(o)
    def TEILSTELLE(p):
        c = k.matrix_world @ p.center; best = min(((bv.find_nearest(c)[3] or 9, nr) for nr, bv in bvs_)); return karte.get(best[1])
_ha = arm.matrix_world @ arm.data.bones["hals"].head_local
# Halsachse aus dem Netz: Mitte und Radius der Punkte am Hals (Schicht hals.z +5 … +8 cm, nur mittig); Hals = darüber bis zum Kopfknochen, ab 2 cm über dem Ansatz
_sch = [k.matrix_world @ v.co for v in k.data.vertices]; _sch = [p for p in _sch if _ha.z + 0.05 < p.z < _ha.z + 0.08 and abs(p.x) < 0.12]
_hx = sum(p.x for p in _sch) / len(_sch); _hy = sum(p.y for p in _sch) / len(_sch)
_hr = sorted(((p.x - _hx) ** 2 + (p.y - _hy) ** 2) ** 0.5 for p in _sch); HALS_R = _hr[int(len(_hr) * 0.5)] + float(opt.get("hals_r", 0.0))
print(f"grundfigur_tauschen: Hals Mitte ({_hx:.3f}, {_hy:.3f}), Radius {HALS_R:.3f}")
def stelle2(p):
    s_ = stelle(p); c = k.matrix_world @ p.center
    if s_ in ("rumpf", "schaedel") and _ha.z + 0.035 < c.z < kz and ((c.x - _hx) ** 2 + (c.y - _hy) ** 2) ** 0.5 < HALS_R: return "hals"   # Hals (auch wenn Tripo ihn zum Hemd zählt): nie ausgeblendet   # Hals: nie von Rüstungen ausgeblendet
    if TEILSTELLE is None: return s_
    t_ = TEILSTELLE(p)
    if t_ == "rumpf" and s_ in ("schaedel", "gesicht") and c.z < kz: return "rumpf"           # Hemdkragen gehört zum Hemd
    if t_ == "kopf" and s_ == "rumpf": return "schaedel"                         # Hals gehört zum Kopf
    return s_
kl = [stelle2(p) for p in k.data.polygons]; teile = []
for s_ in sorted(set(kl)):
    o = k.copy(); o.data = k.data.copy(); bpy.context.collection.objects.link(o); o.name = "koerper." + s_; o.data.name = o.name
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if kl[f.index] != s_], context="FACES"); bm.to_mesh(o.data); bm.free()
    for m in o.modifiers:
        if m.type == "ARMATURE": m.object = arm
    teile.append(o); print(f"grundfigur_tauschen: {o.name} · {len(o.data.polygons)} Flächen")
bpy.data.objects.remove(k)

for x in bpy.data.actions: x.use_fake_user = True
arm.animation_data_create(); arm.animation_data.action = bpy.data.actions.get("ruhe")
bpy.ops.object.select_all(action="DESELECT"); arm.select_set(True)
for o in teile + haare: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(ZIEL), export_format="GLB", use_selection=True, export_animations=True, export_animation_mode="ACTIONS",
                          export_force_sampling=True, export_frame_range=False, export_skins=True, export_yup=True, export_image_format="WEBP")
print(f"grundfigur_tauschen: {len(teile)} Körperstellen, {len(haare)} Frisuren/Bärte, {len(bpy.data.actions)} Bewegungen → {ZIEL} ({os.path.getsize(ZIEL) / 1e6:.1f} MB)")
