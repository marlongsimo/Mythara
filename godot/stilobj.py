"""Neue Objektmodelle des Design-Overhauls (#433) für den Godot-Datenbau.

Das Web legt sie zur Laufzeit über die gebackenen Weltdaten (client/src/welt3d/stilhaus.ts): img/objekte3d/stil/huellen.json -> "objekte",
Modelle unter img/objekte3d/stil/obj/<Art>.glb bzw. <Art>@<Stil>.glb je Regionsstil, nur in den "gebiete"-Rechtecken (Weltfelder).
Hier dasselbe als Datenbau: schluessel() liefert die Modellart für eine Objektart an einer Stelle (oder None = bisheriges Modell).
Bäume ("baum"), Reihen (Zäune, Mauern; Länge = Modellbreite, keine Streckung) und Props.
"""
import json, os

HIER = os.path.dirname(os.path.abspath(__file__))
STIL = os.path.join(HIER, "..", "img", "objekte3d", "stil")
_H = json.load(open(os.path.join(STIL, "huellen.json")))
OBJ = _H.get("objekte", {})
GEBIETE = _H.get("gebiete", [])


def stil_von(x, y):
    for g in GEBIETE:
        if g[0] <= x < g[2] and g[1] <= y < g[3]:
            return g[4]
    return None


AUSGENOMMEN = ("bruecke", "steg_")   # Brücken/Stege: Godot hat eigene Stegdaten (bauen_welt STEGE), hier nicht ersetzen


def schluessel(art, x, y, nur_baeume=True):
    """Weltfelder x, y (mit 6400). "<Art>" oder "<Art>@<Stil>", wenn es dafür ein neues Modell gibt, sonst None."""
    if not nur_baeume and any(a in art for a in AUSGENOMMEN):
        return None
    st = stil_von(x, y)
    if st is None:
        return None
    k = art + "@" + st if (art + "@" + st) in OBJ else art
    e = OBJ.get(k)
    if e is None or (nur_baeume and not e.get("baum")) or not os.path.exists(os.path.join(STIL, "obj", k + ".glb")):
        return None
    return k


def glb_pfad(k):
    return "img/objekte3d/stil/obj/" + k + ".glb"
