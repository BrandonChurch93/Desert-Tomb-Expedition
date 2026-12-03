"""King 7, round 10: the foot block's faces on the sheet, measured by code. No line is drawn on any picture.

python3 measure_foot_faces.py  ->  sheet_foot_faces.json and FOOT_FACES.md

  1. the upright edges' softness: at four heights, from each side's outline inward, how far the light takes to come within
     15 % of the front face's own light (the median of the middle half). A rounded upright edge of radius r shows as a strip
     r wide beside the outline, so this strip is the corner's radius as the front view gives it;
  2. the lower corners: from the outline's lower edge (sheet_feet.json), how far in from each side the lower edge has come down
     to within 0.0015 H of the floor, and how high the side has become upright (within 0.002 H of its full width);
  3. the gash: the dark pixels (under 74 % of the face's light around them, the median of 31 px; dashes within 4 px joined) right of the middle between 0.006 and 0.066 H,
     their largest connected run; a line fitted through it gives its two ends, its length, its angle from the level and its
     breadth across (the median run of dark pixels across the line); its darkness is its median light over the face's.
     A flat picture gives no depth.
"""
import json
import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import measure_sheet as ms  # noqa: E402

Hpx, bot, axis = ms.Hpx, ms.bot, ms.axis
mask, lum = ms.mask, ms.sub_lum.astype(float)
row = lambda f: int(round(bot - f * Hpx))
col = lambda a: int(round(axis + a * Hpx))
FEET = json.load(open(os.path.join(HERE, "sheet_feet.json")))
res = {"edges": [], "lower_corners": {}, "gash": {}}
for f in (0.045, 0.060, 0.075, 0.090):
    y = row(f)
    band = lum[y - 2:y + 3].mean(axis=0)
    m = mask[y]
    xs = np.where(m[col(-0.12):col(0.12)])[0] + col(-0.12)
    l, r = int(xs.min()), int(xs.max())
    w = r - l
    face = float(np.median(band[l + w // 4:r - w // 4]))
    out = {"height": f, "face_light": round(face, 1)}
    for name, start, step in (("left", l + 1, 1), ("right", r - 1, -1)):
        k = 0
        while k < w // 2 and abs(band[start + step * k] - face) > 0.15 * face:
            k += 1
        out[name + "_strip"] = round(k / Hpx, 4)
        out[name + "_edge_light"] = round(float(band[start]), 1)
    res["edges"].append(out)
le = [(a, h) for a, h in FEET["lower_edge"] if h is not None and h < 0.02]
rows = FEET["rows"]
full_l, full_r = max(-r_[1] for r_ in rows if r_[0] < 0.03), max(r_[2] for r_ in rows if r_[0] < 0.03)
res["lower_corners"]["left"] = {"across": round(full_l - max(-a for a, h in le if a < 0 and h > 0.0015), 4) + 0.01, "height": min(r_[0] for r_ in rows if -r_[1] > full_l - 0.002),
                                "lift_at_corner": max(h for a, h in le if a < 0)}
res["lower_corners"]["right"] = {"across": round(full_r - max(a for a, h in le if a > 0 and h <= 0.0015), 4), "height": min(r_[0] for r_ in rows if r_[2] > full_r - 0.002),
                                 "lift_at_corner": max(h for a, h in le if a > 0)}
# the gash
x0, x1, y0, y1 = col(0.015), col(0.098), row(0.066), row(0.006)
sub = lum[y0:y1, x0:x1]
msk = mask[y0:y1, x0:x1]
from scipy import ndimage  # noqa: E402
local = ndimage.median_filter(sub, size=31)
dark = (sub < 0.74 * local) & msk & ndimage.binary_erosion(msk, iterations=4)
# the gash is a thin line that the picture breaks into dashes: join what lies within 4 px, then take the largest run
lab, n = ndimage.label(ndimage.binary_dilation(dark, iterations=4))
lab = lab * dark
if n:
    sizes = ndimage.sum(dark, lab, range(1, n + 1))
    spans = [np.ptp(np.where(lab == i)[1]) + np.ptp(np.where(lab == i)[0]) if sizes[i - 1] > 0 else 0 for i in range(1, n + 1)]
    k = int(np.argmax(spans)) + 1
    ys, xs = np.where(lab == k)
    pts = np.stack([xs, -ys], axis=1).astype(float)
    c = pts.mean(axis=0)
    u, s, vt = np.linalg.svd(pts - c, full_matrices=False)
    d = vt[0] if vt[0][0] > 0 else -vt[0]
    t = (pts - c) @ d
    n_ = (pts - c) @ np.array([-d[1], d[0]])
    ends = [c + d * np.percentile(t, 1), c + d * np.percentile(t, 99)]
    runs = []
    for tb in np.arange(np.percentile(t, 5), np.percentile(t, 95), 2.0):
        sel = n_[(t >= tb) & (t < tb + 2.0)]
        if len(sel):
            runs.append(sel.max() - sel.min() + 1)
    to_f = lambda p: [round((x0 + p[0] - axis) / Hpx, 4), round((bot - (y0 - p[1])) / Hpx, 4)]
    res["gash"] = {"pixels": int(sizes[k - 1]), "lower_end": to_f(ends[0]), "upper_end": to_f(ends[1]),
                   "length": round(float(np.percentile(t, 99) - np.percentile(t, 1)) / Hpx, 4), "angle_deg_from_level": round(math.degrees(math.atan2(d[1], d[0])), 1),
                   "breadth": round(float(np.median(runs)) / Hpx, 4), "breadth_widest": round(float(max(runs)) / Hpx, 4),
                   "light_over_face": round(float(np.median(sub[lab == k]) / np.median(local[lab == k])), 3)}
json.dump(res, open(os.path.join(HERE, "sheet_foot_faces.json"), "w"), indent=1)
print(json.dumps(res))
