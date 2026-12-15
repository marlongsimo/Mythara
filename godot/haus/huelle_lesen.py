"""Liest eine Häuser-Hülle (img/objekte3d/stil/<bauplan>@<stil>.glb, Design-Overhaul) als Dreiecksliste.

Die Hüllen sind mit meshopt + Quantisierung gepackt (three.js liest das); gltf-transform entpackt sie (dequantize). Rückgabe:
  {"huelle": [(p0, p1, p2, farbe_linear_rgb, muster), ...], "dach": [...]}   Koordinaten wie im Bauplan (x Ost, y oben, z Süd, Meter)
Gruppe aus dem Knotennamen: "huelle…" bzw. "dach…"; Muster aus dem Materialnamen "muster_<name>" ("glatt" ohne).
"""
import json, os, struct, subprocess, tempfile
import numpy as np

GT = os.environ.get("GLTF_TRANSFORM", "npx --yes @gltf-transform/cli@4").split()
_CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
_N = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def _glb(pfad):
    d = open(pfad, "rb").read()
    n = struct.unpack("<I", d[12:16])[0]
    j = json.loads(d[20:20 + n])
    off = 20 + n
    bl = struct.unpack("<I", d[off:off + 4])[0]
    return j, d[off + 8:off + 8 + bl]


def _acc(j, b, i):
    a = j["accessors"][i]
    bv = j["bufferViews"][a["bufferView"]]
    ct, k = _CT[a["componentType"]], _N[a["type"]]
    st = bv.get("byteStride") or ct().itemsize * k
    o = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    arr = np.frombuffer(b, dtype=np.uint8, count=a["count"] * st, offset=o).reshape(a["count"], st)[:, :ct().itemsize * k]
    arr = np.ascontiguousarray(arr).view(ct).reshape(a["count"], k)
    if a.get("normalized"):
        arr = arr.astype(np.float32) / np.float32(np.iinfo(ct).max if ct not in (np.float32,) else 1)
    return arr


def _matrix(nd):
    if "matrix" in nd:
        return np.array(nd["matrix"], np.float64).reshape(4, 4).T
    t = np.array(nd.get("translation", [0, 0, 0]), np.float64)
    q = nd.get("rotation", [0, 0, 0, 1])
    s = np.array(nd.get("scale", [1, 1, 1]), np.float64)
    x, y, z, w = q
    R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                  [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                  [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
    M = np.eye(4)
    M[:3, :3] = R * s
    M[:3, 3] = t
    return M


def lesen(pfad):
    tmp = tempfile.mktemp(suffix=".glb")
    subprocess.run(GT + ["dequantize", pfad, tmp], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        j, b = _glb(tmp)
    finally:
        os.remove(tmp)
    mats = j.get("materials", [])
    aus = {"huelle": [], "dach": []}

    def lauf(i, M, gruppe):
        nd = j["nodes"][i]
        M = M @ _matrix(nd)
        nm = (nd.get("name") or "")
        if nm.startswith("dach"):
            gruppe = "dach"
        elif nm.startswith("huelle"):
            gruppe = "huelle"
        if "mesh" in nd:
            for pr in j["meshes"][nd["mesh"]]["primitives"]:
                pos = _acc(j, b, pr["attributes"]["POSITION"]).astype(np.float64)
                pos = (np.c_[pos, np.ones(len(pos))] @ M.T)[:, :3]
                idx = _acc(j, b, pr["indices"]).reshape(-1) if "indices" in pr else np.arange(len(pos))
                m = mats[pr["material"]] if "material" in pr else {}
                f = (m.get("pbrMetallicRoughness") or {}).get("baseColorFactor", [0.5, 0.5, 0.5, 1])[:3]
                mn = (m.get("name") or "").replace("muster_", "")
                vc = _acc(j, b, pr["attributes"]["COLOR_0"]).astype(np.float64)[:, :3] if "COLOR_0" in pr["attributes"] else None
                for t in range(0, len(idx) - 2, 3):
                    a, c, d = idx[t], idx[t + 1], idx[t + 2]
                    col = np.array(f) if vc is None else np.array(f) * vc[[a, c, d]].mean(0)
                    aus[gruppe if gruppe in aus else "huelle"].append((pos[a], pos[c], pos[d], col, mn))
        for c in nd.get("children", []):
            lauf(c, M, gruppe)

    for s in j["scenes"][j.get("scene", 0)]["nodes"]:
        lauf(s, np.eye(4), "huelle")
    return aus


if __name__ == "__main__":
    import sys
    r = lesen(sys.argv[1])
    for g, L in r.items():
        if not L:
            continue
        P = np.array([p for t in L for p in t[:3]])
        print(g, len(L), "Dreiecke; min", P.min(0).round(2), "max", P.max(0).round(2), "Muster", sorted({t[4] for t in L}))
