#!/usr/bin/env python3
"""
Riftmere-Wiki – Kartenausschnitte für die Ortsseiten (Integration, Wunsch des Nutzers 06.12.).

Setzt aus den Regionskarten (echtzeit/welt/karte-<region>.webp, gebaut von der Welt-Pipeline) eine Übersicht der
Oberwelt zusammen und schneidet je Gebiet (Name aus realtime/welt/regionen/<id>/region.json) einen Ausschnitt mit dem
markierten Gebiet aus. Höhlen, Instanzen und Inseln außerhalb der Oberwelt bekommen ihre eigene Karte.
Ergebnis: img/wiki/orte/<slug>.webp – eingecheckt wie die Gegnerbilder (die Pipeline baut das Wiki ohne Pillow).

Aufruf (im Repo-Wurzelordner):  python3 realtime/werkzeug/wiki_karten.py
Neu ausführen, wenn sich Regionen oder Regionskarten ändern. Der Slug muss zu slug() in realtime/wiki/bauen.mjs passen.
"""
import json, os, re, sys
from PIL import Image, ImageDraw, ImageEnhance

WURZEL = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
REGIONEN = os.path.join(WURZEL, "realtime", "welt", "regionen")
KARTEN = os.path.join(WURZEL, "echtzeit", "welt")
ZIEL = os.path.join(WURZEL, "img", "wiki", "orte")
P = 32          # Bildpunkte je Chunk in der Übersicht
BREITE = 720    # Breite der fertigen Ausschnitte
OBERWELT_BIS = 300  # Regionen mit Ursprung unterhalb davon liegen in der zusammenhängenden Oberwelt


def slug(name: str) -> str:
    t = name.lower()
    for a, b in (("ä", "ae"), ("ö", "oe"), ("ü", "ue"), ("ß", "ss")):
        t = t.replace(a, b)
    t = re.sub(r"^(die|der|das|den)\s+", "", t)
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


def regionen():
    aus = []
    for rid in sorted(os.listdir(REGIONEN)):
        f = os.path.join(REGIONEN, rid, "region.json")
        k = os.path.join(KARTEN, f"karte-{rid}.webp")
        if not os.path.exists(f) or not os.path.exists(k) or rid == "beispiel":
            continue
        d = json.load(open(f, encoding="utf-8"))
        if not d.get("name") or not d.get("ursprung") or not d.get("chunks"):
            continue
        ober = d.get("ebene") != "untergrund" and d["ursprung"][0] < OBERWELT_BIS and d["ursprung"][1] < OBERWELT_BIS
        aus.append({"id": rid, "name": d["name"], "x": d["ursprung"][0], "y": d["ursprung"][1], "b": d["chunks"][0], "h": d["chunks"][1], "ober": ober, "karte": k})
    return aus


def main():
    R = regionen()
    ober = [r for r in R if r["ober"]]
    x0, y0 = min(r["x"] for r in ober), min(r["y"] for r in ober)
    x1, y1 = max(r["x"] + r["b"] for r in ober), max(r["y"] + r["h"] for r in ober)
    welt = Image.new("RGB", ((x1 - x0) * P, (y1 - y0) * P), (24, 36, 52))
    for r in sorted(ober, key=lambda r: -r["b"] * r["h"]):  # große Festlandstücke zuerst, Orte darüber
        im = Image.open(r["karte"]).convert("RGB").resize((r["b"] * P, r["h"] * P), Image.LANCZOS)
        welt.paste(im, ((r["x"] - x0) * P, (r["y"] - y0) * P))
    os.makedirs(ZIEL, exist_ok=True)
    gebiete = {}
    for r in R:
        gebiete.setdefault(r["name"], []).append(r)
    n = 0
    for name, rs in sorted(gebiete.items()):
        if all(r["ober"] for r in rs):
            gx0, gy0 = min(r["x"] for r in rs), min(r["y"] for r in rs)
            gx1, gy1 = max(r["x"] + r["b"] for r in rs), max(r["y"] + r["h"] for r in rs)
            rand = max(6, int(0.5 * max(gx1 - gx0, gy1 - gy0)))
            bx0, by0 = max(x0, gx0 - rand), max(y0, gy0 - rand)
            bx1, by1 = min(x1, gx1 + rand), min(y1, gy1 + rand)
            box = ((bx0 - x0) * P, (by0 - y0) * P, (bx1 - x0) * P, (by1 - y0) * P)
            aus = ImageEnhance.Brightness(welt.crop(box)).enhance(0.55)
            for r in rs:  # das Gebiet hell, der Rest abgedunkelt
                rb = ((r["x"] - bx0) * P, (r["y"] - by0) * P, (r["x"] + r["b"] - bx0) * P, (r["y"] + r["h"] - by0) * P)
                aus.paste(welt.crop(((r["x"] - x0) * P, (r["y"] - y0) * P, (r["x"] + r["b"] - x0) * P, (r["y"] + r["h"] - y0) * P)), rb[:2])
            zeichne = ImageDraw.Draw(aus)
            for r in rs:
                rb = ((r["x"] - bx0) * P, (r["y"] - by0) * P, (r["x"] + r["b"] - bx0) * P - 1, (r["y"] + r["h"] - by0) * P - 1)
                zeichne.rectangle(rb, outline=(242, 200, 92), width=max(3, P // 6))
        else:  # Höhle, Instanz, Insel: die eigene Karte
            aus = Image.open(rs[0]["karte"]).convert("RGB")
        if aus.width > BREITE:
            aus = aus.resize((BREITE, round(aus.height * BREITE / aus.width)), Image.LANCZOS)
        aus.save(os.path.join(ZIEL, slug(name) + ".webp"), "WEBP", quality=80, method=6)
        n += 1
    print(f"wiki_karten: {n} Ausschnitte nach {os.path.relpath(ZIEL, WURZEL)}")


if __name__ == "__main__":
    sys.exit(main())
