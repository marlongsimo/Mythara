#!/usr/bin/env python3
"""Ganze Oberwelt aus den gebackenen Weltdaten (realtime/werkzeug/welt/drei.mjs): Höhenbild, Splatmap, Gehraster und Platzlisten.
Alles kommt per Skript aus den Weltdaten, nichts wird von Hand gebaut. Chunks (32 x 32 Felder) werden im Spiel nach Bedarf geladen.
Aufruf: python3 bauen_welt.py <Ordner mit gebackenen Weltdaten> [untergrund]     Ausgabe: daten/welt/* (Oberwelt) bzw. daten/untergrund/* (alle Chunks, die nicht
Oberwelt sind: Höhlen, Stollen, Gruften, Türme, Innenräume, Ankerholm, Horst; liegen im Streifen ab Weltfeld y 9600, siehe index.json gebiete)
Bäume: außerhalb der Waldlande zeigt die Probe noch keine (kein Baummodell-Katalog); ihre Kollisionsfelder werden dort freigegeben."""
import json, os, sys, hashlib, shutil, subprocess
import numpy as np
from PIL import Image

QUELLE = sys.argv[1]
UNTER = len(sys.argv) > 2 and sys.argv[2] == "untergrund"   # zweite Karte: alle Nicht-Oberwelt-Chunks
HIER = os.path.dirname(os.path.abspath(__file__))
AUS = os.path.join(HIER, "daten", "untergrund" if UNTER else "welt"); os.makedirs(AUS, exist_ok=True)
C = 32
sys.path.insert(0, os.path.join(HIER, "haus"))

idx = json.load(open(os.path.join(QUELLE, "index.json")))
T = idx["typen"]; PLAENE = idx["bauplaene"]
chunks = {}
for c in idx["chunks"]:
    d = json.load(open(os.path.join(QUELLE, c + ".json")))
    if (d["ebene"] != "oberwelt") == UNTER:
        chunks[(d["cx"], d["cy"])] = d
CX0, CX1 = min(c[0] for c in chunks), max(c[0] for c in chunks)
CY0, CY1 = min(c[1] for c in chunks), max(c[1] for c in chunks)
CW, CH = CX1 - CX0 + 1, CY1 - CY0 + 1
B, H = CW * C, CH * C
X0, Z0 = CX0 * C - 6400, CY0 * C - 6400
print("Untergrund:" if UNTER else "Oberwelt:", len(chunks), "Chunks,", B, "x", H, "Felder, Ursprung", X0, Z0)

ARTEN = idx["arten"]
TYPEN = " " + "".join(ARTEN)                           # Index in der Splatmap; alle Geländearten der Weltdaten (Leerzeichen = außerhalb)
assert len(TYPEN) <= 32
PAL = {".": (76, 114, 49), ",": (83, 119, 51), "v": (75, 106, 49), "f": (58, 85, 38), "e": (139, 106, 68), "a": (112, 80, 48),
       "p": (146, 138, 124), "k": (156, 148, 134), "s": (198, 178, 128), "h": (96, 88, 76), "t": (78, 60, 44), "m": (92, 76, 52),
       "w": (52, 92, 60), "~": (52, 92, 60), "o": (40, 52, 44), "d": (122, 86, 56)}       # handabgestimmte Farben der Waldlande; sonst Farbe der Weltdaten
def farbe_von(c):
    if c in PAL: return PAL[c]
    if c == " ": return PAL["."]
    h = ARTEN[c]["farbe"].lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
GRAS_ARTEN = ".,vfjyT"
KLASSE = {}
for c in TYPEN:
    if c == " ": KLASSE[c] = 0
    elif c in GRAS_ARTEN: KLASSE[c] = 0
    elif c == "a": KLASSE[c] = 2
    elif c == "p": KLASSE[c] = 3
    elif c == "k": KLASSE[c] = 4
    elif ARTEN[c].get("wasser"): KLASSE[c] = 5
    else: KLASSE[c] = 1
LUT = np.zeros(256, np.uint8)
for i, c in enumerate(TYPEN): LUT[ord(c)] = i

splat = np.zeros((H, B), np.uint8)
geh = np.full((H, B), 255, np.uint8)
geh_server = np.full((H, B), 255, np.uint8)         # reine Weltdaten (wie das Raster des Servers, shared/welt/raster.ts), ohne Zusätze
hoehe = np.zeros((H + 1, B + 1), np.float32)
BAUM = ("baum", "tanne", "eiche", "birke", "linde", "erle", "eibe", "akazie", "apfel", "herbst", "laub", "tot_")
KEIN = ("stamm", "busch", "schilf", "hecke")
baum = {i for i, t in enumerate(T) if t["kategorie"] == "bewuchs" and any(k in t["id"] for k in BAUM) and not any(k in t["id"] for k in KEIN)}
WALD = (6272 - 6400, 6592 - 6400, 6400 - 6400, 6752 - 6400)       # Waldlande (lokal): dort zeigt die Szene Bäume (30 %)
dinge = []                                           # Gebäude, Kleinteile und Waldmark-Modelle mit eigenem glb
from kleinteile_klar import BAU
STEGE = {**{k: [-3.2, -2.7, 3.2, 0.1, 0.85] for k in ('dorf_bruecke_01', 'moor_bruecke_alt_01', 'moor_bruecke_alt_02', 'moor_bruecke_alt_03', 'moor_bruecke_morsch_01')}, 'dorf_bruecke_02': [-1.4, -5.2, 1.4, 0.1, 0.85], 'dorf_wehr_01': [-3.5, -1.6, 3.5, -0.1, 1.0]}   # wie natur.ts
stege = []
LAUF = []                                            # Teile mit Lauffläche „lauf“ [x0, y0, x1, y1, Höhe] außer den alten STEGE (Höhe nach der Regel der Werkstatt, unten)
def drehe(dx, dy, dr):
    d = ((int(dr) % 360) + 360) % 360
    return (-dy, dx) if d == 90 else (-dx, -dy) if d == 180 else (dy, -dx) if d == 270 else (dx, dy)
def boden_hoehe(wx, wz, gz, gx, cxx, cyy):
    fx, fz = wx - X0, wz - Z0
    xi, zi = int(np.floor(fx)), int(np.floor(fz)); ax, az = fx - xi, fz - zi
    h00, h10, h01, h11 = hoehe[zi, xi], hoehe[zi, xi + 1], hoehe[zi + 1, xi], hoehe[zi + 1, xi + 1]
    return float(h00 + (h10 - h00) * ax + (h01 - h00) * az) if ax + az < 1 else float(h11 + (h01 - h11) * (1 - ax) + (h10 - h11) * (1 - az))
# Gelöschte Stationen (Werkstatt, stationen_orte.json: Wert null): das eigenständige Weltmodell der Station verschwindet. Welche Objekte das sind, steht in
# realtime/welt/stationen_verweise.json „objekte“ {stationsId: {region, id, objekt}}; die Lage kommt aus regionen/<region>/objekte.json (+ ursprung·32).
# (Früher nur gelöschte; seit 15.12. ALLE, weil die neuen Stationsmodelle aus den Listen gezeichnet werden.) Gelöscht ist eine Station, wenn sie in stationen_orte.json (Gruppen werkstaetten, bankkisten, …) den Wert null hat oder in stationen_verweise.json unter „geloescht“ steht
# (Kochstellen und Kessel werden dort durch Weglassen gelöscht; die Liste „geloescht“ bildet Systeme daraus).
def _gelöschte_objekte():
    wurzel = os.path.join(HIER, "..", "realtime")
    vf = os.path.join(wurzel, "welt", "stationen_verweise.json")
    of = os.path.join(wurzel, "welt", "stationen_orte.json")
    if UNTER or not os.path.exists(vf): return []
    verw = json.load(open(vf))
    weg_ids = set(verw.get("geloescht", []))
    if os.path.exists(of):
        for gruppe, d in json.load(open(of)).items():
            if isinstance(d, dict):
                weg_ids |= {k for k, v in d.items() if v is None}
    weg = []
    for sid, v in verw.get("objekte", {}).items():
        if sid.startswith("brunnen_"): continue   # Brunnen: skilling.gd zeichnet kein Stationsmodell ("Brunnen in der Welt") – das Weltobjekt muss stehen bleiben (Osthof/Steinhag/Alm/Haferstedt waren unsichtbar, aber anklickbar)
        # ALLE Stationen mit eigenem Weltmodell: das neue Stationsmodell (skilling.gd/orte.gd) ersetzt überall das alte gebackene Objekt (Wunsch des Nutzers 15.12.)
        try:
            rg = json.load(open(os.path.join(wurzel, "welt", "regionen", v["region"], "region.json")))["ursprung"]
            for q in json.load(open(os.path.join(wurzel, "welt", "regionen", v["region"], "objekte.json"))):
                if q.get("id") == v["id"]: weg.append((v["objekt"], rg[0] * 32 + q["x"], rg[1] * 32 + q["y"])); break
        except Exception:
            continue
    return weg
VERBORGEN = _gelöschte_objekte()
print("Objekte gelöschter Stationen (ausgeblendet):", len(VERBORGEN))
interaktionen = []                                   # Schilder, Wegweiser, Steine, Eingänge: Text zum Lesen (Tipp darauf)
NEU = {}                                             # neue Objektmodelle (Design-Overhaul, stilobj.py): Name "n:<Art>[@<Stil>]" -> (Modellart, ursprüngliche Objektart)
import stilobj
objekte = []; tnr = {}                               # Bäume, Felsen, Bauteile, Sonderorte … (Geometrie aus der Bibliothek oder glb)
ANTEIL = 0.30                                        # Anteil der Bäume, die stehen bleiben
WALDCH = {f'{a}_{b}' for a, b in json.load(open(os.path.join(HIER, 'daten', 'chunks.json')))}
W3 = (0, 96, 0, 64)
Wd = 15 # Randbreite der Höhen (C+3 Felder je Chunk, Rand 1)
for (cx, cy), d in chunks.items():
    gx, gz = (cx - CX0) * C, (cy - CY0) * C
    boden = d["boden"]
    for ly in range(C):
        splat[gz + ly, gx:gx + C] = LUT[np.frombuffer(boden[ly + 1][1:C + 1].encode("latin-1", "replace"), np.uint8)] if False else [TYPEN.index(ch) if ch in TYPEN else 0 for ch in boden[ly + 1][1:C + 1]]
        geh[gz + ly, gx:gx + C] = [0 if ch == "." else 255 for ch in d["geh"][ly]]
        geh_server[gz + ly, gx:gx + C] = geh[gz + ly, gx:gx + C]
    h = np.array(d["hoehe"], np.float32).reshape(C + 3, C + 3) / 100.0
    hoehe[gz:gz + C + 1, gx:gx + C + 1] = h[1:C + 2, 1:C + 2]
    for ia in d.get("interaktionen", []):
        txt = (ia.get("daten") or {}).get("text")
        if txt and ia.get("art") in ("lesen", "eingang"):
            eintrag = [ia["id"], ia["art"], round(ia["x"] - 6400, 2), round(ia["y"] - 6400, 2), ia.get("radius", 1.8), txt]
            dz = (ia.get("daten") or {}).get("ziel")
            if isinstance(dz, list) and len(dz) == 2:      # Türen/Treppen/Höhleneingänge: Knopftext und Ziel (Godot-Felder), „tat“ = Kennung der Tür im Spiel
                eintrag.append({"knopf": (ia.get("daten") or {}).get("knopf", ""), "ziel": [round(dz[0] - 6400, 2), round(dz[1] - 6400, 2)], "tat": (ia.get("daten") or {}).get("tat", "")})
            interaktionen.append(eintrag)
    for t in d["dinge"]:
        ty = T[t[0]]; x, y = t[1] - 6400, t[2] - 6400; dr = t[6] if len(t) > 6 and t[6] else 0
        if VERBORGEN and any(ty["id"] == vo and abs(t[1] - vx) < 0.3 and abs(t[2] - vy) < 0.3 for vo, vx, vy in VERBORGEN): continue   # Station gelöscht
        nur_online = 0
        if t[0] in baum:
            if int(hashlib.md5(f"{t[1]:.2f},{t[2]:.2f}".encode()).hexdigest()[:8], 16) / 0xFFFFFFFF >= ANTEIL:
                nur_online = 1                                      # offline nicht gezeigt (30 %), mit Server schon: der Server sperrt alle Baumfelder
                lx, ly = int(t[1]) - cx * C, int(t[2]) - cy * C
                if 0 <= lx < C and 0 <= ly < C: geh[gz + ly, gx + lx] = 0      # nur im Probe-Raster (geh.bild) frei, geh_server.bild bleibt unverändert
        klein_neu = ty["id"] in BAU and stilobj.schluessel(ty["id"], t[1], t[2], nur_baeume=False) is not None   # Waldmark-Kleinteile (Palisaden, Hecken, Fässer …) mit neuem Modell aus huellen.json: wie die übrigen Objekte
        if not klein_neu and not ty.get("fluegel") and (ty["id"] in PLAENE and ty["kategorie"] == "gebaeude" or ty["id"] in BAU or (ty.get("glb") and ty["kategorie"] != "bewuchs" and 0 <= x < 96 and 0 <= y < 64)):   # Tore mit Flügeln: Objektweg (welt.gd dreht die Flügel)
            dinge.append([ty["id"], round(t[1] - 6400, 3), round(t[2] - 6400, 3), t[3], dr, ty["kategorie"], ty.get("glb") or "", ty.get("massstab", 1)])
        elif ty["id"] not in PLAENE and "nebel" not in ty["id"] and not (("brunnen" in ty["id"] or "marktstand" in ty["id"]) and 0 <= x < 96 and 0 <= y < 64):   # Brunnen/Stände der Waldmark: eigene Modelle (props_klar)
            neu = stilobj.schluessel(ty["id"], t[1], t[2], nur_baeume=False)   # Bäume, Reihen (Zäune, Mauern) und Props mit neuem Modell aus huellen.json (wie im Web)
            nm = "n:" + neu if neu else ty["id"]
            if neu: NEU[nm] = (neu, ty["id"])
            tid = tnr.setdefault(nm, len(tnr))
            ep = [tid, round(t[1] - 6400, 2), round(t[2] - 6400, 2), round(t[3], 3), dr, 1 if (f"{cx}_{cy}" in WALDCH and not neu and not ty.get("fluegel")) else 0, None, nur_online]   # neue Modelle immer als glb (Bibliothek kennt sie nicht)
            if ty["id"] in STEGE:                                    # Brücken/Wehre: Höhe aus dem unveränderten Gelände; begehbarer Steg wie im Spiel
                st = STEGE[ty["id"]]; gy0 = boden_hoehe(x, y, 0, 0, 0, 0)
                a_, b_ = drehe(st[0], st[1], dr), drehe(st[2], st[3], dr)
                ep[6] = round(gy0, 3)
                stege.append([round(x + min(a_[0], b_[0]), 2), round(y + min(a_[1], b_[1]), 2), round(x + max(a_[0], b_[0]), 2), round(y + max(a_[1], b_[1]), 2), round(gy0 + st[4], 3)])
            elif isinstance(ty.get("lauf"), list) and len(ty["lauf"]) >= 5:   # neue Baukasten-Brücken, Stege, Trittsteine, Floß: Höhe erst nach dem Wasser (unten)
                LAUF.append((ep, ty["id"], x, y, dr, float(t[3] or 1), ty["lauf"]))
            objekte.append(ep)
tnr_rev = {v: k for k, v in tnr.items()}
# Reihen (Zäune, Mauern, Palisaden) mit neuem Modell: Drehung aus den Nachbarn derselben Art wie im Web (reihe.ts reiheDrehung) in die Platzierung schreiben –
# welt.gd kennt die Nachbarregel nur für Namen „dorf_zaun…“, die neuen Namen beginnen mit „n:“. Senkrechte Reihe -> Drehung 90 Grad (welt.gd: ry -= deg_to_rad(dr))
from collections import defaultdict
_reihen = defaultdict(list)
for e in objekte:
    _n = tnr_rev[e[0]]
    if _n in NEU and stilobj.OBJ[NEU[_n][0]].get("reihe"): _reihen[e[0]].append(e)
_gedreht = 0
for _lst in _reihen.values():
    _gitter = defaultdict(list)
    for e in _lst: _gitter[(int(e[1] // 3), int(e[2] // 3))].append(e)
    for e in _lst:
        if e[4]: continue                                            # Drehung aus den Weltdaten hat Vorrang (wie im Web)
        waag = senk = 99.0
        for gx in (-1, 0, 1):
            for gy in (-1, 0, 1):
                for q in _gitter.get((int(e[1] // 3) + gx, int(e[2] // 3) + gy), []):
                    ax, ay = abs(q[1] - e[1]), abs(q[2] - e[2])
                    if ax + ay < 0.1: continue
                    if ay < 0.3 and ax < 2.6: waag = min(waag, ax)
                    if ax < 0.3 and ay < 2.6: senk = min(senk, ay)
        if senk < waag: e[4] = -90; _gedreht += 1
print(_gedreht, "Reihenstücke senkrecht gedreht")
# Kollision der gezeigten Objekte: Felder unter dem Kollisionskörper der Art (Kreis oder Rechteck, mit Maßstab) sperren – man soll durch Bäume, Felsen,
# Bauteile und Kleinteile nicht hindurchlaufen (zusätzlich zum gebackenen Gehraster)
def sperre(wx, wz, kol, sk, dr=0):
    art = kol.get("art")
    if art == "kreis":
        r = kol.get("r", 0.4) * sk
        r0 = (wx + kol.get("x", 0) * sk - r, wz + kol.get("y", 0) * sk - r, wx + kol.get("x", 0) * sk + r, wz + kol.get("y", 0) * sk + r)
        zx, zz = wx + kol.get("x", 0) * sk, wz + kol.get("y", 0) * sk
    elif art == "rechteck":
        ry = -np.radians(dr or 0)                                     # Drehung der Platzierung (Reihen!): Rechteck mitdrehen, Hüllquader nehmen
        ecken = [(kol["x"] + a * kol["b"], kol["y"] + b * kol["h"]) for a in (0, 1) for b in (0, 1)]
        rx = [(ex * np.cos(ry) + ez * np.sin(ry)) * sk for ex, ez in ecken]; rz = [(-ex * np.sin(ry) + ez * np.cos(ry)) * sk for ex, ez in ecken]
        r0 = (wx + min(rx), wz + min(rz), wx + max(rx), wz + max(rz))
        zx = zz = None
    else:
        return 0
    n = 0
    for yy in range(int(np.floor(r0[1] - Z0)), int(np.ceil(r0[3] - Z0))):
        for xx in range(int(np.floor(r0[0] - X0)), int(np.ceil(r0[2] - X0))):
            if not (0 <= xx < B and 0 <= yy < H): continue
            if art == "kreis":
                if np.hypot(xx + X0 + 0.5 - zx, yy + Z0 + 0.5 - zz) > r + 0.55: continue
            elif min(r0[2], xx + X0 + 1) - max(r0[0], xx + X0) < 0.2 or min(r0[3], yy + Z0 + 1) - max(r0[1], yy + Z0) < 0.2: continue
            geh[yy, xx] = 255; n += 1
    if art == "kreis" and n == 0 and 0 <= int(zx - X0) < B and 0 <= int(zz - Z0) < H:
        geh[int(zz - Z0), int(zx - X0)] = 255; n = 1
    return n
gesperrt_n = 0
Tid = {t["id"]: t for t in T}
for p_ in objekte:
    if p_[7]: continue                                                      # nur mit Server gezeigte Bäume: kein Zusatz im Probe-Raster
    kol = Tid[NEU.get(tnr_rev[p_[0]], (None, tnr_rev[p_[0]]))[1]].get("kollision")
    if kol: gesperrt_n += sperre(p_[1], p_[2], kol, p_[3], p_[4])
print("zusätzlich gesperrte Felder:", gesperrt_n)
json.dump(interaktionen, open(os.path.join(AUS, "interaktionen.json"), "w"), ensure_ascii=False, separators=(",", ":")); print("Interaktionen:", len(interaktionen))
# Gewässer: Betten abschüssig in das Gelände senken (Ufer laufen über ein paar Felder nach unten) und den Wasserspiegel leicht unter die Uferhöhe legen
def box(a, r):
    k = 2 * r + 1
    c = np.cumsum(np.pad(a, ((r + 1, r), (0, 0)), mode="edge"), axis=0, dtype=np.float64); a = (c[k:] - c[:-k]) / k
    c = np.cumsum(np.pad(a, ((0, 0), (r + 1, r)), mode="edge"), axis=1, dtype=np.float64); return ((c[:, k:] - c[:, :-k]) / k).astype(np.float32)
nass_art = np.array([1 if KLASSE[c] == 5 else 0 for c in TYPEN], np.uint8)
nass = nass_art[splat].astype(np.float32)                                   # (H, B) Wasserfeld
v = np.zeros((H + 1, B + 1), np.float32); n_ = np.zeros((H + 1, B + 1), np.float32)
for dz in (0, 1):
    for dx in (0, 1):
        v[dz:dz + H, dx:dx + B] += nass; n_[dz:dz + H, dx:dx + B] += 1
v /= np.maximum(n_, 1)                                                      # Anteil Wasserfelder um jeden Gitterpunkt
sm = v
for _ in range(3): sm = box(sm, 1)                                          # weich: Böschung über ca. 4 Felder
tiefe = np.clip(sm * 1.5, 0, 1) * 1.0                                       # Betttiefe in Metern
tiefe = np.maximum(tiefe, np.where(v >= 0.5, 0.8, np.where(v > 0, 0.25, 0.0)))     # auch kleine Teiche: das Bett liegt sicher unter dem Spiegel
orig = hoehe.copy()
hoehe -= tiefe
# Uferhöhe: höchste Geländehöhe ohne Wasser im Umkreis von 5 Feldern (grobes Maximum), dann weich und 30 cm tiefer als das Ufer
ufer = np.where(v > 0, -99.0, orig).astype(np.float32)
mx = ufer.copy()
for d in range(-5, 6):
    mx = np.maximum(mx, np.roll(ufer, d, 0))
m2 = mx.copy()
for d in range(-5, 6):
    m2 = np.maximum(m2, np.roll(mx, d, 1))
m2 = np.where(m2 < -50, orig, m2)                                           # weit vom Ufer (Meer): eigene Höhe
for _ in range(3): m2 = box(m2, 2)
spiegel = np.where(v > 0, m2 - 0.55, 0).astype(np.float32)                  # Wasserspiegel nur an Punkten mit Wasserfeldern
sc = np.round((spiegel + 16.0) * 100.0).astype(np.int64); sc[v <= 0] = 0
Image.fromarray(np.stack([sc >> 8, sc & 255, np.zeros_like(sc)], -1).astype(np.uint8), "RGB").save(os.path.join(AUS, "wasser.bild"), format="PNG", optimize=True)
# Brücken, Stege, Trittsteine, Floß mit Lauffläche (Regel wie godot/werkstatt/modelle.gd lauf_hoehe, Welt 15.12.): Lauffläche gedreht und skaliert wie
# shared/welt/bau.ts drehe(); sich berührende Teile (≤ 0,6 m) bilden eine Brücke; liegt eine Fläche auf Wasserfeldern, kommt die ganze Brücke auf Uferhöhe
# (höchster trockener Boden im Umkreis von 1,5 m, sonst Wasserspiegel + 0,3 m). Trittstein und Floß: auf dem Wasserspiegel, wenn nass. Dazu ein begehbarer Steg.
def _lauf_rechteck(e):
    ep, tid, x, y, dr, sk, l = e
    a_, b_ = drehe(l[0] * sk, l[1] * sk, dr), drehe(l[2] * sk, l[3] * sk, dr)
    return [x + min(a_[0], b_[0]), y + min(a_[1], b_[1]), x + max(a_[0], b_[0]), y + max(a_[1], b_[1])]
def _lauf_felder(r, rand):
    for fz in range(int(np.floor(r[1] - rand - Z0)), int(np.floor(r[3] + rand - Z0)) + 1):
        for fx in range(int(np.floor(r[0] - rand - X0)), int(np.floor(r[2] + rand - X0)) + 1):
            if 0 <= fx < B and 0 <= fz < H: yield fx, fz
def _spiegel_bei(fx, fz):
    return float(spiegel[fz, fx]) if v[fz, fx] > 0 else float(hoehe[fz, fx])
_schwimmt = lambda tid: "trittstein" in tid or "floss" in tid
_brueck = [e for e in LAUF if not _schwimmt(e[1])]
_rect = {id(e): _lauf_rechteck(e) for e in LAUF}
_offen_teile = list(_brueck); _gruppen = []
while _offen_teile:
    g = [_offen_teile.pop()]; stapel = [g[0]]
    while stapel:
        ra = _rect[id(stapel.pop())]
        for o in list(_offen_teile):
            rb = _rect[id(o)]
            if ra[0] < rb[2] + 0.6 and rb[0] < ra[2] + 0.6 and ra[1] < rb[3] + 0.6 and rb[1] < ra[3] + 0.6:
                _offen_teile.remove(o); g.append(o); stapel.append(o)
    _gruppen.append(g)
_gruppen += [[e] for e in LAUF if _schwimmt(e[1])]
_lauf_nass = 0
for g in _gruppen:
    nass_da = False; ufer = -1e9; sp = -1e9
    for e in g:
        r = _rect[id(e)]
        for fx, fz in _lauf_felder(r, 0.0):
            if nass[fz, fx] > 0: nass_da = True; sp = max(sp, _spiegel_bei(fx, fz))
        if not _schwimmt(e[1]):
            for fx, fz in _lauf_felder(r, 1.5):
                if nass[fz, fx] <= 0: ufer = max(ufer, boden_hoehe(X0 + fx + 0.5, Z0 + fz + 0.5, 0, 0, 0, 0))
    for e in g:
        ep, tid, x, y, dr, sk, l = e
        if not nass_da: hy = boden_hoehe(x, y, 0, 0, 0, 0)
        elif _schwimmt(tid): hy = sp
        else: hy = ufer if ufer > -1e8 else sp + 0.3
        ep[6] = round(hy, 3)
        r = _rect[id(e)]
        stege.append([round(r[0], 2), round(r[1], 2), round(r[2], 2), round(r[3], 2), round(hy + float(l[4]), 3)])
    _lauf_nass += nass_da
print(len(LAUF), "Teile mit Lauffläche in", len(_gruppen), "Gruppen,", _lauf_nass, "über Wasser")
print("Gewässerbetten gesenkt; tiefster Punkt", round(float(hoehe.min()), 2), "m")
# Ränder zwischen Chunks: gleiche Höhe der Nachbarn (die Chunk-Daten enthalten sie bereits)
Image.fromarray(splat, "L").save(os.path.join(AUS, "splat.bild"), format="PNG", optimize=True)
Image.fromarray(geh, "L").save(os.path.join(AUS, "geh.bild"), format="PNG", optimize=True)
Image.fromarray(geh_server, "L").save(os.path.join(AUS, "geh_server.bild"), format="PNG", optimize=True)
hc = np.round((hoehe + 16.0) * 100.0).astype(np.int64)
assert hc.min() >= 0 and hc.max() < 65536, (hc.min(), hc.max())
Image.fromarray(np.stack([hc >> 8, hc & 255, np.zeros_like(hc)], -1).astype(np.uint8), "RGB").save(os.path.join(AUS, "hoehe.bild"), format="PNG", optimize=True)
json.dump({"x0": X0, "z0": Z0, "b": B, "h": H, "cx0": CX0, "cy0": CY0, "cw": CW, "ch": CH, "typen": TYPEN, "klasse": [KLASSE[c] for c in TYPEN],
           "pal": [[round(farbe_von(c)[i] / 255, 4) for i in range(3)] for c in TYPEN],
           "chunks": [[cx - CX0, cy - CY0] for (cx, cy) in sorted(chunks)]}, open(os.path.join(AUS, "welt.json"), "w"), separators=(",", ":"))
json.dump(dinge, open(os.path.join(AUS, "plaetze.json"), "w"), separators=(",", ":"))
glb = {ty["id"]: ty["glb"] for ty in T if ty.get("glb")}
ur = lambda k: NEU[k][1] if k in NEU else k                       # ursprüngliche Objektart (Maßstab, Kategorie)
for k, (mk, _o) in NEU.items(): glb[k] = stilobj.glb_pfad(mk)      # Modelle der neuen Arten sind schon auf Zielhöhe: Maßstab 1
json.dump({"typen": list(tnr), "glb": {k: glb.get(k, "") for k in tnr}, "massstab": {k: (1 if k in NEU else next(ty.get("massstab", 1) for ty in T if ty["id"] == k)) for k in tnr},
           "kat": {k: next(ty["kategorie"] for ty in T if ty["id"] == ur(k)) for k in tnr},
           # Tore mit Flügeln (Bibliothek „fluegel“/„oeffnen“, Welt #533): skripte/welt.gd dreht die Flügelknoten bei Annäherung auf
           "fluegel": {k: {"fluegel": ty["fluegel"], "weit": float((ty.get("oeffnen") or {}).get("weit", 3.5))} for k in tnr for ty in T if ty["id"] == ur(k) and ty.get("fluegel")},
           # Begehbare Modell-Gebäude (Kontore, Welt #576): Dach- und Innen-Knoten, Räume (Felder, Objekt-Koordinaten) und Fernmodell; skripte/welt.gd blendet das Dach aus, solange der Held drin steht
           "raum": {k: {"dach": ty.get("glbDach", []), "innen": ty.get("glbInnen", []), "raum": ty.get("raum", []), "fern": ty.get("glbFern", "")} for k in tnr for ty in T if ty["id"] == ur(k) and ty.get("glbDach")},
           "plaetze": objekte}, open(os.path.join(AUS, "objekte.json"), "w"), separators=(",", ":"))
# Modelle der neuen Arten nach modelle/stil/obj (meshopt/Quantisierung entpacken, Godot liest sie sonst nicht)
if not UNTER and NEU:
    GT = os.environ.get("GLTF_TRANSFORM", "npx --yes @gltf-transform/cli@4").split()
    shutil.rmtree(os.path.join(HIER, "modelle", "stil", "obj"), ignore_errors=True)   # alte Modelle früherer Läufe nicht mitpacken
    os.makedirs(os.path.join(HIER, "modelle", "stil", "obj"), exist_ok=True)
    for mk in sorted({v[0] for v in NEU.values()}):
        z = os.path.join(HIER, "modelle", "stil", "obj", mk + ".glb")
        subprocess.run(GT + ["dequantize", os.path.join(stilobj.STIL, "obj", mk + ".glb"), z], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(len({v[0] for v in NEU.values()}), "neue Objektmodelle (Bäume, Reihen, Props),", sum(1 for e in objekte if tnr_rev[e[0]] in NEU), "Objekte damit")
json.dump(stege, open(os.path.join(AUS, "stege.json"), "w"), separators=(",", ":"))
print(len(stege), "Stege;", len(objekte), "Objekt-Plätze,", len(tnr), "Typen")
for f in ("splat.bild", "geh.bild", "hoehe.bild", "welt.json", "plaetze.json", "objekte.json"):
    print(f, round(os.path.getsize(os.path.join(AUS, f)) / 1e6, 2), "MB")
print(len(dinge), "Plätze (Gebäude/Kleinteile/glb)")
