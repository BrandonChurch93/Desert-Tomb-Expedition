#!/usr/bin/env python3
"""Camera conversion proof: mesh-only scene of flat-coloured boxes at known positions, drawn by three.js
through camera.py to_three(); the box corners are projected with camera.py project() and compared with
the drawn pixels. Pass = every pixel that differs between the predicted and drawn silhouette lies within
1 pixel of the predicted outline, and the outline bounds agree within 1 pixel.
usage: python3 box_test.py [--out DIR] [--force]
"""
import argparse, json, math, os, subprocess, sys, time
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import camera as C  # noqa: E402

BOXES = [
    {"center": [0.0, 0.0, -4.0], "size": [1.0, 1.0, 1.0], "color": "#ff0000"},
    {"center": [-2.2, 0.6, -5.0], "size": [0.8, 1.6, 0.6], "color": "#00ff00"},
    {"center": [2.0, -0.7, -3.5], "size": [0.6, 0.5, 1.2], "color": "#0000ff"},
    {"center": [1.4, 1.3, -7.0], "size": [1.5, 0.7, 0.7], "color": "#ffff00"},
    {"center": [-1.2, -1.1, -2.6], "size": [0.4, 0.4, 0.4], "color": "#ff00ff"},
    {"center": [-3.6, -0.4, -8.0], "size": [1.0, 2.0, 1.0], "color": "#00ffff"},
]


def cam(pos, yaw_right=0.0, pitch_up=0.0, roll=0.0, fx=762.0, fy=None, cx=640.0, cy=360.0, w=1280, h=720, cs="rub"):
    a = math.radians(roll); c, s = math.cos(a), math.sin(a)
    r = C.yaw_right_mat(yaw_right) @ C.pitch_up_mat(pitch_up) @ np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
    ex = C.make_extrinsics(pos, r)
    if cs == "rdf":
        ex = C.to_convention(ex, "rdf")
    return {"extrinsics": ex, "intrinsics": {"fx": fx, "fy": fy or fx, "cx": cx, "cy": cy, "width": w, "height": h}}


CASES = [  # name, atlas camera, render size (None = camera raster)
    ("centred", cam([0, 0, 0]), None),
    ("yaw_pitch_roll", cam([0.4, 0.2, 0.5], yaw_right=12, pitch_up=-6, roll=5), None),
    ("offcentre_principal", cam([-0.3, 0.1, 0.8], yaw_right=-8, pitch_up=4, cx=700.5, cy=331.25), None),
    ("fx_ne_fy_offcentre", cam([0.2, -0.2, 1.0], yaw_right=5, fx=820.0, fy=790.0, cx=601.0, cy=380.0), None),
    ("rdf_convention", cam([0.4, 0.2, 0.5], yaw_right=12, pitch_up=-6, roll=5, cs="rdf"), None),
    ("scaled_2720x1530_offcentre", cam([-0.3, 0.1, 0.8], yaw_right=-8, pitch_up=4, cx=700.5, cy=331.25), (2720, 1530)),
]


def corners(b):
    c, s = np.array(b["center"]), np.array(b["size"]) / 2
    return np.array([c + s * np.array([i, j, k]) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)])


def hull(pts):
    pts = sorted(map(tuple, pts))
    def half(seq):
        out = []
        for p in seq:
            while len(out) >= 2 and (out[-1][0] - out[-2][0]) * (p[1] - out[-2][1]) - (out[-1][1] - out[-2][1]) * (p[0] - out[-2][0]) <= 0:
                out.pop()
            out.append(p)
        return out[:-1]
    return np.array(half(pts) + half(pts[::-1]))


def inside(poly, x, y):
    ok = np.ones(x.shape, bool)
    n = len(poly)
    sgn = None
    for i in range(n):
        ax, ay = poly[i]; bx, by = poly[(i + 1) % n]
        cr = (bx - ax) * (y - ay) - (by - ay) * (x - ax)
        if sgn is None:
            cxm, cym = poly.mean(0)
            sgn = 1.0 if (bx - ax) * (cym - ay) - (by - ay) * (cxm - ax) > 0 else -1.0
        ok &= (cr * sgn) >= 0
    return ok


def dist_to_outline(poly, x, y):
    d = np.full(x.shape, np.inf)
    n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        ab = b - a
        t = np.clip(((x - a[0]) * ab[0] + (y - a[1]) * ab[1]) / (ab @ ab), 0, 1)
        d = np.minimum(d, np.hypot(x - (a[0] + t * ab[0]), y - (a[1] + t * ab[1])))
    return d


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=os.path.join(HERE, "out_boxtest"))
    ap.add_argument("--force", action="store_true")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    results, all_ok = [], True
    by_size = {}
    for name, cm, size in CASES:
        by_size.setdefault(size or (cm["intrinsics"]["width"], cm["intrinsics"]["height"]), []).append((name, cm, size))
    t0 = time.time()
    for (w, h), cases in by_size.items():
        cams = []
        for name, cm, size in cases:
            three = C.to_three(cm, 0.05, 500.0, *(size or (None, None)))
            for mode in ("viewOffset", "matrix"):
                cams.append({"name": "%s__%s" % (name, mode), "mode": mode, "three": three})
        job = {"width": w, "height": h, "spz": None, "boxes": BOXES, "outDir": os.path.abspath(a.out), "cameras": cams}
        jp = os.path.join(a.out, "job_%dx%d.json" % (w, h))
        json.dump(job, open(jp, "w"))
        rc = subprocess.call(["node", os.path.join(HERE, "render.mjs"), jp] + (["--force"] if a.force else []))
        if rc != 0:
            sys.exit("render failed (exit %d)" % rc)
        log = json.load(open(os.path.join(a.out, "render_log.json")))
        os.replace(os.path.join(a.out, "render_log.json"), os.path.join(a.out, "render_log_%dx%d.json" % (w, h)))
        used = {f["name"]: f["projectionMatrixUsed"] for f in log["frames"]}
        yy, xx = np.mgrid[0:h, 0:w]
        px, py = xx + 0.5, yy + 0.5   # pixel centres; pixel (i, j) covers [i, i+1) x [j, j+1), origin top-left
        for name, cm, size in cases:
            cmr = {"extrinsics": cm["extrinsics"], "intrinsics": C.resize_intrinsics(cm["intrinsics"], w, h) if size else cm["intrinsics"]}
            three = C.to_three(cm, 0.05, 500.0, *(size or (None, None)))
            # predicted label image, far boxes first
            order = sorted(range(len(BOXES)), key=lambda i: -C.project(cmr, [BOXES[i]["center"]])[1][0])
            pred = np.full((h, w), -1, int); hulls = {}
            for i in order:
                uv, z = C.project(cmr, corners(BOXES[i]))
                if (z <= 0.05).any():
                    continue
                hulls[i] = hull(uv)
                pred[inside(hulls[i], px, py)] = i
            for mode in ("viewOffset", "matrix"):
                img = np.asarray(Image.open(os.path.join(a.out, "%s__%s.png" % (name, mode))).convert("RGB")).astype(int)
                drawn = np.full((h, w), -1, int)
                for i, b in enumerate(BOXES):
                    col = np.array([int(b["color"][j:j + 2], 16) for j in (1, 3, 5)])
                    drawn[np.abs(img - col).sum(2) < 40] = i
                unknown = int(((img.sum(2) > 0) & (drawn < 0)).sum())
                worst, mism, bound = 0.0, 0, 0.0
                per_box = []
                for i in hulls:
                    diff = (pred == i) ^ (drawn == i)
                    n = int(diff.sum()); mism += n
                    dmax = float(dist_to_outline(hulls[i], px[diff], py[diff]).max()) if n else 0.0
                    # near another box's outline counts against that outline too (occlusion edges)
                    if n and dmax > 1.0:
                        dd = np.minimum.reduce([dist_to_outline(hulls[j], px[diff], py[diff]) for j in hulls])
                        dmax = float(dd.max())
                    worst = max(worst, dmax)
                    ys, xs = np.nonzero(drawn == i); yp, xp = np.nonzero(pred == i)
                    if len(xs) and len(xp):
                        be = max(abs(int(xs.min()) - int(xp.min())), abs(int(xs.max()) - int(xp.max())), abs(int(ys.min()) - int(yp.min())), abs(int(ys.max()) - int(yp.max())))
                        # sub-pixel: drawn bound against the projected corner extreme itself (when inside the picture)
                        hu = hulls[i]
                        sub = 0.0   # drawn bound against the projected corner extreme, where that extreme is in view and not hidden
                        for dv, pv, hv, lim in ((xs.min(), xp.min(), hu[:, 0].min(), w), (xs.max() + 1, xp.max() + 1, hu[:, 0].max(), w),
                                                (ys.min(), yp.min(), hu[:, 1].min(), h), (ys.max() + 1, yp.max() + 1, hu[:, 1].max(), h)):
                            if 0 < hv < lim and abs(float(pv) - float(hv)) <= 1.0:
                                sub = max(sub, abs(float(dv) - float(hv)))
                        bound = max(bound, float(be), sub)
                    per_box.append({"box": BOXES[i]["color"], "pixelsPredicted": int((pred == i).sum()), "pixelsDrawn": int((drawn == i).sum()), "mismatched": n, "worstDistPx": round(dmax, 3)})
                pm = np.array(three["projectionMatrixColumnMajor"]); um = np.array(used["%s__%s" % (name, mode)])
                ok = worst <= 1.0 and bound <= 1.0 and unknown == 0 and all(p["pixelsDrawn"] > 0 for p in per_box)
                all_ok &= ok
                results.append({"case": name, "mode": mode, "size": [w, h], "pass": bool(ok), "mismatchedPixels": mism, "worstMismatchDistToOutlinePx": round(worst, 3),
                                "worstBoundErrorPx": round(bound, 3), "unclassifiedPixels": unknown, "maxAbsDiffProjectionMatrixVsCameraPy": float(np.abs(pm - um).max()), "boxes": per_box})
                print("%-28s %-10s %s  mismatched px %5d  worst dist %.3f px  worst bound err %.3f px  matrix diff %.2e" % (
                    name, mode, "PASS" if ok else "FAIL", mism, worst, bound, np.abs(pm - um).max()))
    json.dump({"allPass": bool(all_ok), "seconds": round(time.time() - t0, 1), "boxes": BOXES, "results": results}, open(os.path.join(a.out, "box_test.json"), "w"), indent=1)
    print("ALL PASS" if all_ok else "SOME FAILED", "in %.1f s; details %s" % (time.time() - t0, os.path.join(a.out, "box_test.json")))
    sys.exit(0 if all_ok else 1)


if __name__ == "__main__":
    main()
