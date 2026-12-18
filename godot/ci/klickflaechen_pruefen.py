#!/usr/bin/env python3
"""Prüfung „Klickflächen“ (Grundsatz des Nutzers 18.12., Fehler Jagdtafel Build 2.2): Jede Welt-Interaktion, die zu einem Objekt gehört
(realtime/welt/regionen/*/spiel.json interaktionen[].objekt → objekte.json), muss mit einem Tipp auf das Objekt erreichbar sein – mit denselben
Regeln wie die App (skripte/orte.gd regel/treffer_radius/lage, Werte aus godot/netz/einstellungen.json interaktion.* und tipp.schild_*).
Die Fläche des Objekts kommt aus seinem Modell (echtzeit/welt3d/index.json typen[].kollision, mit spiegeln/s/dreh); ohne Angabe zählt der Fußpunkt.
Rot (Exit 1): Objekt liegt außerhalb der Trefferfläche seiner Interaktion, oder ein fremder Lesetext liegt näher am Objekt und gewinnt den Tipp
(nach Abstand minus Vorrang) – genau der Fall Jagdtafel/Mühlentür in Weidenhain.
Aufruf (aus godot/): python3 ci/klickflaechen_pruefen.py"""
import glob, json, math, os, sys
HIER = os.path.dirname(os.path.abspath(__file__)); G = os.path.dirname(HIER); W = os.path.join(os.path.dirname(G), "realtime", "welt", "regionen")
E = json.load(open(os.path.join(G, "netz", "einstellungen.json"), encoding="utf8"))
I = E.get("interaktion", {}); T = E.get("tipp", {})
TYPEN = {}
try:
    TYPEN = {t["id"]: t.get("kollision") for t in json.load(open(os.path.join(os.path.dirname(G), "echtzeit", "welt3d", "index.json"), encoding="utf8"))["typen"]}
except (OSError, ValueError, KeyError):
    pass
REGELN = I.get("regeln", []); ZU = float(T.get("schild_zusatz", 0.4)); ENG = float(T.get("schild_max", 1.0))

def regel(ia):
    tuer = isinstance(ia.get("tuer"), dict) or ia.get("art") == "tuer"
    for r in REGELN:
        w = r.get("wenn", {})
        if "praefix" in w and not str(ia["id"]).startswith(w["praefix"]): continue
        if "art" in w and ia.get("art") != w["art"]: continue
        if "tuer" in w and bool(w["tuer"]) != tuer: continue
        return r
    return {"radius": "eng", "vorrang": 0, "tipp": "text"}

def radius(ia):
    eigen = I.get("radius", {}).get(ia["id"])
    if isinstance(eigen, (int, float)): return float(eigen)
    r = regel(ia).get("radius", "eng"); rr = float(ia.get("radius", 1.0))
    if isinstance(r, (int, float)): return float(r)
    return rr + ZU if r == "voll" else min(rr + ZU, ENG)

def lage(ia):
    v = I.get("versatz", {}).get(ia["id"]); x, y = float(ia["x"]), float(ia["y"])
    return (x + v[0], y + v[1]) if isinstance(v, list) and len(v) == 2 else (x, y)

def _setzen(o, x, y):
    """Modellpunkt → Feld: spiegeln → Maßstab → drehen (im Uhrzeigersinn von oben, y nach Süden) → Fußpunkt."""
    if o.get("spiegeln"): x = -x
    s = float(o.get("s", 1.0)); x, y = x * s, y * s
    for _ in range(int(o.get("dreh", 0)) // 90 % 4): x, y = -y, x
    return float(o["x"]) + x, float(o["y"]) + y

def flaeche(o):
    """Liste von Formen im Feld: ("kreis", cx, cy, r) oder ("box", x0, y0, x1, y1)."""
    k = TYPEN.get(o.get("objekt")) or {}
    s = float(o.get("s", 1.0)); boxen = []
    if k.get("art") == "kreis":
        cx, cy = _setzen(o, float(k.get("dx", 0)), float(k.get("dy", 0)))
        return [("kreis", cx, cy, float(k["r"]) * s)]
    if k.get("art") == "rechteck":
        boxen = [(k["x"], k["y"], k["x"] + k["b"], k["y"] + k["h"])]
    elif k.get("art") == "gebaeude":
        boxen = [(b["x0"], b["y0"], b["x1"], b["y1"]) for b in k.get("koerper", [])]
    elif k.get("art") == "vieleck" and k.get("punkte"):
        xs = [p[0] for p in k["punkte"]]; ys = [p[1] for p in k["punkte"]]
        boxen = [(min(xs), min(ys), max(xs), max(ys))]
    aus = []
    for x0, y0, x1, y1 in boxen:
        a = _setzen(o, float(x0), float(y0)); b = _setzen(o, float(x1), float(y1))
        aus.append(("box", min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1])))
    return aus or [("kreis", float(o["x"]), float(o["y"]), 0.0)]

def naechster(formen, px, py):
    """Punkt der Objektfläche, der (px, py) am nächsten liegt – dorthin tippt man, um die Interaktion zu treffen."""
    best = None
    for f in formen:
        if f[0] == "kreis":
            _, cx, cy, r = f; d = math.hypot(px - cx, py - cy)
            q = (px, py) if d <= r else (cx + (px - cx) * r / d, cy + (py - cy) * r / d)
        else:
            _, x0, y0, x1, y1 = f; q = (min(max(px, x0), x1), min(max(py, y0), y1))
        if best is None or math.hypot(q[0] - px, q[1] - py) < math.hypot(best[0] - px, best[1] - py): best = q
    return best

fehler, geprueft = [], 0
for f in sorted(glob.glob(os.path.join(W, "*", "spiel.json"))):
    reg = os.path.basename(os.path.dirname(f))
    try:
        sp = json.load(open(f, encoding="utf8")); ob = {o["id"]: o for o in json.load(open(f.replace("spiel.json", "objekte.json"), encoding="utf8")) if isinstance(o, dict) and "id" in o}
    except (OSError, ValueError):
        continue
    alle = [ia for ia in sp.get("interaktionen", []) if "x" in ia and "y" in ia and "bankschalter" not in str(ia.get("id"))]
    for ia in alle:
        o = ob.get(ia.get("objekt") or "")
        if not o: continue
        geprueft += 1
        # Kleine Modelle (Tafel, Stein, Brunnen) tippt man in die Mitte; bei Gebäuden tippt man die Stelle, die der Interaktion am nächsten liegt (Tür).
        lx, ly = lage(ia); fl = flaeche(o)
        if fl[0][0] == "kreis": ox, oy = fl[0][1], fl[0][2]
        elif (TYPEN.get(o.get("objekt")) or {}).get("art") == "gebaeude": ox, oy = naechster(fl, lx, ly)
        else: ox, oy = (fl[0][1] + fl[0][3]) / 2, (fl[0][2] + fl[0][4]) / 2
        d = math.hypot(lx - ox, ly - oy)
        if regel(ia).get("modell") == "jagd": d = 0.0   # die App trifft die Jagdtafel auch am Brett (netz/jagd.json)
        if d > radius(ia):
            fehler.append(f"{reg}: {ia['id']} – Objektfläche {d:.1f} Felder vom Interaktionspunkt, Trefferradius {radius(ia):.1f}")
            continue
        wert = d - float(regel(ia).get("vorrang", 0))
        for andere in alle:
            if andere is ia: continue
            ax, ay = lage(andere); da = math.hypot(ax - ox, ay - oy)
            if da <= radius(andere) and da - float(regel(andere).get("vorrang", 0)) < wert:
                fehler.append(f"{reg}: Tipp auf {ia['id']} trifft {andere['id']} ({da:.1f} statt {d:.1f} Felder)")
print("KLICKFLAECHEN %d Objekt-Interaktionen geprüft, %d Fehler" % (geprueft, len(fehler)))
for z in fehler: print("  FEHLER " + z)
sys.exit(1 if fehler else 0)
