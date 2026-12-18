"""Mythara Fabrik – NPC aus dem NPC-Baukasten des Nutzers backen (Vorlagen in fabrik/assets/npc.baukasten/, 02.12.).

  <blender-python> fabrik/npc_baukasten.py -- <rezept.json> <ziel.glb> <bewegungen.glb>

Der Baukasten hat dasselbe Skelett wie die Helden v4 (Skeleton_Humanoid, 43 Knochen, Ruhehaltung gleich) – deshalb bekommen die NPCs die
Bewegungen der Helden (aus fabrik/v4_bewegungen.py, z. B. ruhe, gehen, laufen, werk_hammer) statt nur Idle/Walk/Run der Vorlage.

rezept.json:
  { "basis": "NPC_Basis/NPC_Basis_Mann.glb",            Pfade relativ zu fabrik/assets/npc.baukasten/
    "teile": ["Schmied/NPC_Schmied_Mann.glb", …],       Kleidung/Utensilien (Skin aufs selbe Skelett)
    "weg": ["Base_PlainMale_Hands"],                    Basis-Teile, die ein Teil ersetzt (Hände bei Handschuhen …)
    "frisur": "Hair_Undercut" | null, "bart": "Beard_Full" | null, "falten": false, "narbe": false,
    "haut": "NPC_Basis/Hauttoene/PlainMale_Skin_Mittel.jpg",
    "farben": { "<Material>": "#rrggbb", … },          baseColorFactor der umfärbbaren Materialien (graue Textur × Farbe)
    "morphs": { "Kantig": 0.4, "Alt": 0.0, … },         Kopfform – wird eingebacken (Kopf, Haar, Bart, Kopfbedeckung gemeinsam)
    "bewegungen": ["ruhe", "gehen", "laufen", "werk_hammer"] }
Schreibt <ziel.glb> (Bewegungen unter ihren Spielnamen) und <ziel>.json (Teile, Bewegungen wie die übrigen NPC-Dateien).
"""
import json, os, sys
import bpy

A = sys.argv[sys.argv.index("--") + 1:]; R = json.load(open(A[0])); ZIEL, BEW = os.path.abspath(A[1]), os.path.abspath(A[2])
QUELLE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "npc.baukasten")
bpy.ops.wm.read_factory_settings(use_empty=True)
# Kurzform: "g": "mann"|"frau", "kleidung": ["Hemd_Langarm", "Weste", …] → Basis, Teile und ausgeblendete Basis-Teile (Liesmich des Baukastens)
ERSETZT = {"Hemd_Langarm": "UpperBody", "Gehrock": "UpperBody", "Hose_Lang": "LowerBody", "Rock_Lang": "LowerBody", "Stiefel": "Feet", "Handschuhe": "Hands"}
if "g" in R:
    G_ = "Mann" if R["g"] == "mann" else "Frau"; P_ = "PlainMale" if R["g"] == "mann" else "PlainFemale"
    R.setdefault("basis", f"NPC_Basis/NPC_Basis_{G_}.glb")
    R["teile"] = R.get("teile", []) + [f"{k}/{k}_{G_}.glb" for k in R.get("kleidung", [])]
    R["weg"] = R.get("weg", []) + [f"Base_{P_}_{ERSETZT[k]}" for k in R.get("kleidung", []) if k in ERSETZT]
    if any(k in ("Hut", "Kopftuch") for k in R.get("kleidung", [])): R["frisur"] = None      # unter Hut und Kopftuch keine Frisur (Bart bleibt)
    if R.get("haut") and "/" not in R["haut"]: R["haut"] = f"NPC_Basis/Hauttoene/{P_}_Skin_{R['haut']}.jpg"


def laden(pfad):
    vorher = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=pfad); return [o for o in bpy.data.objects if o not in vorher]


basis = laden(os.path.join(QUELLE, R["basis"])); skelett = next(o for o in basis if o.type == "ARMATURE")
netze = [o for o in basis if o.type == "MESH"]
for t in R.get("teile", []):
    neu = laden(os.path.join(QUELLE, t))
    for o in neu:
        if o.type != "MESH": continue
        mw = o.matrix_world.copy(); o.parent = skelett; o.matrix_world = mw
        for m in o.modifiers:
            if m.type == "ARMATURE": m.object = skelett
        netze.append(o)
    for o in neu:
        if o.type != "MESH": bpy.data.objects.remove(o, do_unlink=True)

# Auswahl: Frisur, Bart, Gesichtsdetails; ersetzte Basis-Teile
def weg(o): netze.remove(o); bpy.data.objects.remove(o, do_unlink=True)
for o in list(netze):
    n = o.name
    if (n.startswith("Hair_") and n.split(".")[0] != R.get("frisur")) or (n.startswith("Beard_") and n.split(".")[0] != R.get("bart")) \
       or (n.startswith("Kopf_Falten") and not R.get("falten")) or (n.startswith("Kopf_Narbe") and not R.get("narbe")) \
       or any(n.startswith(w) for w in R.get("weg", [])): weg(o)

# Kopfform einbacken: Mischung der Morphs wird zur Grundform, die Formschlüssel entfallen
M = R.get("morphs", {})
for o in netze:
    sk = o.data.shape_keys
    if not sk: continue
    for kb in sk.key_blocks[1:]: kb.value = float(M.get(kb.name, 0.0))
    mix = o.shape_key_add(name="mix", from_mix=True)
    for i, v in enumerate(o.data.vertices): v.co = mix.data[i].co
    o.shape_key_clear()

# Haut und Farben
if R.get("haut"):
    bild = bpy.data.images.load(os.path.join(QUELLE, R["haut"]))
    for o in netze:
        for m in o.data.materials:
            if m and m.name.split(".")[0] == "Skin":
                for nd in m.node_tree.nodes:
                    if nd.type == "TEX_IMAGE": nd.image = bild
def faktoren(pfad):
    """baseColorFactor je Material aus einer Vorlage (der Blender-Import/Export verliert ihn bei den umfärbbaren Materialien)"""
    import struct as st; dd = open(pfad, "rb").read(); nn = st.unpack("<I", dd[12:16])[0]; jj = json.loads(dd[20:20 + nn])
    return {m["name"]: m["pbrMetallicRoughness"]["baseColorFactor"][:3] for m in jj.get("materials", []) if m.get("pbrMetallicRoughness", {}).get("baseColorFactor")}
farben = {}
for q in [R["basis"]] + R.get("teile", []): farben.update(faktoren(os.path.join(QUELLE, q)))
lin = lambda h: tuple(((int(h[i:i + 2], 16) / 255) / 12.92 if int(h[i:i + 2], 16) / 255 <= 0.04045 else ((int(h[i:i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4) for i in (1, 3, 5))
if R.get("haarfarbe"):                                                                     # Haar und Bart (graue Textur × Farbe)
    for k in list(farben):
        if k.startswith(("Hair_", "Beard_")) and not k.endswith("_Deco"): farben[k] = lin(R["haarfarbe"])
farben.update({k: lin(v) for k, v in R.get("farben", {}).items()})                        # Farben als sRGB-Hex, im glb linear

# Bewegungen der Helden: Aktionen übernehmen (gleiche Knochennamen), eigene der Vorlage (Idle/Walk/Run) entfernen
vorlage = {a.name for a in bpy.data.actions}
for o in laden(BEW): bpy.data.objects.remove(o, do_unlink=True)
for a in list(bpy.data.actions):
    if a.name in vorlage or a.name not in R.get("bewegungen", []): bpy.data.actions.remove(a)
if skelett.animation_data:
    skelett.animation_data.action = None
    for tr in list(skelett.animation_data.nla_tracks): skelett.animation_data.nla_tracks.remove(tr)   # Spuren der Vorlage (Idle/Walk/Run)
skelett.animation_data_create(); skelett.animation_data.action = bpy.data.actions[R["bewegungen"][0]]
for name in R["bewegungen"]:   # alle Aktionen als NLA-Spuren, damit jede exportiert wird
    tr = skelett.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 0, bpy.data.actions[name]); tr.mute = True
skelett.animation_data.action = None

# Fürs Spiel schlank: Normalen- und Material-Karten weg (aus Spielentfernung unsichtbar, viel Grafikspeicher), Farbtexturen auf höchstens TEX Pixel
TEX = int(R.get("textur", 512))
for o in netze:
    for m in o.data.materials:
        if not m or not m.use_nodes: continue
        nt = m.node_tree; bs = next((nd for nd in nt.nodes if nd.type == "BSDF_PRINCIPLED"), None)
        if not bs: continue
        for name in ("Normal", "Metallic", "Roughness"):
            for l in list(bs.inputs[name].links): nt.links.remove(l)
        bs.inputs["Metallic"].default_value = 0.0; bs.inputs["Roughness"].default_value = 0.85
for b in bpy.data.images:
    if b.size[0] > TEX: b.scale(TEX, max(1, int(b.size[1] * TEX / b.size[0])))
bpy.ops.object.select_all(action="DESELECT"); skelett.select_set(True)
for o in netze: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=ZIEL, export_format="GLB", use_selection=True, export_image_format="WEBP", export_animations=True, export_animation_mode="NLA_TRACKS", export_apply=False)

# Farben ins glb (baseColorFactor), Angaben-Datei
d = open(ZIEL, "rb").read(); import struct
n = struct.unpack("<I", d[12:16])[0]; j = json.loads(d[20:20 + n]); rest = d[20 + n:]
for mt in j.get("materials", []):
    f = farben.get(mt.get("name", "").split(".")[0])
    if f: mt.setdefault("pbrMetallicRoughness", {})["baseColorFactor"] = [*f, 1.0]
t = json.dumps(j, separators=(",", ":")).encode(); t += b" " * ((4 - len(t) % 4) % 4)
open(ZIEL, "wb").write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(t) + len(rest)) + struct.pack("<I", len(t)) + b"JSON" + t + rest)
akt = {a["name"]: max(j["accessors"][s["input"]]["max"][0] for s in a["samplers"]) for a in j.get("animations", [])}
json.dump({"teile": {"koerper": {"art": "koerper", "platz": None, "bewegungen": []}},
           "aktionen": {k: {"bilder": round(v * 24) + 1, "rate": 24, "schleife": k in ("ruhe", "gehen", "laufen") or k.startswith("werk_")} for k, v in akt.items()}},
          open(os.path.splitext(ZIEL)[0] + ".json", "w"), ensure_ascii=False, indent=1)
print("npc_baukasten:", ZIEL, len(netze), "Netze", sorted(akt), "Materialien", [m.get("name") for m in j.get("materials", [])])
