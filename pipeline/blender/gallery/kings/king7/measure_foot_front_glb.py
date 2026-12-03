"""King 7, round 13: the foot's front as the world reads it, measured from the exported model and its maps by code.

python3 measure_foot_front_glb.py [asset folder] [out.json]

Read: king7.glb (POSITION, NORMAL, TANGENT, TEXCOORD_0, TEXCOORD_1, indices), king7_normal.png, the two fire sheets.
For the triangles of the foot's front (their face normal toward the aisle, below 0.085 H, between the upright edges):
  - the islands of the first set of coordinates (triangles joined where they share an edge in space and in the sheet), and
    for each island that touches the front: its triangles, its extent in space, how its u axis lies in space;
  - the stored tangent against the tangent the triangle's own coordinates give (angle, and handedness);
  - the stored vertex normals of one triangle against each other and against the face's normal (angle);
  - the shading normal the world builds at each triangle's centre (normal map texel through the stored tangent frame,
    as three.js does with vertex tangents), as an angle from the mean shading normal of the front's upright band;
  - the fire sheets' texels on both sides of each island edge that crosses the front (ratio of their means).
No picture is drawn on; numbers only.
"""
import json
import os
import struct
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
H = 3.5


def read_glb(path):
    d = open(path, "rb").read()
    jl = struct.unpack_from("<I", d, 12)[0]
    js = json.loads(d[20:20 + jl])
    bo = 20 + jl + 8
    binb = d[bo:]
    ct = {5126: np.float32, 5123: np.uint16, 5125: np.uint32, 5121: np.uint8}
    nc = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}

    def acc(i):
        a = js["accessors"][i]
        bv = js["bufferViews"][a["bufferView"]]
        off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        n = nc[a["type"]]
        arr = np.frombuffer(binb, dtype=ct[a["componentType"]], count=a["count"] * n, offset=off)
        return arr.reshape(-1, n) if n > 1 else arr
    out = []
    for m in js["meshes"]:
        for p in m["primitives"]:
            at = p["attributes"]
            out.append({k: acc(v).astype(np.float64) for k, v in at.items()} | {"idx": acc(p["indices"]).astype(np.int64).reshape(-1, 3)})
    return out, js


def main():
    asset = sys.argv[1] if len(sys.argv) > 1 else os.path.join(REPO, "public/assets/gallery/kings/king7")
    prims, js = read_glb(os.path.join(asset, "king7.glb"))
    assert len(prims) == 1, len(prims)
    g = prims[0]
    P, N, T, U0, U1, I = g["POSITION"], g["NORMAL"], g["TANGENT"], g["TEXCOORD_0"], g["TEXCOORD_1"], g["idx"]
    out = {"asset": os.path.relpath(asset, REPO), "vertices": int(len(P)), "triangles": int(len(I)),
           "bounds_min": P.min(axis=0).round(4).tolist(), "bounds_max": P.max(axis=0).round(4).tolist(),
           "uv1_equals_uv0_max_diff": float(np.abs(U0 - U1).max())}
    y0 = P[:, 1].min()
    tp = P[I]
    fn = np.cross(tp[:, 1] - tp[:, 0], tp[:, 2] - tp[:, 0])
    area = np.linalg.norm(fn, axis=1) / 2
    fn /= np.maximum(np.linalg.norm(fn, axis=1), 1e-12)[:, None]
    # which way is the front: the figure's shallow horizontal axis, on the side the foot block (the lowest 0.03 H) reaches furthest
    low = P[P[:, 1] < y0 + 0.03 * H]
    mid = P[(P[:, 1] > y0 + 0.2 * H) & (P[:, 1] < y0 + 0.4 * H)]
    cx, cz = np.median(mid[:, 0]), np.median(mid[:, 2])
    reach = {"+x": low[:, 0].max() - cx, "-x": cx - low[:, 0].min(), "+z": low[:, 2].max() - cz, "-z": cz - low[:, 2].min()}
    ext = P.max(axis=0) - P.min(axis=0)
    depth_axis = "x" if ext[0] < ext[2] else "z"  # the figure is broader across the shoulders than deep
    front = max((k for k in reach if depth_axis in k), key=reach.get)
    ax = 0 if "x" in front else 2
    sg = 1.0 if front[0] == "+" else -1.0
    side = 2 - ax  # the axis across the front
    cs = np.median(mid[:, side])
    out["front_axis"] = front
    cen = tp.mean(axis=1)
    sel = (fn[:, ax] * sg > 0.5) & (tp[:, :, 1].max(axis=1) < y0 + 0.085 * H) & (np.abs(cen[:, side] - cs) < 0.05 * H)
    out["front_triangles"] = int(sel.sum())

    # islands of TEXCOORD_0: join triangles over edges whose two ends agree in space and in the sheet
    key = np.round(np.concatenate([P, U0], axis=1) * np.array([1e5, 1e5, 1e5, 1e6, 1e6])).astype(np.int64)
    _, vid = np.unique(key, axis=0, return_inverse=True)
    vt = vid[I]
    parent = np.arange(len(I))

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a
    edges = {}
    for ti in range(len(I)):
        for k in range(3):
            a, b = int(vt[ti, k]), int(vt[ti, (k + 1) % 3])
            e = (a, b) if a < b else (b, a)
            if e in edges:
                ra, rb = find(edges[e]), find(ti)
                if ra != rb:
                    parent[ra] = rb
            else:
                edges[e] = ti
    isl = np.array([find(i) for i in range(len(I))])
    out["uv0_islands_all"] = int(len(np.unique(isl)))
    fi = isl[sel]
    ids, cnt = np.unique(fi, return_counts=True)
    out["uv0_islands_on_front"] = int(len(ids))
    tu = U0[I]
    e1, e2 = tp[:, 1] - tp[:, 0], tp[:, 2] - tp[:, 0]
    d1, d2 = tu[:, 1] - tu[:, 0], tu[:, 2] - tu[:, 0]
    det = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]
    tg = (e1 * d2[:, 1:2] - e2 * d1[:, 1:2]) / np.where(np.abs(det) < 1e-14, 1e-14, det)[:, None]  # dP/du
    tgn = tg / np.maximum(np.linalg.norm(tg, axis=1), 1e-12)[:, None]
    texel_mm = np.sqrt(area / np.maximum(np.abs(det) / 2, 1e-14)) / 2048 * 1000
    rows = []
    front_area = area[sel].sum()
    for i, c in sorted(zip(ids, cnt), key=lambda t: -t[1]):
        m = sel & (isl == i)
        pts = tp[m].reshape(-1, 3)
        ua = tgn[m].mean(axis=0)
        rows.append({"front_triangles": int(c), "island_triangles": int((isl == i).sum()), "share_of_front_area": round(float(area[m].sum() / front_area), 4),
                     "across_m": [round(float(pts[:, side].min() - cs), 4), round(float(pts[:, side].max() - cs), 4)],
                     "height_m": [round(float(pts[:, 1].min() - y0), 4), round(float(pts[:, 1].max() - y0), 4)],
                     "u_axis_in_space": (ua / max(np.linalg.norm(ua), 1e-9)).round(3).tolist(),
                     "handed": round(float(np.sign(det[m]).mean()), 3), "texel_mm": round(float(np.median(texel_mm[m])), 3)})
    out["front_islands"] = rows[:14]
    out["front_islands_of_one_or_two_triangles"] = int(sum(1 for r in rows if r["island_triangles"] <= 2))

    # stored tangents against the coordinates' own
    Tv = T[I][:, :, :3]
    Tw = T[I][:, :, 3]
    ang_t = np.degrees(np.arccos(np.clip((Tv * tgn[:, None, :]).sum(axis=2), -1, 1)))
    out["tangent_vs_uv_deg_front"] = {"median": round(float(np.median(ang_t[sel])), 3), "p95": round(float(np.percentile(ang_t[sel], 95)), 3), "max": round(float(ang_t[sel].max()), 3)}
    out["tangent_handedness_against_uv_front"] = round(float((np.sign(Tw[sel].mean(axis=1)) == np.sign(det[sel])).mean()), 4)
    Nv = N[I]
    ang_n = np.degrees(np.arccos(np.clip((Nv * fn[:, None, :]).sum(axis=2), -1, 1)))
    out["vertex_normal_vs_face_deg_front"] = {"median": round(float(np.median(ang_n[sel])), 3), "p95": round(float(np.percentile(ang_n[sel], 95)), 3), "max": round(float(ang_n[sel].max()), 3)}

    # the shading normal at each triangle's centre, as the world builds it
    nm = np.asarray(Image.open(os.path.join(asset, "king7_normal.png")).convert("RGB"), dtype=np.float64) / 255.0
    R = nm.shape[0]

    def sample(img, uv):
        x = np.clip((uv[:, 0] * img.shape[1]).astype(int), 0, img.shape[1] - 1)
        y = np.clip(((1.0 - uv[:, 1]) * img.shape[0]).astype(int), 0, img.shape[0] - 1)  # glTF v runs down; the sheet is stored top row first
        return img[y, x]
    uc = tu.mean(axis=1)
    out["uv_v_range_front"] = [round(float(uc[sel][:, 1].min()), 4), round(float(uc[sel][:, 1].max()), 4)]
    best = None
    for flip in (False, True):
        uvs = uc.copy()
        if flip:
            uvs[:, 1] = 1.0 - uvs[:, 1]
        tx = sample(nm, uvs) * 2 - 1
        n0 = Nv.mean(axis=1); n0 /= np.linalg.norm(n0, axis=1)[:, None]
        t0 = Tv.mean(axis=1); t0 -= n0 * (t0 * n0).sum(axis=1)[:, None]; t0 /= np.maximum(np.linalg.norm(t0, axis=1), 1e-12)[:, None]
        b0 = np.cross(n0, t0) * np.sign(Tw.mean(axis=1))[:, None]
        sn = t0 * tx[:, 0:1] + b0 * tx[:, 1:2] + n0 * tx[:, 2:3]
        sn /= np.maximum(np.linalg.norm(sn, axis=1), 1e-12)[:, None]
        dev_tex = np.degrees(np.arccos(np.clip(tx[:, 2] / np.maximum(np.linalg.norm(tx, axis=1), 1e-9), -1, 1)))
        score = float(np.median(dev_tex[sel]))
        if best is None or score < best[0]:
            best = (score, flip, sn, dev_tex)
    _, flip, sn, dev_tex = best
    out["normal_sheet_read_with_v_flipped"] = bool(not flip)  # glTF's v already runs down: "not flip" means sampled as stored
    band = sel & (tp[:, :, 1].max(axis=1) < y0 + 0.028 * H) & (tp[:, :, 1].min(axis=1) > y0 + 0.008 * H)
    slope = sel & (tp[:, :, 1].min(axis=1) > y0 + 0.038 * H) & (tp[:, :, 1].max(axis=1) < y0 + 0.080 * H)
    for name, m in (("band", band), ("slope", slope)):
        if m.sum() < 4:
            continue
        mean = sn[m].mean(axis=0); mean /= np.linalg.norm(mean)
        a = np.degrees(np.arccos(np.clip(sn[m] @ mean, -1, 1)))
        gmean = fn[m].mean(axis=0); gmean /= np.linalg.norm(gmean)
        ag = np.degrees(np.arccos(np.clip(fn[m] @ gmean, -1, 1)))
        av = np.degrees(np.arccos(np.clip((Nv[m] @ gmean), -1, 1)))
        out["shading_normal_spread_deg_" + name] = {"triangles": int(m.sum()), "median": round(float(np.median(a)), 3), "p95": round(float(np.percentile(a, 95)), 3), "max": round(float(a.max()), 3),
                                                      "texel_tilt_median": round(float(np.median(dev_tex[m])), 3), "texel_tilt_p95": round(float(np.percentile(dev_tex[m], 95)), 3),
                                                      "face_normal_spread_p95": round(float(np.percentile(ag, 95)), 3), "face_normal_spread_max": round(float(ag.max()), 3),
                                                      "vertex_normal_spread_p95": round(float(np.percentile(av, 95)), 3), "vertex_normal_spread_max": round(float(av.max()), 3)}
        # neighbours: the step of the shading normal between two triangles that share an edge in space
    pk = np.round(P * 1e5).astype(np.int64)
    _, pid = np.unique(pk, axis=0, return_inverse=True)
    pt = pid[I]
    em = {}
    steps_same, steps_cross, steps_vn = [], [], []
    fidx = np.nonzero(sel)[0]
    for ti in fidx:
        for k in range(3):
            a, b = int(pt[ti, k]), int(pt[ti, (k + 1) % 3])
            e = (a, b) if a < b else (b, a)
            if e in em:
                tj, kj = em[e]
                s = float(np.degrees(np.arccos(np.clip(sn[ti] @ sn[tj], -1, 1))))
                (steps_same if isl[ti] == isl[tj] else steps_cross).append(s)
                # the stored vertex normals of the two triangles at the shared edge's ends
                na = Nv[ti, k]; nb = Nv[ti, (k + 1) % 3]
                ja = [q for q in range(3) if pt[tj, q] == a][0]; jb = [q for q in range(3) if pt[tj, q] == b][0]
                steps_vn.append(max(float(np.degrees(np.arccos(np.clip(na @ Nv[tj, ja], -1, 1)))), float(np.degrees(np.arccos(np.clip(nb @ Nv[tj, jb], -1, 1))))))
            else:
                em[e] = (ti, k)

    def st(a):
        a = np.array(a) if len(a) else np.zeros(1)
        return {"edges": int(len(a)), "median": round(float(np.median(a)), 3), "p95": round(float(np.percentile(a, 95)), 3), "max": round(float(a.max()), 3)}
    out["shading_step_deg_inside_an_island"] = st(steps_same)
    out["shading_step_deg_across_island_edges"] = st(steps_cross)
    out["vertex_normal_split_deg_at_shared_edges"] = st(steps_vn) | {"edges_split_over_1deg": int((np.array(steps_vn) > 1.0).sum()) if steps_vn else 0}

    # the fire sheets at the front: per island, the mean of its texels at the triangles' centres
    for name in ("king7_fires_right2.png", "king7_fires_left2.png"):
        p = os.path.join(asset, name)
        if not os.path.exists(p):
            continue
        im = np.asarray(Image.open(p).convert("RGBA"), dtype=np.float64) / 255.0
        meta = json.load(open(p.replace(".png", ".json")))
        uv = U1[I].mean(axis=1)
        if flip:
            uv[:, 1] = 1.0 - uv[:, 1]
        tx = sample(im, uv)
        lum = (tx[:, :3] @ np.array([0.2126, 0.7152, 0.0722])) * tx[:, 3] ** 4 * float(meta.get("range", 1.0))
        per = []
        for i, c in sorted(zip(ids, cnt), key=lambda t: -t[1])[:8]:
            m = sel & (isl == i)
            per.append({"front_triangles": int(c), "mean": round(float(lum[m].mean()), 4), "sd_over_mean": round(float(lum[m].std() / max(lum[m].mean(), 1e-9)), 4)})
        out["fire_" + name.split("_")[-1].split(".")[0]] = {"front_mean": round(float(lum[sel].mean()), 4), "by_island": per}
    s = json.dumps(out, indent=1)
    print(s)
    if len(sys.argv) > 2:
        open(sys.argv[2], "w").write(s + "\n")


if __name__ == "__main__":
    main()
