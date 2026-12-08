"""Mythara Fabrik – Treffer-Effekte der Spezialangriffe (Etappe 2, Wunsch des Nutzers 03.12.): ein Effekt für jeden Gegner, auf die Gegnergröße skaliert.

  <blender-python> fabrik/spezial_effekte.py -- <ziel-ordner>

Es entstehen (je eine Bewegung „wirken“, ohne Schleife; Maße für einen Gegner von 1 m Höhe – im Spiel mit der Gegnerhöhe skalieren,
Ursprung = Fußpunkt des Gegners, glTF +Z = zur Kamera):
  effekt.ranken.glb      Waldgott-Stab: fünf Ranken wachsen aus dem Boden spiralig um den Gegner, halten ihn, welken (2,4 s – kürzer als die 4 s Festhalten)
  effekt.steinbruch.glb  Steingolem-Bogen: ein Steinschild senkt sich über den Kopf, bekommt glühende Risse und zerbricht, Splitter regnen herab
                         („Verteidigung geschwächt“, 1,6 s). Der Schild steht senkrecht zur Kamera (+Z) – im Spiel zur Kamera drehen.
Jedes Teilstück ist ein eigener Knoten mit Größe/Lage über die Zeit (glTF-Knotenbewegung, kein Skelett).
"""
import math, os, random, sys
import bpy, bmesh
from mathutils import Vector, Matrix, Euler

ZIEL = os.path.abspath(sys.argv[sys.argv.index("--") + 1]); os.makedirs(ZIEL, exist_ok=True); FPS = 30


def neu():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.fps = FPS; sc.name = "wirken"; sc.frame_end = 1; return sc


def stoff(name, farbe, leucht=0.0, rauh=0.8):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*farbe, 1); b.inputs["Roughness"].default_value = rauh
    if leucht: b.inputs["Emission Color"].default_value = (*farbe, 1); b.inputs["Emission Strength"].default_value = leucht
    return m


def objekt(name, bm, mat):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(mat)
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o


def schluessel(o, t, **w):
    """Zeit t (s) → Werte (scale als Zahl oder Vektor, location, rotation_euler); linear, damit nichts über- oder unterschwingt"""
    f = round(t * FPS) + 1; bpy.context.scene.frame_end = max(bpy.context.scene.frame_end, f)
    for k, v in w.items():
        if k == "scale" and not isinstance(v, (tuple, list)): v = (v, v, v)
        setattr(o, k, v); o.keyframe_insert(k, frame=f)


def linear():
    for a in bpy.data.actions:
        for fc in getattr(a, "fcurves", []):
            for k in fc.keyframe_points: k.interpolation = "LINEAR"
        for lay in getattr(a, "layers", []):
            for st in lay.strips:
                for cb in st.channelbags:
                    for fc in cb.fcurves:
                        for k in fc.keyframe_points: k.interpolation = "LINEAR"


def ausgeben(datei):
    linear(); bpy.context.scene.frame_start = 1
    bpy.ops.export_scene.gltf(filepath=os.path.join(ZIEL, datei), export_format="GLB", export_animations=True, export_animation_mode="SCENE",
                              export_force_sampling=True, export_yup=True)
    zusammen(os.path.join(ZIEL, datei))
    print("spezial_effekte:", datei, len(bpy.data.objects), "Teile,", bpy.context.scene.frame_end, "Bilder")


def zusammen(pfad):
    """alle Knotenbewegungen zu einer Bewegung „wirken“ (der Export legt je Objekt eine an)"""
    import json, struct
    d = open(pfad, "rb").read(); n = struct.unpack("<I", d[12:16])[0]; j = json.loads(d[20:20 + n]); rest = d[20 + n:]
    ch, sa = [], []
    for a in j.get("animations", []):
        o = len(sa); sa += a["samplers"]
        for c in a["channels"]: c["sampler"] += o; ch.append(c)
    j["animations"] = [{"name": "wirken", "channels": ch, "samplers": sa}]
    t = json.dumps(j, separators=(",", ":")).encode(); t += b" " * ((4 - len(t) % 4) % 4)
    open(pfad, "wb").write(struct.pack("<III", 0x46546C67, 2, 20 + len(t) + len(rest)) + struct.pack("<I", len(t)) + b"JSON" + t + rest)


def roehre(p0, p1, r0, r1, n=6):
    """kegelige Röhre von p0 nach p1, Ursprung in p0 (Wachsen = Größe 0 → 1)"""
    bm = bmesh.new(); d = p1 - p0; L = d.length; q = d.to_track_quat("Z", "Y").to_matrix()
    for z, r in ((0, r0), (L, r1)):
        for i in range(n): a = 2 * math.pi * i / n; bm.verts.new(q @ Vector((r * math.cos(a), r * math.sin(a), z)))
    bm.verts.ensure_lookup_table(); v = bm.verts
    for i in range(n): j = (i + 1) % n; bm.faces.new((v[i], v[j], v[n + j], v[n + i]))
    bm.faces.new([v[n + i] for i in range(n)]); return bm


# ───────────── Ranken (Waldgott-Stab) ─────────────
def ranken():
    neu(); random.seed(7)
    rinde = stoff("Ranke", (0.11, 0.24, 0.06), 0.15); blatt = stoff("Blatt", (0.30, 0.62, 0.12), 0.35); dorn = stoff("Dorn", (0.42, 0.30, 0.14))
    WACHS, HALT, WELK = 0.45, 1.85, 0.5                                     # wachsen, halten bis, welken (Ende 2,35 s)
    for k in range(5):
        a0 = 2 * math.pi * k / 5 + random.uniform(-0.2, 0.2); dreh = 1 if k % 2 else -1; N = 16; hoch = random.uniform(0.75, 0.95)
        pkt = []
        for i in range(N + 1):
            u = i / N; r = 0.46 - 0.14 * u + 0.03 * math.sin(9 * u + k); a = a0 + dreh * 2 * math.pi * 1.25 * u
            pkt.append(Vector((r * math.cos(a), r * math.sin(a), hoch * u - 0.04)))
        for i in range(N):
            u = i / N; o = objekt(f"ranke{k}_{i:02d}", roehre(pkt[i], pkt[i + 1] + (pkt[i + 1] - pkt[i]) * 0.15, 0.032 * (1 - u) + 0.010, 0.032 * (1 - (i + 1) / N) + 0.008), rinde)
            o.location = pkt[i]                                             # Röhre beginnt im Ursprung: wächst vom Anfang der Strecke aus
            t0 = 0.04 * k + WACHS * u; t1 = t0 + WACHS / N * 1.6
            schluessel(o, 0, scale=0.0); schluessel(o, t0, scale=0.0); schluessel(o, t1, scale=1.0)
            tw = HALT + (1 - u) * 0.25; schluessel(o, tw, scale=1.0); schluessel(o, tw + WELK * 0.6, scale=0.0)
            if i % 3 == 1:                                                    # Blatt bzw. Dorn an jeder dritten Stelle
                bm = bmesh.new(); seite = (pkt[i + 1] - pkt[i]).cross(Vector((0, 0, 1))).normalized()
                if i % 2:
                    q = seite.to_track_quat("Z", "Y").to_matrix(); s = 0.07
                    for x, y in ((0, 0), (s * 0.45, s), (0, s * 2.2), (-s * 0.45, s)): bm.verts.new(q @ Vector((x, 0.01 * (x != 0), y)))
                    bm.faces.new(bm.verts); m_ = blatt
                else:
                    bm = roehre(Vector(), seite * 0.07, 0.018, 0.001, 4); m_ = dorn
                b = objekt(f"blatt{k}_{i:02d}", bm, m_); b.location = pkt[i]
                schluessel(b, 0, scale=0.0); schluessel(b, t1, scale=0.0); schluessel(b, t1 + 0.12, scale=1.0); schluessel(b, tw - 0.05, scale=1.0); schluessel(b, tw + 0.15, scale=0.0)
    # aufgeworfene Erde am Fuß
    erde = stoff("Erde", (0.20, 0.13, 0.07))
    for i in range(9):
        a = 2 * math.pi * i / 9 + random.uniform(-0.2, 0.2); r = random.uniform(0.40, 0.55)
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=random.uniform(0.05, 0.09))
        for v in bm.verts: v.co.z *= 0.45
        o = objekt(f"erde{i}", bm, erde); o.location = (r * math.cos(a), r * math.sin(a), 0.0)
        schluessel(o, 0, scale=0.0); schluessel(o, 0.12, scale=1.15); schluessel(o, 0.25, scale=1.0); schluessel(o, HALT + 0.3, scale=1.0); schluessel(o, HALT + 0.5, scale=0.0)
    ausgeben("effekt.ranken.glb")


# ───────────── Steinschild (Steingolem-Bogen) ─────────────
def steinbruch():
    neu(); random.seed(3)
    stein = stoff("Stein", (0.30, 0.29, 0.27), 0.0, 0.9); rand = stoff("Rand", (0.20, 0.19, 0.18), 0.0, 0.85); glut = stoff("Glut", (1.0, 0.42, 0.05), 6.0)
    H, R, D, N = 1.20, 0.27, 0.06, 8                                          # Höhe der Schildmitte über dem Fußpunkt, Radius, Dicke, Stücke
    EIN, RISS, BRUCH, ENDE = 0.20, 0.30, 0.62, 1.55
    # Schild senkrecht, Vorderseite zur Kamera (Blender −Y = glTF +Z)
    for k in range(N):
        a0, a1 = 2 * math.pi * k / N, 2 * math.pi * (k + 1) / N; bm = bmesh.new(); vorn, hinten = [], []
        pts = [(0.0, 0.0)] + [(R * math.cos(a0 + (a1 - a0) * j / 4), R * math.sin(a0 + (a1 - a0) * j / 4)) for j in range(5)]
        for x, z in pts: vorn.append(bm.verts.new((x, -D / 2 - (0.02 if (x, z) == (0, 0) else 0), z))); hinten.append(bm.verts.new((x, D / 2, z)))
        bm.faces.new(vorn); bm.faces.new(list(reversed(hinten)))
        for i in range(len(pts)): j = (i + 1) % len(pts); bm.faces.new((vorn[i], vorn[j], hinten[j], hinten[i]))
        mitte = Vector((math.cos((a0 + a1) / 2), 0, math.sin((a0 + a1) / 2)))
        o = objekt(f"stueck{k}", bm, stein if k % 2 else rand); o.location = (0, 0, H)
        weg = mitte * random.uniform(0.35, 0.55) + Vector((0, random.uniform(-0.1, 0.1), -H * random.uniform(0.75, 1.0)))
        dr = Euler((random.uniform(-2.5, 2.5), random.uniform(-2.5, 2.5), random.uniform(-2.5, 2.5)))
        schluessel(o, 0, scale=0.0, location=(0, 0, H + 0.35), rotation_euler=(0, 0, 0))
        schluessel(o, EIN, scale=1.0, location=(0, 0, H)); schluessel(o, BRUCH - 0.08, location=(0, 0, H), rotation_euler=(0, 0, 0))
        schluessel(o, BRUCH, location=tuple(Vector((0, 0, H)) + mitte * 0.04))            # kurz auseinanderspringen
        schluessel(o, ENDE - 0.25, scale=0.85, location=tuple(Vector((0, 0, H)) + weg), rotation_euler=tuple(dr))
        schluessel(o, ENDE, scale=0.0)
    # Buckel in der Mitte
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.075)
    for v in bm.verts: v.co.y = min(v.co.y, 0.0) * 1.0 - D / 2 * 0.0
    b = objekt("buckel", bm, rand); schluessel(b, 0, scale=0.0, location=(0, -D / 2, H + 0.35)); schluessel(b, EIN, scale=1.0, location=(0, -D / 2, H))
    schluessel(b, BRUCH, location=(0, -D / 2, H)); schluessel(b, ENDE - 0.3, scale=0.6, location=(0, -0.1, 0.1)); schluessel(b, ENDE, scale=0.0)
    # glühende Risse entlang der Fugen (von der Mitte nach außen)
    for k in range(N):
        a = 2 * math.pi * k / N + random.uniform(-0.05, 0.05); rich = Vector((math.cos(a), 0, math.sin(a)))
        o = objekt(f"riss{k}", roehre(Vector(), rich * R * 1.02, 0.012, 0.006, 4), glut); o.location = (0, -D / 2 - 0.012, H)
        t = RISS + 0.03 * k; schluessel(o, 0, scale=0.0); schluessel(o, t, scale=0.0); schluessel(o, t + 0.15, scale=1.0); schluessel(o, BRUCH, scale=1.0); schluessel(o, BRUCH + 0.12, scale=0.0)
    # Splitter regnen herab
    for i in range(14):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=random.uniform(0.025, 0.05))
        for v in bm.verts: v.co *= Vector((random.uniform(0.6, 1.3), random.uniform(0.6, 1.3), random.uniform(0.8, 1.6)))
        o = objekt(f"splitter{i}", bm, stein if i % 3 else glut)
        a = random.uniform(0, 2 * math.pi); r = random.uniform(0.05, 0.42); x, y = r * math.cos(a), r * math.sin(a); t0 = BRUCH + random.uniform(0, 0.2)
        schluessel(o, 0, scale=0.0, location=(x * 0.3, y * 0.3, H)); schluessel(o, t0, scale=0.0, location=(x * 0.3, y * 0.3, H))
        schluessel(o, t0 + 0.05, scale=1.0); schluessel(o, t0 + 0.55, scale=0.8, location=(x, y, 0.02)); schluessel(o, min(ENDE, t0 + 0.75), scale=0.0)
    ausgeben("effekt.steinbruch.glb")


# ───────────── am Spieler: Waffen-Effekte ─────────────
def kugel(name, r, mat, sub=2):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r); return objekt(name, bm, mat)


def blatt_form(name, s, mat):
    bm = bmesh.new()
    for x, y in ((0, 0), (s * 0.45, s), (0, s * 2.2), (-s * 0.45, s)): bm.verts.new((x, 0, y))
    bm.faces.new(bm.verts); return objekt(name, bm, mat)


def waldgott_fokus():
    """an der Stabspitze (Ursprung = Spitze): lädt sich 0,8 s auf – Kern, Hülle und Schein wachsen nacheinander (wirkt immer heller), Blätter
    kreisen enger; bei 0,95 s Entladung mit Ring (1,5 s). Im Spiel dazu ein grünes Punktlicht mit steigender Stärke."""
    neu(); random.seed(11); kern_m = stoff("Kern", (0.85, 1.0, 0.7), 12.0); gruen = stoff("Fokus", (0.35, 1.0, 0.25), 7.0); schein = stoff("Schein", (0.2, 0.8, 0.15), 3.0)
    LOS = 0.95
    for name, r, m, auf in (("kern", 0.035, kern_m, ((0, 0), (0.15, 0.6), (0.5, 1.0), (0.8, 1.6), (LOS, 2.2), (LOS + 0.1, 0.4), (1.4, 0))),
                            ("fokus", 0.06, gruen, ((0, 0), (0.25, 0.4), (0.55, 1.0), (0.85, 1.4), (LOS, 1.9), (LOS + 0.12, 0.5), (1.4, 0))),
                            ("schein", 0.10, schein, ((0, 0), (0.45, 0.0), (0.65, 0.8), (0.9, 1.3), (LOS, 1.6), (LOS + 0.08, 0), (1.5, 0)))):
        k = kugel(name, r, m)
        for t, g in auf: schluessel(k, t, scale=g)
    for i in range(6):                                                        # Strahlen beim Aufladen
        a = 2 * math.pi * i / 6; o = objekt(f"strahl{i}", roehre(Vector(), Vector((0.22 * math.cos(a), 0.22 * math.sin(a), 0.05)), 0.008, 0.0, 4), gruen)
        schluessel(o, 0, scale=0.0); schluessel(o, 0.45 + 0.05 * i, scale=0.0); schluessel(o, 0.6 + 0.05 * i, scale=1.0); schluessel(o, LOS, scale=1.3); schluessel(o, LOS + 0.05, scale=0.0)
    ring = bpy.data.objects.new("ring", None); bpy.context.scene.collection.objects.link(ring)    # Druckwelle: Ring aus Röhrenstücken unter einem Knoten
    for i in range(16):
        a = 2 * math.pi * i / 16; p0 = Vector((0.12 * math.cos(a), 0.12 * math.sin(a), 0)); p1 = Vector((0.12 * math.cos(a + 0.42), 0.12 * math.sin(a + 0.42), 0))
        o = objekt(f"ring{i}", roehre(Vector(), p1 - p0, 0.008, 0.008, 4), gruen); o.location = p0; o.parent = ring
    schluessel(ring, 0, scale=0.0); schluessel(ring, LOS, scale=0.2); schluessel(ring, LOS + 0.3, scale=4.0); schluessel(ring, LOS + 0.31, scale=0.0)
    for i in range(12):
        b = blatt_form(f"blatt{i}", 0.04, stoff("Blatt", (0.30, 0.62, 0.12), 0.6) if i == 0 else bpy.data.materials["Blatt"]); a0 = 2 * math.pi * i / 12; r0 = random.uniform(0.18, 0.26)
        for j in range(31):
            t = j * 0.05; a = a0 + t * 8; r = r0 * (1 - 0.65 * min(t / LOS, 1)) if t <= LOS else r0 * 0.35 + (t - LOS) * 1.8
            schluessel(b, t, location=(r * math.cos(a), r * math.sin(a), 0.06 * math.sin(t * 7 + i)), rotation_euler=(0, a, a), scale=(0 if t in (0, 1.5) else 1))
    ausgeben("effekt.waldgott_fokus.glb")


def rankenpfad():
    """am Boden vom Helden zum Gegner (Ursprung = vor den Füßen des Helden, Länge 1 entlang glTF +Z – im Spiel auf den Abstand strecken): Sprossen schießen nacheinander hoch (0,9 s)"""
    neu(); random.seed(5); gruen = stoff("Spross", (0.25, 0.65, 0.12), 0.6); licht = stoff("Licht", (0.35, 1.0, 0.25), 5.0)
    for i in range(14):
        d = (i + 0.5) / 14; x = 0.06 * math.sin(d * 13); t0 = 0.025 * i
        o = objekt(f"spross{i}", roehre(Vector(), Vector((random.uniform(-0.03, 0.03), random.uniform(-0.03, 0.03), random.uniform(0.12, 0.2))), 0.02, 0.002, 5), gruen); o.location = (x, -d, 0)
        schluessel(o, 0, scale=0.0); schluessel(o, t0, scale=0.0); schluessel(o, t0 + 0.1, scale=1.2); schluessel(o, t0 + 0.4, scale=1.0); schluessel(o, t0 + 0.55, scale=0.0)
        f = kugel(f"funke{i}", 0.018, licht, 1); f.location = (x, -d, 0.02)
        schluessel(f, 0, scale=0.0); schluessel(f, t0, scale=0.0); schluessel(f, t0 + 0.05, scale=1.4); schluessel(f, t0 + 0.2, scale=0.0)
    ausgeben("effekt.rankenpfad.glb")


def steingolem_laden():
    """am Bogengriff (Ursprung = Griff), solange gespannt wird (0,9 s): zwei Glutringe wachsen und drehen sich, Funken ziehen zum Griff,
    der Kern wird größer; bei 0,9 s (Lösen) verpufft alles. Im Spiel dazu ein orangefarbenes Punktlicht mit steigender Stärke."""
    neu(); random.seed(9); glut = stoff("Glut", (1.0, 0.42, 0.05), 7.0); hell = stoff("Hell", (1.0, 0.85, 0.5), 12.0); LOS = 0.9
    for nr, (R, dreh) in enumerate(((0.30, 1), (0.20, -1))):
        ring = bpy.data.objects.new(f"glutring{nr}", None); bpy.context.scene.collection.objects.link(ring)
        for i in range(18):
            if i % 6 == 5: continue                                         # Lücken: man sieht das Drehen
            a = 2 * math.pi * i / 18; p0 = Vector((R * math.cos(a), 0, R * math.sin(a))); p1 = Vector((R * math.cos(a + 0.36), 0, R * math.sin(a + 0.36)))
            o = objekt(f"ring{nr}_{i}", roehre(Vector(), p1 - p0, 0.012, 0.012, 4), glut); o.location = p0; o.parent = ring
        for t, g, w in ((0, 0, 0), (0.15 + 0.1 * nr, 0.3, 0.6), (0.5, 0.9, 2.0), (LOS - 0.05, 1.15, 3.4), (LOS, 1.4, 3.6), (LOS + 0.08, 0, 3.8)):
            schluessel(ring, t, scale=g, rotation_euler=(0, dreh * w, 0))
    k = kugel("kern", 0.05, hell)
    for t, g in ((0, 0), (0.2, 0.4), (0.6, 1.0), (LOS - 0.05, 1.8), (LOS, 2.4), (LOS + 0.06, 0)): schluessel(k, t, scale=g)
    for i in range(16):
        f = kugel(f"funke{i}", random.uniform(0.014, 0.024), glut, 1); a = random.uniform(0, 2 * math.pi); r = random.uniform(0.35, 0.5); t0 = random.uniform(0, 0.55)
        schluessel(f, 0, scale=0.0, location=(r * math.cos(a), random.uniform(-0.1, 0.1), r * math.sin(a))); schluessel(f, t0, scale=0.0, location=(r * math.cos(a), 0, r * math.sin(a)))
        schluessel(f, t0 + 0.05, scale=1.0); schluessel(f, t0 + 0.3, scale=0.4, location=(0, 0, 0)); schluessel(f, t0 + 0.32, scale=0.0)
    ausgeben("effekt.steingolem_laden.glb")


def steinpfeil():
    """der Schuss: glühender Steinsplitter mit Funkenschweif, Spitze entlang glTF +Z (im Spiel entlang der Flugbahn drehen), Schweif flackert (0,3 s, Schleife)"""
    neu(); stein = stoff("Stein", (0.28, 0.27, 0.25), 0.0, 0.9); glut = stoff("Glut", (1.0, 0.42, 0.05), 8.0)
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=5, radius1=0.05, radius2=0.0, depth=0.28)
    for v in bm.verts: v.co = Vector((v.co.x, -v.co.z, v.co.y))               # Spitze nach Blender −Y = glTF +Z
    objekt("spitze", bm, stein)
    kern = kugel("kern", 0.04, glut, 1)
    for i in range(3):
        o = objekt(f"schweif{i}", roehre(Vector(), Vector((0, 0.5 + 0.15 * i, 0)), 0.035 - 0.008 * i, 0.0, 6), glut)
        for t, g in ((0, 1.0), (0.1, 0.7 + 0.1 * i), (0.2, 1.1), (0.3, 1.0)): schluessel(o, t, scale=(1, g, 1))
    ausgeben("effekt.steinpfeil.glb")


ranken(); steinbruch(); waldgott_fokus(); rankenpfad(); steingolem_laden(); steinpfeil()
