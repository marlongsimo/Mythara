"""Mythara Fabrik – Splitterstadt, die Palisadenstadt der Splittergnome in den Hochlanden (Plan: doku/welt/lagerplan/gnomstadt.png).

  <blender-python> fabrik/splitterstadt.py -- <art|alle> <zielordner>        → <zielordner>/<art>.glb (Maßstab 1 = 1 m, Ursprung Mitte unten, vorn = -y)

Stil wie die Gnome: grob gezimmertes Holz (schiefe Stämme, ungleiche Bretter), leuchtende violette Splitterkristalle, Dächer wie die Gnomkapuze.
Teile (sparsam, Richtwert unter 1.500 Dreiecke, Kleinkram deutlich weniger):
  palisade        gerades Stück, 4 m entlang x (x = -2 … 2), außen = -y, Wehrgang-Riegel innen (+y); kachelbar
  palisade_ecke   Ecke, Ursprung = Eckpunkt, Schenkel je 4 m nach +x und +y (Stadt 48 × 32: Ecke + 10/6 gerade + Ecke)
  tor             Tor mit Torbogen, 8 m breit (x = -4 … 4, ersetzt zwei gerade Stücke), Durchgang 3,6 m, Kristall im Bogen
  eckturm         Stelzenturm 4 × 4 m, Plattform auf 5 m ohne Dach (Platz für einen Hochlandgreif), Leiter innen; auf den Eckpunkt setzen
  huette_a        Blockhütte mit Kapuzendach (Spitze geknickt), 4 × 4 m
  huette_b        Rundhütte mit Strohkegel und Kristalllampe, Ø 4 m
  werkstatt       offener Schuppen 6 × 4 m mit Pultdach, Werkbank, Sägebock, Kristallfass
  schmiede        Schmiede 6 × 5 m: Steinesse mit Glut und Schornstein, Amboss, Blasebalg, Wassertrog
  grubeneingang   Felshügel mit Grubenholz-Rahmen, dunkler Schacht, Kristalle im Fels, Gleis heraus
  gehegezaun      Zaunstück 4 m (x = -2 … 2), Pfosten und zwei Querlatten, kachelbar
  kiste           Holzkiste mit Eisenecken
  kristallhaufen  Haufen Splitterkristalle
  lore            Grubenwagen voller Splitterkristalle
"""
import math, os, random, sys
import bpy
from mathutils import Vector

a_ = sys.argv[sys.argv.index("--") + 1:]; WAS, ORDNER = a_[0], a_[1]
ALLE = ["palisade", "palisade_ecke", "tor", "eckturm", "huette_a", "huette_b", "werkstatt", "schmiede", "grubeneingang", "gehegezaun", "kiste", "kristallhaufen", "lore"]

def mat(n, c, r=0.85, gl=0.0, leucht=0.0):
    m = bpy.data.materials.get(n)
    if m: return m
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; f = (*[(x / 255) ** 2.2 for x in c], 1)
    b.inputs["Base Color"].default_value = f; b.inputs["Roughness"].default_value = r; b.inputs["Metallic"].default_value = gl
    if leucht: b.inputs["Emission Color"].default_value = f; b.inputs["Emission Strength"].default_value = leucht
    return m

def farben():
    global HOLZ, HOLZ2, HOLZ3, RINDE, EIS, STEIN, STEIN2, KRIST, KRIST2, GLUT, DUNKEL, STROH, SEIL, WASSER
    HOLZ = mat("holz", (122, 86, 54)); HOLZ2 = mat("holz_dunkel", (86, 60, 40)); HOLZ3 = mat("holz_hell", (150, 112, 72)); RINDE = mat("rinde", (74, 54, 38))
    EIS = mat("eisen", (92, 88, 96), 0.5, 0.6); STEIN = mat("stein", (128, 124, 118), 0.9); STEIN2 = mat("stein_dunkel", (92, 88, 84), 0.9)
    KRIST = mat("splitterkristall", (170, 60, 220), 0.2, 0, 1.0); KRIST2 = mat("splitterkristall_hell", (206, 110, 246), 0.2, 0, 1.0)
    GLUT = mat("glut", (255, 120, 40), 0.4, 0, 1.0); DUNKEL = mat("schacht", (16, 14, 14), 1.0); STROH = mat("stroh", (176, 146, 84))
    SEIL = mat("seil", (150, 126, 88)); WASSER = mat("wasser", (58, 84, 96), 0.1)

def neu(o, m):
    o.data.materials.append(m); return o
def klotz(ort, gr, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=ort, rotation=rot); o = bpy.context.object; o.scale = gr; return neu(o, m)
def stamm(p0, p1, r, m, n=6, r1=None, spitz=0.0):
    """Rundholz von p0 nach p1 (n Kanten); spitz > 0 setzt eine angespitzte Kappe dieser Länge oben drauf."""
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r1 is None else r1, depth=d.length, location=(p0 + p1) / 2, end_fill_type="NGON")
    o = bpy.context.object; o.rotation_mode = "QUATERNION"; q = Vector((0, 0, 1)).rotation_difference(d.normalized()); o.rotation_quaternion = q; neu(o, m)
    if spitz:
        bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r if r1 is None else r1, radius2=0, depth=spitz, location=p1 + d.normalized() * spitz / 2, end_fill_type="NOTHING")
        k = bpy.context.object; k.rotation_mode = "QUATERNION"; k.rotation_quaternion = q; neu(k, HOLZ3)
    return o
def kegel(ort, r0, r1, h, m, n=8, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r0, radius2=r1, depth=h, location=ort, rotation=rot, end_fill_type="NGON"); return neu(bpy.context.object, m)
def kristall(ort, r, h, m=None, kipp=(0, 0)):
    """Splitterkristall: sechskantige Säule mit Spitze, leicht gekippt."""
    m = m or KRIST; ax, ay = kipp
    bpy.ops.mesh.primitive_cone_add(vertices=5, radius1=r, radius2=r * 0.8, depth=h * 0.65, location=(0, 0, h * 0.325), end_fill_type="NGON"); a = bpy.context.object
    bpy.ops.mesh.primitive_cone_add(vertices=5, radius1=r * 0.8, radius2=0, depth=h * 0.35, location=(0, 0, h * 0.825), end_fill_type="NOTHING"); b = bpy.context.object
    for o in (a, b): neu(o, m); o.rotation_euler = (ax, ay, random.uniform(0, 1)); o.location = Vector(ort) + Vector(o.rotation_euler.to_matrix() @ o.location)
    return a
def buendel(ort, n, gr=1.0, m=None):
    """Kristallbüschel: ein großer in der Mitte, kleinere schräg drumherum."""
    kristall(ort, 0.12 * gr, 0.75 * gr, m or KRIST2)
    for k in range(n):
        a = 2 * math.pi * k / n + random.uniform(-.3, .3); w = random.uniform(0.35, 0.6)
        kristall((ort[0] + math.cos(a) * 0.08 * gr, ort[1] + math.sin(a) * 0.08 * gr, ort[2]), random.uniform(0.06, 0.09) * gr, random.uniform(0.35, 0.55) * gr, m, (-math.sin(a) * w, math.cos(a) * w))
def kreisdach(ort, r, h, m, n=10, knick=0.0, stufen=4):
    """Kegeldach als Ringe; knick > 0 biegt die Spitze zur Seite wie eine Gnomkapuze."""
    me = bpy.data.meshes.new("dach"); vs, fs = [], []
    for j in range(stufen + 1):
        t = j / stufen; rr = r * (1 - t) ** (0.65 if knick else 0.9) if j < stufen else 0.0; zz = h * t - knick * 0.45 * t ** 4; dx = knick * t ** 2.5
        if j == stufen: vs.append((ort[0] + dx, ort[1], ort[2] + zz)); break
        for i in range(n): a = 2 * math.pi * i / n; vs.append((ort[0] + dx + rr * math.cos(a), ort[1] + rr * math.sin(a), ort[2] + zz))
    for j in range(stufen - 1):
        for i in range(n): fs.append((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    sp = len(vs) - 1; b = (stufen - 1) * n
    for i in range(n): fs.append((b + i, b + (i + 1) % n, sp))
    fs.append(tuple(range(n))[::-1])
    me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new("dach", me); bpy.context.collection.objects.link(o); return neu(o, m)
def wackel(s=0.04): return random.uniform(-s, s)

# ---------------------------------------------------------------- Palisade
H_PAL = 3.2
def palisadenwand(x0, x1, y=0.0, achse="x", riegel=True, wehrgang=True):
    """Pfahlreihe von x0 bis x1 (entlang x oder y), Pfähle angespitzt, ungleich hoch, leicht schief; innen zwei Riegel und ein Laufbrett."""
    n = max(2, round(abs(x1 - x0) / 0.36)); st = (x1 - x0) / n
    def P(u, v, z): return (u, v, z) if achse == "x" else (v, u, z)
    for k in range(n):
        u = x0 + st * (k + 0.5); h = H_PAL + random.uniform(-0.25, 0.2); r = random.uniform(0.15, 0.18)
        stamm(P(u + wackel(0.02), y, -0.3), P(u + wackel(0.05), y + wackel(0.05), h), r, RINDE if k % 3 == 0 else HOLZ2, 6, r * 0.9, spitz=0.45)
    if riegel:
        for z in (0.9, 2.3): klotz(P((x0 + x1) / 2, y + 0.22, z + wackel(0.05)), (abs(x1 - x0), 0.12, 0.16) if achse == "x" else (0.12, abs(x1 - x0), 0.16), HOLZ, (0, 0, wackel(0.01)))
    if wehrgang:                                                                                      # Laufbrett innen auf 2 m, getragen von Knaggen
        klotz(P((x0 + x1) / 2, y + 0.62, 2.0), (abs(x1 - x0), 0.7, 0.08) if achse == "x" else (0.7, abs(x1 - x0), 0.08), HOLZ3)
        for u in (x0 + 0.4, (x0 + x1) / 2, x1 - 0.4): stamm(P(u, y + 0.85, 0), P(u, y + 0.85, 1.96), 0.07, HOLZ2, 5)

def b_palisade(): palisadenwand(-2, 2)
def b_palisade_ecke():
    palisadenwand(0.18, 4, 0.0, "x"); palisadenwand(0.18, 4, 0.0, "y")
    stamm((0, 0, -0.3), (0, 0, H_PAL + 0.5), 0.24, RINDE, 7, 0.22, spitz=0.55)                    # dicker Eckpfahl
    for z in (0.9, 2.3): stamm((0, 0, z), (0.4, 0.4, z), 0.06, SEIL, 4)                            # Seilbund am Eckpfahl

def b_tor():
    palisadenwand(-4, -2.05); palisadenwand(2.05, 4)
    for sx in (-1, 1):                                                                               # Torpfosten und Torbogen aus gebogenen Stangen
        stamm((sx * 1.9, 0, -0.3), (sx * 1.9 + wackel(.03), 0, 4.6), 0.26, RINDE, 7, 0.24, spitz=0.5)
        stamm((sx * 1.9, 0.5, -0.3), (sx * 1.9, 0.5, 3.6), 0.18, HOLZ2, 6)
    N = 7; pts = [(1.95 * math.cos(math.pi * k / N), 0, 3.6 + 1.0 * math.sin(math.pi * k / N)) for k in range(N + 1)]
    for a, b in zip(pts, pts[1:]): stamm(a, b, 0.14, HOLZ, 6)
    klotz((0, 0, 3.55), (3.9, 0.3, 0.26), HOLZ2)                                                     # Sturz
    klotz((0, -0.18, 4.25), (1.1, 0.08, 0.5), HOLZ3, (0, 0, 0)); buendel((0, -0.25, 4.35), 4, 0.7)  # Schild mit Kristall im Bogen
    for sx in (-1, 1):                                                                               # zwei offene Torflügel (nach innen gedreht)
        for k in range(5):
            x = sx * (1.75 - 0.0); y = 0.25 + k * 0.32
            stamm((x, y, 0.05), (x, y, 2.9 + wackel(0.1)), 0.15, HOLZ2 if k % 2 else HOLZ, 5, spitz=0.3)
        for z in (0.6, 2.2): klotz((sx * 1.75, 0.89, z), (0.1, 1.5, 0.14), HOLZ)
        stamm((sx * 1.75, 0.25, 0.6), (sx * 1.75, 1.53, 2.2), 0.05, HOLZ, 4)
    stamm((-1.7, -0.45, 3.4), (-1.7, -0.75, 3.4), 0.02, EIS, 4); klotz((-1.7, -0.78, 3.2), (0.14, 0.14, 0.22), KRIST2)   # Kristalllaterne am Tor

def b_eckturm():
    P = 1.6; HZ = 5.0
    for sx in (-1, 1):
        for sy in (-1, 1): stamm((sx * P * 1.08, sy * P * 1.08, -0.3), (sx * P, sy * P, HZ + 1.2), 0.2, RINDE, 6, 0.17, spitz=0.35)   # Stelzen, nach oben zusammenlaufend
    for sx, sy, ex, ey in ((-1, -1, 1, 1), (1, -1, -1, 1), (-1, 1, 1, -1), (1, 1, -1, -1)):            # Kreuzstreben unten (nur zwei Seiten, sparsam)
        if sy == -1: stamm((sx * P * 1.06, sy * P * 1.06, 0.4), (ex * P * 1.03, sy * P * 1.03, 3.4), 0.07, HOLZ2, 4)
    for sx in (-1, 1): stamm((sx * P * 1.06, -P * 1.06, 0.4), (sx * P * 1.03, P * 1.03, 3.4), 0.07, HOLZ2, 4)
    klotz((0, 0, HZ), (2 * P + 0.6, 2 * P + 0.6, 0.18), HOLZ3)                                         # Plattform (3,8 × 3,8 m) – frei für den Greif
    for k in range(6): klotz((-P - 0.3 + (2 * P + 0.6) * (k + 0.5) / 6, 0, HZ + 0.1), (0.04, 2 * P + 0.6, 0.02), HOLZ2)   # Bohlenfugen
    for sx in (-1, 1):                                                                               # Brüstung aus Halbstämmen, auf zwei Seiten offen für den Greif
        klotz((sx * (P + 0.2), 0, HZ + 0.6), (0.12, 2 * P + 0.4, 0.1), HOLZ)
        klotz((0, sx * (P + 0.2), HZ + 0.6), (2 * P + 0.4, 0.12, 0.1), HOLZ)
    for sx, sy in ((-1, -1), (1, -1)): buendel((sx * (P + 0.1), sy * (P + 0.1), HZ + 1.55), 3, 0.6)   # Kristalle auf den Stelzenspitzen (vorn)
    nest = kreisdach((0.6, 0.6, HZ + 0.09), 1.1, 0.25, STROH, 8, 0, 2)                              # Strohnest für den Greif
    for k in range(9): stamm((0.8 * P, 0.25 * P - 0.1, 0.45 * k + 0.2), (0.8 * P - 0.55, 0.25 * P - 0.1, 0.45 * k + 0.2), 0.03, HOLZ3, 4)   # Leitersprossen
    for dx in (0, -0.55): stamm((0.8 * P + dx, 0.25 * P - 0.1, 0), (0.8 * P + dx, 0.25 * P - 0.1, HZ), 0.045, HOLZ2, 4)

# ---------------------------------------------------------------- Hütten
def b_huette_a():
    """Blockhütte mit Kapuzendach (wie die Gnomkapuze geknickt)."""
    B = 1.6; H = 1.9
    for k in range(6):                                                                               # liegende Balken, an den Ecken überstehend
        z = 0.16 + k * 0.32
        for sy in (-1, 1): stamm((-B - 0.25, sy * B, z), (B + 0.25, sy * B, z), 0.16, HOLZ if (k + (sy > 0)) % 2 else HOLZ2, 6)
        for sx in (-1, 1): stamm((sx * B, -B - 0.25, z + 0.16), (sx * B, B + 0.25, z + 0.16), 0.16, HOLZ2 if k % 2 else HOLZ, 6)
    klotz((0, -B - 0.12, 0.75), (0.85, 0.1, 1.5), HOLZ3); klotz((0, -B - 0.14, 1.52), (1.0, 0.14, 0.12), HOLZ2)   # Tür und Sturz
    klotz((0.28, -B - 0.2, 0.8), (0.06, 0.05, 0.06), EIS)
    klotz((-B - 0.14, 0, 1.25), (0.1, 0.55, 0.45), KRIST)                                            # leuchtendes Fenster (Kristalllicht von innen)
    kreisdach((0, 0, H + 0.1), 2.55, 3.4, STROH, 10, 1.7, 7)                                         # Kapuzendach mit geknickter Spitze
    stamm((-1.1, -B - 0.6, 0), (-1.1, -B - 0.6, 1.0), 0.18, HOLZ2, 6); buendel((-1.1, -B - 0.6, 1.0), 3, 0.45)   # Kristallpfahl vor der Tür
def b_huette_b():
    """Rundhütte aus stehenden Pfählen mit Strohkegel."""
    R = 1.8; n = 16
    for k in range(n):
        a = 2 * math.pi * k / n
        if abs(a - 1.5 * math.pi) < 0.25: continue                                                  # Türlücke vorn (-y)
        stamm((R * math.cos(a), R * math.sin(a), 0), (R * math.cos(a) + wackel(0.03), R * math.sin(a), 1.75 + wackel(0.1)), 0.2, HOLZ if k % 2 else HOLZ2, 5)
    for sx in (-1, 1): stamm((sx * 0.45, -R, 0), (sx * 0.45, -R, 1.85), 0.12, RINDE, 5)
    klotz((0, -R + 0.15, 0.8), (0.78, 0.08, 1.6), mat("vorhang", (120, 64, 70)))                       # Vorhang in der Tür
    klotz((0, -R - 0.05, 1.92), (1.2, 0.18, 0.14), HOLZ2)
    kreisdach((0, 0, 1.7), 2.45, 2.0, STROH, 12, 0.0, 3)
    stamm((0, 0, 3.4), (0, 0, 4.0), 0.06, HOLZ2, 4); kristall((0, 0, 3.95), 0.12, 0.5, KRIST2)        # Kristall auf der Dachspitze
    stamm((0.75, -R - 0.15, 2.0), (0.75, -R - 0.55, 2.0), 0.02, EIS, 4); klotz((0.75, -R - 0.58, 1.8), (0.16, 0.16, 0.24), KRIST2)   # Kristalllampe

# ---------------------------------------------------------------- Werkstatt, Schmiede
def pfosten_dach(B, T, H0, H1, m=HOLZ3 if False else None):
    """Pultdach auf vier Pfosten: vorn H0, hinten H1 (vorn = -y)."""
    for sx in (-1, 1):
        for sy, h in ((-1, H0), (1, H1)): stamm((sx * B, sy * T, 0), (sx * B + wackel(0.03), sy * T, h), 0.15, RINDE, 6)
        stamm((sx * B, -T - 0.3, H0 + 0.08), (sx * B, T + 0.3, H1 + 0.08), 0.12, HOLZ2, 5)
    w = math.atan2(H1 - H0, 2 * T)
    for k in range(7):                                                                               # ungleiche Dachbretter
        x = -B - 0.4 + (2 * B + 0.8) * (k + 0.5) / 7
        klotz((x, 0, (H0 + H1) / 2 + 0.22 + wackel(0.03)), ((2 * B + 0.8) / 7 + 0.04, 2 * T + 0.9, 0.07), HOLZ if k % 2 else HOLZ3, (w + wackel(0.03), 0, wackel(0.02)))
def b_werkstatt():
    B, T = 2.8, 1.8; pfosten_dach(B, T, 2.6, 3.4)
    for k in range(7): klotz((-B - 0.06 + wackel(.01), -T + 2 * T * (k + 0.5) / 7, 1.2), (0.08, 2 * T / 7 + 0.03, 2.4 + wackel(0.2)), HOLZ2 if k % 2 else HOLZ)   # Bretterwand links
    for k in range(9): klotz((-B + 2 * B * (k + 0.5) / 9, T + 0.06, 1.4), (2 * B / 9 + 0.03, 0.08, 2.8 + wackel(0.2)), HOLZ if k % 2 else HOLZ2)              # Rückwand
    klotz((0.2, 0.9, 0.75), (2.6, 0.8, 0.1), HOLZ3)                                                  # Werkbank
    for sx in (-1, 1):
        for sy in (-1, 1): stamm((0.2 + sx * 1.15, 0.9 + sy * 0.32, 0), (0.2 + sx * 1.15, 0.9 + sy * 0.32, 0.72), 0.05, HOLZ2, 4)
    klotz((-0.5, 0.85, 0.86), (0.4, 0.2, 0.12), EIS); stamm((0.6, 0.8, 0.82), (0.95, 0.95, 0.82), 0.025, HOLZ2, 4); klotz((0.97, 0.96, 0.84), (0.06, 0.16, 0.08), EIS)   # Schraubstock, Hammer
    buendel((0.1, 1.0, 0.8), 3, 0.35)                                                                 # Kristall in Arbeit
    for k in range(3): stamm((-1.2 + k * 0.5, T - 0.05, 2.0), (-1.2 + k * 0.5, T - 0.05, 1.4), 0.025, HOLZ2, 4); klotz((-1.2, T - 0.08, 1.45), (0.25, 0.04, 0.08), EIS)   # Werkzeugwand
    for sx in (-1, 1): stamm((1.7 + sx * 0.25, -0.9, 0), (1.7, -0.9, 0.6), 0.04, HOLZ2, 4); stamm((1.7 + sx * 0.25, -0.5, 0), (1.7, -0.5, 0.6), 0.04, HOLZ2, 4)   # Sägebock
    stamm((1.7, -1.2, 0.62), (1.7, -0.2, 0.62), 0.1, RINDE, 6)
    kegel((-1.9, -0.9, 0.4), 0.32, 0.3, 0.8, HOLZ2, 8); buendel((-1.9, -0.9, 0.75), 4, 0.5)         # Fass voller Kristalle
def b_schmiede():
    B, T = 2.8, 2.2; pfosten_dach(B, T, 2.7, 3.5)
    ex, ey = -1.4, 1.2                                                                               # Esse hinten links aus Bruchstein
    for k in range(10): klotz((ex + wackel(0.5), ey + wackel(0.35), 0.18 + (k // 5) * 0.36), (0.55, 0.45, 0.38), STEIN if k % 2 else STEIN2, (0, 0, wackel(0.3)))
    klotz((ex, ey, 0.5), (1.5, 1.1, 0.9), STEIN2); klotz((ex, ey - 0.1, 0.97), (1.0, 0.7, 0.08), GLUT)
    kegel((ex, ey + 0.2, 1.6), 0.6, 0.3, 1.2, STEIN, 6); kegel((ex, ey + 0.2, 3.6), 0.3, 0.26, 3.0, STEIN2, 6); kegel((ex, ey + 0.2, 5.12), 0.36, 0.36, 0.08, STEIN, 6)   # Rauchfang und Schornstein durchs Dach
    buendel((ex + 0.45, ey - 0.25, 1.0), 2, 0.3)                                                      # Kristall in der Glut
    kegel((ex + 1.1, ey + 0.2, 0.75), 0.3, 0.12, 0.6, mat("leder", (98, 66, 48)), 6, (0, math.pi / 2, 0))   # Blasebalg
    klotz((0.6, -0.2, 0.3), (0.45, 0.45, 0.6), RINDE)                                                # Amboss auf Klotz
    klotz((0.6, -0.2, 0.68), (0.5, 0.2, 0.16), EIS); kegel((0.95, -0.2, 0.7), 0.08, 0, 0.3, EIS, 4, (0, math.pi / 2, 0))
    klotz((1.7, 0.9, 0.3), (1.0, 0.5, 0.5), HOLZ2); klotz((1.7, 0.9, 0.52), (0.88, 0.38, 0.04), WASSER)   # Wassertrog
    for k in range(3): klotz((B + 0.05, -1.0 + k * 0.5, 1.2 + k * 0.1), (0.06, 0.1, 0.4), EIS)        # Eisen an der Wand
    for k in range(9): klotz((-B + 2 * B * (k + 0.5) / 9, T + 0.06, 1.4), (2 * B / 9 + 0.03, 0.08, 2.8 + wackel(0.2)), HOLZ if k % 2 else HOLZ2)

# ---------------------------------------------------------------- Grube, Zaun, Kleinkram
def b_grubeneingang():
    for k in range(13):                                                                              # Felshügel um den Schacht
        a = math.pi * k / 12; r = random.uniform(1.9, 2.4)
        klotz((r * math.cos(a), 0.6 + random.uniform(-.2, .4), 0.1 + r * math.sin(a) * 0.9), (random.uniform(1.0, 1.5), random.uniform(1.0, 1.6), random.uniform(0.9, 1.3)),
              STEIN if k % 2 else STEIN2, (random.uniform(0, .5), random.uniform(0, .5), random.uniform(0, 1)))
    klotz((0, 1.4, 1.8), (3.6, 1.8, 1.6), STEIN2)                                                     # Hügelkuppe
    klotz((0, 0.6, 1.1), (2.0, 1.2, 2.2), DUNKEL)                                                     # Schacht
    for sx in (-1, 1): stamm((sx * 1.0, -0.05, 0), (sx * 0.95, -0.05, 2.25), 0.13, HOLZ2, 6)          # Grubenholz-Rahmen, schief gezimmert
    stamm((-1.35, -0.05, 2.2), (1.35, -0.05, 2.3), 0.15, RINDE, 6)
    for sx in (-1, 1): stamm((sx * 0.95, -0.1, 1.85), (sx * 0.55, -0.1, 2.2), 0.06, HOLZ2, 4)
    for x, z, gr, n in ((-1.7, 1.4, 1.0, 4), (1.6, 2.0, 1.2, 4), (0.5, 2.9, 0.9, 3), (-0.8, 2.7, 0.7, 3), (2.1, 0.6, 0.8, 3)): buendel((x, 0.1 + z * 0.15, z), n, gr)   # Kristalle im Fels
    buendel((-0.5, 0.4, 0), 3, 0.6)
    for x in (-0.38, 0.38): klotz((x, -0.8, 0.04), (0.06, 2.2, 0.06), EIS)                            # Gleis heraus
    for k in range(5): klotz((0, -1.7 + k * 0.45, 0.02), (1.0, 0.14, 0.05), HOLZ2, (0, 0, wackel(0.08)))
    stamm((1.1, -0.15, 1.7), (1.1, -0.45, 1.7), 0.02, EIS, 4); klotz((1.1, -0.48, 1.5), (0.14, 0.14, 0.22), KRIST2)   # Kristalllaterne
def b_gehegezaun():
    for x in (-2, 0, 2): stamm((x, 0, -0.2), (x + wackel(0.04), wackel(0.04), 1.35), 0.09, RINDE, 5, spitz=0.15)
    for z in (0.5, 1.05):
        for x0 in (-2, 0): stamm((x0, 0.04, z + wackel(0.06)), (x0 + 2, 0.04, z + wackel(0.06)), 0.055, HOLZ if z < 1 else HOLZ2, 5)
    stamm((-1.9, -0.04, 0.2), (-0.1, -0.04, 1.1), 0.04, HOLZ2, 4)                                     # Schrägstrebe
def b_kiste():
    klotz((0, 0, 0.32), (0.66, 0.66, 0.64), HOLZ)
    for z in (0.12, 0.52): klotz((0, 0, z), (0.68, 0.68, 0.06), HOLZ2)
    for sx in (-1, 1):
        for sy in (-1, 1): klotz((sx * 0.31, sy * 0.31, 0.32), (0.07, 0.07, 0.66), EIS)
    stamm((-0.3, -0.34, 0.1), (0.3, -0.34, 0.56), 0.03, HOLZ2, 4)
def b_kristallhaufen():
    kegel((0, 0, 0.12), 0.75, 0.4, 0.24, mat("geroell", (104, 96, 110), 0.9), 7)
    buendel((0, 0, 0.15), 5, 1.2)
    for k in range(6): a = 2 * math.pi * k / 6 + 0.4; kristall((0.55 * math.cos(a), 0.55 * math.sin(a), 0.05), 0.07, random.uniform(0.25, 0.4), KRIST, (wackel(0.9), wackel(0.9)))
def b_lore():
    klotz((0, 0, 0.55), (0.8, 1.2, 0.55), HOLZ)
    for sy in (-1, 1): klotz((0, sy * 0.61, 0.55), (0.84, 0.04, 0.08), EIS)
    for sx in (-1, 1): klotz((sx * 0.41, 0, 0.55), (0.04, 1.24, 0.08), EIS)
    for sx in (-1, 1):
        for sy in (-1, 1): kegel((sx * 0.43, sy * 0.4, 0.17), 0.16, 0.16, 0.07, EIS, 8, (0, math.pi / 2, 0))
    for sy in (-1, 1): stamm((-0.45, sy * 0.4, 0.17), (0.45, sy * 0.4, 0.17), 0.03, EIS, 4)
    klotz((0, 0, 0.8), (0.72, 1.12, 0.06), mat("geroell", (104, 96, 110), 0.9))
    buendel((0, -0.2, 0.78), 3, 0.55); buendel((0.1, 0.3, 0.78), 2, 0.45)

def bauen(art, ziel):
    bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(sum(map(ord, art))); farben()
    globals()["b_" + art]()
    objs = list(bpy.context.scene.objects)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o = bpy.context.object; o.name = art
    for p in o.data.polygons: p.use_smooth = False
    # Boden bei z = 0 bleibt, wie gebaut: Pfähle stecken bis 0,3 m im Boden, damit auf unebenem Gelände keine Lücke klafft
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(ziel), export_format="GLB", use_selection=True)
    o.data.calc_loop_triangles(); return len(o.data.loop_triangles)

os.makedirs(ORDNER, exist_ok=True)
for art in (ALLE if WAS == "alle" else WAS.split(",")):
    print("Objekt:", art, bauen(art, os.path.join(ORDNER, art + ".glb")), "Dreiecke")
