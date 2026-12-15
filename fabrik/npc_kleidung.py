"""NPC-Kleidungsbibliothek für das Heldenskelett (v4), nach dem Muster der Rüstungssets: je Set eine quelle.glb mit Skelett und den Teilen
Helmet_<E>, UpperBody_<E>, LowerBody_<E>, Hands_<E>, Feet_<E> (Frau: Endung _F). Die Teile entstehen als Schalen aus der Körperoberfläche des Helden.
Aufruf: blender -b -P npc_kleidung.py -- MANN.glb FRAU.glb AUSGABEORDNER [SET ...] ; Vorschau mit Umgebungsvariable VORSCHAU=GEHEN.glb"""
import bpy, bmesh, sys, math, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "npc_baukasten_v4"))
from bausteine import *
from mathutils import Vector

a = sys.argv[sys.argv.index("--") + 1:]; MANN, FRAU, AUS = a[:3]; WAHL = a[3:]
def set_bauer(s, E):
    ho = s.z_hueft; zh = s.z_hals
    s.schale("LowerBody", lambda c, g: c.z > 0.30, 0.012, "LowerBody", "Hose", "#6b5a43")
    s.schale("LowerBody", lambda c, g: c.z > ho - 0.22, 0.030, "LowerBody", "Schoss", "#b9a47b", aufweiten(ho, ho - 0.22, 1.12))
    s.schale("LowerBody", lambda c, g: c.z < 0.34, 0.016, "Feet", "Stiefel_schaft", "#4a3224"); s.schale("Feet", lambda c, g: True, 0.014, "Feet", "Stiefel_fuss", "#4a3224")
    s.schale("UpperBody", lambda c, g: g not in ("Neck", "Head"), 0.018, "UpperBody", "Kittel", "#b9a47b")
    s.schale("UpperBody", lambda c, g: ho + 0.0 < c.z < ho + 0.06 and g in ("Hips", "Spine"), 0.030, "UpperBody", "Guertel", "#3b2a1c")
    s.schale("UpperBody", lambda c, g: c.y < -0.02 and ho + 0.03 < c.z < zh - 0.10 and abs(c.x) < 0.17, 0.028, "UpperBody", "Weste", "#6a4d30")
    s.hut("Helmet", "Strohhut", "#c9b36a", krempe=0.19)
def set_baeuerin(s, E):
    ho = s.z_hueft; zh = s.z_hals
    s.schale("UpperBody", lambda c, g: g not in ("Neck", "Head") and g not in ARME, 0.018, "UpperBody", "Mieder", "#8d6a4a")
    s.schale("UpperBody", lambda c, g: g in ARME, 0.024, "UpperBody", "Aermel", "#d8c9a6")
    s.rock("LowerBody", "Rock", "#7b5d3e", ho + 0.02, 0.12, 0.205, 0.33); s.rock("LowerBody", "Schuerze", "#c8b793", ho, 0.30, 0.215, 0.30, winkel=(215.0, 325.0), plus=0.022)
    s.schale("Feet", lambda c, g: True, 0.014, "Feet", "Schuhe", "#3e2c20")
    s.schale("Head", lambda c, g: c.z > zh + 0.10 and (c.y > -0.025 or c.z > s.z_kopf - 0.06), 0.012, "Helmet", "Haube", "#d8d2c0")
def set_handwerker(s, E):
    ho = s.z_hueft; zh = s.z_hals
    s.schale("LowerBody", lambda c, g: c.z > 0.30, 0.012, "LowerBody", "Hose", "#4e4a40")
    s.schale("LowerBody", lambda c, g: c.z < 0.34, 0.016, "Feet", "Stiefel_schaft", "#33261c"); s.schale("Feet", lambda c, g: True, 0.014, "Feet", "Stiefel_fuss", "#33261c")
    s.schale("UpperBody", lambda c, g: g not in ("Neck", "Head"), 0.018, "UpperBody", "Hemd", "#c8b896")
    s.schale("UpperBody", lambda c, g: c.y < -0.01 and ho - 0.02 < c.z < zh - 0.06 and abs(c.x) < 0.2, 0.030, "UpperBody", "Schuerze_oben", "#7a5a3a")
    s.schale("LowerBody", lambda c, g: c.y < 0.0 and c.z > 0.50 and abs(c.x) < 0.2, 0.030, "LowerBody", "Schuerze_unten", "#7a5a3a")
    s.schale("Head", lambda c, g: c.z > s.z_kopf - 0.11 and c.y > -0.08, 0.014, "Helmet", "Muetze", "#5a4a3a")
def set_moench(s, E):
    ho = s.z_hueft; zh = s.z_hals
    s.schale("UpperBody", lambda c, g: g not in ("Neck", "Head"), 0.026, "UpperBody", "Kutte_oben", "#6b5a43")
    s.schale("UpperBody", lambda c, g: ho - 0.01 < c.z < ho + 0.05 and g in ("Hips", "Spine"), 0.036, "UpperBody", "Strick", "#cdbf9a")
    s.rock("LowerBody", "Kutte_unten", "#6b5a43", ho + 0.02, 0.10, 0.205, 0.27)
    s.schale("Feet", lambda c, g: True, 0.014, "Feet", "Sandalen", "#4a3a2a")
    s.schale("Head", lambda c, g: c.z > zh + 0.03 and (c.y > -0.02 or c.z > s.z_kopf - 0.08), 0.030, "Helmet", "Kapuze", "#6b5a43")
def set_buerger(s, E):
    ho = s.z_hueft; zh = s.z_hals
    s.schale("UpperBody", lambda c, g: g not in ("Neck", "Head"), 0.020, "UpperBody", "Wams", "#3f4a5a")
    s.schale("UpperBody", lambda c, g: ho - 0.01 < c.z < ho + 0.05 and g in ("Hips", "Spine"), 0.032, "UpperBody", "Guertel", "#2e2218")
    s.schale("UpperBody", lambda c, g: zh - 0.07 < c.z < zh + 0.02, 0.026, "UpperBody", "Kragen", "#d8d2c0")
    s.schale("LowerBody", lambda c, g: c.z > 0.20, 0.012, "LowerBody", "Hose", "#4a3a2a"); s.schale("LowerBody", lambda c, g: c.z > ho - 0.14, 0.026, "LowerBody", "Schoss", "#3f4a5a", aufweiten(ho, ho - 0.14, 1.10))
    s.schale("Feet", lambda c, g: True, 0.014, "Feet", "Schuhe", "#2e2218"); s.schale("LowerBody", lambda c, g: c.z < 0.22, 0.014, "Feet", "Strumpf", "#8a7a68")
    s.schale("Head", lambda c, g: c.z > s.z_kopf - 0.10 and c.y > -0.07, 0.016, "Helmet", "Barett", "#7a2f2a")

def set_fischer(s, E):
    oberteil(s, "#4d5a66", "Pullover", 0.026); guertel(s, "#2e2a24"); hose(s, "#3a3d40", 0.40); stiefel(s, "#5a4a32", 0.46)
    s.schale("Head", lambda c, g: c.z > s.z_kopf - 0.10 and c.y > -0.06, 0.020, "Helmet", "Muetze", "#7a3b2e")
def set_jaeger(s, E):
    oberteil(s, "#53613a", "Wams", 0.022); guertel(s, "#3b2a1c"); schoss(s, "#53613a", 0.16, 1.10); hose(s, "#5a4a38"); stiefel(s, "#3b2a1c", 0.38)
    umhang(s, "#3f4a2e", 0.55, r_unten=0.23); s.hut("Helmet", "Filzhut", "#4a4a36", krempe=0.15)
def set_wache(s, E):
    ho = s.z_hueft; zh = s.z_hals
    oberteil(s, "#8a2f2a", "Gambeson", 0.022); guertel(s, "#2e2218", 0.034); schoss(s, "#8a2f2a", 0.14, 1.12); hose(s, "#3a3830"); stiefel(s, "#2e2218", 0.40)
    s.schale("UpperBody", lambda c, g: ho + 0.05 < c.z < zh - 0.06 and abs(c.x) < 0.16, 0.036, "UpperBody", "Brustplatte", "#8a8f93")
    s.schale("UpperBody", lambda c, g: abs(c.x) > 0.13 and zh - 0.13 < c.z < zh - 0.01, 0.046, "UpperBody", "Schulterstuecke", "#8a8f93")
    s.schale("Head", lambda c, g: c.z > s.z_kopf - 0.13 and c.y > -0.09, 0.022, "Helmet", "Eisenhut", "#8a8f93")
def set_adel(s, E):
    if s.w:
        kleid(s, "#2f3f6b", "#2f3f6b", "#c9a84a", weit=0.37); s.schale("UpperBody", lambda c, g: s.z_hals - 0.06 < c.z < s.z_hals + 0.02, 0.026, "UpperBody", "Kragen", "#c9a84a")
        s.schale("Head", lambda c, g: c.z > s.z_kopf - 0.07 and c.y > -0.05, 0.016, "Helmet", "Haube", "#c9a84a")
    else:
        oberteil(s, "#5a2a50", "Samtwams", 0.022); guertel(s, "#c9a84a", 0.034); schoss(s, "#5a2a50", 0.16, 1.12); hose(s, "#2a2230"); stiefel(s, "#1e1a1a", 0.40)
        s.schale("UpperBody", lambda c, g: s.z_hals - 0.06 < c.z < s.z_hals + 0.02, 0.028, "UpperBody", "Kragen", "#c9a84a"); umhang(s, "#3b1a3a", 0.75, r_unten=0.27)
        s.schale("Head", lambda c, g: c.z > s.z_kopf - 0.10 and c.y > -0.07, 0.016, "Helmet", "Barett", "#c9a84a")
def set_haendler(s, E):
    if s.w:
        kleid(s, "#5a6b4a", "#3f4a2e", "#d8c9a6", weit=0.33); umhang(s, "#6a4d30", 0.60, name="Schultertuch", r_unten=0.24)
        s.schale("Head", lambda c, g: c.z > s.z_zopf_dummy if False else c.z > s.z_kopf - 0.10 and c.y > -0.05, 0.016, "Helmet", "Tuch", "#d8d2c0")
    else:
        oberteil(s, "#b9a47b", "Hemd", 0.018); s.schale("UpperBody", lambda c, g: c.y < -0.02 and s.z_hueft + 0.03 < c.z < s.z_hals - 0.10 and abs(c.x) < 0.17, 0.030, "UpperBody", "Weste", "#3f4a2e")
        guertel(s, "#3b2a1c"); schoss(s, "#b9a47b", 0.14, 1.10); hose(s, "#4a3a2a"); stiefel(s, "#33261c", 0.36); umhang(s, "#5a4a2a", 0.70, r_unten=0.26)
        s.hut("Helmet", "Filzhut", "#3f3a2a", krempe=0.17)
def set_gelehrter(s, E):
    ho = s.z_hueft
    s.schale("UpperBody", lambda c, g: g not in ("Neck", "Head"), 0.028, "UpperBody", "Robe_oben", "#2f3a5a")
    s.schale("UpperBody", lambda c, g: s.z_hals - 0.06 < c.z < s.z_hals + 0.02, 0.034, "UpperBody", "Kragen", "#d8d2c0"); guertel(s, "#6a4d30", 0.038)
    s.rock("LowerBody", "Robe_unten", "#2f3a5a", ho + 0.02, 0.10, 0.205, 0.28); s.schale("Feet", lambda c, g: True, 0.014, "Feet", "Schuhe", "#2e2218")
    s.schale("Head", lambda c, g: c.z > s.z_kopf - 0.09 and c.y > -0.06, 0.018, "Helmet", "Gelehrtenkappe", "#2a2a3a")
def set_hirte(s, E):
    oberteil(s, "#8a6a4a", "Hemd", 0.018); s.schale("UpperBody", lambda c, g: s.z_hueft + 0.02 < c.z < s.z_hals - 0.05 and abs(c.x) < 0.19, 0.046, "UpperBody", "Fellweste", "#bfae8e")
    guertel(s, "#3b2a1c"); hose(s, "#5a5a48"); stiefel(s, "#4a3224", 0.40); s.hut("Helmet", "Hirtenhut", "#c9b36a", krempe=0.21)
def set_priester(s, E):
    ho = s.z_hueft
    s.schale("UpperBody", lambda c, g: g not in ("Neck", "Head"), 0.026, "UpperBody", "Albe_oben", "#e0dccb")
    s.schale("UpperBody", lambda c, g: c.y < -0.02 and ho < c.z < s.z_hals and abs(c.x) < 0.055 and g not in ARME, 0.040, "UpperBody", "Stola", "#7a2f2a")
    s.schale("UpperBody", lambda c, g: s.z_hals - 0.06 < c.z < s.z_hals + 0.02, 0.034, "UpperBody", "Kragen", "#e0dccb"); guertel(s, "#c9a84a", 0.036)
    s.rock("LowerBody", "Albe_unten", "#e0dccb", ho + 0.02, 0.10, 0.205, 0.30); s.schale("Feet", lambda c, g: True, 0.014, "Feet", "Schuhe", "#3e2c20")
    s.schale("Head", lambda c, g: c.z > s.z_kopf - 0.07 and c.y > -0.04, 0.016, "Helmet", "Kappe", "#7a2f2a")
SETS = {"Bauer": (set_bauer, "mann"), "Baeuerin": (set_baeuerin, "frau"), "Handwerker": (set_handwerker, "beide"), "Moench": (set_moench, "beide"), "Buerger": (set_buerger, "beide"), "Fischer": (set_fischer, "beide"), "Jaeger": (set_jaeger, "beide"), "Wache": (set_wache, "beide"), "Adel": (set_adel, "beide"), "Haendler": (set_haendler, "beide"), "Gelehrter": (set_gelehrter, "beide"), "Hirte": (set_hirte, "beide"), "Priester": (set_priester, "beide")}
ERGEBNIS = {}
for name, (fn, fuer) in SETS.items():
    if WAHL and name not in WAHL: continue
    for g, pfad in (("mann", MANN), ("frau", FRAU)):
        if fuer not in ("beide", g): continue
        sz = Szene(pfad, g == "frau"); fn(sz, name); ende = name + ("_F" if g == "frau" else "")
        out, zahlen = sz.speichern(ende, os.path.join(AUS, g, name.lower()))
        ERGEBNIS[f"{g}/{name}"] = zahlen; print("SET", g, name, zahlen, "Summe", sum(zahlen.values()))

