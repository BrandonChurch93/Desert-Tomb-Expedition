"""King 3 on the shaped plinth of the hall (public/assets/gallery/architecture/plinth_broken.glb, on main since the third
landing, 76b7899): the gap under each sole and under the spear's butt, in metres, by code (the lead's mail of Dec 3, 2026,
11:39 MST, point 2).

  python3 pipeline/blender/gallery/kings/king3/measure_plinth_gaps.py

The king is placed as the landing's loader places him: soles at the layout's king box bottom, turned to the aisle, tilted
about his forward axis, moved by the offset (KING3_LEAN_CONTACT; read here from lean_contact.json). The stone is placed
where placement.json puts it. For every vertex of a sole and of the butt's end a ray goes straight down to the stone: the
gap is its length; a negative gap is a vertex inside the stone. The method (the column of faces under a point, the rule for
"inside") is copied, not imported, from pipeline/blender/gallery/architecture/measure_king3_contact.py on
origin/agent/gallery-architecture at 613cd4d. Writes plinth_gaps.json beside this file. No picture is made or opened.
"""
import json, math, os, struct
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
KING = os.path.join(REPO, "public", "assets", "gallery", "kings", "king3", "king3.glb")
ARCH = os.path.join(REPO, "public", "assets", "gallery", "architecture")
STONE = os.environ.get("KING3_STONE") or os.path.join(ARCH, "plinth_broken.glb")     # KING3_STONE: another take of the stone, measured without writing
H = 3.5


def glb_mesh(path):
    d = open(path, "rb").read(); jl = struct.unpack("<I", d[12:16])[0]; j = json.loads(d[20:20 + jl]); b = d[20 + jl + 8:]
    V = []; T = []; n0 = 0
    for m in j["meshes"]:
        for pr in m["primitives"]:
            a = j["accessors"][pr["attributes"]["POSITION"]]; bv = j["bufferViews"][a["bufferView"]]
            off = bv.get("byteOffset", 0) + a.get("byteOffset", 0); st = bv.get("byteStride", 12)
            v = np.frombuffer(b[off:off + st * a["count"]], dtype=np.uint8).reshape(a["count"], st)[:, :12].copy().view(np.float32).reshape(-1, 3)
            ia = j["accessors"][pr["indices"]]; ib = j["bufferViews"][ia["bufferView"]]
            dt = {5123: np.uint16, 5125: np.uint32, 5121: np.uint8}[ia["componentType"]]
            io = ib.get("byteOffset", 0) + ia.get("byteOffset", 0)
            t = np.frombuffer(b[io:io + ia["count"] * np.dtype(dt).itemsize], dtype=dt).reshape(-1, 3).astype(np.int64)
            V.append(v.astype(np.float64)); T.append(t + n0); n0 += len(v)
    return np.concatenate(V), np.concatenate(T)


def stone_place():
    p = json.load(open(os.path.join(ARCH, "placement.json")))
    s = json.dumps(p)
    def walk(o):
        if isinstance(o, dict):
            if any(isinstance(v, str) and "plinth_broken" in v for v in o.values()):
                yield o
            for v in o.values():
                yield from walk(v)
        elif isinstance(o, list):
            for v in o:
                yield from walk(v)
    hits = list(walk(p))
    return hits, ("plinth_broken" in s)


def main():
    lc = json.load(open(os.path.join(HERE, "lean_contact.json")))["contact"]
    tilt = float(lc["tilt_z_deg"])
    offset = np.array(lc["offset_m"], np.float64)
    L = json.load(open(os.path.join(REPO, "world", "layout.json")))
    base = np.array([-3.85, -2.80, -82.4])
    place = np.array(json.loads(os.environ.get("KING3_STONE_PLACE", "[-3.45, -3.15, -82.4]")), np.float64)
    loc, _ = glb_mesh(KING)
    f, t = math.pi / 2, math.radians(tilt)
    ry = np.array([[math.cos(f), 0, math.sin(f)], [0, 1, 0], [-math.sin(f), 0, math.cos(f)]])
    rz = np.array([[math.cos(t), -math.sin(t), 0], [math.sin(t), math.cos(t), 0], [0, 0, 1]])
    Wd = loc @ (ry @ rz).T + base + offset
    sv, st = glb_mesh(STONE); sv = sv + place
    A, B, C = sv[st[:, 0]], sv[st[:, 1]], sv[st[:, 2]]
    ny = np.cross(B - A, C - A)[:, 1]

    def column(P):
        x = P[:, 0][:, None]; z = P[:, 2][:, None]
        d = (B[:, 2] - C[:, 2]) * (A[:, 0] - C[:, 0]) + (C[:, 0] - B[:, 0]) * (A[:, 2] - C[:, 2])
        ok = np.abs(d) > 1e-12; dd = np.where(ok, d, 1.0)
        l1 = ((B[:, 2] - C[:, 2]) * (x - C[:, 0]) + (C[:, 0] - B[:, 0]) * (z - C[:, 2])) / dd
        l2 = ((C[:, 2] - A[:, 2]) * (x - C[:, 0]) + (A[:, 0] - C[:, 0]) * (z - C[:, 2])) / dd
        l3 = 1 - l1 - l2
        hit = ok & (l1 >= -1e-9) & (l2 >= -1e-9) & (l3 >= -1e-9)
        return np.where(hit, l1 * A[:, 1] + l2 * B[:, 1] + l3 * C[:, 1], np.nan)

    def gaps(P):
        Y = column(P); below = np.where(Y <= P[:, 1][:, None] + 0.02, Y, np.nan)
        top = np.nanmax(np.where(np.isnan(below), -1e9, below), axis=1)
        return np.where(top < -1e8, np.nan, P[:, 1] - top)

    def inside(P):
        Y = column(P); over = np.where(Y > P[:, 1][:, None], Y, np.nan)
        first = np.nanargmin(np.where(np.isnan(over), 1e9, over), axis=1); has = ~np.all(np.isnan(over), axis=1)
        return np.where(has & (ny[first] > 0), over[np.arange(len(P)), first] - P[:, 1], 0.0)

    sole = loc[:, 1] < 0.004 * H
    butt = (loc[:, 2] > 0.44) & (loc[:, 1] < 0.6)
    lowest = Wd[butt][np.argmin(Wd[butt][:, 1])]
    groups = [("sole, his right (on the pillar's side, +z)", sole & (loc[:, 0] < 0)),
              ("sole, his left (away from the pillar, -z)", sole & (loc[:, 0] >= 0)),
              ("spear's butt, its lowest 12 mm", butt & (Wd[:, 1] < lowest[1] + 0.012))]
    out = {"stone": os.path.relpath(STONE, REPO), "stone_place": place.tolist(), "stone_triangles": int(len(st)),
           "stone_bounds": [sv.min(axis=0).round(4).tolist(), sv.max(axis=0).round(4).tolist()],
           "king_place": {"base": base.tolist(), "tilt_deg": tilt, "offset_m": offset.tolist()}, "parts": {}}
    for name, sel in groups:
        P = Wd[sel]; g = gaps(P); has = ~np.isnan(g); lo = P[np.argmin(P[:, 1])]; dep = inside(P)
        out["parts"][name] = {"vertices": int(sel.sum()), "with_stone_under": int(has.sum()),
                              "gap_min_m": round(float(np.nanmin(g)), 4), "gap_median_m": round(float(np.nanmedian(g)), 4),
                              "gap_max_m": round(float(np.nanmax(g)), 4), "inside_stone_deepest_m": round(float(dep.max()), 4),
                              "lowest_point_world": lo.round(4).tolist()}
        print("%-46s n %3d, stone under %3d, gap min %.4f median %.4f max %.4f m, inside %.4f, lowest %s" % (
            name, sel.sum(), has.sum(), np.nanmin(g), np.nanmedian(g), np.nanmax(g), dep.max(), lo.round(4).tolist()))
    near = Wd[:, 1] < sv[:, 1].max() + 0.05
    dep = inside(Wd[near])
    out["king_vertices_inside_stone"] = {"deeper_than_0.5mm": int((dep > 0.0005).sum()), "deeper_than_5mm": int((dep > 0.005).sum()), "deepest_m": round(float(dep.max()), 4)}
    print("inside the stone:", out["king_vertices_inside_stone"])
    fo = json.load(open(os.path.join(REPO, "public", "assets", "gallery", "kings", "king3", "manifest.json"))).get("footing")
    if fo:
        bp = np.array([fo["spear_butt"]["world"]["point"]], np.float64)
        out["butt_point"] = {"world": bp[0].tolist(), "gap_m": round(float(gaps(bp)[0]), 4)}
        out["soles_plane_world"] = fo["plane_of_both_soles"]["world"]
        print("butt's point", bp[0].tolist(), "gap %.4f m" % gaps(bp)[0]); print("soles' plane", json.dumps(out["soles_plane_world"]))
    if not os.environ.get("KING3_STONE"):
        with open(os.path.join(HERE, "plinth_gaps.json"), "w", encoding="utf-8") as fh:
            json.dump(out, fh, indent=2); fh.write("\n")


if __name__ == "__main__":
    main()
