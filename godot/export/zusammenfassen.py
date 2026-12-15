#!/usr/bin/env python3
"""Fasst die festen Meshes aus dump.mjs je Chunk und Material zu einem Mesh zusammen (Lage eingerechnet).
Instanzen (Bäume, Kleinteile) bleiben MultiMeshes. Spart Draw Calls, vor allem im Schattenpass.
Aufruf: python3 zusammenfassen.py ../daten   (liest szene.json/.bin, schreibt sie zusammengefasst zurück; Original als szene_roh.*)"""
import json, os, shutil, sys
import numpy as np

d = sys.argv[1] if len(sys.argv) > 1 else "../daten"
if not os.path.exists(os.path.join(d, "szene_roh.json")):
    shutil.copy(os.path.join(d, "szene.json"), os.path.join(d, "szene_roh.json"))
    shutil.copy(os.path.join(d, "szene.bin"), os.path.join(d, "szene_roh.bin"))
j = json.load(open(os.path.join(d, "szene_roh.json")))
buf = open(os.path.join(d, "szene_roh.bin"), "rb").read()

def f32(p, k):
    return np.frombuffer(buf, np.float32, p[1], p[0]).reshape(-1, k) if p else None

def i32(p):
    return np.frombuffer(buf, np.int32, p[1], p[0])

_cd = os.path.join(d, "chunks_dump.json")
WALD = set(json.load(open(_cd))["wald"]) if os.path.exists(_cd) else None      # Chunks der Waldlande (feste Teile und Wasser bleiben in der Szene)
EXPORT = sys.argv[2] if len(sys.argv) > 2 else None                              # Ordner mit den Chunk-Dateien des Exports (Platzlisten je Chunk)
BIB = {}    # Typ -> {"geo": Index im Rohdump, "mats": [...]}: Geometrie je Objektart (Maßstab 1, Fuß im Ursprung), Plätze kommen aus objekte.json
if EXPORT:
    _ix = json.load(open(os.path.join(EXPORT, "index.json"))); _T = _ix["typen"]
    for e in j["meshes"]:
        if "inst" not in e: continue
        _d = json.load(open(os.path.join(EXPORT, e["chunk"] + ".json")))
        _M = np.array(e["matrix"], np.float32).reshape(4, 4).T
        _I = f32(e["inst"], 16).reshape(-1, 4, 4).transpose(0, 2, 1)
        _W = np.einsum("ij,njk->nik", _M, _I)[:, :3, 3]
        for _t in _d["dinge"]:
            if abs(_t[1] - _W[0, 0]) < 0.02 and abs(_t[2] - _W[0, 2]) < 0.02:
                tid = _T[_t[0]]["id"]
                g = j["geos"][e["geo"]]
                if tid not in BIB or g["n"] > j["geos"][BIB[tid]["geo"]]["n"]:
                    BIB[tid] = {"geo": e["geo"], "mats": e["mats"]}
                break
    print("Bibliothek:", len(BIB), "Typen")
gruppen = {}   # (chunk, mat, cast) -> Listen
# Gebäude, die im Stil „Modern“ durch ein eigenes Modell ersetzt werden: ihre Dreiecke kommen in eigene Meshes (Name „ersetzt:<id>“),
# damit Godot sie ausblenden kann. Rechteck in Weltfeldern (x0, x1, z0, z1).
ERSETZEN = {"waldmark": (6400.0, 6496.0, 6400.0, 6464.0)}   # alle festen Teile der Waldmark (Gebäude); Boden und Wasser bleiben
# Kleinteile (Instanzen), die ein eigenes Modell ersetzt: Weltposition des Fußes
ERSETZT_INST = [(6400 + 48, 6400 + 32.85), (6400 + 39.5, 6400 + 39), (6400 + 56, 6400 + 40), (6400 + 43.5, 6400 + 42), (6400 + 34.5, 6400 + 40.5)]
# dazu alle Kleinteile, die haus/kleinteile_klar.py ersetzt
_kt = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "haus", "kleinteile", "kleinteile.json")
if os.path.exists(_kt):
    ERSETZT_INST += [(6400 + p["x"], 6400 + p["y"]) for p in json.load(open(_kt))]
# Gebäude außerhalb der Waldmark (Kreuzwald, Weidenhain, Rabenmoor …): ihre alten Dreiecke fallen im Stil „Modern“ weg, wo das neue Modell steht.
# Grundfläche = Kollisionskörper des Typs (gedreht wie das neue Modell), mit Rand für Dach und Vorbauten.
_w3d = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "daten", "welt3d")
GEB = []
if os.path.exists(os.path.join(_w3d, "index.json")):
    _ix = json.load(open(os.path.join(_w3d, "index.json"))); _T = _ix["typen"]
    for _cx, _cy in json.load(open(os.path.join(_w3d, "..", "chunks.json"))):
        for _t in json.load(open(os.path.join(_w3d, f"{_cx}_{_cy}.json")))["dinge"]:
            _ty = _T[_t[0]]
            if _ty["id"] not in _ix["bauplaene"] or _ty["kategorie"] != "gebaeude": continue
            if 6400 <= _t[1] < 6496 and 6400 <= _t[2] < 6464: continue
            _th = -np.deg2rad(_t[6] if len(_t) > 6 and _t[6] else 0.0); _sc = _t[3] or 1
            for _k in (_ty.get("kollision") or {}).get("koerper", []):
                GEB.append((_t[1], _t[2], np.cos(_th), np.sin(_th), _k["x0"] * _sc - 1.2, _k["x1"] * _sc + 1.2, _k["y0"] * _sc - 1.2, _k["y1"] * _sc + 1.2))
def in_geb(mitte):
    r = np.zeros(len(mitte), bool)
    for (bx, bz, co, si, x0, x1, z0, z1) in GEB:
        dx, dz = mitte[:, 0] - bx, mitte[:, 2] - bz
        if (np.abs(dx) > 40).all() or (np.abs(dz) > 40).all(): continue
        lx, lz = dx * co - dz * si, dx * si + dz * co
        r |= (lx > x0) & (lx < x1) & (lz > z0) & (lz < z1)
    return r
BODEN_MAT = next(i for i, m in enumerate(j["materials"]) if abs(m["color"][0] - 1.1) < 1e-3 and m["vc"] and m["map"] >= 0)
neue_meshes = []
for e in j["meshes"]:
    if "inst" in e:
        if BIB: continue                                 # Instanzen (Bäume, Felsen …) kommen aus Bibliothek + Plätzen
        neue_meshes.append(e); continue
    if WALD is not None and e["chunk"] not in WALD: continue
    g = j["geos"][e["geo"]]
    M = np.array(e["matrix"], np.float32).reshape(4, 4).T          # three: spaltenweise
    pos = f32(g["pos"], 3); n = pos.shape[0]
    pos = pos @ M[:3, :3].T + M[:3, 3]
    nor = f32(g["nor"], 3)
    if nor is not None:
        N = np.linalg.inv(M[:3, :3]).T
        nor = nor @ N.T; nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-6)
    else:
        nor = np.tile([0, 1, 0], (n, 1)).astype(np.float32)
    uv = f32(g["uv"], 2); uv = uv if uv is not None else np.zeros((n, 2), np.float32)
    col = f32(g["col"], 4); col = col if col is not None else np.ones((n, 4), np.float32)
    idx = i32(g["idx"]).reshape(-1, 3)
    if np.linalg.det(M[:3, :3]) < 0:                                 # gespiegelt: Umlaufsinn wieder umdrehen
        idx = idx[:, [0, 2, 1]]
    grp = g["groups"] or [[0, idx.size, 0]]
    for st, cnt, mi in grp:
        if cnt is None or cnt <= 0 or cnt > idx.size - st:
            cnt = idx.size - st
        mat = e["mats"][mi if len(e["mats"]) > 1 else 0]
        tri = idx.reshape(-1)[st:st + cnt].reshape(-1, 3)
        teil = {e["chunk"]: np.ones(len(tri), bool)}
        if mat != BODEN_MAT and not j["materials"][mat].get("water"):
            mitte = pos[tri].mean(1)
            for name, (x0, x1, z0, z1) in ERSETZEN.items():
                drin = (mitte[:, 0] > x0) & (mitte[:, 0] < x1) & (mitte[:, 2] > z0) & (mitte[:, 2] < z1)
                if drin.any():
                    teil["ersetzt:" + name] = drin; teil[e["chunk"]] = teil[e["chunk"]] & ~drin
            if GEB:
                drin = in_geb(mitte) & teil[e["chunk"]]
                if drin.any():
                    teil["ersetzt:gebaeude"] = teil.get("ersetzt:gebaeude", np.zeros(len(tri), bool)) | drin; teil[e["chunk"]] = teil[e["chunk"]] & ~drin
        for ch, maske in teil.items():
            if not maske.any(): continue
            k = (ch, mat, e["cast"])
            G = gruppen.setdefault(k, {"pos": [], "nor": [], "uv": [], "col": [], "idx": [], "n": 0})
            G["pos"].append(pos); G["nor"].append(nor); G["uv"].append(uv); G["col"].append(col)
            G["idx"].append(tri[maske].reshape(-1) + G["n"]); G["n"] += n

teile = []; off = 0
def push(a):
    global off
    a = np.ascontiguousarray(a); o = off; teile.append(a.tobytes()); off += a.nbytes
    return [o, int(a.size)]

# Instanzen und ihre Geometrien unverändert übernehmen (neu verpackt)
geos = []; geo_map = {}
def geo_neu(g):
    gi = {"pos": push(f32(g["pos"], 3)), "nor": push(f32(g["nor"], 3)) if g["nor"] else None, "uv": push(f32(g["uv"], 2)) if g["uv"] else None,
          "col": push(f32(g["col"], 4)) if g["col"] else None, "idx": push(i32(g["idx"])), "groups": g["groups"], "n": g["n"]}
    geos.append(gi); return len(geos) - 1
# Instanzen gleicher Art (Geometrie, Material, Schatten) über alle Chunks zu einem MultiMesh zusammenlegen
inst_gr = {}
for e in neue_meshes:
    cx, cy = (int(v) for v in e["chunk"].split("_"))
    k = (e["geo"], tuple(e["mats"]), e["cast"], cx, cy)      # je Chunk: Sichtkegel und Schattenpass lassen Unsichtbares weg
    M = np.array(e["matrix"], np.float32).reshape(4, 4).T
    I = f32(e["inst"], 16).reshape(-1, 4, 4).transpose(0, 2, 1)       # je Instanz spaltenweise -> Matrix
    W = np.einsum("ij,njk->nik", M, I).transpose(0, 2, 1).reshape(-1, 16)  # Welt = M * I, wieder spaltenweise
    C = f32(e["instCol"], 3) if "instCol" in e else np.ones((W.shape[0], 3), np.float32)
    weg = np.zeros(W.shape[0], bool)
    for (px, pz) in ERSETZT_INST:
        weg |= (np.abs(W[:, 12] - px) < 0.05) & (np.abs(W[:, 14] - pz) < 0.05)
    for teil, maske in ((k, ~weg),):                       # ersetzte Kleinteile entfallen ganz (neues Modell steht an der Stelle)
        if not maske.any(): continue
        G = inst_gr.setdefault(teil, {"m": [], "c": [], "farbe": "instCol" in e})
        G["m"].append(W[maske]); G["c"].append(C[maske])
neue_meshes = []
for (geo, mats, cast, bx, by), G in inst_gr.items():
    if geo not in geo_map:
        geo_map[geo] = geo_neu(j["geos"][geo])
    m = np.concatenate(G["m"]).astype(np.float32)
    e = {"name": "ersetzt:props" if bx == "ersetzt" else "instanzen", "chunk": f"{bx}_{by}", "geo": geo_map[geo], "mats": list(mats), "matrix": [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], "cast": cast,
         "inst": push(m), "n": int(m.shape[0])}
    if G["farbe"]:
        e["instCol"] = push(np.concatenate(G["c"]).astype(np.float32))
    neue_meshes.append(e)
EINS = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
bib_neu = {}
for tid, b_ in BIB.items():
    if b_["geo"] not in geo_map:
        geo_map[b_["geo"]] = geo_neu(j["geos"][b_["geo"]])
    bib_neu[tid] = {"geo": geo_map[b_["geo"]], "mats": b_["mats"]}
for (chunk, mat, cast), G in gruppen.items():
    if chunk.startswith("ersetzt:") or mat == BODEN_MAT or j["materials"][mat].get("water"):   # alte Gebäude und das Gelände-Netz entfallen: Gebäude kommen aus den Bauplänen, das Gelände aus Höhenbild und Splatmap
        continue
    gi = {"pos": push(np.concatenate(G["pos"]).astype(np.float32)), "nor": push(np.concatenate(G["nor"]).astype(np.float32)),
          "uv": push(np.concatenate(G["uv"]).astype(np.float32)), "col": push(np.concatenate(G["col"]).astype(np.float32)),
          "idx": push(np.concatenate(G["idx"]).astype(np.int32)), "groups": [], "n": G["n"]}
    geos.append(gi)
    neue_meshes.append({"name": chunk if chunk.startswith("ersetzt:") else "zusammen", "chunk": chunk, "geo": len(geos) - 1, "mats": [mat], "matrix": EINS, "cast": cast})
j["geos"] = geos; j["meshes"] = neue_meshes; j["bib"] = bib_neu
# Materialien und Texturen, die nach dem Entfernen von Gelände und alten Gebäuden nicht mehr vorkommen, entfallen (Dateien tex<i>.png werden gelöscht)
benutzt = {i for i, m in enumerate(j["materials"]) if m.get("water")} | {m for e in neue_meshes for m in e["mats"]} | {m for b_ in bib_neu.values() for m in b_["mats"]}
tex_benutzt = set()
for i, m in enumerate(j["materials"]):
    if i not in benutzt:
        m["map"] = -1
    elif m["map"] >= 0:
        tex_benutzt.add(m["map"])
for i in range(len(j["textures"])):
    if i not in tex_benutzt:
        _f = os.path.join(d, f"tex{i}.png")
        if os.path.exists(_f): os.remove(_f)
        for _e in (".import",):
            if os.path.exists(_f + _e): os.remove(_f + _e)
import zlib
roh = b"".join(teile)
j["roh"] = len(roh)                                         # Größe nach dem Entpacken (Godot: PackedByteArray.decompress)
open(os.path.join(d, "szene.bin"), "wb").write(zlib.compress(roh, 9))
json.dump(j, open(os.path.join(d, "szene.json"), "w"))
print("Meshes:", len(neue_meshes), "(davon fest zusammengefasst:", len(gruppen), ")", "Daten:", round(off / 1e6, 1), "MB")
