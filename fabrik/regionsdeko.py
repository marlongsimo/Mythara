"""Mythara Fabrik – Regionsdeko: je Region 10 Einzelteile im Stil der Regionsbauten (Nutzer 10.12.).

  <blender-python> fabrik/regionsdeko.py -- <region|alle> <zielordner>   → <zielordner>/<region>/<teil>.glb

Regionen und Stil (wie die Baupläne in fabrik/assets/*_bauten):
  wald   Waldlande: Holz, Moos
  kueste Küste: weiß, schieferblau, geteertes Holz, Seefahrt
  wueste Wüste: Lehm, Ocker, Ton, Rost
  lehm   Lehmregion: Bergbau, karg, Ziegelrot, Erz
  hoch   Hochlande: Fachwerk-Dorf, Schiefer, Weinrot
  blume  Blumeninsel: sehr reich, heller Stein, Gold, Blumen
  kahl   Kahle Berge: grauer Feldstein, Stroh, rustikal
Maßstab 1 = 1 m, Ursprung Mitte unten, vorn = -y. Flache Farben, kein Leuchten (Stil-Leitfaden), Kleinteile unter 600 Dreiecke.
"""
import math, os, random, sys
import bpy
from mathutils import Vector

a_ = sys.argv[sys.argv.index("--") + 1:]; WAS, ORDNER = a_[0], a_[1]

def mat(n, c, r=0.85, me=0.0):
    m = bpy.data.materials.get(n)
    if m: return m
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*[(x / 255) ** 2.2 for x in c], 1); b.inputs["Roughness"].default_value = r; b.inputs["Metallic"].default_value = me
    return m
def M(): return dict(
    holz=mat("holz", (122, 86, 54)), holz2=mat("holz_dunkel", (86, 60, 40)), holz3=mat("holz_hell", (160, 122, 80)), teer=mat("teerholz", (54, 46, 40)),
    eisen=mat("eisen", (92, 88, 96), 0.5, 0.6), gold=mat("gold", (204, 160, 52), 0.4, 0.7), stein=mat("stein", (128, 124, 118), 0.9), stein2=mat("stein_dunkel", (92, 88, 84), 0.9),
    stein3=mat("stein_hell", (214, 200, 170), 0.9), weiss=mat("kalkweiss", (226, 222, 212)), schiefer=mat("schiefer", (58, 72, 90)), blau=mat("blau", (46, 68, 102)),
    rot=mat("rot", (164, 62, 46)), weinrot=mat("weinrot", (120, 40, 36)), rost=mat("rost", (160, 70, 46)), ocker=mat("ocker", (196, 150, 100)), ton=mat("ton", (176, 104, 66)),
    lehm=mat("lehm", (150, 92, 62)), erz=mat("erz", (110, 84, 70), 0.6, 0.3), kohle=mat("kohle", (36, 34, 34)), stroh=mat("stroh", (196, 160, 88)), seil=mat("seil", (150, 126, 88)),
    moos=mat("moos", (92, 110, 60)), gruen=mat("blattgruen", (72, 110, 56)), gruen2=mat("blattgruen_dunkel", (52, 84, 44)), wasser=mat("wasser", (70, 110, 130), 0.1),
    stoff=mat("stoff", (214, 196, 160)), fell=mat("fell", (120, 98, 76)), bluete=mat("bluete_rot", (200, 64, 70)), bluete2=mat("bluete_gelb", (236, 196, 70)),
    bluete3=mat("bluete_rosa", (226, 130, 170)), bluete4=mat("bluete_weiss", (236, 232, 222)), glas=mat("glas", (236, 200, 120), 0.3), milch=mat("milch", (232, 228, 214)))
F = {}
def neu(o, m): o.data.materials.append(m); return o
def klotz(ort, gr, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=ort, rotation=rot); o = bpy.context.object; o.scale = gr; return neu(o, m)
def zyl(ort, r, h, m, n=8, r1=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r1 is None else r1, depth=h, location=ort, rotation=rot, end_fill_type="NGON"); return neu(bpy.context.object, m)
def stab(p0, p1, r, m, n=6):
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r, depth=d.length, location=(p0 + p1) / 2, end_fill_type="NGON")
    o = bpy.context.object; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized()); return neu(o, m)
def kugel(ort, r, m, sub=1, gr=(1, 1, 1)):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=ort); o = bpy.context.object; o.scale = gr; return neu(o, m)
def ring(ort, r, d, m, n=10, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_segments=n, minor_segments=4, major_radius=r, minor_radius=d, location=ort, rotation=rot); return neu(bpy.context.object, m)
def W(s=0.03): return random.uniform(-s, s)

# --- gemeinsame Bausteine -------------------------------------------------------------------------------------------
def fass(x, y, r=0.32, h=0.85, m=None, reif=None, liegend=False):
    m = m or F["holz"]; reif = reif or F["eisen"]
    if liegend:
        zyl((x, y, r), r, h, m, 10, rot=(0, math.pi / 2, 0))
        for dx in (-h * 0.32, h * 0.32): ring((x + dx, y, r), r * 1.01, 0.02, reif, 10, rot=(0, math.pi / 2, 0))
    else:
        zyl((x, y, h / 2), r * 0.92, h, m, 10); zyl((x, y, h / 2), r, h * 0.5, m, 10)
        for dz in (0.15, h - 0.15): ring((x, y, dz), r * 0.96, 0.02, reif, 10)
def kiste(x, y, s=0.6, m=None, kante=None, rot=0.0, z=0.0):
    m = m or F["holz"]; kante = kante or F["holz2"]
    klotz((x, y, z + s / 2), (s, s, s), m, (0, 0, rot))
    for dx in (-1, 1): klotz((x + dx * (s / 2 - 0.03) * math.cos(rot), y + dx * (s / 2 - 0.03) * math.sin(rot), z + s / 2), (0.07, s + 0.02, s + 0.02), kante, (0, 0, rot))
def sack(x, y, m=None, s=1.0):
    m = m or F["stoff"]; kugel((x, y, 0.28 * s), 0.3 * s, m, 1, (1, 0.8, 1.0)); zyl((x, y, 0.6 * s), 0.08 * s, 0.12 * s, F["seil"], 6)
def laternenpfahl(x, y, h, pfahl, kopf, dach):
    stab((x, y, 0), (x, y, h), 0.07, pfahl); stab((x, y, h - 0.1), (x + 0.45, y, h - 0.1), 0.04, pfahl)
    klotz((x + 0.45, y, h - 0.42), (0.22, 0.22, 0.3), kopf); zyl((x + 0.45, y, h - 0.22), 0.18, 0.14, dach, 4, 0.02, rot=(0, 0, math.pi / 4))
def bank(x, y, b, sitz, bein, lehne=False):
    klotz((x, y, 0.45), (b, 0.4, 0.08), sitz)
    for dx in (-b / 2 + 0.15, b / 2 - 0.15): klotz((x + dx, y, 0.22), (0.1, 0.34, 0.44), bein)
    if lehne: klotz((x, y + 0.2, 0.75), (b, 0.06, 0.4), sitz)
def zaunstueck(b, pfosten, latte, h=1.0):
    for x in (-b / 2, 0, b / 2): stab((x, 0, 0), (x, 0, h + W(0.05)), 0.06, pfosten)
    for z in (h * 0.4, h * 0.8): klotz((0, 0, z), (b + 0.1, 0.05, 0.1), latte)
def karren(m, rad, ladung=None, lm=None):
    klotz((0, 0, 0.7), (1.4, 0.9, 0.08), m)
    for s in (-1, 1): klotz((0, s * 0.45, 0.88), (1.4, 0.05, 0.32), m); zyl((0, s * 0.55, 0.42), 0.42, 0.07, rad, 10, rot=(math.pi / 2, 0, 0))
    stab((0.7, -0.3, 0.72), (1.5, -0.3, 0.6), 0.04, m); stab((0.7, 0.3, 0.72), (1.5, 0.3, 0.6), 0.04, m)
    if ladung == "haufen": kugel((0, 0, 0.9), 0.55, lm, 1, (1.2, 0.75, 0.55))
    if ladung == "saecke":
        for dx in (-0.35, 0.35): kugel((dx, 0, 0.92), 0.3, lm, 1, (1, 0.8, 0.8))
def brunnen_rund(rand, wasser, dach=None, pfosten=None, r=0.9):
    zyl((0, 0, 0.4), r, 0.8, rand, 12); zyl((0, 0, 0.78), r * 0.8, 0.06, wasser, 12)
    if dach:
        for s in (-1, 1): stab((s * r * 0.85, 0, 0.8), (s * r * 0.85, 0, 2.1), 0.07, pfosten)
        stab((-r, 0, 1.75), (r, 0, 1.75), 0.05, pfosten); zyl((0, 0, 2.35), r * 1.2, 0.6, dach, 4, 0.02, rot=(0, 0, math.pi / 4))
def blumen(x, y, r, n, farben, z=0.0):
    for i in range(n):
        a = random.uniform(0, 6.28); d = random.uniform(0, r)
        kugel((x + math.cos(a) * d, y + math.sin(a) * d, z + 0.08), 0.09, random.choice(farben), 0)
    kugel((x, y, z + 0.02), r * 1.05, F["gruen"], 1, (1, 1, 0.2))
def holzstapel(x, y, n=3, l=1.2, m=None):
    m = m or F["holz"]
    for r in range(n):
        for i in range(n - r): zyl((x, y - (n - r - 1) * 0.11 + i * 0.22, 0.11 + r * 0.19), 0.11, l, m, 6, rot=(0, math.pi / 2, 0))
def fels(x, y, s, m): kugel((x, y, s * 0.35), s, m, 1, (1.1 + W(0.2), 0.9 + W(0.2), 0.6 + W(0.1)))

# --- Waldlande ------------------------------------------------------------------------------------------------------
def wald_holzstapel(): holzstapel(0, 0, 4, 1.6); stab((-0.9, -0.5, 0), (-0.9, -0.5, 1.0), 0.05, F["holz2"])
def wald_baumstumpf_axt():
    zyl((0, 0, 0.3), 0.45, 0.6, F["holz2"], 10, 0.4); zyl((0, 0, 0.61), 0.4, 0.02, F["holz3"], 10)
    stab((0.05, 0, 0.62), (0.35, 0.1, 1.2), 0.03, F["holz3"]); klotz((0.02, -0.01, 0.66), (0.22, 0.04, 0.14), F["eisen"], (0, -0.5, 0.3))
def wald_wegweiser():
    stab((0, 0, 0), (0, 0, 2.0), 0.07, F["holz2"])
    for z, r in ((1.75, 0.3), (1.45, -0.5)): klotz((0.35 * math.cos(r), 0.35 * math.sin(r), z), (0.75, 0.04, 0.2), F["holz3"], (0, 0, r))
def wald_bienenkorb():
    klotz((0, 0, 0.35), (0.8, 0.5, 0.06), F["holz"]); [klotz((x, 0, 0.17), (0.08, 0.4, 0.34), F["holz2"]) for x in (-0.3, 0.3)]
    for x in (-0.2, 0.2): zyl((x, 0, 0.62), 0.2, 0.5, F["stroh"], 8, 0.06)
def wald_brunnen(): brunnen_rund(F["stein"], F["wasser"], F["holz2"], F["holz"])
def wald_holzbank(): bank(0, 0, 1.6, F["holz3"], F["holz2"], True)
def wald_laterne(): laternenpfahl(0, 0, 2.4, F["holz2"], F["glas"], F["holz"])
def wald_heuhaufen(): kugel((0, 0, 0.5), 0.9, F["stroh"], 2, (1, 1, 0.75)); stab((0.6, 0.3, 0), (0.9, 0.5, 1.6), 0.03, F["holz3"])
def wald_schubkarre():
    klotz((0, 0, 0.5), (1.0, 0.6, 0.3), F["holz"]); zyl((-0.6, 0, 0.22), 0.22, 0.06, F["holz2"], 10, rot=(math.pi / 2, 0, 0))
    for s in (-1, 1): stab((0.4, s * 0.25, 0.45), (1.0, s * 0.28, 0.6), 0.03, F["holz2"]); stab((0.3, s * 0.25, 0.35), (0.35, s * 0.25, 0), 0.03, F["holz2"])
    kugel((0, 0, 0.66), 0.3, F["moos"], 1, (1.3, 0.8, 0.4))
def wald_zaun(): zaunstueck(2.0, F["holz2"], F["holz"])

# --- Küste ----------------------------------------------------------------------------------------------------------
def kueste_anker():
    stab((0, 0, 0.2), (0, 0, 2.0), 0.07, F["eisen"]); stab((-0.5, 0, 1.75), (0.5, 0, 1.75), 0.05, F["eisen"]); ring((0, 0, 2.08), 0.12, 0.03, F["eisen"], 8, rot=(math.pi / 2, 0, 0))
    for s in (-1, 1): stab((0, 0, 0.25), (s * 0.55, 0, 0.6), 0.06, F["eisen"]); klotz((s * 0.58, 0, 0.66), (0.14, 0.1, 0.22), F["eisen"], (0, s * 0.6, 0))
    zyl((0, 0, 0.1), 0.5, 0.2, F["stein2"], 8)
def kueste_boje(): zyl((0, 0, 0.5), 0.35, 0.8, F["rot"], 10, 0.2); zyl((0, 0, 0.5), 0.36, 0.18, F["weiss"], 10); stab((0, 0, 0.85), (0, 0, 1.4), 0.03, F["eisen"]); kugel((0, 0, 1.45), 0.08, F["glas"], 0)
def kueste_netzgestell():
    for x in (-1, 1): stab((x, 0, 0), (x, 0, 2.0), 0.06, F["teer"])
    stab((-1.1, 0, 1.9), (1.1, 0, 1.9), 0.04, F["teer"]); klotz((0, 0, 1.25), (1.9, 0.03, 1.3), F["seil"])
    for x in (-0.6, 0, 0.6): kugel((x, -0.04, 0.62), 0.07, F["rot"], 0)
def kueste_taurolle():
    for i in range(3): ring((0, 0, 0.06 + i * 0.1), 0.38 - i * 0.03, 0.06, F["seil"], 12)
    stab((0.35, 0, 0.05), (0.8, -0.2, 0.05), 0.05, F["seil"])
def kueste_hummerkorb():
    for x in (-0.4, 0.4): zyl((x, 0, 0.25), 0.25, 0.5, F["holz3"], 6)
    for x in (-0.4, 0.4): ring((x, 0, 0.5), 0.25, 0.02, F["teer"], 6)
    klotz((0, 0.45, 0.2), (0.6, 0.4, 0.4), F["holz3"]); kugel((0.1, 0.45, 0.46), 0.08, F["rot"], 0)
def kueste_ruderboot():
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=6, radius=1, location=(0, 0, 0.45)); o = bpy.context.object; o.scale = (1.6, 0.6, 0.45); neu(o, F["teer"])
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="DESELECT"); bpy.ops.object.mode_set(mode="OBJECT")
    for v in o.data.vertices: v.select = v.co.z > 0.05
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.delete(type="VERT"); bpy.ops.object.mode_set(mode="OBJECT")
    klotz((0, 0, 0.42), (0.1, 1.1, 0.05), F["holz3"]); klotz((0, 0, 0.44), (2.9, 0.06, 0.04), F["weiss"]); stab((-0.3, -0.5, 0.45), (0.9, -0.9, 0.2), 0.03, F["holz3"])
def kueste_poller():
    for x in (-0.25, 0.25): stab((x, 0, 0), (x, 0, 1.1 + W(0.1)), 0.14, F["teer"], 8)
    ring((0, 0, 0.75), 0.36, 0.05, F["seil"], 10); ring((0, 0, 0.6), 0.34, 0.05, F["seil"], 10)
def kueste_fischfaesser(): fass(-0.35, 0, m=F["teer"]); fass(0.35, 0.1, m=F["teer"]); fass(0, 0.55, 0.3, 0.8, F["holz2"], liegend=True)
def kueste_leuchtfeuer(): laternenpfahl(0, 0, 2.8, F["weiss"], F["glas"], F["schiefer"]); zyl((0, 0, 0.2), 0.3, 0.4, F["stein"], 8)
def kueste_fischkisten():
    kiste(0, 0, 0.6, F["holz3"], F["blau"]); kiste(0.65, 0.05, 0.6, F["holz3"], F["blau"], 0.1); kiste(0.3, 0, 0.55, F["holz3"], F["blau"], -0.2, 0.6)
    for i in range(3): kugel((0.65 + W(0.15), 0.05 + W(0.1), 0.62), 0.1, F["weiss"], 0, (2, 0.6, 0.5))

# --- Wüste ----------------------------------------------------------------------------------------------------------
def krug(x, y, s, m):
    kugel((x, y, 0.35 * s), 0.3 * s, m, 1, (1, 1, 1.15)); zyl((x, y, 0.74 * s), 0.1 * s, 0.18 * s, m, 8, 0.13 * s)
def wueste_tonkruege(): krug(0, 0, 1.4, F["ton"]); krug(0.5, 0.2, 1.0, F["ocker"]); krug(-0.45, 0.25, 0.9, F["ton"])
def wueste_amphoren():
    for i, x in enumerate((-0.4, 0, 0.4)): krug(x, 0, 1.6, F["ocker"] if i % 2 else F["ton"]); ring((x, 0, 0.58), 0.25, 0.02, F["rost"], 8)
def wueste_sonnensegel():
    for x in (-1.2, 1.2):
        for y in (-1, 1): stab((x, y, 0), (x, y, 2.3 if y > 0 else 2.0), 0.05, F["holz3"])
    klotz((0, 0, 2.15), (2.6, 2.2, 0.03), F["stoff"], (0.14, 0, 0)); klotz((0, -1.1, 1.95), (2.6, 0.03, 0.25), F["rost"])
def wueste_marktstand():
    klotz((0, 0, 0.45), (1.8, 0.8, 0.9), F["ocker"]); klotz((0, 0, 0.92), (1.9, 0.9, 0.05), F["holz3"])
    for x in (-0.9, 0.9): stab((x, 0.4, 0.9), (x, 0.4, 2.2), 0.04, F["holz3"]); stab((x, -0.45, 0.9), (x, -0.45, 2.0), 0.04, F["holz3"])
    klotz((0, 0, 2.12), (2.0, 1.1, 0.03), F["rost"], (0.18, 0, 0))
    for i, x in enumerate((-0.55, 0, 0.55)): kugel((x, 0, 1.02), 0.14, [F["bluete2"], F["rost"], F["gruen"]][i], 1, (1.4, 1, 0.5))
def wueste_brunnen(): brunnen_rund(F["ocker"], F["wasser"], r=1.0); ring((0, 0, 0.82), 0.98, 0.07, F["stein3"], 12)
def wueste_kissen():
    klotz((0, 0, 0.05), (2.0, 1.4, 0.04), F["rost"])
    for x, y, m in ((-0.6, 0.3, F["bluete2"]), (0.1, 0.35, F["rost"]), (0.7, 0.2, F["ocker"])): kugel((x, y, 0.2), 0.3, m, 1, (1.2, 0.9, 0.5))
def wueste_oellampe(): stab((0, 0, 0), (0, 0, 1.4), 0.06, F["eisen"]); zyl((0, 0, 1.45), 0.2, 0.1, F["eisen"], 8, 0.25); kugel((0, 0, 1.6), 0.08, F["glas"], 0); zyl((0, 0, 0.05), 0.3, 0.1, F["ocker"], 8)
def wueste_getreidesaecke():
    for x, y in ((-0.3, 0), (0.3, 0.05), (0, 0.45)): sack(x, y, F["stoff"])
    sack(0.05, 0.15, F["ocker"], 0.8)
def wueste_gewuerzkisten():
    for i, (x, m) in enumerate(((-0.6, F["rost"]), (0, F["bluete2"]), (0.6, F["ton"]))):
        klotz((x, 0, 0.25), (0.5, 0.5, 0.5), F["holz3"]); kugel((x, 0, 0.5), 0.22, m, 1, (1, 1, 0.45))
def wueste_steinbank(): klotz((0, 0, 0.42), (1.8, 0.5, 0.12), F["stein3"]); [klotz((x, 0, 0.18), (0.35, 0.45, 0.36), F["ocker"]) for x in (-0.6, 0.6)]

# --- Lehmregion (Bergbau) -------------------------------------------------------------------------------------------
def schienen(l):
    for s in (-0.3, 0.3): klotz((0, s, 0.06), (l, 0.05, 0.05), F["eisen"])
    for i in range(int(l / 0.5) + 1): klotz((-l / 2 + i * 0.5, 0, 0.02), (0.14, 0.9, 0.05), F["holz2"])
def lehm_lore():
    schienen(2.0); klotz((0, 0, 0.55), (1.0, 0.7, 0.5), F["eisen"]); kugel((0, 0, 0.82), 0.42, F["erz"], 1, (1.1, 0.75, 0.4))
    for x in (-0.35, 0.35):
        for s in (-0.3, 0.3): zyl((x, s, 0.18), 0.13, 0.06, F["eisen"], 8, rot=(math.pi / 2, 0, 0))
def lehm_erzhaufen():
    fels(0, 0, 0.8, F["erz"]); fels(0.6, 0.3, 0.45, F["kohle"])
    for i in range(5): kugel((W(0.8), -0.4 + W(0.3), 0.08), 0.12, F["erz"], 0)
def lehm_grubenlampe(): laternenpfahl(0, 0, 2.2, F["holz2"], F["glas"], F["eisen"])
def lehm_schienen(): schienen(3.0)
def lehm_werkzeugstaender():
    klotz((0, 0, 0.6), (1.2, 0.1, 0.08), F["holz2"]); [stab((x, 0, 0), (x, 0, 1.3), 0.05, F["holz2"]) for x in (-0.6, 0.6)]
    for x in (-0.35, 0, 0.35): stab((x, -0.06, 0.1), (x, -0.06, 1.2), 0.025, F["holz3"]); klotz((x, -0.06, 1.2), (0.5, 0.05, 0.06), F["eisen"], (0, 0.2 if x else 0, 0))
def lehm_seilwinde():
    for x in (-0.6, 0.6): klotz((x, 0, 0.5), (0.12, 0.5, 1.0), F["holz2"])
    zyl((0, 0, 0.85), 0.2, 1.1, F["holz"], 8, rot=(0, math.pi / 2, 0)); ring((0, 0, 0.85), 0.21, 0.04, F["seil"], 8, rot=(0, math.pi / 2, 0))
    stab((0.66, 0, 0.85), (0.66, -0.35, 0.6), 0.03, F["eisen"]); klotz((0, 0, 0.03), (1.5, 0.7, 0.06), F["holz2"])
def lehm_grubenholz():
    for x in (-1, 1): stab((x, 0, 0), (x * 0.9, 0, 2.4), 0.12, F["holz2"], 6)
    stab((-1.15, 0, 2.4), (1.15, 0, 2.4), 0.13, F["holz2"], 6); klotz((0, 0.1, 2.55), (2.2, 0.6, 0.06), F["holz"])
def lehm_erzkarren(): karren(F["holz2"], F["eisen"], "haufen", F["erz"])
def lehm_werkzeugkiste(): kiste(0, 0, 0.6, F["holz2"], F["eisen"]); stab((-0.2, 0, 0.62), (0.5, 0.2, 0.65), 0.025, F["holz3"]); klotz((0.5, 0.2, 0.66), (0.08, 0.35, 0.05), F["eisen"])
def lehm_wasserfass(): fass(0, 0, 0.4, 1.0, F["holz2"]); zyl((0, 0, 0.97), 0.34, 0.02, F["wasser"], 10); stab((0.2, 0, 0.98), (0.5, 0.1, 1.3), 0.02, F["holz3"])

# --- Hochlande ------------------------------------------------------------------------------------------------------
def hoch_milchkannen():
    for x, y in ((-0.25, 0), (0.25, 0.05), (0, 0.4)): zyl((x, y, 0.3), 0.17, 0.6, F["eisen"], 10); zyl((x, y, 0.66), 0.09, 0.14, F["eisen"], 10, 0.12)
    klotz((0, 0.15, 0.02), (1.0, 0.9, 0.04), F["holz"])
def hoch_brunnen(): brunnen_rund(F["stein"], F["wasser"], F["schiefer"], F["holz2"])
def hoch_wegschrein():
    klotz((0, 0, 0.7), (0.5, 0.4, 1.4), F["stein"]); klotz((0, -0.21, 1.1), (0.3, 0.02, 0.4), F["weiss"])
    zyl((0, 0, 1.6), 0.45, 0.4, F["schiefer"], 4, 0.02, rot=(0, 0, math.pi / 4)); kugel((0, -0.22, 0.95), 0.05, F["glas"], 0)
def hoch_lehnbank(): bank(0, 0, 1.8, F["holz"], F["holz2"], True); klotz((0, 0.24, 0.98), (1.6, 0.04, 0.08), F["weinrot"])
def hoch_heuraufe():
    for x in (-0.8, 0.8): klotz((x, 0, 0.6), (0.1, 0.8, 1.2), F["holz2"])
    for i in range(7): stab((-0.75 + i * 0.25, -0.3, 0.4), (-0.75 + i * 0.25, 0.3, 1.2), 0.025, F["holz"])
    kugel((0, 0, 1.15), 0.6, F["stroh"], 1, (1.4, 0.6, 0.4)); zyl((0, 0, 1.45), 0.9, 0.3, F["schiefer"], 4, 0.02, rot=(0, 0, math.pi / 4))
def hoch_laterne(): laternenpfahl(0, 0, 2.5, F["holz2"], F["glas"], F["schiefer"])
def hoch_bierfaesser(): fass(-0.35, 0, 0.36, 0.9); fass(0.4, 0, 0.36, 0.9); fass(0, 0.1, 0.32, 0.85, liegend=True) if False else klotz((0, 0.6, 0.02), (1.4, 0.4, 0.04), F["holz2"])
def hoch_jaegerzaun():
    for i in range(9): stab((-1 + i * 0.25, 0, 0), (-1 + i * 0.25 + (0.3 if i % 2 else -0.3), 0, 1.0), 0.025, F["holz"])
    for x in (-1, 1): stab((x, 0, 0), (x, 0, 1.1), 0.05, F["holz2"])
def hoch_heukarren(): karren(F["holz"], F["holz2"], "haufen", F["stroh"])
def hoch_bienenstand():
    klotz((0, 0, 0.5), (1.6, 0.6, 0.06), F["holz2"]); [klotz((x, 0, 0.25), (0.08, 0.5, 0.5), F["holz2"]) for x in (-0.7, 0.7)]
    for i, x in enumerate((-0.5, 0, 0.5)): klotz((x, 0, 0.75), (0.4, 0.4, 0.45), [F["weiss"], F["weinrot"], F["holz3"]][i]); klotz((x, 0, 1.0), (0.46, 0.46, 0.05), F["schiefer"])
    zyl((0, 0.1, 1.35), 1.1, 0.4, F["schiefer"], 4, 0.02, rot=(0, 0, math.pi / 4))

# --- Blumeninsel (reich) --------------------------------------------------------------------------------------------
BL = lambda: [F["bluete"], F["bluete2"], F["bluete3"], F["bluete4"]]
def blume_blumenkuebel():
    for x in (-0.4, 0.4): zyl((x, 0, 0.3), 0.3, 0.6, F["stein3"], 8, 0.36); ring((x, 0, 0.6), 0.36, 0.03, F["gold"], 8); blumen(x, 0, 0.28, 8, BL(), 0.6)
def blume_springbrunnen():
    zyl((0, 0, 0.3), 1.3, 0.6, F["stein3"], 12); zyl((0, 0, 0.58), 1.15, 0.06, F["wasser"], 12); zyl((0, 0, 0.9), 0.15, 1.0, F["stein3"], 8)
    zyl((0, 0, 1.4), 0.55, 0.15, F["stein3"], 10, 0.35); zyl((0, 0, 1.47), 0.45, 0.04, F["wasser"], 10); kugel((0, 0, 1.75), 0.15, F["gold"], 1); ring((0, 0, 0.6), 1.3, 0.04, F["gold"], 12)
def blume_rosenbogen():
    for x in (-0.9, 0.9): stab((x, 0, 0), (x, 0, 2.0), 0.05, F["weiss"])
    for i in range(7):
        a = math.pi * i / 6; kugel((-0.9 * math.cos(a), 0, 2.0 + 0.6 * math.sin(a)), 0.22, F["gruen2"], 1)
        kugel((-0.9 * math.cos(a), -0.12, 2.0 + 0.6 * math.sin(a)), 0.08, F["bluete"] if i % 2 else F["bluete3"], 0)
    for x in (-0.9, 0.9): kugel((x, 0, 0.8), 0.25, F["gruen2"], 1, (1, 1, 2.5))
def blume_laterne(): laternenpfahl(0, 0, 2.6, F["schiefer"], F["glas"], F["gold"]); zyl((0, 0, 0.15), 0.25, 0.3, F["stein3"], 8)
def blume_marmorbank(): bank(0, 0, 1.8, F["stein3"], F["stein3"], True); klotz((0, 0.21, 0.97), (1.7, 0.03, 0.05), F["gold"])
def blume_vasensockel():
    klotz((0, 0, 0.5), (0.6, 0.6, 1.0), F["stein3"]); klotz((0, 0, 1.02), (0.7, 0.7, 0.06), F["gold"])
    krug(0, 0, 1.2, F["weiss"]); kugel((0, 0, 1.0 + 0.95), 0.3, F["gruen2"], 1, (1, 1, 0.6)); blumen(0, 0, 0.2, 6, BL(), 1.95)
def blume_blumenbeet():
    for i in range(10): klotz((-1.0 + (i % 5) * 0.5, -0.5 + (i // 5) * 1.0, 0.1), (0.5, 0.12, 0.2), F["stein3"]) if i in (0, 4, 5, 9) else None
    klotz((0, -0.55, 0.1), (2.2, 0.12, 0.2), F["stein3"]); klotz((0, 0.55, 0.1), (2.2, 0.12, 0.2), F["stein3"])
    for x in (-1.1, 1.1): klotz((x, 0, 0.1), (0.12, 1.2, 0.2), F["stein3"])
    for x in (-0.6, 0, 0.6): blumen(x, 0, 0.35, 10, BL(), 0.08)
def blume_vogeltraenke(): zyl((0, 0, 0.45), 0.12, 0.9, F["stein3"], 8); zyl((0, 0, 0.95), 0.45, 0.12, F["stein3"], 10, 0.3); zyl((0, 0, 1.0), 0.38, 0.03, F["wasser"], 10); ring((0, 0, 1.0), 0.45, 0.02, F["gold"], 10)
def blume_blumenkarren(): karren(F["weiss"], F["gold"]); [blumen(x, 0, 0.35, 10, BL(), 0.75) for x in (-0.35, 0.35)]
def blume_formhecke():
    zyl((0, 0, 0.25), 0.4, 0.5, F["stein3"], 8, 0.45); ring((0, 0, 0.5), 0.45, 0.03, F["gold"], 8)
    kugel((0, 0, 1.0), 0.5, F["gruen2"], 2); kugel((0, 0, 1.6), 0.32, F["gruen2"], 1); kugel((0, 0, 1.95), 0.18, F["gruen2"], 1)

# --- Kahle Berge (rustikal) -----------------------------------------------------------------------------------------
def kahl_steinmann():
    s = 0.55
    for i in range(5): fels(W(0.05), W(0.05), s, F["stein"] if i % 2 else F["stein2"]); bpy.context.object.location.z = sum(0.5 * (0.55 - j * 0.08) for j in range(i)) + 0.1; s -= 0.08
def kahl_feuerstelle():
    for i in range(9): a = i * 6.28 / 9; fels(0.7 * math.cos(a), 0.7 * math.sin(a), 0.2, F["stein2"])
    for a in (0, 2.1, 4.2): stab((0.35 * math.cos(a), 0.35 * math.sin(a), 0.05), (0, 0, 0.45), 0.05, F["holz2"])
    zyl((0, 0, 0.03), 0.5, 0.04, F["kohle"], 10)
    for s in (-1, 1): stab((s * 0.9, 0, 0), (s * 0.9, 0, 1.1), 0.04, F["holz2"])
    stab((-0.95, 0, 1.08), (0.95, 0, 1.08), 0.03, F["holz2"]); zyl((0, 0, 0.8), 0.18, 0.3, F["eisen"], 8, 0.2)
def kahl_holzstapel(): holzstapel(0, 0, 3, 1.0, F["holz2"]); klotz((0, 0, 0.7), (1.2, 0.9, 0.04), F["stroh"], (0.1, 0, 0))
def kahl_flechtzaun():
    for x in (-1, -0.5, 0, 0.5, 1): stab((x, 0, 0), (x, 0, 1.1 + W(0.1)), 0.05, F["holz2"])
    for i in range(5): klotz((0, (0.03 if i % 2 else -0.03), 0.2 + i * 0.18), (2.0, 0.06, 0.12), F["holz"])
def kahl_steinbank(): fels(-0.6, 0, 0.3, F["stein2"]); fels(0.6, 0, 0.3, F["stein2"]); klotz((0, 0, 0.42), (1.7, 0.45, 0.12), F["stein"])
def kahl_fellgestell():
    for x in (-0.9, 0.9): stab((x, 0, 0), (x, 0, 1.8), 0.05, F["holz2"])
    stab((-1, 0, 1.75), (1, 0, 1.75), 0.04, F["holz2"])
    for x in (-0.45, 0.45): klotz((x, 0, 1.25), (0.7, 0.03, 0.95), F["fell"], (0, 0, 0.05))
def kahl_steintrog(): klotz((0, 0, 0.3), (1.6, 0.6, 0.6), F["stein"]); klotz((0, 0, 0.59), (1.4, 0.45, 0.04), F["wasser"])
def kahl_strohhaufen(): kugel((0, 0, 0.35), 0.75, F["stroh"], 1, (1.2, 1, 0.6)); kugel((0.7, 0.3, 0.2), 0.4, F["stroh"], 1, (1, 1, 0.6))
def kahl_wegstein(): klotz((0, 0, 0.7), (0.45, 0.3, 1.4), F["stein2"], (0.05, 0.08, 0.1)); klotz((0, -0.16, 1.0), (0.3, 0.02, 0.35), F["stein"], (0.05, 0.08, 0.1))
def kahl_trockengestell():
    for x in (-0.8, 0.8): stab((x, -0.3, 0), (x, 0, 1.6), 0.04, F["holz2"]); stab((x, 0.3, 0), (x, 0, 1.6), 0.04, F["holz2"])
    stab((-0.9, 0, 1.55), (0.9, 0, 1.55), 0.03, F["holz2"])
    for x in (-0.5, -0.15, 0.2, 0.55): stab((x, 0, 1.55), (x, 0, 1.15), 0.01, F["seil"]); kugel((x, 0, 1.05), 0.12, F["gruen2"] if x < 0 else F["stroh"], 0, (0.8, 0.8, 1.5))

REG = {r: [n[len(r) + 1:] for n in globals() if n.startswith(r + "_") and callable(globals()[n])] for r in ("wald", "kueste", "wueste", "lehm", "hoch", "blume", "kahl")}

def bauen(fn, ziel):
    bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(sum(map(ord, fn))); F.clear(); F.update(M())
    globals()[fn]()
    objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o = bpy.context.object; o.name = fn
    for p in o.data.polygons: p.use_smooth = False
    me = o.data; used = sorted({p.material_index for p in me.polygons})   # ungenutzte Materialien weg
    os.makedirs(os.path.dirname(ziel), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(ziel), export_format="GLB", use_selection=True)
    me.calc_loop_triangles(); return len(me.loop_triangles)

for r in (REG if WAS == "alle" else WAS.split(",")):
    for t in REG[r]: print("Objekt:", r, t, bauen(r + "_" + t, os.path.join(ORDNER, r, t + ".glb")), "Dreiecke")
