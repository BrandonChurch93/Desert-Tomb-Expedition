"""King 7, round 13: each map as it lies on the foot's front, laid out flat by code (no picture is drawn on).

python3 measure_foot_front_views.py [asset folder] [out folder]

The front triangles of the foot block (as measure_foot_front_glb.py takes them, the rounded edges included: face normal within
60 degrees of the aisle, below 0.09 H) are projected straight onto the upright plane across the aisle, 1 mm to a pixel, and
each pixel reads, through the triangle's own coordinates: albedo, roughness, metalness, occlusion, the normal sheet's tilt,
the stored vertex normal carried across the triangle, the shading normal the world builds (the two together), and the two
fire sheets (decoded). Written as plain pictures (one a channel, unmarked) and as front.npz for measuring.
"""
import json
import os
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from measure_foot_front_glb import read_glb, REPO, H  # noqa: E402

MM = 0.001


def bil(img, u, v):
    h, w = img.shape[:2]
    x = np.clip(u * w - 0.5, 0, w - 1.001)
    y = np.clip(v * h - 0.5, 0, h - 1.001)
    x0, y0 = x.astype(int), y.astype(int)
    fx, fy = (x - x0)[:, None], (y - y0)[:, None]
    return img[y0, x0] * (1 - fx) * (1 - fy) + img[y0, x0 + 1] * fx * (1 - fy) + img[y0 + 1, x0] * (1 - fx) * fy + img[y0 + 1, x0 + 1] * fx * fy


def main():
    asset = sys.argv[1] if len(sys.argv) > 1 else os.path.join(REPO, "public/assets/gallery/kings/king7")
    outd = sys.argv[2] if len(sys.argv) > 2 else os.path.join(REPO, "out/work/king7/r13_front")
    os.makedirs(outd, exist_ok=True)
    prims, _ = read_glb(os.path.join(asset, "king7.glb"))
    g = prims[0]
    P, N, T, U0, U1, I = g["POSITION"], g["NORMAL"], g["TANGENT"], g["TEXCOORD_0"], g["TEXCOORD_1"], g["idx"]
    y0 = P[:, 1].min()
    zc = float(np.median(P[(P[:, 1] > y0 + 0.2 * H) & (P[:, 1] < y0 + 0.4 * H), 2]))
    tp = P[I]
    fn = np.cross(tp[:, 1] - tp[:, 0], tp[:, 2] - tp[:, 0])
    fn /= np.maximum(np.linalg.norm(fn, axis=1), 1e-12)[:, None]
    sel = (fn[:, 0] < -0.5) & (tp[:, :, 1].max(axis=1) < y0 + 0.09 * H)
    half = 0.07 * H
    W, Ht = int(2 * half / MM), int(0.09 * H / MM)
    def load(name, mode):
        return np.asarray(Image.open(os.path.join(asset, name)).convert(mode), dtype=np.float64) / 255.0
    alb, nrm, orm = load("king7_albedo.png", "RGB"), load("king7_normal.png", "RGB"), load("king7_orm.png", "RGB")
    fires = []
    for nm in ("king7_fires_right2", "king7_fires_left2"):
        im = load(nm + ".png", "RGBA")
        rg = float(json.load(open(os.path.join(asset, nm + ".json")))["range"])
        fires.append(im[:, :, :3] * (im[:, :, 3:4] ** 4) * rg)
    ch = {k: np.full((Ht, W), np.nan) for k in ("albedo_lum", "rough", "metal", "ao", "map_tilt_deg", "vertex_tilt_deg", "shade_tilt_deg", "shade_y", "shade_z", "fire_right2", "fire_left2", "tri")}
    depth = np.full((Ht, W), np.inf)
    for ti in np.nonzero(sel)[0]:
        a, b, c = tp[ti]
        px = np.array([[(zc + half - p[2]) / MM, (y0 + 0.09 * H - p[1]) / MM] for p in (a, b, c)])  # from the aisle: +z to the left
        x0, x1 = max(0, int(np.floor(px[:, 0].min()))), min(W, int(np.ceil(px[:, 0].max())) + 1)
        yy0, yy1 = max(0, int(np.floor(px[:, 1].min()))), min(Ht, int(np.ceil(px[:, 1].max())) + 1)
        if x1 <= x0 or yy1 <= yy0:
            continue
        d = (px[1, 0] - px[0, 0]) * (px[2, 1] - px[0, 1]) - (px[2, 0] - px[0, 0]) * (px[1, 1] - px[0, 1])
        if abs(d) < 1e-9:
            continue
        xs, ys = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(yy0, yy1) + 0.5)
        w1 = ((xs - px[0, 0]) * (px[2, 1] - px[0, 1]) - (px[2, 0] - px[0, 0]) * (ys - px[0, 1])) / d
        w2 = ((px[1, 0] - px[0, 0]) * (ys - px[0, 1]) - (xs - px[0, 0]) * (px[1, 1] - px[0, 1])) / d
        w0 = 1 - w1 - w2
        ins = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6)
        xdepth = w0 * a[0] + w1 * b[0] + w2 * c[0]
        ins &= xdepth < depth[yy0:yy1, x0:x1]
        if not ins.any():
            continue
        wv = np.stack([w0[ins], w1[ins], w2[ins]], axis=1)
        iy, ix = np.nonzero(ins)
        iy += yy0; ix += x0
        depth[iy, ix] = xdepth[ins]
        uv = wv @ U0[I[ti]]
        uv1 = wv @ U1[I[ti]]
        n = wv @ N[I[ti]]; n /= np.linalg.norm(n, axis=1)[:, None]
        t = wv @ T[I[ti]][:, :3]; t -= n * (t * n).sum(axis=1)[:, None]; t /= np.maximum(np.linalg.norm(t, axis=1), 1e-12)[:, None]
        bt = np.cross(n, t) * np.sign(T[I[ti]][0, 3])
        tx = bil(nrm, uv[:, 0], uv[:, 1]) * 2 - 1
        tx /= np.linalg.norm(tx, axis=1)[:, None]
        sn = t * tx[:, 0:1] + bt * tx[:, 1:2] + n * tx[:, 2:3]
        sn /= np.linalg.norm(sn, axis=1)[:, None]
        f = fn[ti]
        A = bil(alb, uv[:, 0], uv[:, 1]); O = bil(orm, uv[:, 0], uv[:, 1])
        ch["albedo_lum"][iy, ix] = A @ np.array([0.2126, 0.7152, 0.0722])
        ch["ao"][iy, ix], ch["rough"][iy, ix], ch["metal"][iy, ix] = O[:, 0], O[:, 1], O[:, 2]
        ch["map_tilt_deg"][iy, ix] = np.degrees(np.arccos(np.clip(tx[:, 2], -1, 1)))
        ch["vertex_tilt_deg"][iy, ix] = np.degrees(np.arccos(np.clip(n @ f, -1, 1)))
        ch["shade_tilt_deg"][iy, ix] = np.degrees(np.arccos(np.clip(sn @ f, -1, 1)))
        ch["shade_y"][iy, ix], ch["shade_z"][iy, ix] = sn[:, 1], sn[:, 2]
        for k, fm in zip(("fire_right2", "fire_left2"), fires):
            ch[k][iy, ix] = bil(fm, uv1[:, 0], uv1[:, 1]) @ np.array([0.2126, 0.7152, 0.0722])
        ch["tri"][iy, ix] = ti
    np.savez_compressed(os.path.join(outd, "front.npz"), **ch)
    for k, v in ch.items():
        if k == "tri":
            continue
        ok = np.isfinite(v)
        lo, hi = np.percentile(v[ok], [1, 99])
        im = np.zeros(v.shape)
        im[ok] = np.clip((v[ok] - lo) / max(hi - lo, 1e-9), 0, 1)
        Image.fromarray((im * 255).astype(np.uint8)).save(os.path.join(outd, k + ".png"))
        print(k, "p1", round(float(lo), 4), "p99", round(float(hi), 4), "median", round(float(np.median(v[ok])), 4))




def steps(folder):
    """Numbers from front.npz: the step of each map between triangles that share an edge, and the instep's flat face against the upright band's."""
    d = np.load(os.path.join(folder, "front.npz"))
    tri = d["tri"]
    ok = np.isfinite(tri)
    t = np.where(ok, tri, -1).astype(np.int64)
    out = {}
    Ht, W = tri.shape
    yy, xx = np.mgrid[0:Ht, 0:W]
    for k in ("metal", "rough", "albedo_lum", "ao", "fire_right2", "fire_left2"):
        v = d[k]
        ids, inv = np.unique(t[ok], return_inverse=True)
        s = np.bincount(inv, weights=v[ok]); n = np.bincount(inv)
        mean = dict(zip(ids.tolist(), (s / n).tolist()))
        cnt = dict(zip(ids.tolist(), n.tolist()))
        pairs = {}
        for a, b in ((t[:, :-1], t[:, 1:]), (t[:-1, :], t[1:, :])):
            m = (a != b) & (a >= 0) & (b >= 0)
            for p, q in set(zip(a[m].tolist(), b[m].tolist())):
                if cnt[p] >= 40 and cnt[q] >= 40:
                    pairs[(min(p, q), max(p, q))] = abs(mean[p] - mean[q])
        st = np.array(list(pairs.values()))
        # inside one triangle: the spread of the map itself, to set the step against
        inner = np.sqrt(np.maximum(np.bincount(inv, weights=v[ok] ** 2) / n - (s / n) ** 2, 0))
        out[k] = {"pairs": int(len(st)), "step_median": round(float(np.median(st)), 4), "step_p95": round(float(np.percentile(st, 95)), 4), "step_max": round(float(st.max()), 4),
                  "inside_a_triangle_sd_median": round(float(np.median(inner[n >= 40])), 4)}
        # the instep's flat face (0.040 to 0.078 H) against the upright band (0.010 to 0.026 H), inside the flat span (0.04 H either side), and against the flank beside it
        cx = W // 2
        span = int(0.040 * H / MM)
        def box(h0, h1, x0, x1):
            r0, r1 = Ht - int(h1 * H / MM), Ht - int(h0 * H / MM)
            b = v[r0:r1, x0:x1]
            return float(np.nanmean(b))
        out[k]["instep_flat"] = round(box(0.040, 0.078, cx - span, cx + span), 4)
        out[k]["band_flat"] = round(box(0.010, 0.026, cx - span, cx + span), 4)
        out[k]["instep_flank_far"] = round(box(0.040, 0.078, cx + int(0.052 * H / MM), cx + int(0.060 * H / MM)), 4)
        out[k]["instep_flank_near"] = round(box(0.040, 0.078, cx - int(0.060 * H / MM), cx - int(0.052 * H / MM)), 4)
    print(json.dumps(out, indent=1))
    open(os.path.join(folder, "steps.json"), "w").write(json.dumps(out, indent=1) + "\n")


if __name__ == "__main__":
    if len(sys.argv) > 3 and sys.argv[3] == "steps":  # numbers only, from a front.npz already written
        steps(sys.argv[2])
    else:
        main()
        steps(sys.argv[2] if len(sys.argv) > 2 else os.path.join(REPO, "out/work/king7/r13_front"))
