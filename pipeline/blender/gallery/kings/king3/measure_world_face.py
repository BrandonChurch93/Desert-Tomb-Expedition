"""King 3: the mean luminance of the gold pixels of his face in the world close still, by code. Nothing is drawn on the still.

Run:  python3 pipeline/blender/gallery/kings/king3/measure_world_face.py out/work/stills/king3_world_close.png

The face's front (skin and eyes between chin and brow) is known as world points from the figure's mesh as it stands in the
world (lean_check.json, written by bake_king3_light.py). They are put through the camera of the view `gallery.king3.close`
(src/core/engine.ts): their convex hull is the face in the still. Luminance is 0.2126 R + 0.7152 G + 0.0722 B on the still's
sRGB values (0 to 1), as King 1's maps were measured. Gold pixels: the hull's pixels whose red is above their blue (warm).
"""
import json
import math
import os
import re
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))


def camera_of_view():
    src = open(os.path.join(REPO, "src", "core", "engine.ts"), encoding="utf-8").read()
    m = re.search(r"this\.setCamera\(\[([^\]]+)\], \[([^\]]+)\], ([0-9.]+)\); // King 3", src)
    p = np.array([float(v) for v in m.group(1).split(",")])
    t = np.array([float(v) for v in m.group(2).split(",")])
    return p, t, float(m.group(3))


def main(path):
    im = np.asarray(Image.open(path).convert("RGB")).astype(np.float64) / 255.0
    hh, ww = im.shape[:2]
    pts = np.array(json.load(open(os.path.join(HERE, "lean_check.json")))["face_points_three"])
    p, t, vfov = camera_of_view()
    f = (t - p) / np.linalg.norm(t - p)
    r = np.cross(f, [0.0, 1.0, 0.0])
    r /= np.linalg.norm(r)
    u = np.cross(r, f)
    d = pts - p
    z = d @ f
    th = math.tan(math.radians(vfov) / 2)
    px = (d @ r / (z * th * ww / hh) + 1) / 2 * ww
    py = (1 - d @ u / (z * th)) / 2 * hh
    # convex hull (monotone chain), then a mask of the pixels inside it
    q = sorted(set(zip(px.round(2), py.round(2))))
    def half(seq):
        h = []
        for a in seq:
            while len(h) >= 2 and (h[-1][0] - h[-2][0]) * (a[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (a[0] - h[-2][0]) <= 0:
                h.pop()
            h.append(a)
        return h[:-1]
    hull = np.array(half(q) + half(q[::-1]))
    x0, x1 = int(hull[:, 0].min()), int(hull[:, 0].max()) + 1
    y0, y1 = int(hull[:, 1].min()), int(hull[:, 1].max()) + 1
    yy, xx = np.mgrid[y0:y1, x0:x1]
    inside = np.ones(xx.shape, dtype=bool)
    for i in range(len(hull)):
        a, b = hull[i], hull[(i + 1) % len(hull)]
        inside &= ((b[0] - a[0]) * (yy - a[1]) - (b[1] - a[1]) * (xx - a[0])) >= 0
    px_ = im[y0:y1, x0:x1][inside]
    gold = px_[:, 0] > px_[:, 2]
    lum = px_ @ np.array([0.2126, 0.7152, 0.0722])
    out = {"still": os.path.relpath(path, REPO), "size": [ww, hh], "camera": {"p": p.tolist(), "lookAt": t.tolist(), "vfovDeg": vfov},
           "face_box_px": [x0, y0, x1, y1], "face_pixels": int(inside.sum()), "gold_pixels": int(gold.sum()),
           "mean_luminance_gold_pixels_of_face": round(float(lum[gold].mean()), 4),
           "median": round(float(np.median(lum[gold])), 4), "p05": round(float(np.percentile(lum[gold], 5)), 4),
           "p95": round(float(np.percentile(lum[gold], 95)), 4),
           "mean_srgb": [round(float(v), 4) for v in px_[gold].mean(0)],
           "share_of_face_pixels_at_255_in_red": round(float((px_[:, 0] >= 0.999).mean()), 4)}
    print(json.dumps(out, indent=1))
    return out


if __name__ == "__main__":
    main(sys.argv[1])
