#!/usr/bin/env python3
"""Proof that Spark splats follow an off-centre principal point the same way meshes do.
Renders the sample kitchen splat twice at 2720x1530 from one pose: once with a centred principal point and once
with it moved by (+170, -85) pixels. The second picture must equal the first one shifted by exactly that much.
usage: python3 offcentre_splat_test.py [--spz FILE] [--out DIR]
"""
import argparse, json, math, os, subprocess, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import camera as C  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--spz", default=os.path.join(HERE, "../../splat-software-render/splats/kitchen_500k.spz"))
ap.add_argument("--out", default=os.path.join(HERE, "out_offcentre"))
ap.add_argument("--force", action="store_true")
a = ap.parse_args()
W, H, DX, DY = 2720, 1530, 170, -85
fx = 640.0 / math.tan(math.radians(70) / 2)
ex = C.make_extrinsics([0, 0, 0], C.look_at_rub([0, 0, 0], [0, 0, -1]))
k0 = {"fx": fx, "fy": fx, "cx": 640.0, "cy": 360.0, "width": 1280, "height": 720}
k1 = dict(k0, cx=640.0 + DX * 1280 / W, cy=360.0 + DY * 720 / H)
cams = []
for name, k in (("centred", k0), ("shifted", k1)):
    for mode in ("viewOffset", "matrix"):
        cams.append({"name": "%s__%s" % (name, mode), "mode": mode, "three": C.to_three({"extrinsics": ex, "intrinsics": k}, 0.05, 500.0, W, H)})
os.makedirs(a.out, exist_ok=True)
jp = os.path.join(a.out, "job.json")
json.dump({"width": W, "height": H, "spz": os.path.abspath(a.spz), "flipX": True, "outDir": os.path.abspath(a.out), "cameras": cams}, open(jp, "w"))
if subprocess.call(["node", os.path.join(HERE, "render.mjs"), jp] + (["--force"] if a.force else [])) != 0:
    sys.exit("render failed")
img = {c["name"]: np.asarray(Image.open(os.path.join(a.out, c["name"] + ".png")).convert("RGB")).astype(np.int16) for c in cams}
res = {}
ok = True
for mode in ("viewOffset", "matrix"):
    A, B = img["centred__" + mode], img["shifted__" + mode]
    # a point at (u, v) in A sits at (u + DX, v + DY) in B
    a_part = A[-DY:H, 0:W - DX]; b_part = B[0:H + DY, DX:W]
    d = np.abs(a_part - b_part)
    unshifted = np.abs(A - B)
    res[mode] = {"meanAbsDiffShifted": float(d.mean()), "maxAbsDiffShifted": int(d.max()), "fractionPixelsDiffering": float((d.sum(2) > 0).mean()),
                 "meanAbsDiffIfNotShifted": float(unshifted.mean())}
    good = d.mean() < 0.5
    ok &= bool(good)
    print("%-10s shifted by (%d,%d): mean abs diff %.4f (0-255), max %d, pixels differing %.3f%%; without the shift the diff would be %.2f  %s" % (
        mode, DX, DY, d.mean(), d.max(), 100 * res[mode]["fractionPixelsDiffering"], unshifted.mean(), "PASS" if good else "FAIL"))
m = np.abs(img["centred__viewOffset"] - img["centred__matrix"]).max(); m2 = np.abs(img["shifted__viewOffset"] - img["shifted__matrix"]).max()
print("viewOffset against matrix mode, same camera: max abs diff centred %d, shifted %d" % (m, m2))
res["viewOffsetVsMatrixMaxAbsDiff"] = [int(m), int(m2)]; res["pass"] = ok
json.dump(res, open(os.path.join(a.out, "offcentre_splat_test.json"), "w"), indent=1)
sys.exit(0 if ok else 1)
